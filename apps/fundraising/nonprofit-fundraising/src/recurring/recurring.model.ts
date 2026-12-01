import type {
  RecurringAgreementHealth,
  RecurringAgreementReviewRecord,
  StoredRecurringAgreementRecord,
} from './recurring.types';
import { getDefaultCurrencyCode } from 'src/reporting-currency/reporting-currency';
import { normalizeString } from 'src/utils/normalize-string';
import { formatCurrencyAmount } from 'src/utils/format-currency-amount';

const parseDateOnly = (value: string | null | undefined) => {
  const normalized = normalizeString(value);

  if (normalized === '') {
    return null;
  }

  const parsed = new Date(`${normalized}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const dayDiff = (left: Date, right: Date) => {
  const oneDayMs = 24 * 60 * 60 * 1000;
  return Math.floor((left.getTime() - right.getTime()) / oneDayMs);
};

const formatAmount = (
  amount: { amountMicros?: number | null; currencyCode?: string | null } | null | undefined,
) => formatCurrencyAmount(amount, 'Unknown amount');

const formatFundName = (
  fund: StoredRecurringAgreementRecord['fund'],
): string | null => {
  const name = normalizeString(fund?.name);
  const code = normalizeString(fund?.code);

  if (name === '' && code === '') {
    return null;
  }

  if (name === '') {
    return code;
  }

  return code === '' ? name : `${name} (${code})`;
};

export const buildRecurringPersonDisplayName = (
  person:
    | {
        name?: {
          firstName?: string | null;
          lastName?: string | null;
        } | null;
      }
    | null
    | undefined,
) => {
  const firstName = normalizeString(person?.name?.firstName);
  const lastName = normalizeString(person?.name?.lastName);
  const fullName = `${firstName} ${lastName}`.trim();

  return fullName === '' ? 'Unlinked donor' : fullName;
};

export const deriveRecurringHealth = (
  record: Pick<StoredRecurringAgreementRecord, 'status' | 'nextExpectedAt'>,
  now = new Date(),
): RecurringAgreementHealth => {
  const status = normalizeString(record.status) || 'ACTIVE';
  const nextExpectedDate = parseDateOnly(record.nextExpectedAt);

  if (status === 'PAUSED') {
    return {
      state: 'PAUSED',
      label: 'Paused',
      message: 'No payments are expected while this agreement is paused.',
      daysDelta: null,
    };
  }

  if (status === 'CANCELED') {
    return {
      state: 'CANCELED',
      label: 'Cancelled',
      message: 'This agreement is cancelled and no longer active.',
      daysDelta: null,
    };
  }

  if (status === 'COMPLETED') {
    return {
      state: 'COMPLETED',
      label: 'Completed',
      message: 'This agreement is complete and no further payments are expected.',
      daysDelta: null,
    };
  }

  if (status === 'DELINQUENT') {
    return {
      state: 'DELINQUENT',
      label: 'Delinquent',
      message: 'This agreement is delinquent and needs attention.',
      daysDelta: nextExpectedDate ? dayDiff(now, nextExpectedDate) : null,
    };
  }

  if (!nextExpectedDate) {
    return {
      state: 'NO_EXPECTATION',
      label: 'No payment date',
      message: 'No next payment date is set yet.',
      daysDelta: null,
    };
  }

  const daysDelta = dayDiff(now, nextExpectedDate);

  if (daysDelta > 0) {
    return {
      state: 'OVERDUE',
      label: 'Overdue',
      message: `Expected payment is ${daysDelta} day${daysDelta === 1 ? '' : 's'} overdue.`,
      daysDelta,
    };
  }

  if (daysDelta === 0) {
    return {
      state: 'DUE_TODAY',
      label: 'Due today',
      message: 'Payment is expected today.',
      daysDelta,
    };
  }

  return {
    state: 'ON_TRACK',
    label: 'On track',
    message: 'Next payment is not due yet.',
    daysDelta,
  };
};

export const buildRecurringAgreementReviewRecord = (
  record: StoredRecurringAgreementRecord,
): RecurringAgreementReviewRecord => {
  const donorFirstName = normalizeString(record.person?.name?.firstName);
  const donorLastName = normalizeString(record.person?.name?.lastName);

  return {
    id: record.id,
    name: normalizeString(record.name) || 'Unnamed recurring agreement',
    status: normalizeString(record.status) || 'ACTIVE',
    cadence: normalizeString(record.cadence) || 'MONTHLY',
    intervalCount:
      typeof record.intervalCount === 'number' && Number.isFinite(record.intervalCount)
        ? record.intervalCount
        : 1,
    amountLabel: formatAmount(record.amount),
    amountMicros:
      typeof record.amount?.amountMicros === 'number' &&
      Number.isFinite(record.amount.amountMicros)
        ? record.amount.amountMicros
        : null,
    currencyCode: normalizeString(record.amount?.currencyCode) || getDefaultCurrencyCode(),
    startDate: record.startDate,
    endDate: record.endDate,
    nextExpectedAt: record.nextExpectedAt,
    paymentType: normalizeString(record.paymentType) || null,
    provider: normalizeString(record.provider) || 'MANUAL',
    providerAgreementId: normalizeString(record.providerAgreementId) || null,
    providerPaymentMethodId:
      normalizeString(record.providerPaymentMethodId) || null,
    mandateReference: normalizeString(record.mandateReference) || null,
    appealId: normalizeString(record.appeal?.id) || null,
    appealName: normalizeString(record.appeal?.name) || null,
    appealSourceId: normalizeString(record.appealSource?.id) || null,
    appealSourceName: normalizeString(record.appealSource?.name) || null,
    fundId: normalizeString(record.fund?.id) || null,
    fundName: formatFundName(record.fund),
    donorName: buildRecurringPersonDisplayName(record.person),
    donorId: normalizeString(record.person?.id) || null,
    donorFirstName,
    donorLastName,
    donorEmail: normalizeString(record.person?.emails?.primaryEmail) || null,
    health: deriveRecurringHealth(record),
    recentGifts: record.gifts,
    recentGiftStagings: record.giftStagings,
  };
};

// One rule for every intake route: a gift can only fulfil an agreement held by
// its own donor. An agreement without a donor has no holder to contradict.
export const isRecurringAgreementForDonor = ({
  agreementDonorId,
  giftDonorId,
}: {
  agreementDonorId: string | null | undefined;
  giftDonorId: string | null | undefined;
}) => {
  const agreementDonor = normalizeString(agreementDonorId);

  return agreementDonor === '' || agreementDonor === normalizeString(giftDonorId);
};
