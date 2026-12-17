import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';
import { SUPPORTER_ROLES_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: SUPPORTER_ROLES_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  type: FieldType.MULTI_SELECT,
  name: 'supporterRoles',
  label: 'Supporter roles',
  description:
    'Roles this person holds in your organisation. Use Relationships for roles elsewhere.',
  icon: 'IconUserStar',
  options: [
    {
      id: 'a1310eb8-0df7-453d-96b0-a4f94a3f1eb9',
      value: 'TRUSTEE',
      label: 'Trustee',
      position: 0,
      color: 'blue',
    },
    {
      id: '140b5233-3d2f-4cd2-bf52-cbdbffef9242',
      value: 'PATRON',
      label: 'Patron',
      position: 1,
      color: 'purple',
    },
    {
      id: '2b45aa9e-a2fa-47f3-86d7-55b400753816',
      value: 'AMBASSADOR',
      label: 'Ambassador',
      position: 2,
      color: 'turquoise',
    },
    {
      id: '2f5a122f-8450-47e9-89c8-f7fa016e33c4',
      value: 'VOLUNTEER',
      label: 'Volunteer',
      position: 3,
      color: 'green',
    },
    {
      id: 'd87f20e1-672e-4497-be46-505a9882e0ba',
      value: 'STAFF',
      label: 'Staff',
      position: 4,
      color: 'orange',
    },
    {
      id: 'f89456dc-5eb8-4ac5-a198-328cfa70a641',
      value: 'ADVISER',
      label: 'Adviser',
      position: 5,
      color: 'sky',
    },
    {
      id: '3351e36d-c366-441d-8b53-d30078555b07',
      value: 'PRESS_CONTACT',
      label: 'Press contact',
      position: 6,
      color: 'pink',
    },
  ],
});
