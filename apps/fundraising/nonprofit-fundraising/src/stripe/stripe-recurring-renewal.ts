import type { CoreApiClient, CoreSchema } from 'twenty-client-sdk/core';
import {
  extractMutationRecord,
  extractQueryRecord,
} from 'src/core-api/core-api-results';
import { createStripeEventRecord } from 'src/stripe/stripe-event-record';
import { findGiftStagingBySourceFingerprint } from 'src/stripe/stripe-gift-staging-repository';
import type { RawProviderEvidence } from 'src/stripe/stripe-intake.types';
import {
  findRecurringAgreementByStripeSubscription,
  recordStripeRecurringPaymentGift,
  type StripeRecurringFulfillmentResult,
  type StripeRecurringPayment,
} from 'src/stripe/stripe-recurring-fulfillment';
import { normalizeString } from 'src/utils/normalize-string';

export type StripeRecurringRenewalResult =
  | { recordedAs: 'GIFT'; result: StripeRecurringFulfillmentResult }
  | { recordedAs: 'GIFT_STAGING'; giftStagingId: string; created: boolean }
  | { recordedAs: 'NOT_RECORDED'; reason: 'NO_AGREEMENT_OR_FIRST_PAYMENT' };

type FirstPaymentRow = {
  id: string;
  name?: string | null;
  intakeSource?: string | null;
  donationType?: string | null;
  paymentType?: CoreSchema.GiftStagingPaymentTypeEnum | null;
  donorFirstName?: string | null;
  donorLastName?: string | null;
  donorEmail?: string | null;
  donorPhone?: string | null;
  donorResolutionState?: CoreSchema.GiftStagingDonorResolutionStateEnum | null;
  provider?: string | null;
  providerAgreementId?: string | null;
  providerIntervalUnit?: string | null;
  providerIntervalCount?: number | null;
  paymentProviderCustomerId?: string | null;
  donationFormId?: string | null;
  donor?: { id?: string | null } | null;
  appeal?: { id?: string | null } | null;
  appealSource?: { id?: string | null } | null;
  fund?: { id?: string | null } | null;
};

const loadFirstPaymentRow = async (
  client: CoreApiClient,
  giftStagingId: string,
): Promise<FirstPaymentRow | null> => {
  const result = await client.query({
    giftStaging: {
      __args: { filter: { id: { eq: giftStagingId } } },
      id: true,
      name: true,
      intakeSource: true,
      donationType: true,
      paymentType: true,
      donorFirstName: true,
      donorLastName: true,
      donorEmail: true,
      donorPhone: true,
      donorResolutionState: true,
      provider: true,
      providerAgreementId: true,
      providerIntervalUnit: true,
      providerIntervalCount: true,
      paymentProviderCustomerId: true,
      donationFormId: true,
      donor: { id: true },
      appeal: { id: true },
      appealSource: { id: true },
      fund: { id: true },
    },
  });

  return extractQueryRecord<FirstPaymentRow>(result, 'giftStaging') ?? null;
};

const connectIfSet = (relation: string, id: string | null | undefined) =>
  normalizeString(id) === ''
    ? {}
    : { [relation]: { connect: { where: { id: normalizeString(id) } } } };

// Copies the donor, coding and subscription evidence of the first payment's
// row. Gift Aid capture is not copied: a renewal relies on the declaration
// already recorded for the donor.
const createRenewalGiftStaging = async (
  client: CoreApiClient,
  firstPayment: FirstPaymentRow,
  payment: StripeRecurringPayment,
  rawProviderEvidence: RawProviderEvidence,
) => {
  const record = await createStripeEventRecord({
    eventId: payment.eventId,
    recordType: 'giftStaging',
    findExisting: () =>
      findGiftStagingBySourceFingerprint(client, payment.eventId),
    createRecord: async (id) => {
      const result = await client.mutation({
        createGiftStaging: {
          __args: {
            data: {
              id,
              name: `${normalizeString(firstPayment.name) || 'Recurring donation'} (renewal ${payment.giftDate})`,
              intakeSource: firstPayment.intakeSource,
              donationType: 'RECURRING',
              paymentType: firstPayment.paymentType ?? 'CARD',
              amount: {
                amountMicros: payment.amountMicros,
                currencyCode: payment.currencyCode,
              },
              giftDate: payment.giftDate,
              donorFirstName: firstPayment.donorFirstName,
              donorLastName: firstPayment.donorLastName,
              donorEmail: firstPayment.donorEmail,
              donorPhone: firstPayment.donorPhone,
              donorResolutionState: firstPayment.donorResolutionState,
              externalId: payment.externalId,
              sourceFingerprint: payment.eventId,
              providerEventId: payment.eventId,
              provider: firstPayment.provider,
              providerAgreementId: firstPayment.providerAgreementId,
              providerIntervalUnit: firstPayment.providerIntervalUnit,
              providerIntervalCount: firstPayment.providerIntervalCount,
              paymentProviderCustomerId: firstPayment.paymentProviderCustomerId,
              donationFormId: firstPayment.donationFormId,
              ...(payment.providerPaymentId
                ? { providerPaymentId: payment.providerPaymentId }
                : {}),
              ...(payment.economics?.grossPaymentAmount
                ? { grossPaymentAmount: payment.economics.grossPaymentAmount }
                : {}),
              ...(payment.economics?.processingFeeAmount
                ? { processingFeeAmount: payment.economics.processingFeeAmount }
                : {}),
              ...(payment.economics?.netReceivedAmount
                ? { netReceivedAmount: payment.economics.netReceivedAmount }
                : {}),
              paymentState: 'PAYMENT_CONFIRMED',
              giftReadyStatus: 'NEEDS_REVIEW',
              processingStatus: 'NOT_PROCESSED',
              rawProviderEvidence,
              ...connectIfSet('donor', firstPayment.donor?.id),
              ...connectIfSet('appeal', firstPayment.appeal?.id),
              ...connectIfSet('appealSource', firstPayment.appealSource?.id),
              ...connectIfSet('fund', firstPayment.fund?.id),
            },
          },
          id: true,
        },
      });
      const recordId = extractMutationRecord<{ id?: string | null }>(
        result,
        'createGiftStaging',
      )?.id;

      if (typeof recordId !== 'string' || recordId === '') {
        throw new Error('Create renewal gift staging response missing id');
      }

      return recordId;
    },
  });

  return record;
};

// Each later subscription payment is recorded on its own. With an agreement
// for the subscription it becomes a gift through the same path as other
// Stripe recurring payments. Before the first payment has been processed into
// an agreement, it becomes its own staging row; processing then links it to
// the agreement created for that subscription.
export const recordStripeRecurringRenewal = async (
  client: CoreApiClient,
  {
    providerAgreementId,
    firstPaymentGiftStagingId,
    payment,
    rawProviderEvidence,
  }: {
    providerAgreementId: string;
    firstPaymentGiftStagingId: string | null;
    payment: StripeRecurringPayment;
    rawProviderEvidence: RawProviderEvidence;
  },
): Promise<StripeRecurringRenewalResult> => {
  const agreement = await findRecurringAgreementByStripeSubscription(
    client,
    providerAgreementId,
  );

  if (agreement) {
    return {
      recordedAs: 'GIFT',
      result: await recordStripeRecurringPaymentGift(client, agreement, payment),
    };
  }

  const firstPayment = firstPaymentGiftStagingId
    ? await loadFirstPaymentRow(client, firstPaymentGiftStagingId)
    : null;

  if (!firstPayment) {
    return { recordedAs: 'NOT_RECORDED', reason: 'NO_AGREEMENT_OR_FIRST_PAYMENT' };
  }

  const record = await createRenewalGiftStaging(
    client,
    firstPayment,
    payment,
    rawProviderEvidence,
  );

  return {
    recordedAs: 'GIFT_STAGING',
    giftStagingId: record.id,
    created: record.created,
  };
};
