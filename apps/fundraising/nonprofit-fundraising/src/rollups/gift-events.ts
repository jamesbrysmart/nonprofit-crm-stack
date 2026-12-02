import {
  collectIds,
  GIFT_ROLLUP_RELATIONS,
  type GiftRollupRelation,
  type RollupTargetIds,
} from 'src/rollups/rollup-gifts';

// Which rollup targets a gift event affects. Every target the gift was linked
// to before the change and after it is recomputed, so moving a gift updates
// both the old and the new record.

export type GiftEventRecord = Partial<Record<GiftRollupRelation, string | null>>;

export type GiftEvent = {
  properties: {
    before?: GiftEventRecord | null;
    after?: GiftEventRecord | null;
    updatedFields?: string[] | null;
  };
};

const GIFT_VALUE_FIELDS = [
  'amount',
  'reportingAmount',
  'refundedAmount',
  'giftDate',
  'giftType',
];

// The gift fields each rollup reads, besides its own relation. Appeal and
// Appeal source count contributors, so they also depend on the donor and
// company.
const FIELDS_READ: Record<GiftRollupRelation, string[]> = {
  donorId: GIFT_VALUE_FIELDS,
  companyId: GIFT_VALUE_FIELDS,
  appealId: [...GIFT_VALUE_FIELDS, 'donorId', 'companyId'],
  appealSourceId: [...GIFT_VALUE_FIELDS, 'donorId', 'companyId'],
};

// Every gift field any rollup reads: what the gift update trigger must watch.
export const GIFT_FIELDS_READ_BY_ROLLUPS = [...GIFT_ROLLUP_RELATIONS, ...GIFT_VALUE_FIELDS];

// Twenty reports a relation change under the relation's join column
// (`donorId`) and usually its name (`donor`) too; either counts.
const affects = (relation: GiftRollupRelation, updatedFields: string[]) => {
  const changed = new Set(updatedFields.flatMap((field) => [field, `${field}Id`]));

  return [relation, ...FIELDS_READ[relation]].some((field) => changed.has(field));
};

const targetsOf = (
  events: GiftEvent[],
  includes: (relation: GiftRollupRelation, event: GiftEvent) => boolean,
): RollupTargetIds =>
  Object.fromEntries(
    GIFT_ROLLUP_RELATIONS.map((relation) => [
      relation,
      collectIds(
        events
          .filter((event) => includes(relation, event))
          .flatMap((event) => [
            event.properties.before?.[relation],
            event.properties.after?.[relation],
          ]),
      ),
    ]),
  );

// A created, deleted or restored gift affects every record it is linked to.
export const rollupTargetsOfGiftEvents = (events: GiftEvent[]) =>
  targetsOf(events, () => true);

// An updated gift affects only the rollups that read a changed field. Without
// `updatedFields`, every linked rollup is recomputed.
export const rollupTargetsOfGiftUpdates = (events: GiftEvent[]) =>
  targetsOf(events, (relation, event) => {
    const updatedFields = event.properties.updatedFields;

    return !updatedFields?.length || affects(relation, updatedFields);
  });
