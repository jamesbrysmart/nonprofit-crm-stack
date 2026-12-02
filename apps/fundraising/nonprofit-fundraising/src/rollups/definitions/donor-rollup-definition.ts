import { givingGifts } from 'src/gift-lifecycle/giving-totals';
import {
  findLargestByReportingValue,
  normalizeCurrencyCode,
  sumReportingValues,
  type Money,
} from 'src/reporting-currency/reporting-currency';
import type { RollupDefinition } from 'src/rollups/rollup-engine';
import type { RollupGift } from 'src/rollups/rollup-gifts';
import { normalizeString } from 'src/utils/normalize-string';

export type DonorRollupFields = {
  lifetimeGiftAmount?: Money;
  giftCount: number;
  firstGiftDate: string | null;
  lastGiftDate: string | null;
  lastGiftAmount: Money;
  largestGiftAmount?: Money;
};

const byGiftDate = (left: RollupGift, right: RollupGift) =>
  normalizeString(left.giftDate).localeCompare(normalizeString(right.giftDate));

// The last gift is a fact about one gift, so it keeps its own currency; the
// lifetime total and largest gift only use reporting-currency values.
export const computeDonorRollupFields = (
  gifts: RollupGift[],
  reportingCurrencyCode: string | null,
): DonorRollupFields => {
  const counted = givingGifts(gifts);
  const firstGift = [...counted].sort(byGiftDate)[0];
  const lastGift = [...counted].sort((left, right) => byGiftDate(right, left))[0];
  const lastGiftCurrencyCode = normalizeCurrencyCode(lastGift?.amount?.currencyCode);

  return {
    ...(reportingCurrencyCode
      ? {
          lifetimeGiftAmount: sumReportingValues(counted, reportingCurrencyCode).total,
          largestGiftAmount: findLargestByReportingValue(counted, reportingCurrencyCode),
        }
      : {}),
    giftCount: counted.length,
    firstGiftDate: normalizeString(firstGift?.giftDate) || null,
    lastGiftDate: normalizeString(lastGift?.giftDate) || null,
    lastGiftAmount:
      lastGift && lastGiftCurrencyCode !== ''
        ? {
            amountMicros: Math.round(lastGift.amount?.amountMicros ?? 0),
            currencyCode: lastGiftCurrencyCode,
          }
        : null,
  };
};

export const donorRollupDefinition: RollupDefinition<DonorRollupFields> = {
  name: 'donor',
  relation: 'donorId',
  objectPlural: 'people',
  fields: {
    lifetimeGiftAmount: 'amount',
    giftCount: 'count',
    firstGiftDate: 'value',
    lastGiftDate: 'value',
    lastGiftAmount: 'amount',
    largestGiftAmount: 'amount',
  },
  existingRollupsFilter: {
    or: [
      { giftCount: { gt: 0 } },
      { firstGiftDate: { is: 'NOT_NULL' } },
      { lastGiftDate: { is: 'NOT_NULL' } },
      { lastGiftAmount: { amountMicros: { is: 'NOT_NULL' } } },
      { largestGiftAmount: { amountMicros: { is: 'NOT_NULL' } } },
    ],
  },
  compute: (gifts, { reportingCurrencyCode }) =>
    computeDonorRollupFields(gifts, reportingCurrencyCode),
};
