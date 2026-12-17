import {
  definePageLayout,
  PageLayoutTabLayoutMode,
} from 'twenty-sdk/define';
import {
  PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
  RELATED_ORGANISATION_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
  RELATED_PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_END_DATE_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_NOTES_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_OBJECT_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_START_DATE_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default definePageLayout({
  universalIdentifier: '69350aad-4dd7-40b6-a2c0-d7ef3e1e7f5e',
  name: 'Relationship Form',
  type: 'RECORD_FORM',
  objectUniversalIdentifier: RELATIONSHIP_OBJECT_UNIVERSAL_IDENTIFIER,
  tabs: [
    {
      universalIdentifier: 'c3f21597-d901-4d4d-a3c7-8b673dcedf9d',
      title: 'Relationship',
      position: 0,
      icon: 'IconAffiliate',
      layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
      widgets: [
        {
          universalIdentifier: '1fe402e6-cf9e-430c-b432-d87e08ad8167',
          title: 'Person',
          type: 'FORM_FIELD',
          configuration: {
            configurationType: 'FORM_FIELD',
            fieldMetadataId:
              PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
          },
        },
        {
          universalIdentifier: '1bf04957-e06c-4027-bdbc-740a3a6491ee',
          title: 'Relationship',
          type: 'FORM_FIELD',
          configuration: {
            configurationType: 'FORM_FIELD',
            fieldMetadataId: RELATIONSHIP_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
          },
        },
        {
          universalIdentifier: 'd245251a-4c3b-484d-aecd-05f8d0120e20',
          title: 'Related person',
          type: 'FORM_FIELD',
          configuration: {
            configurationType: 'FORM_FIELD',
            fieldMetadataId:
              RELATED_PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
          },
        },
        {
          universalIdentifier: 'd1ca1907-1fab-431c-91ce-229a21b223d6',
          title: 'Related organisation',
          type: 'FORM_FIELD',
          configuration: {
            configurationType: 'FORM_FIELD',
            fieldMetadataId:
              RELATED_ORGANISATION_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
          },
        },
        {
          universalIdentifier: '94ae965e-6f9c-4ae4-af5e-02bb252208d8',
          title: 'Start date',
          type: 'FORM_FIELD',
          configuration: {
            configurationType: 'FORM_FIELD',
            fieldMetadataId:
              RELATIONSHIP_START_DATE_FIELD_UNIVERSAL_IDENTIFIER,
          },
        },
        {
          universalIdentifier: 'aa41efe9-1610-4d79-b453-cafa72860b76',
          title: 'End date',
          type: 'FORM_FIELD',
          configuration: {
            configurationType: 'FORM_FIELD',
            fieldMetadataId: RELATIONSHIP_END_DATE_FIELD_UNIVERSAL_IDENTIFIER,
          },
        },
        {
          universalIdentifier: '583ef750-c089-47eb-9283-1bcbeb87177e',
          title: 'Notes',
          type: 'FORM_FIELD',
          configuration: {
            configurationType: 'FORM_FIELD',
            fieldMetadataId: RELATIONSHIP_NOTES_FIELD_UNIVERSAL_IDENTIFIER,
          },
        },
      ],
    },
  ],
});
