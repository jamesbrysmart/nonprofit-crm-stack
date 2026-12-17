import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';
import { EMAIL_MARKETING_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: EMAIL_MARKETING_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  type: FieldType.SELECT,
  name: 'emailMarketing',
  label: 'Email marketing',
  description:
    "Preference for marketing by email. Blank means no preference recorded. Changing this does not update Twenty's campaign unsubscribe list.",
  icon: 'IconMail',
  options: [
    {
      id: '08161f71-4e9e-4979-81c9-1a89b6c61efa',
      value: 'ALLOWED',
      label: 'Allowed',
      position: 0,
      color: 'green',
    },
    {
      id: 'de179089-96a9-4df1-bfaa-121ffdab4a4e',
      value: 'NOT_ALLOWED',
      label: 'Not allowed',
      position: 1,
      color: 'red',
    },
  ],
});
