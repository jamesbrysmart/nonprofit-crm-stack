import type { CoreApiClient } from 'twenty-client-sdk/core';
import { appealRollupDefinition, appealSourceRollupDefinition } from 'src/rollups/definitions/appeal-rollup-definitions';
import { companyRollupDefinition } from 'src/rollups/definitions/company-rollup-definition';
import { donorRollupDefinition } from 'src/rollups/definitions/donor-rollup-definition';
import {
  recomputeAllRollup,
  recomputeRollup,
  type RollupDefinition,
  type RollupRunResult,
} from 'src/rollups/rollup-engine';
import {
  collectIds,
  loadAllGifts,
  loadGiftsForTargets,
  type RollupTargetIds,
} from 'src/rollups/rollup-gifts';

// Entry point for every giving rollup: recompute the affected targets of all
// four rollups from one load of their gifts. A failure in one rollup doesn't
// stop the others; it is raised once they have all run, so the run is visibly
// failed and the nightly reconciliation repairs what was missed.

export const ROLLUPS = {
  donor: donorRollupDefinition,
  company: companyRollupDefinition,
  appeal: appealRollupDefinition,
  appealSource: appealSourceRollupDefinition,
} satisfies Record<string, RollupDefinition>;

export type RollupName = keyof typeof ROLLUPS;

export const ROLLUP_NAMES = Object.keys(ROLLUPS) as RollupName[];

export type RollupsRunResult = Partial<Record<RollupName, RollupRunResult>>;

const runEach = async (
  names: RollupName[],
  run: (name: RollupName) => Promise<RollupRunResult>,
): Promise<RollupsRunResult> => {
  const results: RollupsRunResult = {};
  const failures: string[] = [];

  for (const name of names) {
    try {
      results[name] = await run(name);
    } catch (error) {
      failures.push(`${name}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  if (failures.length > 0) {
    throw new Error(`Giving rollup recompute failed (${failures.join('; ')})`);
  }

  return results;
};

// Recomputes the given targets, keyed by gift relation.
export const recomputeRollups = async (
  client: CoreApiClient,
  targets: RollupTargetIds,
): Promise<RollupsRunResult> => {
  const names = ROLLUP_NAMES.filter(
    (name) => collectIds(targets[ROLLUPS[name].relation] ?? []).length > 0,
  );

  if (names.length === 0) {
    return {};
  }

  const gifts = await loadGiftsForTargets(client, targets);

  return runEach(names, (name) =>
    recomputeRollup(client, ROLLUPS[name], targets[ROLLUPS[name].relation] ?? [], gifts),
  );
};

// Recomputes every target of the chosen rollups from one load of all gifts.
export const recomputeAllRollups = async (
  client: CoreApiClient,
  names: RollupName[] = ROLLUP_NAMES,
): Promise<RollupsRunResult> => {
  const gifts = await loadAllGifts(
    client,
    names.map((name) => ROLLUPS[name].relation),
  );

  return runEach(names, (name) => recomputeAllRollup(client, ROLLUPS[name], gifts));
};

// The rollup targets a gift is linked to.
export const rollupTargetsOfGifts = (
  gifts: Array<Partial<Record<keyof RollupTargetIds, string | null | undefined>>>,
): RollupTargetIds => ({
  donorId: collectIds(gifts.map((gift) => gift.donorId)),
  companyId: collectIds(gifts.map((gift) => gift.companyId)),
  appealId: collectIds(gifts.map((gift) => gift.appealId)),
  appealSourceId: collectIds(gifts.map((gift) => gift.appealSourceId)),
});
