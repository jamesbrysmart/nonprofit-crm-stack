import {
  defineLogicFunction,
  type DatabaseEventBatchPayload,
  type ObjectRecordRestoreEvent,
} from 'twenty-sdk/define';
import { GIFT_OBJECT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { createCoreApiClient } from 'src/core-api/rate-limit-retry';
import {
  rollupTargetsOfGiftEvents,
  type GiftEventRecord,
} from 'src/rollups/gift-events';
import { recomputeRollups } from 'src/rollups/recompute-rollups';

const handler = async (
  batch: DatabaseEventBatchPayload<ObjectRecordRestoreEvent<GiftEventRecord>>,
) => recomputeRollups(createCoreApiClient(), rollupTargetsOfGiftEvents(batch.events));

export default defineLogicFunction({
  universalIdentifier: '385fae71-1af9-45f9-96ec-76618fc54f5e',
  name: 'refresh-rollups-on-gift-restored',
  description:
    'Recomputes the giving rollups of the records a restored gift is linked to.',
  timeoutSeconds: 60,
  handler,
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier: GIFT_OBJECT_UNIVERSAL_IDENTIFIER,
    action: 'restored',
    batchMode: true,
  },
});
