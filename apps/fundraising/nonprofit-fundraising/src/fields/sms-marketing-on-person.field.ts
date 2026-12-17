import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';
import { SMS_MARKETING_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: SMS_MARKETING_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  type: FieldType.SELECT,
  name: 'smsMarketing',
  label: 'SMS marketing',
  description:
    'Preference for marketing by text message. Blank means no preference recorded.',
  icon: 'IconMessage',
  options: [
    {
      id: '12390cd1-7a4c-4a01-84ff-40bbb5c5ea81',
      value: 'ALLOWED',
      label: 'Allowed',
      position: 0,
      color: 'green',
    },
    {
      id: '98255a23-8035-4528-a624-4f92906c0a0b',
      value: 'NOT_ALLOWED',
      label: 'Not allowed',
      position: 1,
      color: 'red',
    },
  ],
});
