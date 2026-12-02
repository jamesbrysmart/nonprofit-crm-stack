import type { CoreApiClient } from 'twenty-client-sdk/core';
import type {
  ObjectRecordCreateEvent,
  ObjectRecordDeleteEvent,
  ObjectRecordRestoreEvent,
  ObjectRecordUpdateEvent,
} from 'twenty-sdk/define';
import { getReportingCurrencyCode } from 'src/reporting-currency/reporting-currency';
import {
  companyRollupDefinition,
  computeCompanyRollupFields,
  type CompanyOpportunity,
} from 'src/rollups/definitions/company-rollup-definition';
import { recomputeAllRollup, recomputeRollup } from 'src/rollups/rollup-engine';
import { collectIds, type RollupGift } from 'src/rollups/rollup-gifts';

// Transitional entry points over the shared rollup engine; callers move to the
// orchestrator when the rollups are consolidated (ROLLUP_CONSOLIDATION_DESIGN.md).

type RelationNode = { company?: { id?: string | null } | null };

type CompanyEventRecord = { companyId?: string | null };

export const collectCompanyIds = (ids: Array<string | null | undefined>) =>
  collectIds(ids);

export const computeCompanyRollupSummary = (
  companyId: string,
  gifts: Array<RollupGift & RelationNode>,
  opportunities: Array<CompanyOpportunity & RelationNode>,
  _current?: unknown,
  reportingCurrencyCode: string | null = getReportingCurrencyCode(),
) => ({
  companyId,
  ...computeCompanyRollupFields(
    gifts,
    opportunities,
    reportingCurrencyCode,
    new Date().toISOString().slice(0, 10),
  ),
});

const toResult = ({ scannedCount, updatedCount }: { scannedCount: number; updatedCount: number }) => ({
  scannedCompanyCount: scannedCount,
  updatedCompanyCount: updatedCount,
});

export const recomputeCompanyRollups = async (
  client: CoreApiClient,
  ids: Array<string | null | undefined>,
) => toResult(await recomputeRollup(client, companyRollupDefinition, ids));

export const recomputeAllCompanyRollups = async (client: CoreApiClient) =>
  toResult(await recomputeAllRollup(client, companyRollupDefinition));

type CompanyEvent =
  | ObjectRecordUpdateEvent<CompanyEventRecord>
  | ObjectRecordDeleteEvent<CompanyEventRecord>
  | ObjectRecordRestoreEvent<CompanyEventRecord>;

const affectedIds = (event: CompanyEvent) =>
  collectIds([event.properties.before?.companyId, event.properties.after?.companyId]);

export const getAffectedCompanyIdsFromGiftUpdate = (
  event: ObjectRecordUpdateEvent<CompanyEventRecord>,
) => affectedIds(event);

export const getAffectedCompanyIdsFromGiftDelete = (
  event: ObjectRecordDeleteEvent<CompanyEventRecord>,
) => affectedIds(event);

export const getAffectedCompanyIdsFromGiftRestore = (
  event: ObjectRecordRestoreEvent<CompanyEventRecord>,
) => affectedIds(event);

export const getAffectedCompanyIdsFromOpportunityCreate = (
  event: ObjectRecordCreateEvent<CompanyEventRecord>,
) => collectIds([event.properties.after?.companyId]);

export const getAffectedCompanyIdsFromOpportunityUpdate = (
  event: ObjectRecordUpdateEvent<CompanyEventRecord>,
) => affectedIds(event);

export const getAffectedCompanyIdsFromOpportunityDelete = (
  event: ObjectRecordDeleteEvent<CompanyEventRecord>,
) => affectedIds(event);

export const getAffectedCompanyIdsFromOpportunityRestore = (
  event: ObjectRecordRestoreEvent<CompanyEventRecord>,
) => affectedIds(event);
