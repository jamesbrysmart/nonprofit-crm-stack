import {
  defineField,
  FieldType,
  OnDeleteAction,
  RelationType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';
import {
  PEOPLE_RELATIONSHIPS_ON_COMPANY_FIELD_UNIVERSAL_IDENTIFIER,
  RELATED_ORGANISATION_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_OBJECT_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: RELATED_ORGANISATION_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    RELATIONSHIP_OBJECT_UNIVERSAL_IDENTIFIER,
  type: FieldType.RELATION,
  name: 'relatedOrganisation',
  label: 'Related organisation',
  description:
    'The organisation, when the relationship is with an organisation.',
  icon: 'IconBuildingSkyscraper',
  relationTargetObjectMetadataUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company.universalIdentifier,
  relationTargetFieldMetadataUniversalIdentifier:
    PEOPLE_RELATIONSHIPS_ON_COMPANY_FIELD_UNIVERSAL_IDENTIFIER,
  universalSettings: {
    relationType: RelationType.MANY_TO_ONE,
    onDelete: OnDeleteAction.CASCADE,
    joinColumnName: 'relatedOrganisationId',
  },
});
