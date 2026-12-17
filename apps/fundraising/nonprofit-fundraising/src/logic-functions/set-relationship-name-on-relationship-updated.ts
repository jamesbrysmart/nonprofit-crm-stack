import {
  defineLogicFunction,
  type DatabaseEventBatchPayload,
  type ObjectRecordUpdateEvent,
} from 'twenty-sdk/define';
import {
  PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
  RELATED_ORGANISATION_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
  RELATED_PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_OBJECT_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
  SET_RELATIONSHIP_NAME_ON_RELATIONSHIP_UPDATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { syncRelationshipNames } from 'src/relationships/relationship-name-sync';

const handler = async (
  batch: DatabaseEventBatchPayload<ObjectRecordUpdateEvent<{ id?: string }>>,
) => syncRelationshipNames(batch.events.map((event) => event.recordId));

export default defineLogicFunction({
  universalIdentifier:
    SET_RELATIONSHIP_NAME_ON_RELATIONSHIP_UPDATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'set-relationship-name-on-relationship-updated',
  description: 'Renames a relationship when its people, organisation or relationship change.',
  timeoutSeconds: 60,
  handler,
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier: RELATIONSHIP_OBJECT_UNIVERSAL_IDENTIFIER,
    action: 'updated',
    batchMode: true,
    watchedFieldUniversalIdentifiers: [
      PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
      RELATIONSHIP_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
      RELATED_PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
      RELATED_ORGANISATION_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
    ],
  },
});
