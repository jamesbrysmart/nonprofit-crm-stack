import {
  defineLogicFunction,
  type DatabaseEventBatchPayload,
  type ObjectRecordDeleteEvent,
} from 'twenty-sdk/define';
import { GIFT_OBJECT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { createCoreApiClient } from 'src/core-api/rate-limit-retry';
import {
  rollupTargetsOfGiftEvents,
  type GiftEventRecord,
} from 'src/rollups/gift-events';
import { recomputeRollups } from 'src/rollups/recompute-rollups';

const handler = async (
  batch: DatabaseEventBatchPayload<ObjectRecordDeleteEvent<GiftEventRecord>>,
) => recomputeRollups(createCoreApiClient(), rollupTargetsOfGiftEvents(batch.events));

export default defineLogicFunction({
  universalIdentifier: 'adbbb333-b7b6-4ab4-9889-d9fe742e8bff',
  name: 'refresh-rollups-on-gift-deleted',
  description:
    'Recomputes the giving rollups of the records a deleted gift was linked to.',
  timeoutSeconds: 60,
  handler,
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier: GIFT_OBJECT_UNIVERSAL_IDENTIFIER,
    action: 'deleted',
    batchMode: true,
  },
});
