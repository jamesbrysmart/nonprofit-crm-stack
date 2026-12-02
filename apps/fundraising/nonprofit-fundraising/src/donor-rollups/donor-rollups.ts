import type { CoreApiClient } from 'twenty-client-sdk/core';
import type {
  ObjectRecordDeleteEvent,
  ObjectRecordRestoreEvent,
  ObjectRecordUpdateEvent,
} from 'twenty-sdk/define';
import { getReportingCurrencyCode } from 'src/reporting-currency/reporting-currency';
import {
  computeDonorRollupFields,
  donorRollupDefinition,
} from 'src/rollups/definitions/donor-rollup-definition';
import { recomputeAllRollup, recomputeRollup } from 'src/rollups/rollup-engine';
import { collectIds, type RollupGift } from 'src/rollups/rollup-gifts';

// Transitional entry points over the shared rollup engine; callers move to the
// orchestrator when the rollups are consolidated (ROLLUP_CONSOLIDATION_DESIGN.md).

type GiftInput = RollupGift & { donor?: { id?: string | null } | null };

type GiftEventRecord = { donorId?: string | null };

export const buildDonorExistingRollupsFilter = () =>
  donorRollupDefinition.existingRollupsFilter;

export const collectDonorIds = (ids: Array<string | null | undefined>) =>
  collectIds(ids);

export const computeDonorRollupSummary = (
  donorId: string,
  gifts: GiftInput[],
  _current?: unknown,
  reportingCurrencyCode: string | null = getReportingCurrencyCode(),
) => ({ donorId, ...computeDonorRollupFields(gifts, reportingCurrencyCode) });

const toResult = ({ scannedCount, updatedCount }: { scannedCount: number; updatedCount: number }) => ({
  scannedDonorCount: scannedCount,
  updatedDonorCount: updatedCount,
});

export const recomputeDonorRollups = async (
  client: CoreApiClient,
  ids: Array<string | null | undefined>,
) => toResult(await recomputeRollup(client, donorRollupDefinition, ids));

export const recomputeAllDonorRollups = async (client: CoreApiClient) =>
  toResult(await recomputeAllRollup(client, donorRollupDefinition));

type GiftEvent =
  | ObjectRecordUpdateEvent<GiftEventRecord>
  | ObjectRecordDeleteEvent<GiftEventRecord>
  | ObjectRecordRestoreEvent<GiftEventRecord>;

const affectedIds = (event: GiftEvent) =>
  collectIds([event.properties.before?.donorId, event.properties.after?.donorId]);

export const getAffectedDonorIdsFromGiftUpdate = (
  event: ObjectRecordUpdateEvent<GiftEventRecord>,
) => affectedIds(event);

export const getAffectedDonorIdsFromGiftDelete = (
  event: ObjectRecordDeleteEvent<GiftEventRecord>,
) => affectedIds(event);

export const getAffectedDonorIdsFromGiftRestore = (
  event: ObjectRecordRestoreEvent<GiftEventRecord>,
) => affectedIds(event);
