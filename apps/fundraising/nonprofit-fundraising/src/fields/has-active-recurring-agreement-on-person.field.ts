import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';
import { HAS_ACTIVE_RECURRING_AGREEMENT_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: HAS_ACTIVE_RECURRING_AGREEMENT_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  type: FieldType.BOOLEAN,
  name: 'hasActiveRecurringAgreement',
  label: 'Active recurring agreement',
  description:
    'Whether this person has at least one recurring agreement with the status Active.',
  icon: 'IconRepeat',
  formula: {
    expression:
      "count(recurringAgreements, recurringAgreements.status == 'ACTIVE') > 0",
    evaluation: 'STORED',
  },
});
