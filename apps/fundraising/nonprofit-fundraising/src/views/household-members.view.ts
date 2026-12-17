import {
  defineView,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
  ViewFilterOperand,
  ViewType,
} from 'twenty-sdk/define';
import {
  GIFT_COUNT_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_MEMBERS_VIEW_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
  LAST_GIFT_DATE_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
  LIFETIME_GIFT_AMOUNT_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineView({
  universalIdentifier: HOUSEHOLD_MEMBERS_VIEW_UNIVERSAL_IDENTIFIER,
  name: 'Members of a household',
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  icon: 'IconUsers',
  type: ViewType.TABLE_WIDGET,
  position: 102,
  fields: [
    {
      universalIdentifier: '0cd6d1c1-8242-4c35-bffc-2273da3ab6e7',
      fieldMetadataUniversalIdentifier:
        STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.fields.name.universalIdentifier,
      position: 0,
      isVisible: true,
      size: 200,
    },
    {
      universalIdentifier: '388aff3b-ea4f-4347-935e-c33585cfe532',
      fieldMetadataUniversalIdentifier:
        STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.fields.emails.universalIdentifier,
      position: 1,
      isVisible: true,
      size: 220,
    },
    {
      universalIdentifier: '7f053d24-bf31-4280-bccc-7cc1919ff816',
      fieldMetadataUniversalIdentifier:
        LIFETIME_GIFT_AMOUNT_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
      position: 2,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: '50e2055b-7426-4302-b948-4d1b4d359674',
      fieldMetadataUniversalIdentifier:
        GIFT_COUNT_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
      position: 3,
      isVisible: true,
      size: 120,
    },
    {
      universalIdentifier: '0ed4d5fd-1fe7-4c61-a016-d21d00190293',
      fieldMetadataUniversalIdentifier:
        LAST_GIFT_DATE_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
      position: 4,
      isVisible: true,
      size: 150,
    },
  ],
  filters: [
    {
      universalIdentifier: '7bc31a25-586e-41da-b4c1-9e14d25ca40f',
      fieldMetadataUniversalIdentifier: HOUSEHOLD_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
      operand: ViewFilterOperand.IS,
      value: JSON.stringify({
        isCurrentRecordSelected: true,
        isCurrentWorkspaceMemberSelected: false,
        selectedRecordIds: [],
      }),
    },
  ],
});
