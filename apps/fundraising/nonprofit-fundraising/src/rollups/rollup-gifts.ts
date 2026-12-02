import type { CoreApiClient } from 'twenty-client-sdk/core';
import { extractConnection } from 'src/core-api/core-api-results';
import type { Money } from 'src/reporting-currency/reporting-currency';
import { chunkArray } from 'src/utils/chunk-array';
import { normalizeString } from 'src/utils/normalize-string';

// The gift facts every giving rollup reads, loaded once for all of them.

export const GIFT_ROLLUP_RELATIONS = [
  'donorId',
  'companyId',
  'appealId',
  'appealSourceId',
] as const;

export type GiftRollupRelation = (typeof GIFT_ROLLUP_RELATIONS)[number];

export type RollupGift = {
  id: string;
  giftDate?: string | null;
  giftType?: string | null;
  amount?: Money;
  reportingAmount?: Money;
} & Partial<Record<GiftRollupRelation, string | null>>;

export type RollupTargetIds = Partial<Record<GiftRollupRelation, string[]>>;

// Gifts per relation and target id. Every requested target has an entry, so a
// target whose gifts were all removed is recomputed to empty.
export type GiftsByTarget = Map<GiftRollupRelation, Map<string, RollupGift[]>>;

const TARGET_QUERY_CHUNK_SIZE = 25;
const GIFT_QUERY_PAGE_SIZE = 200;

const GIFT_SELECTION = {
  id: true,
  giftDate: true,
  giftType: true,
  amount: { amountMicros: true, currencyCode: true },
  reportingAmount: { amountMicros: true, currencyCode: true },
  donorId: true,
  companyId: true,
  appealId: true,
  appealSourceId: true,
} as const;

// Gift in kind is recorded but never counted in giving totals.
export const countsTowardGivingTotals = (gift: Pick<RollupGift, 'giftType'>) =>
  normalizeString(gift.giftType).toUpperCase() !== 'GIFT_IN_KIND';

export const collectIds = (ids: Iterable<string | null | undefined>) => [
  ...new Set(
    [...ids].map((id) => normalizeString(id)).filter((id) => id !== ''),
  ),
];

const loadGiftPages = async (
  client: CoreApiClient,
  filter: Record<string, unknown>,
  onGift: (gift: RollupGift) => void,
) => {
  let cursor: string | undefined;

  for (;;) {
    const result = await client.query({
      gifts: {
        __args: {
          first: GIFT_QUERY_PAGE_SIZE,
          ...(cursor ? { after: cursor } : {}),
          filter,
        },
        edges: { node: GIFT_SELECTION },
        pageInfo: { hasNextPage: true, endCursor: true },
      },
    } as never);
    const connection = extractConnection<RollupGift>(result, 'gifts');

    connection.edges.forEach((edge) => onGift(edge.node));

    if (
      connection.pageInfo?.hasNextPage !== true ||
      typeof connection.pageInfo.endCursor !== 'string'
    ) {
      return;
    }

    cursor = connection.pageInfo.endCursor;
  }
};

const groupGifts = (
  gifts: Iterable<RollupGift>,
  targets: Partial<Record<GiftRollupRelation, Iterable<string>>>,
): GiftsByTarget => {
  const grouped: GiftsByTarget = new Map();

  for (const [relation, ids] of Object.entries(targets) as Array<
    [GiftRollupRelation, Iterable<string>]
  >) {
    grouped.set(relation, new Map([...ids].map((id) => [id, []])));
  }

  for (const gift of gifts) {
    for (const [relation, byTarget] of grouped) {
      byTarget.get(normalizeString(gift[relation]))?.push(gift);
    }
  }

  return grouped;
};

// Loads the gifts linked to any of the given targets in one pass. A gift linked
// to several requested targets is loaded once.
export const loadGiftsForTargets = async (
  client: CoreApiClient,
  targets: RollupTargetIds,
): Promise<GiftsByTarget> => {
  const normalized = Object.fromEntries(
    Object.entries(targets).map(([relation, ids]) => [relation, collectIds(ids ?? [])]),
  ) as Record<GiftRollupRelation, string[]>;
  const pairs = Object.entries(normalized).flatMap(([relation, ids]) =>
    ids.map((id) => ({ relation: relation as GiftRollupRelation, id })),
  );
  const giftsById = new Map<string, RollupGift>();

  for (const chunk of chunkArray(pairs, TARGET_QUERY_CHUNK_SIZE)) {
    const idsByRelation = new Map<GiftRollupRelation, string[]>();

    for (const { relation, id } of chunk) {
      idsByRelation.set(relation, [...(idsByRelation.get(relation) ?? []), id]);
    }

    const clauses = [...idsByRelation].map(([relation, ids]) => ({
      [relation]: { in: ids },
    }));

    await loadGiftPages(
      client,
      clauses.length === 1 ? clauses[0]! : { or: clauses },
      (gift) => giftsById.set(gift.id, gift),
    );
  }

  return groupGifts(giftsById.values(), normalized);
};

// Loads every gift linked to at least one of the given relations, grouped by
// each relation's targets.
export const loadAllGifts = async (
  client: CoreApiClient,
  relations: readonly GiftRollupRelation[] = GIFT_ROLLUP_RELATIONS,
): Promise<GiftsByTarget> => {
  const gifts: RollupGift[] = [];
  const clauses = relations.map((relation) => ({
    [relation]: { is: 'NOT_NULL' },
  }));

  await loadGiftPages(
    client,
    clauses.length === 1 ? clauses[0]! : { or: clauses },
    (gift) => gifts.push(gift),
  );

  return groupGifts(
    gifts,
    Object.fromEntries(
      relations.map((relation) => [
        relation,
        collectIds(gifts.map((gift) => gift[relation])),
      ]),
    ),
  );
};
