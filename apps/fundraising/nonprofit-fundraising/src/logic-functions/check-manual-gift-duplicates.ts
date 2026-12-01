import { defineLogicFunction, type RoutePayload } from 'twenty-sdk/define';
import { extractConnectionNodes } from 'src/core-api/core-api-results';
import type {
  ManualGiftDuplicateCheckRequest,
  ManualGiftDuplicateCheckResponse,
  ManualGiftDuplicateMatch,
} from 'src/manual-gift-entry/manual-gift-entry.types';
import {
  getManualGiftDonorType,
  normalizeCurrencyCode,
  normalizeGiftDate,
  parseManualGiftAmountMicros,
} from 'src/manual-gift-entry/manual-gift-normalization';
import { normalizeString } from 'src/utils/normalize-string';
import { createCoreApiClient } from 'src/core-api/rate-limit-retry';

const buildCommittedGiftMatches = (
  gifts:
    | Array<{
        id: string;
        name?: string | null;
        giftDate?: string | null;
        amount?: {
          amountMicros?: number | null;
          currencyCode?: string | null;
        } | null;
      }>
    | undefined,
  targetAmountMicros: number,
  targetCurrencyCode: string,
): ManualGiftDuplicateMatch[] =>
  (gifts ?? [])
    .filter(
      (gift) =>
        gift.amount?.amountMicros === targetAmountMicros &&
        normalizeCurrencyCode(gift.amount?.currencyCode ?? undefined) ===
          targetCurrencyCode,
    )
    .map((gift) => ({
      kind: 'COMMITTED_GIFT',
      id: gift.id,
      name: normalizeString(gift.name ?? undefined) || 'Committed gift',
      giftDate: normalizeGiftDate(gift.giftDate ?? undefined),
      amountMicros: gift.amount?.amountMicros ?? targetAmountMicros,
      currencyCode:
        normalizeCurrencyCode(gift.amount?.currencyCode ?? undefined) ||
        targetCurrencyCode,
      status: 'PROCESSED',
    }));

// A processed row already appears as its committed gift, so only unresolved
// staged rows are shown alongside committed gifts.
export const buildStagedGiftMatches = (
  rows:
    | Array<{
        id: string;
        name?: string | null;
        giftDate?: string | null;
        amount?: {
          amountMicros?: number | null;
          currencyCode?: string | null;
        } | null;
        processingStatus?: string | null;
        giftBatch?: {
          name?: string | null;
        } | null;
      }>
    | undefined,
  targetAmountMicros: number,
  targetCurrencyCode: string,
): ManualGiftDuplicateMatch[] =>
  (rows ?? [])
    .filter(
      (row) =>
        row.processingStatus !== 'PROCESSED' &&
        row.amount?.amountMicros === targetAmountMicros &&
        normalizeCurrencyCode(row.amount?.currencyCode ?? undefined) ===
          targetCurrencyCode,
    )
    .map((row) => ({
      kind: 'STAGED_GIFT',
      id: row.id,
      name: normalizeString(row.name ?? undefined) || 'Staged gift',
      giftDate: normalizeGiftDate(row.giftDate ?? undefined),
      amountMicros: row.amount?.amountMicros ?? targetAmountMicros,
      currencyCode:
        normalizeCurrencyCode(row.amount?.currencyCode ?? undefined) ||
        targetCurrencyCode,
      status: row.processingStatus ?? null,
      giftBatchName: row.giftBatch?.name ?? null,
    }));

const handler = async (
  event: RoutePayload<ManualGiftDuplicateCheckRequest>,
): Promise<ManualGiftDuplicateCheckResponse> => {
  const donorType = getManualGiftDonorType(event.body?.donorType);
  const selectedDonorId = normalizeString(event.body?.selectedDonorId);
  const selectedCompanyId = normalizeString(event.body?.selectedCompanyId);
  const giftDate = normalizeGiftDate(event.body?.giftDate);
  const currencyCode = normalizeCurrencyCode(event.body?.currencyCode);
  const amountMicros = parseManualGiftAmountMicros(event.body?.amountValue);

  if (
    giftDate === '' ||
    currencyCode === '' ||
    amountMicros === null ||
    (donorType === 'INDIVIDUAL' && selectedDonorId === '') ||
    (donorType === 'COMPANY' && selectedCompanyId === '')
  ) {
    return { matches: [] };
  }

  const client = createCoreApiClient();

  if (donorType === 'COMPANY') {
    const result = await client.query({
      gifts: {
        __args: {
          first: 20,
          filter: {
            and: [
              {
                companyId: {
                  eq: selectedCompanyId,
                },
              },
              {
                giftDate: {
                  eq: giftDate,
                },
              },
            ],
          },
        },
        edges: {
          node: {
            id: true,
            name: true,
            giftDate: true,
            amount: {
              amountMicros: true,
              currencyCode: true,
            },
          },
        },
      },
    });

    const matches = buildCommittedGiftMatches(
      extractConnectionNodes(result, 'gifts'),
      amountMicros,
      currencyCode,
    );

    return { matches };
  }

  const result = await client.query({
    gifts: {
      __args: {
        first: 20,
        filter: {
          and: [
            {
              donorId: {
                eq: selectedDonorId,
              },
            },
            {
              giftDate: {
                eq: giftDate,
              },
            },
          ],
        },
      },
      edges: {
        node: {
          id: true,
          name: true,
          giftDate: true,
          amount: {
            amountMicros: true,
            currencyCode: true,
          },
        },
      },
    },
    giftStagings: {
      __args: {
        first: 20,
        filter: {
          and: [
            {
              donorId: {
                eq: selectedDonorId,
              },
            },
            {
              giftDate: {
                eq: giftDate,
              },
            },
          ],
        },
      },
      edges: {
        node: {
          id: true,
          name: true,
          giftDate: true,
          amount: {
            amountMicros: true,
            currencyCode: true,
          },
          processingStatus: true,
          giftBatch: {
            name: true,
          },
        },
      },
    },
  });

  const matches = [
    ...buildCommittedGiftMatches(
      extractConnectionNodes(result, 'gifts'),
      amountMicros,
      currencyCode,
    ),
    ...buildStagedGiftMatches(
      extractConnectionNodes(result, 'giftStagings'),
      amountMicros,
      currencyCode,
    ),
  ];

  return { matches };
};

export default defineLogicFunction({
  universalIdentifier: 'd3e213f2-35cb-4f12-a626-a6d6fa55820e',
  name: 'check-manual-gift-duplicates',
  description:
    'Checks for likely duplicate staged or committed gifts during manual gift entry.',
  timeoutSeconds: 10,
  handler,
  httpRouteTriggerSettings: {
    path: '/manual-gift-entry/check-duplicates',
    httpMethod: 'POST',
    isAuthRequired: true,
  },
});
