import {
  defineView,
  ViewFilterOperand,
  ViewSortDirection,
  ViewType,
} from 'twenty-sdk/define';
import {
  DONOR_ON_GIFT_FIELD_UNIVERSAL_IDENTIFIER,
  GIFT_AMOUNT_FIELD_UNIVERSAL_IDENTIFIER,
  GIFT_DATE_FIELD_UNIVERSAL_IDENTIFIER,
  GIFT_NAME_FIELD_UNIVERSAL_IDENTIFIER,
  GIFT_OBJECT_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_GIFTS_VIEW_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineView({
  universalIdentifier: HOUSEHOLD_GIFTS_VIEW_UNIVERSAL_IDENTIFIER,
  name: 'Gifts from household members',
  objectUniversalIdentifier: GIFT_OBJECT_UNIVERSAL_IDENTIFIER,
  icon: 'IconGift',
  type: ViewType.TABLE_WIDGET,
  position: 103,
  fields: [
    {
      universalIdentifier: '57d2d9f6-91a3-4d71-bb16-5d37c10e927f',
      fieldMetadataUniversalIdentifier:
        GIFT_NAME_FIELD_UNIVERSAL_IDENTIFIER,
      position: 0,
      isVisible: true,
      size: 320,
    },
    {
      universalIdentifier: '843ff4f3-46d4-4852-b635-1a4add2f3189',
      fieldMetadataUniversalIdentifier:
        DONOR_ON_GIFT_FIELD_UNIVERSAL_IDENTIFIER,
      position: 1,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: '90ceb7c2-f5bd-4de5-897e-2773b75b00e6',
      fieldMetadataUniversalIdentifier:
        GIFT_AMOUNT_FIELD_UNIVERSAL_IDENTIFIER,
      position: 2,
      isVisible: true,
      size: 130,
    },
    {
      universalIdentifier: '9e46abe2-1a58-4fb4-88d3-168cae96f7ee',
      fieldMetadataUniversalIdentifier:
        GIFT_DATE_FIELD_UNIVERSAL_IDENTIFIER,
      position: 3,
      isVisible: true,
      size: 130,
    },
  ],
  filters: [
    {
      universalIdentifier: 'cb082380-2026-4890-a87d-e8c02d4eac9a',
      fieldMetadataUniversalIdentifier: DONOR_ON_GIFT_FIELD_UNIVERSAL_IDENTIFIER,
      relationTargetFieldMetadataUniversalIdentifier:
        HOUSEHOLD_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
      operand: ViewFilterOperand.IS,
      value: JSON.stringify({
        isCurrentRecordSelected: true,
        isCurrentWorkspaceMemberSelected: false,
        selectedRecordIds: [],
      }),
    },
  ],
  sorts: [
    {
      universalIdentifier: '74ddd4e0-f0d2-4a60-8614-8acd305f9141',
      fieldMetadataUniversalIdentifier: GIFT_DATE_FIELD_UNIVERSAL_IDENTIFIER,
      direction: ViewSortDirection.DESC,
    },
  ],
});
