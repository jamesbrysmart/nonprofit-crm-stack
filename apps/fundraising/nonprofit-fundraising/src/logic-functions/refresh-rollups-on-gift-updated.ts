import {
  defineLogicFunction,
  type DatabaseEventBatchPayload,
  type ObjectRecordUpdateEvent,
} from 'twenty-sdk/define';
import {
  APPEAL_ON_GIFT_FIELD_UNIVERSAL_IDENTIFIER,
  APPEAL_SOURCE_ON_GIFT_FIELD_UNIVERSAL_IDENTIFIER,
  COMPANY_ON_GIFT_FIELD_UNIVERSAL_IDENTIFIER,
  DONOR_ON_GIFT_FIELD_UNIVERSAL_IDENTIFIER,
  GIFT_AMOUNT_FIELD_UNIVERSAL_IDENTIFIER,
  GIFT_DATE_FIELD_UNIVERSAL_IDENTIFIER,
  GIFT_OBJECT_UNIVERSAL_IDENTIFIER,
  GIFT_REFUNDED_AMOUNT_FIELD_UNIVERSAL_IDENTIFIER,
  GIFT_REPORTING_AMOUNT_FIELD_UNIVERSAL_IDENTIFIER,
  GIFT_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { createCoreApiClient } from 'src/core-api/rate-limit-retry';
import {
  rollupTargetsOfGiftUpdates,
  type GiftEventRecord,
} from 'src/rollups/gift-events';
import { recomputeRollups } from 'src/rollups/recompute-rollups';

const handler = async (
  batch: DatabaseEventBatchPayload<ObjectRecordUpdateEvent<GiftEventRecord>>,
) => recomputeRollups(createCoreApiClient(), rollupTargetsOfGiftUpdates(batch.events));

export default defineLogicFunction({
  universalIdentifier: '471113a9-0569-4f33-95b4-51822df1d730',
  name: 'refresh-rollups-on-gift-updated',
  description:
    'Recomputes the giving rollups a gift change can affect, for the records the gift was linked to before and after the change.',
  timeoutSeconds: 60,
  handler,
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier: GIFT_OBJECT_UNIVERSAL_IDENTIFIER,
    action: 'updated',
    batchMode: true,
    // Every gift field a rollup reads (rollups/gift-events.ts).
    watchedFieldUniversalIdentifiers: [
      GIFT_AMOUNT_FIELD_UNIVERSAL_IDENTIFIER,
      GIFT_REPORTING_AMOUNT_FIELD_UNIVERSAL_IDENTIFIER,
      GIFT_REFUNDED_AMOUNT_FIELD_UNIVERSAL_IDENTIFIER,
      GIFT_DATE_FIELD_UNIVERSAL_IDENTIFIER,
      GIFT_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
      DONOR_ON_GIFT_FIELD_UNIVERSAL_IDENTIFIER,
      COMPANY_ON_GIFT_FIELD_UNIVERSAL_IDENTIFIER,
      APPEAL_ON_GIFT_FIELD_UNIVERSAL_IDENTIFIER,
      APPEAL_SOURCE_ON_GIFT_FIELD_UNIVERSAL_IDENTIFIER,
    ],
  },
});
