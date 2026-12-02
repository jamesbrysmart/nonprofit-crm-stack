import {
  defineLogicFunction,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
  type DatabaseEventBatchPayload,
  type ObjectRecordDeleteEvent,
} from 'twenty-sdk/define';
import {
  getAffectedCompanyIdsFromOpportunityDelete,
} from 'src/company-rollups/company-rollups';
import { createCoreApiClient } from 'src/core-api/rate-limit-retry';
import { recomputeRollups } from 'src/rollups/recompute-rollups';

type OpportunityRollupEventRecord = {
  companyId?: string | null;
};

const handler = async (
  batch: DatabaseEventBatchPayload<
    ObjectRecordDeleteEvent<OpportunityRollupEventRecord>
  >,
) => {
  const companyIds = batch.events.flatMap(getAffectedCompanyIdsFromOpportunityDelete);

  return recomputeRollups(createCoreApiClient(), { companyId: companyIds });
};

export default defineLogicFunction({
  universalIdentifier: 'd87a358b-1cf1-4018-b788-65234b09d4f9',
  name: 'refresh-company-rollups-on-opportunity-deleted',
  description:
    'Recomputes company rollup fields when an opportunity is deleted.',
  timeoutSeconds: 60,
  handler,
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier:
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity.universalIdentifier,
    action: 'deleted',
    batchMode: true,
  },
});
