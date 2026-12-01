import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RoutePayload } from 'twenty-sdk/define';
import type { ManualGiftEntryRequest } from 'src/manual-gift-entry/manual-gift-entry.types';

const api = vi.hoisted(() => ({ query: vi.fn(), mutation: vi.fn() }));

vi.mock('src/core-api/rate-limit-retry', () => ({
  createCoreApiClient: () => ({ query: api.query, mutation: api.mutation }),
}));
vi.mock('src/donor-rollups/donor-rollups', () => ({ recomputeDonorRollups: vi.fn() }));
vi.mock('src/company-rollups/company-rollups', () => ({ recomputeCompanyRollups: vi.fn() }));
vi.mock('src/appeal-rollups/appeal-rollups', () => ({ recomputeAppealRollups: vi.fn() }));
vi.mock('src/appeal-source-rollups/appeal-source-rollups', () => ({
  recomputeAppealSourceRollups: vi.fn(),
}));

import { createManualGiftHandler } from 'src/logic-functions/create-manual-gift';

const request = (
  body: Partial<ManualGiftEntryRequest>,
): RoutePayload<ManualGiftEntryRequest> => ({
  userWorkspaceId: null,
  headers: {},
  queryStringParameters: {},
  pathParameters: {},
  body: {
    donorType: 'INDIVIDUAL',
    donorFirstName: 'Ada',
    donorLastName: 'Lovelace',
    amountValue: '25',
    currencyCode: 'GBP',
    giftDate: '2026-11-20',
    paymentType: 'CARD',
    ...body,
  } as ManualGiftEntryRequest,
  isBase64Encoded: false,
  requestContext: {
    http: { method: 'POST', path: '/s/manual-gift-entry/create-gift' },
  },
});

// Answers the read-only lookups the route makes before writing.
const lookups = (records: {
  agreementHolderId?: string;
  opportunityCompanyId?: string;
  appealFound?: boolean;
}) =>
  api.query.mockImplementation(async (query: Record<string, unknown>) => {
    if ('recurringAgreement' in query) {
      return {
        recurringAgreement: {
          id: 'agreement_1',
          person: { id: records.agreementHolderId ?? 'person_1' },
          cadence: 'MONTHLY',
          intervalCount: 1,
          nextExpectedAt: '2026-11-20',
        },
      };
    }
    if ('opportunity' in query) {
      return {
        opportunity: {
          id: 'opportunity_1',
          company: { id: records.opportunityCompanyId ?? 'company_1' },
        },
      };
    }
    if ('appeal' in query) {
      return { appeal: records.appealFound === false ? null : { id: 'appeal_1' } };
    }
    return {};
  });

const writes = () => api.mutation.mock.calls.map(([mutation]) => Object.keys(mutation)[0]);

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('REPORTING_CURRENCY', 'GBP');
  api.mutation.mockImplementation(async (mutation: Record<string, unknown>) => {
    const [name] = Object.keys(mutation);
    return { [name as string]: { id: `${name}_id` } };
  });
});

describe('manual gift write order', () => {
  it('refuses another donor’s recurring agreement before writing anything', async () => {
    lookups({ agreementHolderId: 'person_2' });

    await expect(
      createManualGiftHandler(
        request({
          donorChoice: 'USE_EXISTING',
          selectedDonorId: 'person_1',
          selectedRecurringAgreementId: 'agreement_1',
        }),
      ),
    ).rejects.toThrow('belongs to a different donor');
    expect(writes()).toEqual([]);
  });

  it('refuses an existing agreement for a new donor before creating the person', async () => {
    lookups({ agreementHolderId: 'person_2' });

    await expect(
      createManualGiftHandler(
        request({
          donorChoice: 'CREATE_NEW',
          donorFirstName: 'Grace',
          donorLastName: 'Hopper',
          selectedRecurringAgreementId: 'agreement_1',
        }),
      ),
    ).rejects.toThrow('belongs to a different donor');
    expect(writes()).toEqual([]);
  });

  it('refuses an opportunity for a new company before creating the company', async () => {
    lookups({});

    await expect(
      createManualGiftHandler(
        request({
          donorType: 'COMPANY',
          companyChoice: 'CREATE_NEW',
          companyName: 'New Trust',
          selectedOpportunityId: 'opportunity_1',
        }),
      ),
    ).rejects.toThrow('does not belong to the selected company');
    expect(writes()).toEqual([]);
  });

  it('refuses a missing appeal before creating the person', async () => {
    lookups({ appealFound: false });

    await expect(
      createManualGiftHandler(
        request({
          donorChoice: 'CREATE_NEW',
          donorFirstName: 'Grace',
          donorLastName: 'Hopper',
          selectedAppealId: 'appeal_missing',
        }),
      ),
    ).rejects.toThrow('Selected appeal was not found');
    expect(writes()).toEqual([]);
  });

  it('refuses incomplete gift details before creating the person', async () => {
    lookups({});

    await expect(
      createManualGiftHandler(
        request({ donorChoice: 'CREATE_NEW', donorLastName: '' }),
      ),
    ).rejects.toThrow('Donor first name and last name are required');
    expect(writes()).toEqual([]);
  });

  it('records a gift against the donor’s own agreement and advances it', async () => {
    lookups({ agreementHolderId: 'person_1' });

    const response = await createManualGiftHandler(
      request({
        donorChoice: 'USE_EXISTING',
        selectedDonorId: 'person_1',
        selectedRecurringAgreementId: 'agreement_1',
      }),
    );

    expect(response).toMatchObject({
      giftId: 'createGift_id',
      donorId: 'person_1',
      recurringAgreementId: 'agreement_1',
    });
    expect(writes()).toEqual(['createGift', 'updateRecurringAgreement']);
  });
});
