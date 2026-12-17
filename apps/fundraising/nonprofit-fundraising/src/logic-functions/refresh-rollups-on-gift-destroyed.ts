import {
  defineLogicFunction,
  type DatabaseEventBatchPayload,
  type ObjectRecordDestroyEvent,
} from 'twenty-sdk/define';
import { GIFT_OBJECT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { createCoreApiClient } from 'src/core-api/rate-limit-retry';
import {
  rollupTargetsOfGiftEvents,
  type GiftEventRecord,
} from 'src/rollups/gift-events';
import { recomputeRollups } from 'src/rollups/recompute-rollups';

const handler = async (
  batch: DatabaseEventBatchPayload<ObjectRecordDestroyEvent<GiftEventRecord>>,
) => recomputeRollups(createCoreApiClient(), rollupTargetsOfGiftEvents(batch.events));

export default defineLogicFunction({
  universalIdentifier: 'c4e13483-e5a2-4869-a789-66edb22d35df',
  name: 'refresh-rollups-on-gift-destroyed',
  description:
    'Recomputes the giving rollups of the records a permanently deleted gift was linked to.',
  timeoutSeconds: 60,
  handler,
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier: GIFT_OBJECT_UNIVERSAL_IDENTIFIER,
    action: 'destroyed',
    batchMode: true,
  },
});
