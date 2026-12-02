import { givingGifts } from 'src/gift-lifecycle/giving-totals';
import { sumReportingValues } from 'src/reporting-currency/reporting-currency';
import type { RollupDefinition } from 'src/rollups/rollup-engine';
import {
  type GiftRollupRelation,
  type RollupGift,
} from 'src/rollups/rollup-gifts';
import { normalizeString } from 'src/utils/normalize-string';

// Appeal and Appeal source carry the same giving rollups; only the gift
// relation and the object differ.

export type AppealRollupFields = {
  raisedAmount?: { amountMicros: number; currencyCode: string };
  giftCount: number;
  // Distinct contributors: people and companies are counted separately.
  donorCount: number;
  lastGiftAt: string | null;
};

export const computeAppealRollupFields = (
  gifts: RollupGift[],
  reportingCurrencyCode: string | null,
): AppealRollupFields => {
  const counted = givingGifts(gifts);
  const contributors = new Set<string>();
  let lastGiftAt = '';

  for (const gift of counted) {
    const donorId = normalizeString(gift.donorId);
    const companyId = normalizeString(gift.companyId);
    const giftDate = normalizeString(gift.giftDate);

    if (donorId !== '') {
      contributors.add(`person:${donorId}`);
    }

    if (companyId !== '') {
      contributors.add(`company:${companyId}`);
    }

    if (giftDate.localeCompare(lastGiftAt) > 0) {
      lastGiftAt = giftDate;
    }
  }

  return {
    ...(reportingCurrencyCode
      ? { raisedAmount: sumReportingValues(counted, reportingCurrencyCode).total }
      : {}),
    giftCount: counted.length,
    donorCount: contributors.size,
    lastGiftAt: lastGiftAt || null,
  };
};

const createAppealRollupDefinition = (
  name: string,
  relation: GiftRollupRelation,
  objectPlural: string,
): RollupDefinition<AppealRollupFields> => ({
  name,
  relation,
  objectPlural,
  fields: {
    raisedAmount: 'amount',
    giftCount: 'count',
    donorCount: 'count',
    lastGiftAt: 'value',
  },
  existingRollupsFilter: {
    or: [
      { giftCount: { gt: 0 } },
      { donorCount: { gt: 0 } },
      { lastGiftAt: { is: 'NOT_NULL' } },
    ],
  },
  compute: (gifts, { reportingCurrencyCode }) =>
    computeAppealRollupFields(gifts, reportingCurrencyCode),
});

export const appealRollupDefinition = createAppealRollupDefinition(
  'appeal',
  'appealId',
  'appeals',
);

export const appealSourceRollupDefinition = createAppealRollupDefinition(
  'appeal source',
  'appealSourceId',
  'appealSources',
);
