import {
  defineLogicFunction,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
  type DatabaseEventBatchPayload,
  type ObjectRecordDestroyEvent,
} from 'twenty-sdk/define';
import { createCoreApiClient } from 'src/core-api/rate-limit-retry';
import { companyIdsOfOpportunityEvents } from 'src/rollups/definitions/company-rollup-definition';
import { recomputeRollups } from 'src/rollups/recompute-rollups';

type OpportunityRollupEventRecord = {
  companyId?: string | null;
};

const handler = async (
  batch: DatabaseEventBatchPayload<
    ObjectRecordDestroyEvent<OpportunityRollupEventRecord>
  >,
) => {
  return recomputeRollups(createCoreApiClient(), {
    companyId: companyIdsOfOpportunityEvents(batch.events),
  });
};

export default defineLogicFunction({
  universalIdentifier: 'a321b980-3dca-4810-a788-53e9345a5a92',
  name: 'refresh-company-rollups-on-opportunity-destroyed',
  description:
    'Recomputes company rollup fields when an opportunity is permanently deleted.',
  timeoutSeconds: 60,
  handler,
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier:
      STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity.universalIdentifier,
    action: 'destroyed',
    batchMode: true,
  },
});
