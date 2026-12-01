import type {
  DerivedReviewIssue,
  DerivedReviewState,
  DonorResolution,
  GiftStagingReviewRecord,
  PaymentState,
  ProcessingStatus,
  StoredGiftStagingRecord,
} from './gift-staging-review.types';
import type { PersonSummary } from 'src/manual-gift-entry/manual-gift-entry.types';
import {
  classifyBatchPreflight,
  type BatchPreflightResult,
} from 'src/batch-processing/batch-processing.preflight';
import { normalizeDonorResolutionState } from 'src/donor-resolution/donor-resolution-state';
import { formatCurrencyAmount } from 'src/utils/format-currency-amount';
import { normalizeGiftReadyStatus } from './gift-ready-status';

const coalesceString = (
  value: string | null | undefined,
  fallback = '',
): string => {
  if (typeof value !== 'string') {
    return fallback;
  }

  const trimmed = value.trim();

  return trimmed === '' ? fallback : trimmed;
};

export const buildPersonDisplayName = (person: PersonSummary | null): string => {
  if (!person) {
    return '';
  }

  const firstName = coalesceString(person.name?.firstName);
  const lastName = coalesceString(person.name?.lastName);
  const fullName = `${firstName} ${lastName}`.trim();

  if (fullName !== '') {
    return fullName;
  }

  return coalesceString(person.emails?.primaryEmail, 'Linked donor');
};

export const buildAddressDisplay = (
  address:
    | {
        addressStreet1?: string | null;
        addressStreet2?: string | null;
        addressCity?: string | null;
        addressState?: string | null;
        addressPostcode?: string | null;
        addressCountry?: string | null;
      }
    | null
    | undefined,
): string => {
  if (!address) {
    return '';
  }

  return [
    address.addressStreet1,
    address.addressStreet2,
    address.addressCity,
    address.addressState,
    address.addressPostcode,
    address.addressCountry,
  ]
    .map((part) => coalesceString(part))
    .filter((part) => part !== '')
    .join(', ');
};

const buildEvidenceName = (
  donorFirstName: string,
  donorLastName: string,
  donorEmail: string,
) => {
  const fullName = `${donorFirstName} ${donorLastName}`.trim();

  if (fullName !== '') {
    return fullName;
  }

  return donorEmail !== '' ? donorEmail : 'Unknown donor evidence';
};

const coalesceSoftCreditType = (value: string | null | undefined) => {
  const normalized = coalesceString(value).toUpperCase();

  switch (normalized) {
    case 'FUNDRAISER':
    case 'INTRODUCER':
    case 'HOST':
    case 'MATCHER':
    case 'ADVOCATE':
    case 'PARTNER':
    case 'OTHER':
      return normalized;
    default:
      return '';
  }
};

const formatAmountDisplay = (
  amount:
    | {
        amountMicros?: number | null;
        currencyCode?: string | null;
      }
    | string
    | null,
) => {
  if (typeof amount === 'string') {
    return coalesceString(amount, 'Unknown amount');
  }

  if (!amount || typeof amount.amountMicros !== 'number') {
    return 'Unknown amount';
  }

  return formatCurrencyAmount(amount, 'Unknown amount');
};

const mapDonorResolution = (
  storedValue: string | null | undefined,
  linkedDonor: PersonSummary | null,
): DonorResolution => {
  if (linkedDonor) {
    return 'CONFIRMED';
  }

  return normalizeDonorResolutionState(storedValue);
};

const mapProcessingStatus = (
  storedValue: string | null | undefined,
): ProcessingStatus => {
  switch (storedValue) {
    case 'PROCESSED':
      return 'PROCESSED';
    case 'PROCESS_FAILED':
      return 'PROCESS_FAILED';
    default:
      return 'NOT_PROCESSED';
  }
};

const mapPaymentState = (
  storedValue: string | null | undefined,
): PaymentState | null => {
  switch (storedValue) {
    case 'AWAITING_PAYMENT':
    case 'PAYMENT_CONFIRMED':
    case 'PAYMENT_FAILED':
    case 'PAYMENT_EXPIRED':
      return storedValue;
    default:
      return null;
  }
};

export const buildGiftStagingReviewRecord = (
  stored: StoredGiftStagingRecord,
  preflightOverride?: BatchPreflightResult,
): GiftStagingReviewRecord => {
  const donorFirstName = coalesceString(stored.donorFirstName);
  const donorLastName = coalesceString(stored.donorLastName);
  const donorEmail = coalesceString(stored.donorEmail);
  const linkedDonor = stored.donor ?? null;
  const preflight =
    preflightOverride ??
    classifyBatchPreflight({
      amount:
        typeof stored.amount === 'string' ? null : stored.amount,
      donor: stored.donor,
      donorFirstName: stored.donorFirstName,
      donorLastName: stored.donorLastName,
      isAnonymousDonor: stored.isAnonymousDonor,
      donorResolutionState: stored.donorResolutionState,
      giftDate: stored.giftDate,
      paymentType: stored.paymentType,
      processingStatus: stored.processingStatus,
      provider: stored.provider,
      providerAgreementId: stored.providerAgreementId,
      providerIntervalCount: stored.providerIntervalCount,
      providerIntervalUnit: stored.providerIntervalUnit,
      appealSourceExternalId: stored.appealSourceExternalId,
      sourceAppealName: stored.sourceAppealName,
      sourceFundName: stored.sourceFundName,
      appeal: stored.appeal,
      appealSource: stored.appealSource,
      fund: stored.fund,
      recurringAgreement: stored.recurringAgreement,
    });
  const giftReadyStatus =
    preflight.category === 'READY'
      ? normalizeGiftReadyStatus(stored.giftReadyStatus)
      : 'NEEDS_REVIEW';

  return {
    id: stored.id,
    name: coalesceString(
      stored.name,
      buildEvidenceName(donorFirstName, donorLastName, donorEmail),
    ),
    intakeSource: coalesceString(stored.intakeSource, 'Unknown source'),
    amountDisplay: formatAmountDisplay(stored.amount),
    amountCurrencyCode:
      typeof stored.amount === 'object' && stored.amount
        ? coalesceString(stored.amount.currencyCode).toUpperCase()
        : '',
    hasReportingAmount:
      typeof stored.reportingAmount?.amountMicros === 'number' &&
      coalesceString(stored.reportingAmount.currencyCode) !== '',
    giftDate: coalesceString(stored.giftDate),
    donationType: coalesceString(stored.donationType),
    paymentType: coalesceString(stored.paymentType),
    donorFirstName,
    donorLastName,
    donorEmail,
    donorPhone: coalesceString(stored.donorPhone),
    isAnonymousDonor: stored.isAnonymousDonor === true,
    donorMailingAddressDisplay: buildAddressDisplay(
      stored.donorMailingAddress,
    ),
    externalId: coalesceString(stored.externalId),
    sourceFingerprint: coalesceString(stored.sourceFingerprint),
    providerEventId: coalesceString(stored.providerEventId),
    provider: coalesceString(stored.provider),
    providerPaymentId: coalesceString(stored.providerPaymentId),
    paymentProviderCustomerId: coalesceString(
      stored.paymentProviderCustomerId,
    ),
    providerAgreementId: coalesceString(stored.providerAgreementId),
    providerIntervalUnit: coalesceString(stored.providerIntervalUnit),
    providerIntervalCount:
      typeof stored.providerIntervalCount === 'number'
        ? stored.providerIntervalCount
        : null,
    rawProviderEvidence: stored.rawProviderEvidence ?? null,
    appealSourceExternalId: coalesceString(stored.appealSourceExternalId),
    sourceAppealName: coalesceString(stored.sourceAppealName),
    sourceFundName: coalesceString(stored.sourceFundName),
    appealId: coalesceString(stored.appeal?.id),
    appealName: coalesceString(stored.appeal?.name),
    appealSourceId: coalesceString(stored.appealSource?.id),
    appealSourceName: coalesceString(stored.appealSource?.name),
    appealDefaultFundId: coalesceString(stored.appeal?.defaultFund?.id),
    fundId: coalesceString(stored.fund?.id),
    fundName: coalesceString(stored.fund?.name),
    softCreditPersonId: coalesceString(stored.softCreditPerson?.id),
    softCreditPersonName: buildPersonDisplayName(stored.softCreditPerson),
    softCreditCompanyId: coalesceString(stored.softCreditCompany?.id),
    softCreditCompanyName: coalesceString(stored.softCreditCompany?.name),
    softCreditType: coalesceSoftCreditType(stored.softCreditType),
    donorEvidenceName: buildEvidenceName(
      donorFirstName,
      donorLastName,
      donorEmail,
    ),
    donorResolution: mapDonorResolution(
      stored.donorResolutionState,
      linkedDonor,
    ),
    linkedDonor,
    linkedDonorName: buildPersonDisplayName(linkedDonor),
    giftReadyStatus,
    paymentState: mapPaymentState(stored.paymentState),
    processingStatus: mapProcessingStatus(stored.processingStatus),
    errorDetail: coalesceString(stored.errorDetail),
    giftAidRequested: stored.giftAidRequested ?? false,
    giftAidDeclarationCaptured: stored.giftAidDeclarationCaptured ?? false,
    giftAidDeclarationDate: coalesceString(stored.giftAidDeclarationDate),
    giftAidCoverageScope: coalesceString(stored.giftAidCoverageScope),
    giftAidDeclarationSource: coalesceString(stored.giftAidDeclarationSource),
    giftAidTextVersion: coalesceString(stored.giftAidTextVersion),
    giftBatchId: coalesceString(stored.giftBatch?.id),
    giftBatchName: coalesceString(stored.giftBatch?.name, 'No batch'),
    committedGiftId: coalesceString(stored.committedGift?.id),
    committedGiftName: coalesceString(
      stored.committedGift?.name,
      stored.committedGift?.id ? 'Committed gift linked' : 'Not processed',
    ),
    preflightCategory: preflight.category,
    preflightIssueCodes: preflight.issueCodes,
  };
};

export const deriveReviewIssues = (
  record: GiftStagingReviewRecord,
): DerivedReviewIssue[] => {
  if (
    record.processingStatus === 'PROCESSED' ||
    record.paymentState === 'AWAITING_PAYMENT' ||
    record.paymentState === 'PAYMENT_EXPIRED'
  ) {
    return [];
  }

  const issueCodes = new Set(record.preflightIssueCodes);
  const issues: DerivedReviewIssue[] = [];
  const addIssue = (
    code: DerivedReviewIssue['code'],
    label: string,
  ) => {
    if (issueCodes.has(code)) {
      issues.push({ code, label });
    }
  };

  addIssue(
    'DONOR_PRIMARY_EMAIL_CONFLICT',
    'Email already belongs to an existing donor',
  );
  addIssue('DONOR_REVIEW_REQUIRED', 'Possible donor match needs review');
  addIssue('GIFT_DATE_REQUIRED', 'Gift date is missing');
  addIssue('PAYMENT_TYPE_REQUIRED', 'Payment type is missing');

  if (
    issueCodes.has('AMOUNT_REQUIRED') ||
    issueCodes.has('AMOUNT_INVALID') ||
    issueCodes.has('CURRENCY_REQUIRED')
  ) {
    issues.push({
      code: issueCodes.has('AMOUNT_REQUIRED')
        ? 'AMOUNT_REQUIRED'
        : issueCodes.has('AMOUNT_INVALID')
          ? 'AMOUNT_INVALID'
          : 'CURRENCY_REQUIRED',
      label: 'Amount or currency is incomplete or invalid',
    });
  }

  addIssue('DONOR_EVIDENCE_REQUIRED', 'Donor evidence is incomplete');
  addIssue(
    'ANONYMOUS_DONOR_RECURRING_UNSUPPORTED',
    'Anonymous recurring gifts are not supported yet',
  );
  addIssue(
    'RECURRING_AGREEMENT_DONOR_MISMATCH',
    'Recurring agreement belongs to a different donor',
  );
  addIssue(
    'RECURRING_INTERVAL_INVALID',
    'Recurring interval evidence needs review',
  );

  if (issueCodes.has('APPEAL_SOURCE_REVIEW_REQUIRED')) {
    issues.push({
      code: 'APPEAL_SOURCE_REVIEW_REQUIRED',
      label: 'External appeal source ID is not linked',
    });
  }

  if (issueCodes.has('SOURCE_APPEAL_REVIEW_REQUIRED')) {
    issues.push({
      code: 'SOURCE_APPEAL_REVIEW_REQUIRED',
      label: 'Source appeal or campaign is not linked',
    });
  }

  if (issueCodes.has('SOURCE_FUND_REVIEW_REQUIRED')) {
    issues.push({
      code: 'SOURCE_FUND_REVIEW_REQUIRED',
      label: 'Source fund or designation is not linked',
    });
  }

  return issues;
};

export const deriveReviewState = (
  record: GiftStagingReviewRecord,
): DerivedReviewState => {
  const hasLinkedDonor = Boolean(record.linkedDonor?.id);

  if (record.processingStatus === 'PROCESSED') {
    return {
      title: 'Processed',
      tone: 'success',
      reason: 'This gift has already been processed into a gift record.',
      nextAction:
        record.committedGiftId !== ''
          ? 'Open the gift record if you need to review the completed gift.'
          : 'This gift no longer needs review here.',
      hasBlocker: false,
    };
  }

  if (record.paymentState === 'AWAITING_PAYMENT') {
    return {
      title: 'Awaiting payment',
      tone: 'neutral',
      reason:
        'This donation attempt has not finished payment confirmation yet, so it is not ready for review or processing.',
      nextAction:
        'No action is needed here while payment is still in progress. The record will either confirm later or expire automatically.',
      hasBlocker: false,
    };
  }

  if (record.paymentState === 'PAYMENT_EXPIRED') {
    return {
      title: 'Payment expired',
      tone: 'neutral',
      reason:
        'This donation attempt did not complete payment and has been marked expired.',
      nextAction:
        'No action is needed unless you are reviewing the payment attempt history for audit or support.',
      hasBlocker: false,
    };
  }

  if (record.giftReadyStatus === 'NEEDS_REVIEW') {
    if (record.preflightIssueCodes.includes('DONOR_PRIMARY_EMAIL_CONFLICT')) {
      return {
        title: 'Needs review',
        tone: 'warning',
        reason:
          'This email already belongs to an existing donor. Link that donor or change the staged email before this row can create a new donor.',
        nextAction:
          'Open donor review to resolve the existing donor match before processing.',
        hasBlocker: true,
      };
    }

    if (record.preflightIssueCodes.includes('DONOR_REVIEW_REQUIRED')) {
      if (record.errorDetail !== '') {
        return {
          title: 'Needs review',
          tone: 'warning',
          reason: record.errorDetail,
          nextAction:
            'Review the donor candidate, link the right donor, or correct the staged donor details before processing.',
          hasBlocker: true,
        };
      }

      return {
        title: 'Needs review',
        tone: 'warning',
        reason:
          'Possible donor matches were found for this gift. Review and choose the right donor before processing.',
        nextAction:
          'Link the correct donor now, or leave this row for later review.',
        hasBlocker: true,
      };
    }

    if (record.preflightIssueCodes.includes('GIFT_DATE_REQUIRED')) {
      return {
        title: 'Needs review',
        tone: 'warning',
        reason:
          'Gift date is missing. Add the date before processing this gift.',
        nextAction:
          'Open Details to update the gift date, then come back to processing when the row is complete.',
        hasBlocker: true,
      };
    }

    if (record.preflightIssueCodes.includes('PAYMENT_TYPE_REQUIRED')) {
      return {
        title: 'Needs review',
        tone: 'warning',
        reason:
          'Payment type is missing. Set how this gift was paid before processing the row.',
        nextAction:
          'Open coding to choose the payment type, then recheck the row before processing.',
        hasBlocker: true,
      };
    }

    if (
      record.preflightIssueCodes.includes('AMOUNT_REQUIRED') ||
      record.preflightIssueCodes.includes('AMOUNT_INVALID') ||
      record.preflightIssueCodes.includes('CURRENCY_REQUIRED')
    ) {
      return {
        title: 'Needs review',
        tone: 'warning',
        reason:
          'Amount details are incomplete or invalid. Fix the gift amount before processing this row.',
        nextAction:
          'Open Details to update the amount, then recheck the row before processing.',
        hasBlocker: true,
      };
    }

    if (record.preflightIssueCodes.includes('DONOR_EVIDENCE_REQUIRED')) {
      return {
        title: 'Needs review',
        tone: 'warning',
        reason:
          'Donor evidence is incomplete. Add enough donor details before this gift can be processed.',
        nextAction:
          'Capture donor details or link the right donor, then come back to processing.',
        hasBlocker: true,
      };
    }

    if (
      record.preflightIssueCodes.includes(
        'ANONYMOUS_DONOR_RECURRING_UNSUPPORTED',
      )
    ) {
      return {
        title: 'Needs review',
        tone: 'warning',
        reason:
          'Anonymous donor processing is not yet supported for recurring gifts.',
        nextAction:
          'Review the donor details or remove the anonymous donor decision before processing this recurring gift.',
        hasBlocker: true,
      };
    }

    if (
      record.preflightIssueCodes.includes('RECURRING_AGREEMENT_DONOR_MISMATCH')
    ) {
      return {
        title: 'Needs review',
        tone: 'warning',
        reason:
          'The linked recurring agreement belongs to a different donor, so this gift cannot count as its payment.',
        nextAction:
          'Link the donor who holds the agreement, or remove the agreement link, before processing.',
        hasBlocker: true,
      };
    }

    if (record.preflightIssueCodes.includes('RECURRING_INTERVAL_INVALID')) {
      return {
        title: 'Needs review',
        tone: 'warning',
        reason:
          'Recurring interval evidence is not in a supported shape for processing.',
        nextAction:
          'Review the recurring details before processing this row.',
        hasBlocker: true,
      };
    }

    if (
      record.preflightIssueCodes.includes('APPEAL_SOURCE_REVIEW_REQUIRED') ||
      record.preflightIssueCodes.includes('SOURCE_APPEAL_REVIEW_REQUIRED') ||
      record.preflightIssueCodes.includes('SOURCE_FUND_REVIEW_REQUIRED')
    ) {
      const needsAppealSource = record.preflightIssueCodes.includes(
        'APPEAL_SOURCE_REVIEW_REQUIRED',
      );
      const needsAppeal = record.preflightIssueCodes.includes(
        'SOURCE_APPEAL_REVIEW_REQUIRED',
      );
      const needsFund = record.preflightIssueCodes.includes(
        'SOURCE_FUND_REVIEW_REQUIRED',
      );
      const reason =
        needsAppealSource && needsAppeal && needsFund
          ? 'External appeal source ID, source appeal/campaign, and source fund/designation are recorded but not yet linked.'
          : needsAppealSource && needsAppeal
            ? 'External appeal source ID and source appeal/campaign are recorded but not yet linked.'
            : needsAppealSource && needsFund
              ? 'External appeal source ID and source fund/designation are recorded but not yet linked.'
              : needsAppeal && needsFund
                ? 'Source appeal/campaign and fund/designation are recorded but not yet linked.'
                : needsAppealSource
                  ? 'An external appeal source ID is recorded but no appeal source is linked yet.'
                  : needsAppeal
                    ? 'Source appeal/campaign is recorded but no appeal is linked yet.'
                    : 'Source fund/designation is recorded but no fund is linked yet.';

      return {
        title: 'Needs review',
        tone: 'warning',
        reason,
        nextAction:
          needsAppealSource
            ? 'Review the source attribution evidence and link or create the right appeal source before processing.'
            : 'Review the source coding evidence and link the right appeal and/or fund before processing.',
        hasBlocker: true,
      };
    }
  }

  if (record.isAnonymousDonor) {
    return {
      title: 'Anonymous donor',
      tone: 'neutral',
      reason:
        'This gift is explicitly marked anonymous, so it will not link or create a donor when processed.',
      nextAction:
        record.giftReadyStatus === 'READY_TO_PROCESS'
          ? 'Process it when the rest of the row is ready.'
          : 'Finish the remaining row checks before processing.',
      hasBlocker: false,
    };
  }

  if (record.preflightCategory === 'READY') {
    return {
      title:
        record.giftReadyStatus === 'READY_TO_PROCESS'
          ? 'Ready to process'
          : 'Can likely be processed',
      tone: 'success',
      reason:
        record.giftReadyStatus === 'READY_TO_PROCESS'
          ? 'This gift has passed the current readiness checks and can be processed.'
          : 'This gift looks complete, but it has not been checked for readiness yet.',
      nextAction:
        record.giftReadyStatus === 'READY_TO_PROCESS'
          ? 'Process it now, or come back to it later from the queue or batch.'
          : 'Run the readiness check if you want to confirm this row before processing.',
      hasBlocker: false,
    };
  }

  if (record.processingStatus === 'PROCESS_FAILED') {
    return {
      title: 'Processing failed',
      tone: 'danger',
      reason:
        'A previous processing attempt failed, so this gift needs attention before you try again.',
      nextAction:
        'Fix the problem, then run the readiness check again before processing.',
      hasBlocker: true,
    };
  }

  if (!hasLinkedDonor && record.donorResolution === 'UNREVIEWED') {
    return {
      title: 'Needs donor review',
      tone: 'warning',
      reason:
        'No donor has been confirmed yet. Review possible matches or confirm this as a new donor.',
      nextAction:
        'Find possible matches and choose the right donor, or leave this for later review.',
      hasBlocker: false,
    };
  }

  if (!hasLinkedDonor && record.donorResolution === 'NEW_DONOR') {
    return {
      title: 'New donor on processing',
      tone: 'neutral',
      reason:
        'No existing donor was chosen. If this row is otherwise ready, processing will create a new donor.',
      nextAction:
        'Run the readiness check when you are satisfied, or come back later if more donor review is needed.',
      hasBlocker: false,
    };
  }

  return {
    title: 'Active review',
    tone: 'neutral',
    reason:
      'The donor has been set, but this gift still needs a readiness check before processing.',
    nextAction:
      'Make any final changes, then run the readiness check when you are satisfied.',
    hasBlocker: false,
  };
};
