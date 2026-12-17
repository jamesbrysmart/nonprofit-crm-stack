import {
  defineView,
  ViewKey,
} from 'twenty-sdk/define';
import {
  PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
  RELATED_ORGANISATION_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
  RELATED_PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIPS_VIEW_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_END_DATE_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_NAME_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_NOTES_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_OBJECT_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_START_DATE_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineView({
  universalIdentifier: RELATIONSHIPS_VIEW_UNIVERSAL_IDENTIFIER,
  name: 'Relationships',
  objectUniversalIdentifier: RELATIONSHIP_OBJECT_UNIVERSAL_IDENTIFIER,
  icon: 'IconAffiliate',
  key: ViewKey.INDEX,
  position: 0,
  fields: [
    {
      universalIdentifier: '367caef6-9a12-48a5-b91b-dd5ad45cec8e',
      fieldMetadataUniversalIdentifier:
        RELATIONSHIP_NAME_FIELD_UNIVERSAL_IDENTIFIER,
      position: 0,
      isVisible: true,
      size: 320,
    },
    {
      universalIdentifier: '878df981-0d5e-4c6e-b84d-307dd342e06e',
      fieldMetadataUniversalIdentifier:
        PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
      position: 1,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: '9b4d4784-bd92-42e4-8f3c-a54f02ba4ba9',
      fieldMetadataUniversalIdentifier:
        RELATIONSHIP_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
      position: 2,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: '45e15a53-4398-46c3-9bd5-7ce7c92fb7bf',
      fieldMetadataUniversalIdentifier:
        RELATED_PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
      position: 3,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: 'c03fd95e-3c91-4a0f-b31b-1b5bcc99b350',
      fieldMetadataUniversalIdentifier:
        RELATED_ORGANISATION_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
      position: 4,
      isVisible: true,
      size: 200,
    },
    {
      universalIdentifier: '3ad7ff5a-67ac-4c07-b4a4-fa30196af08b',
      fieldMetadataUniversalIdentifier:
        RELATIONSHIP_START_DATE_FIELD_UNIVERSAL_IDENTIFIER,
      position: 5,
      isVisible: true,
      size: 130,
    },
    {
      universalIdentifier: '6a4f5611-fe24-420d-89d3-c0dd90e4d833',
      fieldMetadataUniversalIdentifier:
        RELATIONSHIP_END_DATE_FIELD_UNIVERSAL_IDENTIFIER,
      position: 6,
      isVisible: true,
      size: 130,
    },
    {
      universalIdentifier: '1f851bff-9a24-4d31-865a-3468b11a7704',
      fieldMetadataUniversalIdentifier:
        RELATIONSHIP_NOTES_FIELD_UNIVERSAL_IDENTIFIER,
      position: 7,
      isVisible: true,
      size: 240,
    },
  ],
});
