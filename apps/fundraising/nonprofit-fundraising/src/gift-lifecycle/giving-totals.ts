import { deriveRefundState } from 'src/gift-lifecycle/gift-refund';
import type { Money } from 'src/reporting-currency/reporting-currency';
import { normalizeString } from 'src/utils/normalize-string';

// Which gifts count toward fundraising totals, and at what value. Totals are
// donations after refunds, before processing fees (ROLLUP_CONSOLIDATION_DESIGN.md
// D1). Gifts themselves are never changed: a fully refunded gift stays in the
// transaction history but is left out of totals.

export type GivingGift = {
  giftType?: string | null;
  amount?: Money;
  reportingAmount?: Money;
  refundedAmount?: Money;
};

// Gift in kind and fully refunded gifts are not counted.
export const countsTowardGivingTotals = (gift: GivingGift) =>
  normalizeString(gift.giftType).toUpperCase() !== 'GIFT_IN_KIND' &&
  deriveRefundState({
    amount: gift.amount ?? null,
    refundedAmount: gift.refundedAmount ?? null,
  }) !== 'FULLY_REFUNDED';

const toMicros = (value: number | null | undefined) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : 0;

// value × numerator ÷ denominator in whole micros, rounded half away from zero.
// BigInt keeps the product exact for any realistic amount.
export const scaleMicros = (
  value: number,
  numerator: number,
  denominator: number,
): number => {
  const product = BigInt(value) * BigInt(numerator);
  const divisor = BigInt(denominator);
  const quotient = product / divisor;
  const remainder = product % divisor;
  const absoluteRemainder = remainder < 0n ? -remainder : remainder;

  if (2n * absoluteRemainder >= divisor) {
    return Number(quotient + (product < 0n ? -1n : 1n));
  }

  return Number(quotient);
};

// The gift's values net of its refund. The refund is recorded in the gift's own
// currency, so its reporting value is reduced in the same proportion, at the
// gift's original rate. The gift's own amount reduces exactly.
export const netOfRefund = <TGift extends GivingGift>(gift: TGift): TGift => {
  const amountMicros = toMicros(gift.amount?.amountMicros);
  const refundedMicros = Math.min(
    toMicros(gift.refundedAmount?.amountMicros),
    amountMicros,
  );

  if (refundedMicros <= 0 || amountMicros <= 0) {
    return gift;
  }

  const net = (money: Money): Money =>
    money && typeof money.amountMicros === 'number'
      ? {
          ...money,
          amountMicros: scaleMicros(
            toMicros(money.amountMicros),
            amountMicros - refundedMicros,
            amountMicros,
          ),
        }
      : money;

  return { ...gift, amount: net(gift.amount), reportingAmount: net(gift.reportingAmount) };
};

// The gifts that count toward fundraising totals, at their net values.
export const givingGifts = <TGift extends GivingGift>(gifts: TGift[]): TGift[] =>
  gifts.filter(countsTowardGivingTotals).map(netOfRefund);
