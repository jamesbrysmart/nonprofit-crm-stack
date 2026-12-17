import {
  defineField,
  FieldType,
  RelationType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';
import {
  HOUSEHOLD_OBJECT_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
  MEMBERS_ON_HOUSEHOLD_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: MEMBERS_ON_HOUSEHOLD_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier: HOUSEHOLD_OBJECT_UNIVERSAL_IDENTIFIER,
  type: FieldType.RELATION,
  name: 'members',
  label: 'Members',
  icon: 'IconUsers',
  relationTargetObjectMetadataUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  relationTargetFieldMetadataUniversalIdentifier:
    HOUSEHOLD_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
  universalSettings: {
    relationType: RelationType.ONE_TO_MANY,
  },
});
