import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CoreApiClient } from 'twenty-client-sdk/core';
import type { RoutePayload } from 'twenty-sdk/define';
import type { UpdateBatchGiftCodingRequest } from 'src/batch-processing/batch-processing.types';
import { buildProcessingRow as row } from './processing-row-fixture';

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  mutation: vi.fn(),
  post: vi.fn(),
  persist: vi.fn(),
  effects: vi.fn(),
}));

vi.mock('src/core-api/rate-limit-retry', async (original) => ({
  ...(await original<typeof import('src/core-api/rate-limit-retry')>()),
  createCoreApiClient: () => ({ query: mocks.query, mutation: mocks.mutation }),
}));
vi.mock('src/app-api/twenty-rest-client', () => ({ postTwentyRest: mocks.post }));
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
vi.mock('src/donor-rollups/donor-rollups', () => ({ recomputeDonorRollups: vi.fn() }));

import { processGiftStagingRows } from 'src/gift-staging-review/gift-ready-check.service';
import { updateBatchGiftCodingHandler } from 'src/logic-functions/update-batch-gift-coding';
import {
  createStripeRecurringGiftForConfidentMatch,
  type StripeRecurringCheckoutSessionCompletedEvent,
} from 'src/stripe/stripe-recurring-fulfillment';

// Sarah fundraises through her marathon page; the Regular giving appeal has a
// monthly form source and defaults to Unrestricted.
const sources = [
  { id: 'sarahs_page', appeal: { id: 'marathon' }, fundraiserPerson: { id: 'sarah' } },
  { id: 'spring_mailing', appeal: { id: 'spring' }, fundraiserPerson: null },
  { id: 'monthly_form', appeal: { id: 'regular' }, fundraiserPerson: null },
];
const appeals = [
  { id: 'marathon', defaultFund: { id: 'childrens_ward' } },
  { id: 'spring', defaultFund: { id: 'general' } },
  { id: 'regular', defaultFund: { id: 'unrestricted' } },
];
const regularAgreement = {
  id: 'agreement_1',
  person: { id: 'person_1', name: { firstName: 'Ada', lastName: 'Lovelace' } },
  appeal: { id: 'regular' },
  appealSource: { id: 'monthly_form' },
  fund: null,
  cadence: 'MONTHLY',
  intervalCount: 1,
  nextExpectedAt: '2026-11-01',
};
const edges = <TNode>(nodes: TNode[]) => ({ edges: nodes.map((node) => ({ node })) });

const answer = (extra: Record<string, unknown> = {}) =>
  mocks.query.mockImplementation(async (query: Record<string, unknown>) => ({
    ...('appealSources' in query ? { appealSources: edges(sources) } : {}),
    ...('appeals' in query ? { appeals: edges(appeals) } : {}),
    ...('appealSource' in query ? { appealSource: sources[1] } : {}),
    ...('recurringAgreements' in query
      ? { recurringAgreements: edges([regularAgreement]) }
      : {}),
    ...('recurringAgreement' in query ? { recurringAgreement: regularAgreement } : {}),
    ...('gifts' in query ? { gifts: edges([]) } : {}),
    ...extra,
  }));

const createdGifts = () =>
  mocks.post.mock.calls
    .filter(([request]) => String(request?.path).startsWith('/rest/batch/gifts'))
    .flatMap(([request]) => request.body);

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('REPORTING_CURRENCY', 'GBP');
  mocks.post.mockResolvedValue({ data: { createGifts: [{ id: 'gift_1' }] } });
  mocks.mutation.mockImplementation(async (mutation: Record<string, { __args?: { data?: { id?: string } } }>) => {
    const [name] = Object.keys(mutation);
    return { [name as string]: { id: mutation[name as string]?.__args?.data?.id ?? 'record_1' } };
  });
});

describe('batch processing coding', () => {
  it('derives fundraiser credit for a source matched by external ID', async () => {
    answer();

    await processGiftStagingRows({ query: mocks.query } as unknown as CoreApiClient, [
      row('matched', { appealSource: { id: 'sarahs_page' }, appealSourceExternalId: 'jg-123' }),
    ]);

    expect(createdGifts()).toMatchObject([
      {
        appealId: 'marathon',
        appealSourceId: 'sarahs_page',
        fundId: 'childrens_ward',
        softCreditPersonId: 'sarah',
        softCreditType: 'FUNDRAISER',
      },
    ]);
  });

  it('keeps an imported soft credit instead of deriving one', async () => {
    answer();

    await processGiftStagingRows({ query: mocks.query } as unknown as CoreApiClient, [
      row('credited', {
        appealSource: { id: 'sarahs_page' },
        softCreditPerson: { id: 'john' },
        softCreditType: 'INTRODUCER',
      }),
    ]);

    expect(createdGifts()).toMatchObject([
      { softCreditPersonId: 'john', softCreditType: 'INTRODUCER' },
    ]);
  });
});

describe('batch coding defaults', () => {
  const applyDefaults = (body: UpdateBatchGiftCodingRequest) =>
    updateBatchGiftCodingHandler({
      body,
    } as RoutePayload<UpdateBatchGiftCodingRequest>);

  it('fills blanks coherently and waits for unresolved source evidence', async () => {
    answer({
      giftBatch: { id: 'batch_1' },
      giftStagings: {
        ...edges([
          { id: 'blank', processingStatus: 'NOT_PROCESSED', appeal: null, appealSource: null, fund: null },
          {
            id: 'own_appeal',
            processingStatus: 'NOT_PROCESSED',
            appeal: { id: 'marathon' },
            appealSource: null,
            fund: null,
          },
          {
            id: 'pending_evidence',
            processingStatus: 'NOT_PROCESSED',
            appeal: null,
            appealSource: null,
            fund: null,
            appealSourceExternalId: 'jg-unknown',
          },
        ]),
        pageInfo: { hasNextPage: false },
      },
    });

    await applyDefaults({ giftBatchId: 'batch_1', defaultAppealSourceId: 'spring_mailing' });

    expect(mocks.persist.mock.calls.flatMap(([records]) => records)).toEqual([
      { id: 'blank', appealId: 'spring', appealSourceId: 'spring_mailing', fundId: 'general' },
      { id: 'own_appeal', fundId: 'childrens_ward' },
    ]);
  });
});

describe('Stripe renewals', () => {
  it('take the agreement’s coding', async () => {
    answer();

    await createStripeRecurringGiftForConfidentMatch(
      { query: mocks.query, mutation: mocks.mutation } as unknown as CoreApiClient,
      {
        id: 'evt_1',
        type: 'checkout.session.completed',
        created: 1_764_000_000,
        data: {
          object: {
            id: 'cs_1',
            subscription: 'sub_1',
            amount_total: 1500,
            currency: 'gbp',
          },
        },
      } as StripeRecurringCheckoutSessionCompletedEvent,
    );

    const giftData = mocks.mutation.mock.calls
      .map(([mutation]) => mutation.createGift?.__args?.data)
      .find(Boolean);
    expect(giftData).toMatchObject({
      appeal: { connect: { where: { id: 'regular' } } },
      appealSource: { connect: { where: { id: 'monthly_form' } } },
      fund: { connect: { where: { id: 'unrestricted' } } },
    });
  });
});
