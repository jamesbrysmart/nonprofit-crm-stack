import type { CoreApiClient } from 'twenty-client-sdk/core';
import { postTwentyRest } from 'src/app-api/twenty-rest-client';
import {
  extractConnection,
  extractConnectionNodes,
} from 'src/core-api/core-api-results';
import {
  getDefaultCurrencyCode,
  getReportingCurrencyCode,
  normalizeCurrencyCode,
  type Money,
} from 'src/reporting-currency/reporting-currency';
import { chunkArray } from 'src/utils/chunk-array';
import { normalizeString } from 'src/utils/normalize-string';
import {
  collectIds,
  loadAllGifts,
  loadGiftsForTargets,
  type GiftRollupRelation,
  type GiftsByTarget,
  type RollupGift,
} from 'src/rollups/rollup-gifts';

// Recomputes the giving rollups stored on a target object (Person, Company,
// Appeal, Appeal source) from its gifts. Each rollup is a small definition;
// this file holds the shared pipeline: load targets and gifts, compute, skip
// unchanged targets and upsert the rest.

// How a stored field is compared with its recomputed value.
export type RollupFieldKind = 'amount' | 'count' | 'value';

export type RollupContext = {
  reportingCurrencyCode: string | null;
  // ISO date, for fields that depend on the current day.
  today: string;
};

// Computed fields left undefined are neither compared nor written: money
// totals stay untouched while no reporting currency is configured.
export type RollupFields = Record<string, unknown>;

export type RollupDefinition<
  TFields extends RollupFields = RollupFields,
  TExtra = unknown,
> = {
  name: string;
  relation: GiftRollupRelation;
  // Plural object name, shared by the core GraphQL query and REST batch path.
  objectPlural: string;
  fields: Record<keyof TFields & string, RollupFieldKind>;
  // Targets that currently show rollup values, so a full recompute can reset
  // those that no longer have gifts.
  existingRollupsFilter: Record<string, unknown>;
  // Other records a rollup reads besides gifts (Company: its opportunities),
  // by target id. Called with null for a full recompute; those targets are
  // then recomputed too.
  loadExtra?: (
    client: CoreApiClient,
    targetIds: string[] | null,
  ) => Promise<Map<string, TExtra>>;
  // A method, so any definition is accepted where RollupDefinition is expected.
  compute(
    gifts: RollupGift[],
    context: RollupContext,
    extra: TExtra | undefined,
  ): TFields;
};

export type RollupRunResult = { scannedCount: number; updatedCount: number };

const TARGET_QUERY_CHUNK_SIZE = 25;
const TARGET_QUERY_PAGE_SIZE = 200;
const WRITEBACK_CHUNK_SIZE = 60;

// A stored amount without a currency is read in the default currency.
const amountCurrency = (money: Money) => {
  const code = normalizeCurrencyCode(money?.currencyCode);

  return code === '' ? getDefaultCurrencyCode() : code;
};

const amountsEqual = (current: Money, next: Money) => {
  if (next === null || next === undefined) {
    return current?.amountMicros === null || current?.amountMicros === undefined;
  }

  return (
    Math.round(current?.amountMicros ?? 0) === Math.round(next.amountMicros ?? 0) &&
    amountCurrency(current) === amountCurrency(next)
  );
};

// Twenty ignores null for a currency field; an empty amount clears it.
const CLEARED_AMOUNT = { amountMicros: null, currencyCode: '' };

const toWriteback = (definition: RollupDefinition, id: string, next: RollupFields) => ({
  id,
  ...Object.fromEntries(
    Object.entries(next).map(([field, value]) => [
      field,
      value === null && definition.fields[field] === 'amount' ? CLEARED_AMOUNT : value,
    ]),
  ),
});

const fieldEqual = (kind: RollupFieldKind, current: unknown, next: unknown) => {
  switch (kind) {
    case 'amount':
      return amountsEqual(current as Money, next as Money);
    case 'count':
      return Math.round((current as number | null) ?? 0) === next;
    case 'value':
      return (
        normalizeString(current as string | null) ===
        normalizeString(next as string | null)
      );
  }
};

const isUnchanged = (
  definition: RollupDefinition,
  current: Record<string, unknown>,
  next: RollupFields,
) =>
  Object.entries(definition.fields).every(
    ([field, kind]) =>
      next[field] === undefined || fieldEqual(kind, current[field], next[field]),
  );

const targetSelection = (definition: RollupDefinition) => ({
  id: true,
  ...Object.fromEntries(
    Object.entries(definition.fields).map(([field, kind]) => [
      field,
      kind === 'amount' ? { amountMicros: true, currencyCode: true } : true,
    ]),
  ),
});

const loadTargets = async (
  client: CoreApiClient,
  definition: RollupDefinition,
  ids: string[],
) => {
  const targets = new Map<string, Record<string, unknown>>();

  for (const chunk of chunkArray(ids, TARGET_QUERY_CHUNK_SIZE)) {
    const result = await client.query({
      [definition.objectPlural]: {
        __args: { first: chunk.length, filter: { id: { in: chunk } } },
        edges: { node: targetSelection(definition) },
      },
    } as never);

    for (const target of extractConnectionNodes<{ id: string }>(
      result,
      definition.objectPlural,
    )) {
      targets.set(target.id, target);
    }
  }

  return targets;
};

const loadTargetIdsWithRollups = async (
  client: CoreApiClient,
  definition: RollupDefinition,
) => {
  const ids: string[] = [];
  let cursor: string | undefined;

  for (;;) {
    const result = await client.query({
      [definition.objectPlural]: {
        __args: {
          first: TARGET_QUERY_PAGE_SIZE,
          ...(cursor ? { after: cursor } : {}),
          filter: definition.existingRollupsFilter,
        },
        edges: { node: { id: true } },
        pageInfo: { hasNextPage: true, endCursor: true },
      },
    } as never);
    const connection = extractConnection<{ id: string }>(
      result,
      definition.objectPlural,
    );

    connection.edges.forEach((edge) => ids.push(edge.node.id));

    if (
      connection.pageInfo?.hasNextPage !== true ||
      typeof connection.pageInfo.endCursor !== 'string'
    ) {
      return ids;
    }

    cursor = connection.pageInfo.endCursor;
  }
};

const persistWritebacks = async (
  definition: RollupDefinition,
  writebacks: Array<{ id: string } & RollupFields>,
) => {
  const responseKey = `create${definition.objectPlural[0]?.toUpperCase()}${definition.objectPlural.slice(1)}`;

  for (const chunk of chunkArray(writebacks, WRITEBACK_CHUNK_SIZE)) {
    const response = await postTwentyRest<{
      data?: Record<string, Array<{ id?: unknown }> | undefined>;
    }>({
      path: `/rest/batch/${definition.objectPlural}?upsert=true&depth=0`,
      body: chunk,
    });
    const returned = response?.data?.[responseKey];
    const returnedIds = new Set(
      (Array.isArray(returned) ? returned : [])
        .map((record) => (typeof record?.id === 'string' ? record.id.trim() : ''))
        .filter((id) => id !== ''),
    );

    for (const writeback of chunk) {
      if (!returnedIds.has(writeback.id)) {
        throw new Error(
          `Batch ${definition.name} rollup writeback missing id ${writeback.id}`,
        );
      }
    }
  }
};

// Recomputes the given targets. Pass `gifts` when they are already loaded for
// these targets; otherwise they are loaded here.
export const recomputeRollup = async (
  client: CoreApiClient,
  definition: RollupDefinition,
  targetIds: Iterable<string | null | undefined>,
  gifts?: GiftsByTarget,
  extras?: Map<string, unknown>,
): Promise<RollupRunResult> => {
  const ids = collectIds(targetIds);

  if (ids.length === 0) {
    return { scannedCount: 0, updatedCount: 0 };
  }

  const [targets, loadedGifts, loadedExtras] = await Promise.all([
    loadTargets(client, definition, ids),
    gifts ?? loadGiftsForTargets(client, { [definition.relation]: ids }),
    extras ?? definition.loadExtra?.(client, ids),
  ]);
  const giftsByTarget = loadedGifts.get(definition.relation);
  const context: RollupContext = {
    reportingCurrencyCode: getReportingCurrencyCode(),
    today: new Date().toISOString().slice(0, 10),
  };
  const writebacks: Array<{ id: string } & RollupFields> = [];

  for (const id of ids) {
    const current = targets.get(id);

    if (!current) {
      continue;
    }

    const next = definition.compute(
      giftsByTarget?.get(id) ?? [],
      context,
      loadedExtras?.get(id),
    );

    if (!isUnchanged(definition, current, next)) {
      writebacks.push(toWriteback(definition, id, next));
    }
  }

  if (writebacks.length > 0) {
    await persistWritebacks(definition, writebacks);
  }

  return { scannedCount: ids.length, updatedCount: writebacks.length };
};

// Recomputes every target that has gifts or currently shows rollup values.
// Pass `allGifts` to reuse one load of every gift across several rollups.
export const recomputeAllRollup = async (
  client: CoreApiClient,
  definition: RollupDefinition,
  allGifts?: GiftsByTarget,
): Promise<RollupRunResult> => {
  const [gifts, extras, idsWithRollups] = await Promise.all([
    allGifts ?? loadAllGifts(client, [definition.relation]),
    definition.loadExtra?.(client, null),
    loadTargetIdsWithRollups(client, definition),
  ]);

  return recomputeRollup(
    client,
    definition,
    [
      ...(gifts.get(definition.relation)?.keys() ?? []),
      ...(extras?.keys() ?? []),
      ...idsWithRollups,
    ],
    gifts,
    extras ?? new Map(),
  );
};
