import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';
import { ORGANISATION_TYPE_ON_COMPANY_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: ORGANISATION_TYPE_ON_COMPANY_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company.universalIdentifier,
  type: FieldType.SELECT,
  name: 'organisationType',
  label: 'Organisation type',
  description:
    'What kind of organisation this is.',
  icon: 'IconCategory',
  options: [
    {
      id: '5f41f3c9-e53d-452c-9768-f1bb9a8e2e20',
      value: 'TRUST_OR_FOUNDATION',
      label: 'Trust or foundation',
      position: 0,
      color: 'blue',
    },
    {
      id: '3f9af155-d0cc-4c07-8a11-836f5d15faf6',
      value: 'BUSINESS',
      label: 'Business',
      position: 1,
      color: 'purple',
    },
    {
      id: '37e6e70d-f982-4ed8-b55d-ef77cfe461d6',
      value: 'PUBLIC_BODY',
      label: 'Public body',
      position: 2,
      color: 'turquoise',
    },
    {
      id: '98b44978-3895-44b8-9d8d-c507cba486b8',
      value: 'CHARITY_OR_NONPROFIT',
      label: 'Charity or nonprofit',
      position: 3,
      color: 'green',
    },
    {
      id: '2bdb8ebb-8d3d-42a1-9d01-2c584deb56ae',
      value: 'COMMUNITY_GROUP',
      label: 'Community group',
      position: 4,
      color: 'orange',
    },
    {
      id: '01db281b-93b1-41fd-bffe-2416d679db84',
      value: 'SCHOOL_OR_UNIVERSITY',
      label: 'School or university',
      position: 5,
      color: 'sky',
    },
    {
      id: '3a2568b8-417f-47c4-a024-d6dcd37e6a27',
      value: 'FAITH_ORGANISATION',
      label: 'Faith organisation',
      position: 6,
      color: 'pink',
    },
    {
      id: '57721382-8176-46d3-8972-f7dc5b2665db',
      value: 'OTHER',
      label: 'Other',
      position: 7,
      color: 'gray',
    },
  ],
});
