import {
  defineObject,
  FieldType,
} from 'twenty-sdk/define';
import {
  RELATIONSHIP_END_DATE_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_NAME_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_NOTES_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_OBJECT_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_START_DATE_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineObject({
  universalIdentifier: RELATIONSHIP_OBJECT_UNIVERSAL_IDENTIFIER,
  nameSingular: 'relationship',
  namePlural: 'relationships',
  labelSingular: 'Relationship',
  labelPlural: 'Relationships',
  description:
    'How a person is connected to another person or to an organisation.',
  icon: 'IconAffiliate',
  labelIdentifierFieldMetadataUniversalIdentifier:
    RELATIONSHIP_NAME_FIELD_UNIVERSAL_IDENTIFIER,
  fields: [
    {
      universalIdentifier: RELATIONSHIP_NAME_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldType.TEXT,
      name: 'name',
      label: 'Name',
      description:
        'Written automatically from the people and the relationship.',
      icon: 'IconAbc',
      isUIEditable: false,
    },
    {
      universalIdentifier: RELATIONSHIP_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldType.SELECT,
      name: 'relationshipType',
      label: 'Relationship',
      description:
        'How they are connected, reading from the person to the related person or organisation.',
      icon: 'IconAffiliate',
      isNullable: true,
      options: [
        {
          id: '69af97e4-4c6c-4a24-a85c-585923277456',
          value: 'PARENT_OF',
          label: 'Parent of',
          position: 0,
          color: 'blue',
        },
        {
          id: 'f6c0fa9d-d5c1-469c-beff-b98542de90b4',
          value: 'CHILD_OF',
          label: 'Child of',
          position: 1,
          color: 'sky',
        },
        {
          id: '4318001c-cfcc-446c-b2f4-6115c36f9957',
          value: 'SPOUSE_OR_PARTNER_OF',
          label: 'Spouse or partner of',
          position: 2,
          color: 'pink',
        },
        {
          id: '3008acdb-9b81-4ecb-8c16-22d5976293e7',
          value: 'SIBLING_OF',
          label: 'Sibling of',
          position: 3,
          color: 'turquoise',
        },
        {
          id: '779dd170-f03b-42e3-90e1-ec818a164a14',
          value: 'RELATIVE_OF',
          label: 'Relative of',
          position: 4,
          color: 'purple',
        },
        {
          id: '6fbf4879-f5ba-4686-b4ed-23df3a4f8e39',
          value: 'FRIEND_OF',
          label: 'Friend of',
          position: 5,
          color: 'green',
        },
        {
          id: 'ec5bb304-b120-46c4-84b1-6c8315490ac0',
          value: 'COLLEAGUE_OF',
          label: 'Colleague of',
          position: 6,
          color: 'yellow',
        },
        {
          id: 'efdb89d9-6707-4b47-ac03-1f7bc4f2263b',
          value: 'INTRODUCED_BY',
          label: 'Introduced by',
          position: 7,
          color: 'orange',
        },
        {
          id: '33e9a727-51fc-412e-b3c6-f7f67abccc05',
          value: 'TRUSTEE_OF',
          label: 'Trustee of',
          position: 8,
          color: 'red',
        },
        {
          id: '5f08a880-cdaf-43ca-8053-b7083de247bd',
          value: 'ADVISER_TO',
          label: 'Adviser to',
          position: 9,
          color: 'orange',
        },
        {
          id: '4ccd6037-f3e3-4de9-9664-bee8e1102632',
          value: 'VOLUNTEER_AT',
          label: 'Volunteer at',
          position: 10,
          color: 'green',
        },
        {
          id: '3e6f34c1-603f-42b2-ab2b-f56eceec0ab6',
          value: 'MAIN_CONTACT_FOR',
          label: 'Main contact for',
          position: 11,
          color: 'blue',
        },
      ],
    },
    {
      universalIdentifier: RELATIONSHIP_START_DATE_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldType.DATE,
      name: 'startDate',
      label: 'Start date',
      description:
        'When the relationship began, if known.',
      icon: 'IconCalendarPlus',
      isNullable: true,
    },
    {
      universalIdentifier: RELATIONSHIP_END_DATE_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldType.DATE,
      name: 'endDate',
      label: 'End date',
      description:
        'When the relationship ended. Leave empty while it is current.',
      icon: 'IconCalendarMinus',
      isNullable: true,
    },
    {
      universalIdentifier: RELATIONSHIP_NOTES_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldType.TEXT,
      name: 'notes',
      label: 'Notes',
      description:
        'Short context, such as "Founding partner".',
      icon: 'IconNotes',
      isNullable: true,
    },
  ],
});
