import { describe, expect, it } from 'vitest';
import {
  countsTowardGivingTotals,
  givingGifts,
  netOfRefund,
  scaleMicros,
} from 'src/gift-lifecycle/giving-totals';

const money = (amountMicros: number, currencyCode: string) => ({
  amountMicros,
  currencyCode,
});

describe('scaleMicros', () => {
  it.each([
    [10_000_001, 2, 3, 6_666_667],
    [5, 1, 2, 3],
    [-5, 1, 2, -3],
    [7, 1, 3, 2],
    [34_000_000, 30_000_000, 40_000_000, 25_500_000],
  ])('%i × %i ÷ %i = %i, rounded half away from zero', (value, numerator, denominator, expected) => {
    expect(scaleMicros(value, numerator, denominator)).toBe(expected);
  });

  it('stays exact beyond the range of floating-point products', () => {
    // £9,999,999.999999 × (999,999.999999 ÷ 1,000,000): the product exceeds 2^53.
    expect(scaleMicros(9_999_999_999_999, 999_999_999_999, 1_000_000_000_000)).toBe(
      9_999_999_999_989,
    );
  });
});

describe('countsTowardGivingTotals', () => {
  it.each([
    ['a donation', { giftType: 'DONATION', amount: money(10, 'GBP') }, true],
    ['a gift in kind', { giftType: 'GIFT_IN_KIND', amount: money(10, 'GBP') }, false],
    [
      'a partially refunded gift',
      { amount: money(10, 'GBP'), refundedAmount: money(4, 'GBP') },
      true,
    ],
    [
      'a fully refunded gift',
      { amount: money(10, 'GBP'), refundedAmount: money(10, 'GBP') },
      false,
    ],
  ])('%s: %s', (_label, gift, expected) => {
    expect(countsTowardGivingTotals(gift)).toBe(expected);
  });
});

describe('netOfRefund', () => {
  it('reduces the own amount exactly and the reporting value in proportion', () => {
    expect(
      netOfRefund({
        amount: money(40_000_000, 'EUR'),
        reportingAmount: money(34_000_000, 'GBP'),
        refundedAmount: money(10_000_000, 'EUR'),
      }),
    ).toMatchObject({
      amount: money(30_000_000, 'EUR'),
      reportingAmount: money(25_500_000, 'GBP'),
    });
  });

  it('rounds the proportional reporting value to whole micros', () => {
    expect(
      netOfRefund({
        amount: money(3_000_000, 'USD'),
        reportingAmount: money(2_000_001, 'GBP'),
        refundedAmount: money(1_000_000, 'USD'),
      }).reportingAmount,
    ).toEqual(money(1_333_334, 'GBP'));
  });

  it('leaves gifts without a refund, or without an amount, unchanged', () => {
    const gift = { amount: money(10, 'GBP'), reportingAmount: null };

    expect(netOfRefund(gift)).toBe(gift);
    expect(netOfRefund({ refundedAmount: money(5, 'GBP') })).toEqual({
      refundedAmount: money(5, 'GBP'),
    });
  });
});

describe('givingGifts', () => {
  it('drops gifts that do not count and nets the rest', () => {
    expect(
      givingGifts([
        { giftType: 'GIFT_IN_KIND', amount: money(10, 'GBP') },
        { amount: money(10, 'GBP'), refundedAmount: money(10, 'GBP') },
        { amount: money(10, 'GBP'), refundedAmount: money(4, 'GBP') },
      ]),
    ).toEqual([{ amount: money(6, 'GBP'), refundedAmount: money(4, 'GBP') }]);
  });
});
