import {
  defineLogicFunction,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
  type DatabaseEventBatchPayload,
  type ObjectRecordRestoreEvent,
} from 'twenty-sdk/define';
import {
  getAffectedCompanyIdsFromOpportunityRestore,
} from 'src/company-rollups/company-rollups';
import { createCoreApiClient } from 'src/core-api/rate-limit-retry';
import { recomputeRollups } from 'src/rollups/recompute-rollups';

type OpportunityRollupEventRecord = {
  companyId?: string | null;
};

const handler = async (
  batch: DatabaseEventBatchPayload<
    ObjectRecordRestoreEvent<OpportunityRollupEventRecord>
  >,
) => {
  const companyIds = batch.events.flatMap(getAffectedCompanyIdsFromOpportunityRestore);

  return recomputeRollups(createCoreApiClient(), { companyId: companyIds });
};

export default defineLogicFunction({
  universalIdentifier: 'bdd3ceed-d1ce-45ef-9490-7b522c19aeec',
  name: 'refresh-company-rollups-on-opportunity-restored',
  description:
    'Recomputes company rollup fields when an opportunity is restored.',
  timeoutSeconds: 60,
  handler,
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier:
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity.universalIdentifier,
    action: 'restored',
    batchMode: true,
  },
});
