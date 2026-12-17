import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';
import { MONTHS_SINCE_LAST_GIFT_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: MONTHS_SINCE_LAST_GIFT_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  type: FieldType.NUMBER,
  name: 'monthsSinceLastGift',
  label: 'Months since last gift',
  description:
    'Full months since the last gift date. Empty for people who have never given.',
  icon: 'IconCalendarTime',
  // Computed on every read, so it moves on without a write to the person.
  formula: {
    expression: "dateDiff(lastGiftDate, now, 'MONTH')",
    evaluation: 'QUERY_TIME',
  },
});
