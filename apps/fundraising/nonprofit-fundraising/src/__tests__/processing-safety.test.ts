import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { buildProcessingRow as row } from './processing-row-fixture';

const mocks = vi.hoisted(() => ({
  post: vi.fn(),
  query: vi.fn(),
  mutation: vi.fn(),
  persist: vi.fn(),
  effects: vi.fn(),
}));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: vi.fn(function () {
    return { query: mocks.query, mutation: mocks.mutation };
  }),
}));
vi.mock('src/app-api/twenty-rest-client', () => ({
  postTwentyRest: mocks.post,
}));
vi.mock('src/gift-staging/gift-staging-bulk-writeback', () => ({
  persistGiftStagingBatchUpserts: mocks.persist,
}));
vi.mock(
  'src/batch-processing/batch-processing.executor.effects',
  async (original) => ({
    ...(await original<
      typeof import('src/batch-processing/batch-processing.executor.effects')
    >()),
    runBatchProcessingSideEffects: mocks.effects,
  }),
);

import {
  GIFT_STAGING_PROCESSING_ROW_SELECTION,
  loadBatchProcessingContext,
  loadGiftStagingRowsForProcessing,
} from 'src/batch-processing/batch-loaders';
import { classifyBatchPreflight } from 'src/batch-processing/batch-processing.preflight';
import {
  checkGiftStagingRowsReadiness,
  processGiftStagingRows,
} from 'src/gift-staging-review/gift-ready-check.service';
import { buildStagedGiftMatches } from 'src/logic-functions/check-manual-gift-duplicates';
import { isRecurringAgreementForDonor } from 'src/recurring/recurring.model';

const persistedRecords = () =>
  mocks.persist.mock.calls.flatMap(([records]) => records);

beforeEach(() => {
  vi.resetAllMocks();
  mocks.query.mockResolvedValue({});
  mocks.post.mockResolvedValue({ data: { createGifts: [{ id: 'gift_1' }] } });
  mocks.persist.mockResolvedValue(undefined);
  mocks.effects.mockResolvedValue(undefined);
});

describe('processing row selection', () => {
  it('loads batch and selected rows through one complete selection', async () => {
    const client = new CoreApiClient();

    await loadBatchProcessingContext(client, 'batch_1');
    await loadGiftStagingRowsForProcessing(client, ['staging_1']);

    const [[batchQuery], [selectedQuery]] = mocks.query.mock.calls;
    expect(batchQuery.giftStagings.edges.node).toBe(
      GIFT_STAGING_PROCESSING_ROW_SELECTION,
    );
    expect(selectedQuery.giftStagings.edges.node).toBe(
      GIFT_STAGING_PROCESSING_ROW_SELECTION,
    );
    // Fields the payment gate and gift payload read, previously missing from
    // the single and selected-row loader.
    expect(GIFT_STAGING_PROCESSING_ROW_SELECTION).toMatchObject({
      paymentState: true,
      isAnonymousDonor: true,
      reportingAmount: { amountMicros: true, currencyCode: true },
      coveredFeeAmount: { amountMicros: true, currencyCode: true },
      processingFeeAmount: { amountMicros: true, currencyCode: true },
      netReceivedAmount: { amountMicros: true, currencyCode: true },
      recurringAgreement: { id: true, person: { id: true } },
    });
  });
});

describe('payment gate', () => {
  it('does not commit a failed payment carrying a stale ready flag', async () => {
    const result = await processGiftStagingRows(new CoreApiClient(), [
      row('failed_payment', {
        paymentState: 'PAYMENT_FAILED',
        giftReadyStatus: 'READY_TO_PROCESS',
      }),
    ]);

    expect(result).toMatchObject({ processedItems: 0, notReadyItems: 1 });
    expect(mocks.post).not.toHaveBeenCalled();
    expect(persistedRecords()).toMatchObject([
      {
        id: 'failed_payment',
        processingStatus: 'NOT_PROCESSED',
        giftReadyStatus: 'NEEDS_REVIEW',
      },
    ]);
  });
});

describe('readiness check', () => {
  it('keeps a failed row’s recovery details and clears stale notes elsewhere', async () => {
    await checkGiftStagingRowsReadiness(new CoreApiClient(), [
      row('failed', {
        processingStatus: 'PROCESS_FAILED',
        giftReadyStatus: 'READY_TO_PROCESS',
        errorDetail: 'Reconcile gift_9 before retrying',
      }),
      row('retryable', {
        errorDetail: 'Twenty was busy, so no gift was created for this row.',
      }),
    ]);

    expect(persistedRecords()).toEqual([
      {
        id: 'failed',
        giftReadyStatus: null,
        errorDetail: 'Reconcile gift_9 before retrying',
      },
      {
        id: 'retryable',
        giftReadyStatus: 'READY_TO_PROCESS',
        errorDetail: null,
      },
    ]);
  });
});

describe('recurring agreement holder', () => {
  it.each([
    { agreementDonorId: 'person_1', giftDonorId: 'person_1', expected: true },
    { agreementDonorId: 'person_2', giftDonorId: 'person_1', expected: false },
    { agreementDonorId: 'person_2', giftDonorId: null, expected: false },
    { agreementDonorId: null, giftDonorId: 'person_1', expected: true },
  ])(
    'agreement held by $agreementDonorId, gift from $giftDonorId: $expected',
    ({ agreementDonorId, giftDonorId, expected }) => {
      expect(
        isRecurringAgreementForDonor({ agreementDonorId, giftDonorId }),
      ).toBe(expected);
    },
  );

  it('sends a staged gift linked to another donor’s agreement for review', () => {
    const otherDonorsAgreement = {
      recurringAgreement: { id: 'agreement_1', person: { id: 'person_2' } },
    };

    expect(
      classifyBatchPreflight(row('linked', otherDonorsAgreement)),
    ).toMatchObject({
      category: 'NEEDS_REVIEW',
      issueCodes: ['RECURRING_AGREEMENT_DONOR_MISMATCH'],
    });
    expect(
      classifyBatchPreflight(row('new_donor', { ...otherDonorsAgreement, donor: null }))
        .issueCodes,
    ).toContain('RECURRING_AGREEMENT_DONOR_MISMATCH');
    expect(
      classifyBatchPreflight(
        row('own', {
          recurringAgreement: { id: 'agreement_1', person: { id: 'person_1' } },
        }),
      ),
    ).toMatchObject({ category: 'READY', issueCodes: [] });
    expect(
      classifyBatchPreflight(
        row('anonymous', { ...otherDonorsAgreement, isAnonymousDonor: true }),
      ).issueCodes,
    ).toEqual(['ANONYMOUS_DONOR_RECURRING_UNSUPPORTED']);
  });
});

describe('manual duplicate warning', () => {
  it('shows a committed contribution once, without its processed staging row', () => {
    const amount = { amountMicros: 25_000_000, currencyCode: 'GBP' };

    const matches = buildStagedGiftMatches(
      [
        { id: 'processed', processingStatus: 'PROCESSED', amount },
        { id: 'unresolved', processingStatus: 'NOT_PROCESSED', amount },
      ],
      25_000_000,
      'GBP',
    );

    expect(matches.map((match) => match.id)).toEqual(['unresolved']);
  });
});
