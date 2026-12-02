import {
  defineLogicFunction,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
  type DatabaseEventBatchPayload,
  type ObjectRecordDeleteEvent,
} from 'twenty-sdk/define';
import { createCoreApiClient } from 'src/core-api/rate-limit-retry';
import { companyIdsOfOpportunityEvents } from 'src/rollups/definitions/company-rollup-definition';
import { recomputeRollups } from 'src/rollups/recompute-rollups';

type OpportunityRollupEventRecord = {
  companyId?: string | null;
};

const handler = async (
  batch: DatabaseEventBatchPayload<
    ObjectRecordDeleteEvent<OpportunityRollupEventRecord>
  >,
) => {
  return recomputeRollups(createCoreApiClient(), {
    companyId: companyIdsOfOpportunityEvents(batch.events),
  });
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
