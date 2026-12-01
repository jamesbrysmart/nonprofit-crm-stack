import { CoreApiClient } from 'twenty-client-sdk/core';
import { createStripeEventRecord } from 'src/stripe/stripe-event-record';
import {
  extractConnectionNodes,
  extractMutationRecord,
} from 'src/core-api/core-api-results';
import { recomputeDonorRollups } from 'src/donor-rollups/donor-rollups';
import { buildGiftName } from 'src/gifts/gift-name';
import { advanceRecurringAgreementExpectation } from 'src/recurring/recurring.service';
import {
  createStripeOneOffGiftStaging,
  type StripeOneOffGiftStagingResult,
} from 'src/stripe/stripe-one-off-staging';
import {
  withGiftReportingValue,
} from 'src/reporting-currency/gift-reporting-value';
import {
  getDefaultCurrencyCode,
  getReportingCurrencyCode,
} from 'src/reporting-currency/reporting-currency';
import {
  loadGiftCodingLookups,
  resolveGiftCoding,
} from 'src/gift-coding/gift-coding-policy';
import {
  deriveFundraiserSoftCreditSelection,
  loadAppealSourceFundraisersById,
} from 'src/soft-credits/fundraiser-soft-credit';
import type { StripePaymentEconomicsEvidence } from 'src/stripe/stripe-intake.types';
import { normalizeString } from 'src/utils/normalize-string';

const STRIPE_PROVIDER = 'STRIPE';

type StripeCheckoutSessionCustomerDetails = {
  email?: string | null;
  name?: string | null;
};

type StripeCheckoutSession = {
  id?: string;
  amount_total?: number | null;
  currency?: string | null;
  created?: number;
  customer_details?: StripeCheckoutSessionCustomerDetails | null;
  payment_intent?: string | { id?: string | null } | null;
  subscription?: string | { id?: string | null } | null;
};

export type StripeRecurringCheckoutSessionCompletedEvent = {
  id?: string;
  type?: string;
  created?: number;
  data?: {
    object?: StripeCheckoutSession | null;
  } | null;
};

export type MatchedRecurringAgreement = {
  id: string;
  name: string | null;
  providerAgreementId: string | null;
  appeal?: { id: string } | null;
  appealSource?: { id: string } | null;
  fund?: { id: string } | null;
  person: {
    id: string;
    name?: {
      firstName?: string | null;
      lastName?: string | null;
    } | null;
    emails?: {
      primaryEmail?: string | null;
    } | null;
  } | null;
};

export type StripeRecurringFulfillmentResult =
  | {
      created: true;
      giftId: string;
      recurringAgreementId: string;
      sourceFingerprint: string;
      externalId: string;
      nextExpectedAt: string;
    }
  | {
      created: false;
      reason:
        | 'DUPLICATE_SOURCE_FINGERPRINT'
        | 'NO_STRIPE_SUBSCRIPTION'
        | 'NO_CONFIDENT_RECURRING_AGREEMENT_MATCH'
        | 'MATCHED_AGREEMENT_MISSING_DONOR';
      giftId?: string;
      recurringAgreementId?: string;
      sourceFingerprint: string;
      externalId: string;
      providerAgreementId: string | null;
    };

export type StripeRecurringUnmatchedStagingResult =
  | {
      created: true;
      giftStagingId: string;
      sourceFingerprint: string;
      externalId: string;
      providerAgreementId: string;
    }
  | {
      created: false;
      giftStagingId: string;
      sourceFingerprint: string;
      externalId: string;
      providerAgreementId: string;
    };

const formatUnixDate = (timestampSeconds: number): string =>
  new Date(timestampSeconds * 1000).toISOString().slice(0, 10);

const toCurrencyCode = (currency: string | null | undefined): string => {
  const normalized = normalizeString(currency).toUpperCase();

  return normalized === '' ? getDefaultCurrencyCode() : normalized;
};

const toAmountMicros = (amountMinorUnits: number | null | undefined): number => {
  if (
    typeof amountMinorUnits !== 'number' ||
    !Number.isInteger(amountMinorUnits) ||
    amountMinorUnits <= 0
  ) {
    throw new Error('Stripe checkout session must include a positive amount_total');
  }

  return amountMinorUnits * 10_000;
};

const getStripeObjectId = (
  value: string | { id?: string | null } | null | undefined,
): string | null => {
  if (typeof value === 'string') {
    const normalized = normalizeString(value);

    return normalized === '' ? null : normalized;
  }

  if (value && typeof value === 'object') {
    const normalized = normalizeString(value.id);

    return normalized === '' ? null : normalized;
  }

  return null;
};

const getEventParts = (event: StripeRecurringCheckoutSessionCompletedEvent) => {
  if (event.type !== 'checkout.session.completed') {
    throw new Error(
      'Stripe recurring fulfillment only supports checkout.session.completed',
    );
  }

  const eventId = normalizeString(event.id);

  if (eventId === '') {
    throw new Error('Stripe event id is required for sourceFingerprint');
  }

  const session = event.data?.object;

  if (!session) {
    throw new Error('Stripe checkout.session.completed event is missing data.object');
  }

  const externalId = normalizeString(session.id);

  if (externalId === '') {
    throw new Error('Stripe checkout session id is required');
  }

  const giftDateSource = session.created ?? event.created;

  if (
    typeof giftDateSource !== 'number' ||
    !Number.isInteger(giftDateSource) ||
    giftDateSource <= 0
  ) {
    throw new Error('Stripe event must include a valid created timestamp');
  }
  const createdTimestamp: number = giftDateSource;

  return {
    eventId,
    session,
    externalId,
    giftDate: formatUnixDate(createdTimestamp),
  };
};

const findGiftBySourceFingerprint = async (
  client: CoreApiClient,
  sourceFingerprint: string,
): Promise<string | null> => {
  const result = await client.query({
    gifts: {
      __args: {
        first: 1,
        filter: {
          sourceFingerprint: {
            eq: sourceFingerprint,
          },
        },
      },
      edges: {
        node: {
          id: true,
        },
      },
    },
  });

  const giftId = extractConnectionNodes<{ id?: string | null }>(result, 'gifts')[0]
    ?.id;

  return typeof giftId === 'string' && giftId !== '' ? giftId : null;
};

export const findRecurringAgreementByStripeSubscription = async (
  client: CoreApiClient,
  stripeSubscriptionId: string,
): Promise<MatchedRecurringAgreement | null> => {
  const result = await client.query({
    recurringAgreements: {
      __args: {
        first: 1,
        filter: {
          and: [
            {
              provider: {
                eq: STRIPE_PROVIDER,
              },
            },
            {
              providerAgreementId: {
                eq: stripeSubscriptionId,
              },
            },
          ],
        },
      },
      edges: {
        node: {
          id: true,
          name: true,
          providerAgreementId: true,
          appeal: { id: true },
          appealSource: { id: true },
          fund: { id: true },
          person: {
            id: true,
            name: {
              firstName: true,
              lastName: true,
            },
            emails: {
              primaryEmail: true,
            },
          },
        },
      },
    },
  });

  return (
    extractConnectionNodes<MatchedRecurringAgreement>(
      result,
      'recurringAgreements',
    )[0] ?? null
  );
};

const connectIfSet = (relation: string, id: string) =>
  id === '' ? {} : { [relation]: { connect: { where: { id } } } };

// A renewal carries no coding of its own, so it takes the agreement's coding
// and fundraiser credit under the shared gift coding policy.
const resolveRenewalCoding = async (
  client: CoreApiClient,
  agreement: MatchedRecurringAgreement,
) => {
  const agreementCoding = {
    appealId: agreement.appeal?.id,
    appealSourceId: agreement.appealSource?.id,
    fundId: agreement.fund?.id,
  };
  const coding = resolveGiftCoding(
    { specific: [agreementCoding] },
    await loadGiftCodingLookups(client, [agreementCoding]),
  );
  const fundraisers = await loadAppealSourceFundraisersById(client, [
    coding.appealSourceId,
  ]);
  const softCredit = deriveFundraiserSoftCreditSelection({
    currentSoftCredit: {
      softCreditPersonId: '',
      softCreditCompanyId: '',
      softCreditType: '',
    },
    nextAppealSourceFundraiser: fundraisers[coding.appealSourceId],
    requestedSoftCreditSelection: { mode: 'unchanged' },
  });

  return { coding, softCredit };
};

export type StripeRecurringPayment = {
  eventId: string;
  externalId: string;
  giftDate: string;
  amountMicros: number;
  currencyCode: string;
  providerPaymentId: string | null;
  donorEmail?: string | null;
  economics?: StripePaymentEconomicsEvidence | null;
};

// Records one Stripe subscription payment as a gift on its matched agreement.
// The first checkout and every later invoice payment use this one path.
export const recordStripeRecurringPaymentGift = async (
  client: CoreApiClient,
  agreement: MatchedRecurringAgreement,
  payment: StripeRecurringPayment,
): Promise<StripeRecurringFulfillmentResult> => {
  const donorId = normalizeString(agreement.person?.id);
  const donorFirstName = normalizeString(agreement.person?.name?.firstName);
  const donorLastName = normalizeString(agreement.person?.name?.lastName);

  if (donorId === '' || donorFirstName === '' || donorLastName === '') {
    return {
      created: false,
      reason: 'MATCHED_AGREEMENT_MISSING_DONOR',
      sourceFingerprint: payment.eventId,
      externalId: payment.externalId,
      providerAgreementId: agreement.providerAgreementId,
    };
  }

  const { coding, softCredit } = await resolveRenewalCoding(client, agreement);

  const { eventId, externalId, giftDate, amountMicros, currencyCode } = payment;
  const providerPaymentId = payment.providerPaymentId;
  const economics = payment.economics ?? null;

  const record = await createStripeEventRecord({
    eventId,
    recordType: 'gift',
    findExisting: () => findGiftBySourceFingerprint(client, eventId),
    createRecord: async (id) => {
      const donorName = `${donorFirstName} ${donorLastName}`.trim();
      const result = await client.mutation({
        createGift: {
          __args: {
            data: {
              id,
              name: buildGiftName({
                giftType: 'DONATION',
                donorName,
                amountMicros,
                currencyCode,
                giftDate,
              }),
              ...withGiftReportingValue(
                {
                  amount: { currencyCode, amountMicros },
                  ...(economics?.grossPaymentAmount
                    ? { grossPaymentAmount: economics.grossPaymentAmount }
                    : {}),
                },
                null,
                getReportingCurrencyCode(),
              ),
              ...(economics?.processingFeeAmount
                ? { processingFeeAmount: economics.processingFeeAmount }
                : {}),
              ...(economics?.netReceivedAmount
                ? { netReceivedAmount: economics.netReceivedAmount }
                : {}),
              giftDate,
              donorFirstName,
              donorLastName,
              donorEmail:
                normalizeString(payment.donorEmail) ||
                normalizeString(agreement.person?.emails?.primaryEmail) ||
                null,
              paymentType: 'CARD',
              externalId,
              sourceFingerprint: eventId,
              provider: STRIPE_PROVIDER,
              ...(providerPaymentId ? { providerPaymentId } : {}),
              donor: {
                connect: {
                  where: {
                    id: donorId,
                  },
                },
              },
              recurringAgreement: {
                connect: {
                  where: {
                    id: agreement.id,
                  },
                },
              },
              ...connectIfSet('appeal', coding.appealId),
              ...connectIfSet('appealSource', coding.appealSourceId),
              ...connectIfSet('fund', coding.fundId),
              ...(softCredit.mode === 'set'
                ? {
                    ...connectIfSet('softCreditPerson', softCredit.softCreditPersonId),
                    ...connectIfSet('softCreditCompany', softCredit.softCreditCompanyId),
                    softCreditType: softCredit.softCreditType,
                  }
                : {}),
            },
          },
          id: true,
        },
      });

      const giftId = extractMutationRecord<{ id?: string | null }>(
        result,
        'createGift',
      )?.id;

      if (typeof giftId !== 'string' || giftId === '') {
        throw new Error('Create recurring Stripe gift response missing id');
      }
      return giftId;
    },
  });

  if (!record.created) {
    return {
      created: false,
      reason: 'DUPLICATE_SOURCE_FINGERPRINT',
      giftId: record.id,
      recurringAgreementId: agreement.id,
      sourceFingerprint: payment.eventId,
      externalId: payment.externalId,
      providerAgreementId: agreement.providerAgreementId,
    };
  }
  const giftId = record.id;

  const nextExpectedAt = await advanceRecurringAgreementExpectation(
    client,
    agreement.id,
    giftDate,
  );

  try {
    await recomputeDonorRollups(client, [donorId]);
  } catch (error) {
    console.warn(
      'Non-blocking donor rollup recompute failed after Stripe recurring gift create',
      donorId,
      error instanceof Error ? error.message : String(error),
    );
  }

  return {
    created: true,
    giftId,
    recurringAgreementId: agreement.id,
    sourceFingerprint: eventId,
    externalId,
    nextExpectedAt,
  };
};

export const createStripeRecurringGiftForConfidentMatch = async (
  client: CoreApiClient,
  event: StripeRecurringCheckoutSessionCompletedEvent,
): Promise<StripeRecurringFulfillmentResult> => {
  const { eventId, session, externalId, giftDate } = getEventParts(event);
  const providerAgreementId = getStripeObjectId(session.subscription);

  if (!providerAgreementId) {
    return {
      created: false,
      reason: 'NO_STRIPE_SUBSCRIPTION',
      sourceFingerprint: eventId,
      externalId,
      providerAgreementId: null,
    };
  }

  const agreement = await findRecurringAgreementByStripeSubscription(
    client,
    providerAgreementId,
  );

  if (!agreement) {
    return {
      created: false,
      reason: 'NO_CONFIDENT_RECURRING_AGREEMENT_MATCH',
      sourceFingerprint: eventId,
      externalId,
      providerAgreementId,
    };
  }

  return recordStripeRecurringPaymentGift(client, agreement, {
    eventId,
    externalId,
    giftDate,
    amountMicros: toAmountMicros(session.amount_total),
    currencyCode: toCurrencyCode(session.currency),
    providerPaymentId: getStripeObjectId(session.payment_intent),
    donorEmail: session.customer_details?.email,
  });
};

export const createStripeRecurringGiftStagingForReview = async (
  client: CoreApiClient,
  event: StripeRecurringCheckoutSessionCompletedEvent,
): Promise<StripeRecurringUnmatchedStagingResult> => {
  const { session } = getEventParts(event);
  const providerAgreementId = getStripeObjectId(session.subscription);

  if (!providerAgreementId) {
    throw new Error('Stripe recurring staging requires a subscription id');
  }

  const result: StripeOneOffGiftStagingResult =
    await createStripeOneOffGiftStaging(client, event);

  return {
    created: result.created,
    giftStagingId: result.giftStagingId,
    sourceFingerprint: result.sourceFingerprint,
    externalId: result.externalId,
    providerAgreementId,
  };
};
