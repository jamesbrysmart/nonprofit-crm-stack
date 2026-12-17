import {
  defineView,
  ViewKey,
} from 'twenty-sdk/define';
import {
  HOUSEHOLDS_VIEW_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_GIFT_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_LAST_GIFT_DATE_FIELD_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_LIFETIME_GIVING_FIELD_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_MEMBER_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_NAME_FIELD_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_OBJECT_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineView({
  universalIdentifier: HOUSEHOLDS_VIEW_UNIVERSAL_IDENTIFIER,
  name: 'Households',
  objectUniversalIdentifier: HOUSEHOLD_OBJECT_UNIVERSAL_IDENTIFIER,
  icon: 'IconHome',
  key: ViewKey.INDEX,
  position: 0,
  fields: [
    {
      universalIdentifier: '8407b098-e465-4c84-bc75-ffec3924d04a',
      fieldMetadataUniversalIdentifier:
        HOUSEHOLD_NAME_FIELD_UNIVERSAL_IDENTIFIER,
      position: 0,
      isVisible: true,
      size: 240,
    },
    {
      universalIdentifier: '6d3e9122-8ea8-4cd9-8b31-f7066c554390',
      fieldMetadataUniversalIdentifier:
        HOUSEHOLD_MEMBER_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
      position: 1,
      isVisible: true,
      size: 160,
    },
    {
      universalIdentifier: '2a8b6e21-e816-408a-91b1-999d285e951e',
      fieldMetadataUniversalIdentifier:
        HOUSEHOLD_LIFETIME_GIVING_FIELD_UNIVERSAL_IDENTIFIER,
      position: 2,
      isVisible: true,
      size: 160,
    },
    {
      universalIdentifier: 'a217c412-1f6b-436e-a779-f33f230111a1',
      fieldMetadataUniversalIdentifier:
        HOUSEHOLD_GIFT_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
      position: 3,
      isVisible: true,
      size: 120,
    },
    {
      universalIdentifier: 'ca0aa87d-9c83-4eb8-a590-ca24bcb49ad3',
      fieldMetadataUniversalIdentifier:
        HOUSEHOLD_LAST_GIFT_DATE_FIELD_UNIVERSAL_IDENTIFIER,
      position: 4,
      isVisible: true,
      size: 150,
    },
  ],
});
