import { defineLogicFunction } from 'twenty-sdk/define';
import { RUN_ROLLUP_RECONCILIATION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { createCoreApiClient } from 'src/core-api/rate-limit-retry';
import { recomputeAllRollups } from 'src/rollups/recompute-rollups';

// Repairs drift the triggers missed (for example jobs over Twenty's trigger
// rate limit) and moves Company's next deadline and funding period end on as
// dates pass. All four rollups share one load of every gift.
const handler = async () => recomputeAllRollups(createCoreApiClient());

export default defineLogicFunction({
  universalIdentifier:
    RUN_ROLLUP_RECONCILIATION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'run-rollup-reconciliation',
  description:
    'Rebuilds the donor, company, appeal and appeal source giving rollups from committed gifts and opportunities. Enqueued by the nightly schedule.',
  timeoutSeconds: 900,
  handler,
});
