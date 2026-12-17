import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';
import { PHONE_MARKETING_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: PHONE_MARKETING_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  type: FieldType.SELECT,
  name: 'phoneMarketing',
  label: 'Phone marketing',
  description:
    'Preference for marketing by phone. Blank means no preference recorded.',
  icon: 'IconPhone',
  options: [
    {
      id: 'cdca387d-febb-460b-9cc7-605ac82a1a37',
      value: 'ALLOWED',
      label: 'Allowed',
      position: 0,
      color: 'green',
    },
    {
      id: '09e2ea88-d130-47d7-b201-0081a226e2b1',
      value: 'NOT_ALLOWED',
      label: 'Not allowed',
      position: 1,
      color: 'red',
    },
  ],
});
