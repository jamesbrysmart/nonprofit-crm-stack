import type { CoreApiClient } from 'twenty-client-sdk/core';
import type {
  ObjectRecordDeleteEvent,
  ObjectRecordRestoreEvent,
  ObjectRecordUpdateEvent,
} from 'twenty-sdk/define';
import { getReportingCurrencyCode } from 'src/reporting-currency/reporting-currency';
import {
  appealRollupDefinition,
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

type GiftEventRecord = { appealId?: string | null };

export const collectAppealIds = (ids: Array<string | null | undefined>) =>
  collectIds(ids);

export const computeAppealRollupSummary = (
  appealId: string,
  gifts: GiftWithRelationNodes[],
  _current?: unknown,
  reportingCurrencyCode: string | null = getReportingCurrencyCode(),
) => ({
  appealId,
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
  scannedAppealCount: scannedCount,
  updatedAppealCount: updatedCount,
});

export const recomputeAppealRollups = async (
  client: CoreApiClient,
  ids: Array<string | null | undefined>,
) => toResult(await recomputeRollup(client, appealRollupDefinition, ids));

export const recomputeAllAppealRollups = async (client: CoreApiClient) =>
  toResult(await recomputeAllRollup(client, appealRollupDefinition));

type GiftEvent =
  | ObjectRecordUpdateEvent<GiftEventRecord>
  | ObjectRecordDeleteEvent<GiftEventRecord>
  | ObjectRecordRestoreEvent<GiftEventRecord>;

const affectedIds = (event: GiftEvent) =>
  collectIds([event.properties.before?.appealId, event.properties.after?.appealId]);

export const getAffectedAppealIdsFromGiftUpdate = (
  event: ObjectRecordUpdateEvent<GiftEventRecord>,
) => affectedIds(event);

export const getAffectedAppealIdsFromGiftDelete = (
  event: ObjectRecordDeleteEvent<GiftEventRecord>,
) => affectedIds(event);

export const getAffectedAppealIdsFromGiftRestore = (
  event: ObjectRecordRestoreEvent<GiftEventRecord>,
) => affectedIds(event);
