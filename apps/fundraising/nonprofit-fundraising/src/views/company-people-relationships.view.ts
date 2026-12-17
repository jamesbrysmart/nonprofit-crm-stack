import {
  defineView,
  ViewFilterOperand,
  ViewType,
} from 'twenty-sdk/define';
import {
  COMPANY_PEOPLE_RELATIONSHIPS_VIEW_UNIVERSAL_IDENTIFIER,
  PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
  RELATED_ORGANISATION_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_END_DATE_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_NOTES_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_OBJECT_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_START_DATE_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineView({
  universalIdentifier: COMPANY_PEOPLE_RELATIONSHIPS_VIEW_UNIVERSAL_IDENTIFIER,
  name: 'People related to an organisation',
  objectUniversalIdentifier: RELATIONSHIP_OBJECT_UNIVERSAL_IDENTIFIER,
  icon: 'IconAffiliate',
  type: ViewType.TABLE_WIDGET,
  position: 104,
  fields: [
    {
      universalIdentifier: '47417fee-7ae7-453c-b4a4-307dffaf09d4',
      fieldMetadataUniversalIdentifier:
        PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
      position: 0,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: '09fac7e4-c655-4174-b89c-d1e8e48e6698',
      fieldMetadataUniversalIdentifier:
        RELATIONSHIP_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
      position: 1,
      isVisible: true,
      size: 180,
    },
    {
      universalIdentifier: 'ac13fd38-a302-4602-8da8-14b6f9099d20',
      fieldMetadataUniversalIdentifier:
        RELATIONSHIP_START_DATE_FIELD_UNIVERSAL_IDENTIFIER,
      position: 2,
      isVisible: true,
      size: 130,
    },
    {
      universalIdentifier: '6242e621-a1a1-4dbe-b3d2-2582b1c61447',
      fieldMetadataUniversalIdentifier:
        RELATIONSHIP_END_DATE_FIELD_UNIVERSAL_IDENTIFIER,
      position: 3,
      isVisible: true,
      size: 130,
    },
    {
      universalIdentifier: '3649cdeb-e56d-4217-8383-e9bc72188b14',
      fieldMetadataUniversalIdentifier:
        RELATIONSHIP_NOTES_FIELD_UNIVERSAL_IDENTIFIER,
      position: 4,
      isVisible: true,
      size: 240,
    },
  ],
  filters: [
    {
      universalIdentifier: 'cfd25e51-dda8-435a-9a8e-3d676e042136',
      fieldMetadataUniversalIdentifier: RELATED_ORGANISATION_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
      operand: ViewFilterOperand.IS,
      value: JSON.stringify({
        isCurrentRecordSelected: true,
        isCurrentWorkspaceMemberSelected: false,
        selectedRecordIds: [],
      }),
    },
  ],
});
