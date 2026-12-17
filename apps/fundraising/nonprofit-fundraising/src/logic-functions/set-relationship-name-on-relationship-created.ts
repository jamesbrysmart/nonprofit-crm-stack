import {
  defineLogicFunction,
  type DatabaseEventBatchPayload,
  type ObjectRecordCreateEvent,
} from 'twenty-sdk/define';
import {
  RELATIONSHIP_OBJECT_UNIVERSAL_IDENTIFIER,
  SET_RELATIONSHIP_NAME_ON_RELATIONSHIP_CREATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { syncRelationshipNames } from 'src/relationships/relationship-name-sync';

// Covers every way a relationship can be created, including imports and the API.
const handler = async (
  batch: DatabaseEventBatchPayload<ObjectRecordCreateEvent<{ id?: string }>>,
) => syncRelationshipNames(batch.events.map((event) => event.recordId));

export default defineLogicFunction({
  universalIdentifier:
    SET_RELATIONSHIP_NAME_ON_RELATIONSHIP_CREATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'set-relationship-name-on-relationship-created',
  description: 'Names a new relationship from its people and relationship.',
  timeoutSeconds: 60,
  handler,
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier: RELATIONSHIP_OBJECT_UNIVERSAL_IDENTIFIER,
    action: 'created',
    batchMode: true,
  },
});
