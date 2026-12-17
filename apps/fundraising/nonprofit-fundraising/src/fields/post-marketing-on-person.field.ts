import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';
import { POST_MARKETING_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: POST_MARKETING_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  type: FieldType.SELECT,
  name: 'postMarketing',
  label: 'Post marketing',
  description:
    'Preference for marketing by post. Blank means no preference recorded.',
  icon: 'IconMailbox',
  options: [
    {
      id: '1b9a0e47-0758-470a-8edf-ddc7b0ca7636',
      value: 'ALLOWED',
      label: 'Allowed',
      position: 0,
      color: 'green',
    },
    {
      id: '8170498b-addb-46e2-8c53-11705566e974',
      value: 'NOT_ALLOWED',
      label: 'Not allowed',
      position: 1,
      color: 'red',
    },
  ],
});
