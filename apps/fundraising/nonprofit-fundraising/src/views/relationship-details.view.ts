import {
  defineView,
  ViewType,
} from 'twenty-sdk/define';
import {
  PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
  RELATED_ORGANISATION_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
  RELATED_PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_DETAILS_VIEW_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_END_DATE_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_NOTES_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_OBJECT_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_START_DATE_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineView({
  universalIdentifier: RELATIONSHIP_DETAILS_VIEW_UNIVERSAL_IDENTIFIER,
  name: 'Relationship details fields',
  objectUniversalIdentifier: RELATIONSHIP_OBJECT_UNIVERSAL_IDENTIFIER,
  icon: 'IconListDetails',
  type: ViewType.FIELDS_WIDGET,
  position: 101,
  fields: [
    {
      universalIdentifier: '6bb9982e-4cf9-47ee-b5ac-39e26ee47792',
      fieldMetadataUniversalIdentifier:
        PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
      position: 0,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: '5606221d-42d5-4247-a30e-ad9e2a87117f',
      fieldMetadataUniversalIdentifier:
        RELATIONSHIP_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
      position: 1,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: '0659bd44-ada2-4501-83f9-13721a67865b',
      fieldMetadataUniversalIdentifier:
        RELATED_PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
      position: 2,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: '3148b6c3-292e-47e9-a5f9-c0c3f5b90b2f',
      fieldMetadataUniversalIdentifier:
        RELATED_ORGANISATION_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
      position: 3,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: '825af48d-319d-4b6f-b88a-c0221be7df9f',
      fieldMetadataUniversalIdentifier:
        RELATIONSHIP_START_DATE_FIELD_UNIVERSAL_IDENTIFIER,
      position: 4,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: 'c8c67c51-8167-401a-8f3e-38318792aac2',
      fieldMetadataUniversalIdentifier:
        RELATIONSHIP_END_DATE_FIELD_UNIVERSAL_IDENTIFIER,
      position: 5,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: '0f4e62a3-24f3-4be3-b12a-18b54f3eb3e3',
      fieldMetadataUniversalIdentifier:
        RELATIONSHIP_NOTES_FIELD_UNIVERSAL_IDENTIFIER,
      position: 6,
      isVisible: true,
      size: 180,
    },
  ],
});
