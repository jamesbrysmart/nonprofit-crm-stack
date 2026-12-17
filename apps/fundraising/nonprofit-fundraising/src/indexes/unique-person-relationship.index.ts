import { defineIndex } from 'twenty-sdk/define';
import {
  PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
  RELATED_PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_OBJECT_UNIVERSAL_IDENTIFIER,
  RELATIONSHIP_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

// Stops the same two people having the same relationship recorded twice.
// Relationships with organisations are not covered, so someone can serve two
// terms as a trustee. Deleted records still count until permanently removed.
export default defineIndex({
  universalIdentifier: '04fad44d-f87a-45cf-81d3-4b2ed2b4285e',
  objectUniversalIdentifier: RELATIONSHIP_OBJECT_UNIVERSAL_IDENTIFIER,
  isUnique: true,
  fields: [
    {
      universalIdentifier: '55231e4c-0ae6-48e0-b56c-00bf3a2cbbac',
      fieldUniversalIdentifier: PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
    },
    {
      universalIdentifier: '8d68dcb5-20cb-43cf-80b3-1e643be215b5',
      fieldUniversalIdentifier: RELATED_PERSON_ON_RELATIONSHIP_FIELD_UNIVERSAL_IDENTIFIER,
    },
    {
      universalIdentifier: '3f5f60e5-f7de-47d0-9258-dd9d2ff1535e',
      fieldUniversalIdentifier: RELATIONSHIP_TYPE_FIELD_UNIVERSAL_IDENTIFIER,
    },
  ],
});
