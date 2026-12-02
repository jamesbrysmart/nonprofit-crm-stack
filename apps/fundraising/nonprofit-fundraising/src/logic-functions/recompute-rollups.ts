import { defineLogicFunction, type RoutePayload } from 'twenty-sdk/define';
import { createCoreApiClient } from 'src/core-api/rate-limit-retry';
import {
  recomputeAllRollups,
  recomputeRollups,
  ROLLUP_NAMES,
  ROLLUPS,
  type RollupName,
  type RollupsRunResult,
} from 'src/rollups/recompute-rollups';
import { collectIds } from 'src/rollups/rollup-gifts';

// Manual repair and backfill, for example after an import or an upgrade.
// With no ids, recomputes every target of the chosen rollups (all four by
// default); with ids, only those records.
type RecomputeRollupsRequest = {
  rollups?: string[];
  donorIds?: string[];
  companyIds?: string[];
  appealIds?: string[];
  appealSourceIds?: string[];
};

type RecomputeRollupsResponse = {
  mode: 'full' | 'targeted';
  results: RollupsRunResult;
};

const chosenRollups = (requested: string[] | undefined): RollupName[] => {
  if (!requested?.length) {
    return ROLLUP_NAMES;
  }

  const unknown = requested.filter((name) => !ROLLUP_NAMES.includes(name as RollupName));

  if (unknown.length > 0) {
    throw new Error(
      `Unknown rollup ${unknown.join(', ')}; expected one of ${ROLLUP_NAMES.join(', ')}`,
    );
  }

  return requested as RollupName[];
};

export const recomputeRollupsHandler = async (
  event: RoutePayload<RecomputeRollupsRequest>,
): Promise<RecomputeRollupsResponse> => {
  const body = event.body ?? {};
  const names = chosenRollups(body.rollups);
  const idsByRelation = {
    donorId: collectIds(body.donorIds ?? []),
    companyId: collectIds(body.companyIds ?? []),
    appealId: collectIds(body.appealIds ?? []),
    appealSourceId: collectIds(body.appealSourceIds ?? []),
  };
  const client = createCoreApiClient();

  if (Object.values(idsByRelation).every((ids) => ids.length === 0)) {
    return { mode: 'full', results: await recomputeAllRollups(client, names) };
  }

  const targets = Object.fromEntries(
    names.map((name) => [ROLLUPS[name].relation, idsByRelation[ROLLUPS[name].relation]]),
  );

  return { mode: 'targeted', results: await recomputeRollups(client, targets) };
};

export default defineLogicFunction({
  universalIdentifier: '432c70a5-29c7-4870-8485-8e97c4d3e6e6',
  name: 'recompute-rollups',
  description:
    'Manually recomputes the giving rollups (donor, company, appeal, appeal source), for chosen records or the whole workspace, after imports, upgrades or repair work.',
  timeoutSeconds: 900,
  handler: recomputeRollupsHandler,
  httpRouteTriggerSettings: {
    path: '/rollups/recompute',
    httpMethod: 'POST',
    isAuthRequired: true,
  },
});
