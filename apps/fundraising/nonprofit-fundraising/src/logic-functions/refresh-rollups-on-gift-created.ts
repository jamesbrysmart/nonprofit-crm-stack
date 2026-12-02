import {
  defineLogicFunction,
  type DatabaseEventBatchPayload,
  type ObjectRecordCreateEvent,
} from 'twenty-sdk/define';
import { GIFT_OBJECT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { createCoreApiClient } from 'src/core-api/rate-limit-retry';
import {
  rollupTargetsOfGiftEvents,
  type GiftEventRecord,
} from 'src/rollups/gift-events';
import { recomputeRollups } from 'src/rollups/recompute-rollups';

const handler = async (
  batch: DatabaseEventBatchPayload<ObjectRecordCreateEvent<GiftEventRecord>>,
) => recomputeRollups(createCoreApiClient(), rollupTargetsOfGiftEvents(batch.events));

export default defineLogicFunction({
  universalIdentifier: '045e03e3-09c7-4cdc-8dc5-e4dc10d5d7bd',
  name: 'refresh-rollups-on-gift-created',
  description:
    'Recomputes the giving rollups of the donor, company, appeal and appeal source a new gift is linked to, whichever route created it.',
  timeoutSeconds: 60,
  handler,
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier: GIFT_OBJECT_UNIVERSAL_IDENTIFIER,
    action: 'created',
    batchMode: true,
  },
});
