import {
  defineView,
  ViewFilterOperand,
  ViewType,
} from 'twenty-sdk/define';
import {
  PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
  PERSON_RELATIONSHIPS_VIEW_UNIVERSAL_IDENTIFIER,
  RELATED_ORGANISATION_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
  RELATED_PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_END_DATE_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_NOTES_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_OBJECT_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_START_DATE_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineView({
  universalIdentifier: PERSON_RELATIONSHIPS_VIEW_UNIVERSAL_IDENTIFIER,
  name: 'Relationships of a person',
  objectUniversalIdentifier: RELATIONSHIP_OBJECT_UNIVERSAL_IDENTIFIER,
  icon: 'IconAffiliate',
  type: ViewType.TABLE_WIDGET,
  position: 102,
  fields: [
    {
      universalIdentifier: '1a92bfcf-cd4f-46be-93a2-10f6f898bc9f',
      fieldMetadataUniversalIdentifier:
        RELATIONSHIP_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
      position: 0,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: '593545b5-9320-43c7-a68b-9749cd4e3637',
      fieldMetadataUniversalIdentifier:
        RELATED_PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
      position: 1,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: '2cebfbc4-ecdb-42bb-983c-a6fc26f93701',
      fieldMetadataUniversalIdentifier:
        RELATED_ORGANISATION_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
      position: 2,
      isVisible: true,
      size: 200,
    },
    {
      universalIdentifier: '0201dd13-8078-46b3-8cda-b3135321e72e',
      fieldMetadataUniversalIdentifier:
        RELATIONSHIP_START_DATE_FIELD_UNIVERSAL_IDENTIFIER,
      position: 3,
      isVisible: true,
      size: 130,
    },
    {
      universalIdentifier: '822842f2-8670-435e-80ee-c1746997d8d3',
      fieldMetadataUniversalIdentifier:
        RELATIONSHIP_END_DATE_FIELD_UNIVERSAL_IDENTIFIER,
      position: 4,
      isVisible: true,
      size: 130,
    },
    {
      universalIdentifier: '91e15d67-7f12-4a3a-baab-bf09b969cead',
      fieldMetadataUniversalIdentifier:
        RELATIONSHIP_NOTES_FIELD_UNIVERSAL_IDENTIFIER,
      position: 5,
      isVisible: true,
      size: 240,
    },
  ],
  filters: [
    {
      universalIdentifier: 'dd185206-7778-4200-99fb-f2ff65b9e2e7',
      fieldMetadataUniversalIdentifier: PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
      operand: ViewFilterOperand.IS,
      value: JSON.stringify({
        isCurrentRecordSelected: true,
        isCurrentWorkspaceMemberSelected: false,
        selectedRecordIds: [],
      }),
    },
  ],
});
