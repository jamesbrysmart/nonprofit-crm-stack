import {
  defineView,
  ViewType,
} from 'twenty-sdk/define';
import {
  HOUSEHOLD_DETAILS_VIEW_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_GIFT_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_LAST_GIFT_DATE_FIELD_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_LIFETIME_GIVING_FIELD_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_MEMBER_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_NAME_FIELD_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_OBJECT_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineView({
  universalIdentifier: HOUSEHOLD_DETAILS_VIEW_UNIVERSAL_IDENTIFIER,
  name: 'Household details fields',
  objectUniversalIdentifier: HOUSEHOLD_OBJECT_UNIVERSAL_IDENTIFIER,
  icon: 'IconListDetails',
  type: ViewType.FIELDS_WIDGET,
  position: 101,
  fields: [
    {
      universalIdentifier: '29245dc2-6dc3-497c-bbcc-02b5d9791f2c',
      fieldMetadataUniversalIdentifier:
        HOUSEHOLD_NAME_FIELD_UNIVERSAL_IDENTIFIER,
      position: 0,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: '5336b01c-5455-45d0-a607-c74d94124bf4',
      fieldMetadataUniversalIdentifier:
        HOUSEHOLD_MEMBER_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
      position: 1,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: '65aee8c2-038c-4730-890a-f5e17cb9699e',
      fieldMetadataUniversalIdentifier:
        HOUSEHOLD_LIFETIME_GIVING_FIELD_UNIVERSAL_IDENTIFIER,
      position: 2,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: 'a0e2ff25-a9f0-49ac-9d26-f39b56ff5991',
      fieldMetadataUniversalIdentifier:
        HOUSEHOLD_GIFT_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
      position: 3,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: '09873fa8-c4e3-4fe2-a85f-c27bc0ec6a35',
      fieldMetadataUniversalIdentifier:
        HOUSEHOLD_LAST_GIFT_DATE_FIELD_UNIVERSAL_IDENTIFIER,
      position: 4,
      isVisible: true,
      size: 180,
    },
  ],
});
