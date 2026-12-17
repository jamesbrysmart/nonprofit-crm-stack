import {
  defineField,
  FieldType,
  OnDeleteAction,
  RelationType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';
import {
  HOUSEHOLD_OBJECT_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
  MEMBERS_ON_HOUSEHOLD_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: HOUSEHOLD_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  type: FieldType.RELATION,
  name: 'household',
  label: 'Household',
  description:
    'The household this person currently belongs to.',
  icon: 'IconHome',
  relationTargetObjectMetadataUniversalIdentifier: HOUSEHOLD_OBJECT_UNIVERSAL_IDENTIFIER,
  relationTargetFieldMetadataUniversalIdentifier:
    MEMBERS_ON_HOUSEHOLD_FIELD_UNIVERSAL_IDENTIFIER,
  universalSettings: {
    relationType: RelationType.MANY_TO_ONE,
    onDelete: OnDeleteAction.SET_NULL,
    joinColumnName: 'householdId',
  },
});
