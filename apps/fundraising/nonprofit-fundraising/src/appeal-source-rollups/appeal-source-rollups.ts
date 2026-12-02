import type { CoreApiClient } from 'twenty-client-sdk/core';
import type {
  ObjectRecordDeleteEvent,
  ObjectRecordRestoreEvent,
  ObjectRecordUpdateEvent,
} from 'twenty-sdk/define';
import { getReportingCurrencyCode } from 'src/reporting-currency/reporting-currency';
import {
  appealSourceRollupDefinition,
  computeAppealRollupFields,
} from 'src/rollups/definitions/appeal-rollup-definitions';
import { recomputeAllRollup, recomputeRollup } from 'src/rollups/rollup-engine';
import { collectIds, type RollupGift } from 'src/rollups/rollup-gifts';

// Transitional entry points over the shared rollup engine; callers move to the
// orchestrator when the rollups are consolidated (ROLLUP_CONSOLIDATION_DESIGN.md).

type GiftWithRelationNodes = Omit<RollupGift, 'donorId' | 'companyId'> & {
  donor?: { id?: string | null } | null;
  company?: { id?: string | null } | null;
  appeal?: { id?: string | null } | null;
  appealSource?: { id?: string | null } | null;
};

type GiftEventRecord = { appealSourceId?: string | null };

export const collectAppealSourceIds = (ids: Array<string | null | undefined>) =>
  collectIds(ids);

export const computeAppealSourceRollupSummary = (
  appealSourceId: string,
  gifts: GiftWithRelationNodes[],
  _current?: unknown,
  reportingCurrencyCode: string | null = getReportingCurrencyCode(),
) => ({
  appealSourceId,
  ...computeAppealRollupFields(
    gifts.map(({ donor, company, appeal: _appeal, appealSource: _appealSource, ...gift }) => ({
      ...gift,
      donorId: donor?.id,
      companyId: company?.id,
    })),
    reportingCurrencyCode,
  ),
});

const toResult = ({ scannedCount, updatedCount }: { scannedCount: number; updatedCount: number }) => ({
  scannedAppealSourceCount: scannedCount,
  updatedAppealSourceCount: updatedCount,
});

export const recomputeAppealSourceRollups = async (
  client: CoreApiClient,
  ids: Array<string | null | undefined>,
) => toResult(await recomputeRollup(client, appealSourceRollupDefinition, ids));

export const recomputeAllAppealSourceRollups = async (client: CoreApiClient) =>
  toResult(await recomputeAllRollup(client, appealSourceRollupDefinition));

type GiftEvent =
  | ObjectRecordUpdateEvent<GiftEventRecord>
  | ObjectRecordDeleteEvent<GiftEventRecord>
  | ObjectRecordRestoreEvent<GiftEventRecord>;

const affectedIds = (event: GiftEvent) =>
  collectIds([event.properties.before?.appealSourceId, event.properties.after?.appealSourceId]);

export const getAffectedAppealSourceIdsFromGiftUpdate = (
  event: ObjectRecordUpdateEvent<GiftEventRecord>,
) => affectedIds(event);

export const getAffectedAppealSourceIdsFromGiftDelete = (
  event: ObjectRecordDeleteEvent<GiftEventRecord>,
) => affectedIds(event);

export const getAffectedAppealSourceIdsFromGiftRestore = (
  event: ObjectRecordRestoreEvent<GiftEventRecord>,
) => affectedIds(event);
