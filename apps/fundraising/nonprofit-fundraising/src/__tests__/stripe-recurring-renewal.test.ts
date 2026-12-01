import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CoreApiClient } from 'twenty-client-sdk/core';
import type { StripePaymentEconomicsRetriever } from 'src/stripe/stripe-intake.types';
import { buildProcessingRow as row } from './processing-row-fixture';

const api = vi.hoisted(() => ({ query: vi.fn(), mutation: vi.fn() }));

vi.mock('src/core-api/rate-limit-retry', async (original) => ({
  ...(await original<typeof import('src/core-api/rate-limit-retry')>()),
  createCoreApiClient: () => ({ query: api.query, mutation: api.mutation }),
}));
vi.mock('src/donor-rollups/donor-rollups', () => ({ recomputeDonorRollups: vi.fn() }));

import { updateStripeDonationFormRecurringInvoicePaymentGiftStagingWithDependencies as handleInvoicePayment } from 'src/stripe/stripe-donation-form-staging';
import { createGiftViaRowFallback } from 'src/batch-processing/batch-processing.executor.support';

const client = { query: api.query, mutation: api.mutation } as unknown as CoreApiClient;

const firstPaymentRow = {
  id: 'first_row',
  name: 'Monthly donation from Ada Lovelace',
  intakeSource: 'STRIPE',
  donationType: 'RECURRING',
  paymentType: 'CARD',
  donorFirstName: 'Ada',
  donorLastName: 'Lovelace',
  donorEmail: 'ada@example.org',
  provider: 'STRIPE',
  providerAgreementId: 'sub_1',
  providerIntervalUnit: 'month',
  providerIntervalCount: 1,
  donor: { id: 'person_1' },
  appeal: { id: 'regular' },
  appealSource: { id: 'monthly_form' },
  fund: null,
};
const agreement = {
  id: 'agreement_1',
  name: 'Monthly giving',
  providerAgreementId: 'sub_1',
  person: { id: 'person_1', name: { firstName: 'Ada', lastName: 'Lovelace' } },
  appeal: { id: 'regular' },
  appealSource: { id: 'monthly_form' },
  fund: null,
  cadence: 'MONTHLY',
  intervalCount: 1,
  nextExpectedAt: '2026-12-01',
};
const edges = <TNode>(nodes: TNode[]) => ({ edges: nodes.map((node) => ({ node })) });

const workspace = ({
  hasAgreement,
  firstRowEvidence = {},
}: {
  hasAgreement: boolean;
  firstRowEvidence?: Record<string, unknown>;
}) =>
  api.query.mockImplementation(async (query: Record<string, unknown>) => ({
    ...('giftStaging' in query
      ? { giftStaging: { ...firstPaymentRow, rawProviderEvidence: firstRowEvidence } }
      : {}),
    ...('giftStagings' in query ? { giftStagings: edges([]) } : {}),
    ...('gifts' in query ? { gifts: edges([]) } : {}),
    ...('recurringAgreements' in query
      ? { recurringAgreements: edges(hasAgreement ? [agreement] : []) }
      : {}),
    ...('recurringAgreement' in query ? { recurringAgreement: agreement } : {}),
    ...('appealSources' in query
      ? { appealSources: edges([{ id: 'monthly_form', appeal: { id: 'regular' } }]) }
      : {}),
    ...('appeals' in query
      ? { appeals: edges([{ id: 'regular', defaultFund: { id: 'unrestricted' } }]) }
      : {}),
  }));

const stripe = (billingReason: string | null): StripePaymentEconomicsRetriever => ({
  retrievePaymentEconomics: vi.fn(),
  retrieveInvoiceById: vi.fn().mockResolvedValue({
    id: 'in_2',
    billing_reason: billingReason,
    customer_email: 'ada@example.org',
    parent: {
      subscription_details: {
        metadata: { giftStagingId: 'first_row', sourceFingerprint: 'dfs_1' },
        subscription: 'sub_1',
      },
    },
  }),
  retrieveInvoicePaymentById: vi.fn().mockResolvedValue({
    id: 'ip_2',
    amount_paid: 1500,
    currency: 'gbp',
    invoice: 'in_2',
    payment: { type: 'payment_intent', payment_intent: 'pi_2' },
  }),
  findSubscriptionMetadata: vi.fn(),
  retrievePaymentEconomicsFromPaymentIntentId: vi.fn().mockResolvedValue({
    paymentIntentId: 'pi_2',
    grossPaymentAmount: { amountMicros: 15_000_000, currencyCode: 'GBP' },
    processingFeeAmount: { amountMicros: 500_000, currencyCode: 'GBP' },
    netReceivedAmount: { amountMicros: 14_500_000, currencyCode: 'GBP' },
  }),
});

const invoicePaid = (billingReason: string | null) =>
  handleInvoicePayment(
    client,
    {
      id: 'evt_2',
      type: 'invoice_payment.paid',
      created: 1_767_225_600,
      data: { object: { id: 'ip_2', invoice: 'in_2' } },
    },
    { paymentEconomicsRetriever: stripe(billingReason) },
  );

const writes = (name: string) =>
  api.mutation.mock.calls
    .map(([mutation]) => mutation[name]?.__args)
    .filter(Boolean);

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('REPORTING_CURRENCY', 'GBP');
  api.mutation.mockImplementation(
    async (mutation: Record<string, { __args?: { data?: { id?: string } } }>) => {
      const [name] = Object.keys(mutation);
      return { [name as string]: { id: mutation[name as string]?.__args?.data?.id ?? 'record_1' } };
    },
  );
});

describe('monthly renewals', () => {
  it('record a renewal as its own gift on the subscription’s agreement', async () => {
    workspace({ hasAgreement: true });

    const result = await invoicePaid('subscription_cycle');

    expect(result).toMatchObject({
      reason: 'RECURRING_RENEWAL',
      renewal: { recordedAs: 'GIFT', result: { created: true } },
    });
    expect(writes('updateGiftStaging')).toEqual([]);
    expect(writes('createGift')[0]?.data).toMatchObject({
      amount: { amountMicros: 15_000_000, currencyCode: 'GBP' },
      externalId: 'ip_2',
      sourceFingerprint: 'evt_2',
      providerPaymentId: 'pi_2',
      processingFeeAmount: { amountMicros: 500_000, currencyCode: 'GBP' },
      recurringAgreement: { connect: { where: { id: 'agreement_1' } } },
      appeal: { connect: { where: { id: 'regular' } } },
      fund: { connect: { where: { id: 'unrestricted' } } },
    });
    expect(writes('updateRecurringAgreement')).toHaveLength(1);
  });

  it('record a renewal before any agreement as its own staging row', async () => {
    workspace({ hasAgreement: false });

    const result = await invoicePaid('subscription_cycle');

    expect(result).toMatchObject({ renewal: { recordedAs: 'GIFT_STAGING', created: true } });
    expect(writes('updateGiftStaging')).toEqual([]);
    expect(writes('createGiftStaging')[0]?.data).toMatchObject({
      amount: { amountMicros: 15_000_000, currencyCode: 'GBP' },
      externalId: 'ip_2',
      sourceFingerprint: 'evt_2',
      providerAgreementId: 'sub_1',
      paymentState: 'PAYMENT_CONFIRMED',
      donor: { connect: { where: { id: 'person_1' } } },
      appeal: { connect: { where: { id: 'regular' } } },
    });
  });

  it('confirm the checkout row with the first invoice', async () => {
    workspace({ hasAgreement: true });

    await expect(invoicePaid('subscription_create')).resolves.toMatchObject({
      updated: true,
      giftStagingId: 'first_row',
    });
    expect(writes('createGift')).toEqual([]);
    expect(writes('updateGiftStaging')[0]).toMatchObject({
      id: 'first_row',
      data: { paymentState: 'PAYMENT_CONFIRMED', providerPaymentId: 'pi_2' },
    });
  });

  it('treat an invoice as a renewal when the row was confirmed by an earlier one', async () => {
    workspace({ hasAgreement: true, firstRowEvidence: { invoiceId: 'in_1' } });

    await expect(invoicePaid(null)).resolves.toMatchObject({
      reason: 'RECURRING_RENEWAL',
    });
    expect(writes('updateGiftStaging')).toEqual([]);
  });

  it('give an agreement created from the first payment that gift’s coding', async () => {
    workspace({ hasAgreement: false });

    await createGiftViaRowFallback(
      row('first_payment', {
        provider: 'STRIPE',
        providerAgreementId: 'sub_1',
        providerIntervalUnit: 'month',
        providerIntervalCount: 1,
        appeal: { id: 'regular' },
        appealSource: { id: 'monthly_form', appeal: { id: 'regular' } },
        fund: { id: 'unrestricted' },
      }),
    );

    expect(writes('createRecurringAgreement')[0]?.data).toMatchObject({
      providerAgreementId: 'sub_1',
      appeal: { connect: { where: { id: 'regular' } } },
      appealSource: { connect: { where: { id: 'monthly_form' } } },
      fund: { connect: { where: { id: 'unrestricted' } } },
    });
  });
});
