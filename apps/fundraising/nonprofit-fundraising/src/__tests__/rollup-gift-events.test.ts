import { describe, expect, it } from 'vitest';
import giftObject from 'src/objects/gift.object';
import appealOnGift from 'src/fields/appeal-on-gift.field';
import appealSourceOnGift from 'src/fields/appeal-source-on-gift.field';
import companyOnGift from 'src/fields/company-on-gift.field';
import donorOnGift from 'src/fields/donor-on-gift.field';
import { companyIdsOfOpportunityEvents } from 'src/rollups/definitions/company-rollup-definition';
import giftUpdatedTrigger from 'src/logic-functions/refresh-rollups-on-gift-updated';
import {
  GIFT_FIELDS_READ_BY_ROLLUPS,
  rollupTargetsOfGiftEvents,
  rollupTargetsOfGiftUpdates,
  type GiftEventRecord,
} from 'src/rollups/gift-events';

const GIFT: GiftEventRecord = {
  donorId: 'p1',
  companyId: 'c1',
  appealId: 'a1',
  appealSourceId: 's1',
};

const ALL_TARGETS = {
  donorId: ['p1'],
  companyId: ['c1'],
  appealId: ['a1'],
  appealSourceId: ['s1'],
};

const NONE = { donorId: [], companyId: [], appealId: [], appealSourceId: [] };

const update = (
  updatedFields: string[] | undefined,
  after: GiftEventRecord = GIFT,
  before: GiftEventRecord = GIFT,
) => ({ properties: { before, after, updatedFields } });

describe('rollupTargetsOfGiftEvents (created, deleted, restored)', () => {
  it('recomputes every record a new gift is linked to, whichever route created it (F1, F6)', () => {
    expect(rollupTargetsOfGiftEvents([{ properties: { after: GIFT } }])).toEqual(ALL_TARGETS);
  });

  it('recomputes the records a deleted gift was linked to', () => {
    expect(
      rollupTargetsOfGiftEvents([{ properties: { before: GIFT, after: GIFT } }]),
    ).toEqual(ALL_TARGETS);
  });

  it('combines and de-duplicates a batch of events', () => {
    expect(
      rollupTargetsOfGiftEvents([
        { properties: { after: { donorId: 'p1', appealId: 'a1' } } },
        { properties: { after: { donorId: ' p1 ', appealId: 'a2', companyId: null } } },
      ]),
    ).toEqual({ ...NONE, donorId: ['p1'], appealId: ['a1', 'a2'] });
  });
});

describe('rollupTargetsOfGiftUpdates', () => {
  it.each(['amount', 'reportingAmount', 'refundedAmount', 'giftDate'])(
    'a change to %s recomputes every linked rollup',
    (field) => {
      expect(rollupTargetsOfGiftUpdates([update([field])])).toEqual(ALL_TARGETS);
    },
  );

  it('a change to or from gift in kind recomputes appeal and appeal source too (F2)', () => {
    expect(rollupTargetsOfGiftUpdates([update(['giftType'])])).toEqual(ALL_TARGETS);
  });

  it('moving a gift between appeals recomputes only the two appeals', () => {
    expect(
      rollupTargetsOfGiftUpdates([
        update(['appeal', 'appealId'], { ...GIFT, appealId: 'a2' }),
      ]),
    ).toEqual({ ...NONE, appealId: ['a1', 'a2'] });
  });

  it('reassigning the donor recomputes both donors and the contributor counts', () => {
    expect(
      rollupTargetsOfGiftUpdates([update(['donorId'], { ...GIFT, donorId: 'p2' })]),
    ).toEqual({ ...NONE, donorId: ['p1', 'p2'], appealId: ['a1'], appealSourceId: ['s1'] });
  });

  it('matches a relation reported by name alone', () => {
    expect(
      rollupTargetsOfGiftUpdates([update(['company'], { ...GIFT, companyId: null })]),
    ).toEqual({ ...NONE, companyId: ['c1'], appealId: ['a1'], appealSourceId: ['s1'] });
  });

  it('ignores changes no rollup reads', () => {
    expect(rollupTargetsOfGiftUpdates([update(['fundId', 'notes'])])).toEqual(NONE);
  });

  it('recomputes everything linked when the changed fields are unknown', () => {
    expect(rollupTargetsOfGiftUpdates([update(undefined)])).toEqual(ALL_TARGETS);
    expect(rollupTargetsOfGiftUpdates([update([])])).toEqual(ALL_TARGETS);
  });
});

describe('gift update trigger', () => {
  it('watches exactly the gift fields the rollups read (F2)', () => {
    const relationFields = [donorOnGift, companyOnGift, appealOnGift, appealSourceOnGift].map(
      (field) => field.config,
    );
    const nameById = new Map(
      [...(giftObject.config.fields ?? []), ...relationFields].map((field) => [
        field.universalIdentifier,
        field.type === 'RELATION' ? `${field.name}Id` : field.name,
      ]),
    );
    const settings = giftUpdatedTrigger.config.eventTriggerSettings;
    const watched =
      settings && 'watchedFieldUniversalIdentifiers' in settings
        ? (settings.watchedFieldUniversalIdentifiers ?? []).map((id) => nameById.get(id))
        : [];

    expect(watched.sort()).toEqual([...GIFT_FIELDS_READ_BY_ROLLUPS].sort());
  });
});

describe('companyIdsOfOpportunityEvents', () => {
  it('recomputes both companies when an opportunity moves, and each company once', () => {
    expect(
      companyIdsOfOpportunityEvents([
        { properties: { before: { companyId: 'c1' }, after: { companyId: 'c2' } } },
        { properties: { after: { companyId: 'c2' } } },
        { properties: { before: { companyId: null }, after: null } },
      ]),
    ).toEqual(['c1', 'c2']);
  });
});
