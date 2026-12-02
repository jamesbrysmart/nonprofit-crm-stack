import {
  defineLogicFunction,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
  type DatabaseEventBatchPayload,
  type ObjectRecordCreateEvent,
} from 'twenty-sdk/define';
import {
  getAffectedCompanyIdsFromOpportunityCreate,
} from 'src/company-rollups/company-rollups';
import { createCoreApiClient } from 'src/core-api/rate-limit-retry';
import { recomputeRollups } from 'src/rollups/recompute-rollups';

type OpportunityRollupEventRecord = {
  companyId?: string | null;
};

const handler = async (
  batch: DatabaseEventBatchPayload<
    ObjectRecordCreateEvent<OpportunityRollupEventRecord>
  >,
) => {
  const companyIds = batch.events.flatMap(getAffectedCompanyIdsFromOpportunityCreate);

  return recomputeRollups(createCoreApiClient(), { companyId: companyIds });
};

export default defineLogicFunction({
  universalIdentifier: 'bf0576d8-8eb9-4be1-a6a5-0785cfe6b77c',
  name: 'refresh-company-rollups-on-opportunity-created',
  description:
    'Recomputes company rollup fields when an opportunity is created.',
  timeoutSeconds: 60,
  handler,
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier:
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity.universalIdentifier,
    action: 'created',
    batchMode: true,
  },
});
