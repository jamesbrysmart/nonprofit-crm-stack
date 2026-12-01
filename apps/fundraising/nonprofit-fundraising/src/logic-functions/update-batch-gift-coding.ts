import { CoreApiClient } from 'twenty-client-sdk/core';
import { defineLogicFunction, type RoutePayload } from 'twenty-sdk/define';
import { loadBatchGiftCodingContext } from 'src/batch-processing/batch-loaders';
import { createBatchRouteLogger } from 'src/batch-processing/batch-route-logging';
import type {
  BatchGiftCodingRow,
  UpdateBatchGiftCodingRequest,
  UpdateBatchGiftCodingResponse,
} from 'src/batch-processing/batch-processing.types';
import { persistGiftStagingBatchUpserts } from 'src/gift-staging/gift-staging-bulk-writeback';
import {
  loadGiftCodingLookups,
  resolveGiftCoding,
  type GiftCoding,
  type GiftCodingCandidate,
  type GiftCodingLookups,
} from 'src/gift-coding/gift-coding-policy';
import { normalizeString } from 'src/utils/normalize-string';
import { createCoreApiClient } from 'src/core-api/rate-limit-retry';

const MAX_BATCH_CODING_WRITEBACKS = 100;

const loadAppealDefaultFund = async (
  client: CoreApiClient,
  appealId: string,
): Promise<string> => {
  const result = await client.query({
    appeal: {
      __args: {
        filter: {
          id: {
            eq: appealId,
          },
        },
      },
      id: true,
      defaultFund: {
        id: true,
      },
    },
  });

  return normalizeString(
    (result?.appeal as { defaultFund?: { id?: string | null } | null } | null)
      ?.defaultFund?.id,
  );
};

const loadAppealSourceAppealId = async (
  client: CoreApiClient,
  appealSourceId: string,
): Promise<string> => {
  const result = await client.query({
    appealSource: {
      __args: {
        filter: {
          id: {
            eq: appealSourceId,
          },
        },
      },
      id: true,
      appeal: {
        id: true,
      },
    },
  });

  return normalizeString(
    (result?.appealSource as { appeal?: { id?: string | null } | null } | null)
      ?.appeal?.id,
  );
};

const saveBatchCodingDefaults = async ({
  client,
  giftBatchId,
  defaultAppealId,
  defaultAppealSourceId,
  defaultFundId,
}: {
  client: CoreApiClient;
  giftBatchId: string;
  defaultAppealId: string;
  defaultAppealSourceId: string;
  defaultFundId: string;
}) => {
  await client.mutation({
    updateGiftBatch: {
      __args: {
        id: giftBatchId,
        data: {
          ...(defaultAppealId !== ''
            ? {
                defaultAppeal: {
                  connect: {
                    where: {
                      id: defaultAppealId,
                    },
                  },
                },
              }
            : {
                defaultAppealId: null,
              }),
          ...(defaultAppealSourceId !== ''
            ? {
                defaultAppealSource: {
                  connect: {
                    where: {
                      id: defaultAppealSourceId,
                    },
                  },
                },
              }
            : {
                defaultAppealSourceId: null,
              }),
          ...(defaultFundId !== ''
            ? {
                defaultFund: {
                  connect: {
                    where: {
                      id: defaultFundId,
                    },
                  },
                },
              }
            : {
                defaultFundId: null,
              }),
        },
      },
      id: true,
    },
  });
};

const rowCoding = (row: BatchGiftCodingRow): GiftCoding => ({
  appealId: normalizeString(row.appeal?.id),
  appealSourceId: normalizeString(row.appealSource?.id),
  fundId: normalizeString(row.fund?.id),
});

const agreementCoding = (row: BatchGiftCodingRow): GiftCodingCandidate => ({
  appealId: row.recurringAgreement?.appeal?.id,
  appealSourceId: row.recurringAgreement?.appealSource?.id,
  fundId: row.recurringAgreement?.fund?.id,
});

// Batch defaults are the broadest coding: they fill only what the row and its
// recurring agreement leave blank, and only where they agree with the row's
// appeal. A row with unresolved source evidence waits until review resolves it.
const buildWritebackForRow = ({
  row,
  batchDefaults,
  lookups,
}: {
  row: BatchGiftCodingRow;
  batchDefaults: GiftCodingCandidate;
  lookups: GiftCodingLookups;
}) => {
  if (
    normalizeString(row.appealSourceExternalId) !== '' &&
    normalizeString(row.appealSource?.id) === ''
  ) {
    return null;
  }

  const current = rowCoding(row);
  const next = resolveGiftCoding(
    { specific: [current, agreementCoding(row)], defaults: [batchDefaults] },
    lookups,
  );
  const appealChanged = next.appealId !== current.appealId;
  const appealSourceChanged = next.appealSourceId !== current.appealSourceId;
  const fundChanged = next.fundId !== current.fundId;

  if (!appealChanged && !appealSourceChanged && !fundChanged) {
    return null;
  }

  return {
    rowId: row.id,
    writeback: {
      id: row.id,
      ...(appealChanged ? { appealId: next.appealId === '' ? null : next.appealId } : {}),
      ...(appealSourceChanged
        ? {
            appealSourceId:
              next.appealSourceId === '' ? null : next.appealSourceId,
          }
        : {}),
      ...(fundChanged ? { fundId: next.fundId === '' ? null : next.fundId } : {}),
    },
    appealChanged,
    appealSourceChanged,
    fundChanged,
  };
};

export const updateBatchGiftCodingHandler = async (
  event: RoutePayload<UpdateBatchGiftCodingRequest>,
): Promise<UpdateBatchGiftCodingResponse> => {
  const giftBatchId = normalizeString(event.body?.giftBatchId);
  let defaultAppealId = normalizeString(event.body?.defaultAppealId ?? undefined);
  const defaultAppealSourceId = normalizeString(
    event.body?.defaultAppealSourceId ?? undefined,
  );
  let defaultFundId = normalizeString(event.body?.defaultFundId ?? undefined);

  if (giftBatchId === '') {
    throw new Error('giftBatchId is required');
  }

  const logger = createBatchRouteLogger({
    route: 'update-batch-gift-coding',
    giftBatchId,
  });
  logger.info('started');

  const client = createCoreApiClient();
  try {
    const defaultAppealSourceAppealId =
      defaultAppealSourceId === ''
        ? ''
        : await loadAppealSourceAppealId(client, defaultAppealSourceId);

    if (defaultAppealSourceId !== '' && defaultAppealSourceAppealId === '') {
      throw new Error('The selected appeal source is not linked to an appeal.');
    }

    if (
      defaultAppealId !== '' &&
      defaultAppealSourceAppealId !== '' &&
      defaultAppealId !== defaultAppealSourceAppealId
    ) {
      throw new Error(
        'The selected appeal source does not belong to the selected appeal.',
      );
    }

    if (defaultAppealId === '' && defaultAppealSourceAppealId !== '') {
      defaultAppealId = defaultAppealSourceAppealId;
    }

    if (defaultAppealId !== '' && defaultFundId === '') {
      defaultFundId = await loadAppealDefaultFund(client, defaultAppealId);
    }

    logger.info('defaults_resolved', {
      hasDefaultAppeal: defaultAppealId !== '',
      hasDefaultAppealSource: defaultAppealSourceId !== '',
      hasDefaultFund: defaultFundId !== '',
    });

    await saveBatchCodingDefaults({
      client,
      giftBatchId,
      defaultAppealId,
      defaultAppealSourceId,
      defaultFundId,
    });
    logger.info('defaults_saved');

    const { batch, rows } = await loadBatchGiftCodingContext(client, giftBatchId);
    logger.info('coding_context_loaded', { rowCount: rows.length });

    if (!batch) {
      throw new Error('Batch not found');
    }

    const targetRows = rows.filter(
      (row) => normalizeString(row.processingStatus) !== 'PROCESSED',
    );

    if (targetRows.length === 0) {
      logger.info('completed', {
        targetedItemCount: 0,
        updatedRowCount: 0,
        rowUpdatesApplied: true,
      });

      return {
        giftBatchId,
        targetedItemCount: 0,
        updatedRowCount: 0,
        appealUpdatedCount: 0,
        appealSourceUpdatedCount: 0,
        fundUpdatedCount: 0,
        rowUpdatesApplied: true,
        rowUpdateMessage:
          'Batch coding defaults were saved. No unprocessed gifts need coding updates.',
      };
    }

    let updatedRowCount = 0;
    let appealUpdatedCount = 0;
    let appealSourceUpdatedCount = 0;
    let fundUpdatedCount = 0;
    const writebacks: Array<{ id: string } & Record<string, unknown>> = [];

    const batchDefaults: GiftCodingCandidate = {
      appealId: defaultAppealId,
      appealSourceId: defaultAppealSourceId,
      fundId: defaultFundId,
    };
    const lookups = await loadGiftCodingLookups(client, [
      batchDefaults,
      ...targetRows.flatMap((row) => [rowCoding(row), agreementCoding(row)]),
    ]);

    for (const row of targetRows) {
      const next = buildWritebackForRow({ row, batchDefaults, lookups });

      if (!next) {
        continue;
      }

      writebacks.push(next.writeback);
      updatedRowCount += 1;
      if (next.appealChanged) {
        appealUpdatedCount += 1;
      }
      if (next.appealSourceChanged) {
        appealSourceUpdatedCount += 1;
      }
      if (next.fundChanged) {
        fundUpdatedCount += 1;
      }
    }
    logger.info('writebacks_computed', {
      targetedItemCount: targetRows.length,
      writebackCount: writebacks.length,
      appealUpdatedCount,
      appealSourceUpdatedCount,
      fundUpdatedCount,
    });

    if (writebacks.length > MAX_BATCH_CODING_WRITEBACKS) {
      logger.warn('row_updates_skipped_over_limit', {
        targetedItemCount: targetRows.length,
        writebackCount: writebacks.length,
        maxWritebacks: MAX_BATCH_CODING_WRITEBACKS,
      });

      return {
        giftBatchId,
        targetedItemCount: targetRows.length,
        updatedRowCount,
        appealUpdatedCount,
        appealSourceUpdatedCount,
        fundUpdatedCount,
        rowUpdatesApplied: false,
        rowUpdateMessage: `Batch coding defaults were saved, but not applied. Applying these defaults would update ${writebacks.length} gifts, which is above the current safe limit of ${MAX_BATCH_CODING_WRITEBACKS}. Review or split the batch, then apply coding in a smaller set.`,
      };
    }

    await persistGiftStagingBatchUpserts(writebacks, {
      allowedIds: new Set(targetRows.map((row) => row.id)),
    });
    logger.info('writebacks_persisted', { writebackCount: writebacks.length });

    logger.info('completed', {
      targetedItemCount: targetRows.length,
      updatedRowCount,
      rowUpdatesApplied: true,
    });

    return {
      giftBatchId,
      targetedItemCount: targetRows.length,
      updatedRowCount,
      appealUpdatedCount,
      appealSourceUpdatedCount,
      fundUpdatedCount,
      rowUpdatesApplied: true,
      rowUpdateMessage: null,
    };
  } catch (error) {
    logger.fail('failed', error);
    throw error;
  }
};

export default defineLogicFunction({
  universalIdentifier: '4e1a17c3-5c06-4e05-b224-a0fe67b844f0',
  name: 'update-batch-gift-coding',
  description:
    'Saves batch coding defaults and applies them to blank coding fields on unprocessed staging rows.',
  timeoutSeconds: 120,
  handler: updateBatchGiftCodingHandler,
  httpRouteTriggerSettings: {
    path: '/batch-processing/update-gift-coding',
    httpMethod: 'POST',
    isAuthRequired: true,
  },
});
