import {
  defineView,
  ViewFilterOperand,
  ViewType,
} from 'twenty-sdk/define';
import {
  PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
  PERSON_RELATED_TO_VIEW_UNIVERSAL_IDENTIFIER,
  RELATED_PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_END_DATE_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_NOTES_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_OBJECT_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_START_DATE_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineView({
  universalIdentifier: PERSON_RELATED_TO_VIEW_UNIVERSAL_IDENTIFIER,
  name: 'People related to a person',
  objectUniversalIdentifier: RELATIONSHIP_OBJECT_UNIVERSAL_IDENTIFIER,
  icon: 'IconAffiliate',
  type: ViewType.TABLE_WIDGET,
  position: 103,
  fields: [
    {
      universalIdentifier: '6a19edf1-aa02-4361-b21d-4413cfb0c2ab',
      fieldMetadataUniversalIdentifier:
        PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
      position: 0,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: '9665f91a-dcf6-49e4-8b17-e81c63cc434e',
      fieldMetadataUniversalIdentifier:
        RELATIONSHIP_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
      position: 1,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: 'bdfd5540-d92b-4e1b-87da-9e7df8aa5ba2',
      fieldMetadataUniversalIdentifier:
        RELATIONSHIP_START_DATE_FIELD_UNIVERSAL_IDENTIFIER,
      position: 2,
      isVisible: true,
      size: 130,
    },
    {
      universalIdentifier: '1aba32da-b72a-4daa-859b-1171422a1627',
      fieldMetadataUniversalIdentifier:
        RELATIONSHIP_END_DATE_FIELD_UNIVERSAL_IDENTIFIER,
      position: 3,
      isVisible: true,
      size: 130,
    },
    {
      universalIdentifier: '9d2f87aa-7683-4f93-91f1-96eed9db6c3f',
      fieldMetadataUniversalIdentifier:
        RELATIONSHIP_NOTES_FIELD_UNIVERSAL_IDENTIFIER,
      position: 4,
      isVisible: true,
      size: 240,
    },
  ],
  filters: [
    {
      universalIdentifier: '5b6a31f1-1081-4978-b927-e2cf9d2fbee6',
      fieldMetadataUniversalIdentifier: RELATED_PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
      operand: ViewFilterOperand.IS,
      value: JSON.stringify({
        isCurrentRecordSelected: true,
        isCurrentWorkspaceMemberSelected: false,
        selectedRecordIds: [],
      }),
    },
  ],
});
