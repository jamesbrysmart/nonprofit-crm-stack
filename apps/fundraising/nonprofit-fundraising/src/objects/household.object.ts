import {
  defineObject,
  FieldType,
} from 'twenty-sdk/define';
import {
  HOUSEHOLD_GIFT_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_LAST_GIFT_DATE_FIELD_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_LIFETIME_GIVING_FIELD_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_MEMBER_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_NAME_FIELD_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_OBJECT_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

// The figures are formulas over the members' own giving totals, so they follow
// the rollup rules (net of refunds, in the reporting currency) and change when
// someone joins or leaves. Soft credits are not in a person's totals, so a gift
// shared by two members counts once.
export default defineObject({
  universalIdentifier: HOUSEHOLD_OBJECT_UNIVERSAL_IDENTIFIER,
  nameSingular: 'household',
  namePlural: 'households',
  labelSingular: 'Household',
  labelPlural: 'Households',
  description: 'People who live or give together, with their combined giving.',
  icon: 'IconHome',
  labelIdentifierFieldMetadataUniversalIdentifier:
    HOUSEHOLD_NAME_FIELD_UNIVERSAL_IDENTIFIER,
  fields: [
    {
      universalIdentifier: HOUSEHOLD_NAME_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldType.TEXT,
      name: 'name',
      label: 'Name',
      description:
        'Name of the household, such as "Smith household".',
      icon: 'IconAbc',
    },
    {
      universalIdentifier: HOUSEHOLD_MEMBER_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldType.NUMBER,
      name: 'memberCount',
      label: 'Number of members',
      description:
        'People who currently belong to the household.',
      icon: 'IconUsers',
      formula: {
        expression: 'count(members)',
        evaluation: 'STORED',
      },
    },
    {
      universalIdentifier: HOUSEHOLD_LIFETIME_GIVING_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldType.CURRENCY,
      name: 'lifetimeGiving',
      label: 'Lifetime giving',
      description:
        'Lifetime giving of the current members, in the reporting currency.',
      icon: 'IconCoins',
      formula: {
        expression: 'sum(members.lifetimeGiftAmount.amountMicros)',
        currencyCodeExpression:
          'first(members.lifetimeGiftAmount.currencyCode)',
        evaluation: 'STORED',
      },
    },
    {
      universalIdentifier: HOUSEHOLD_GIFT_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldType.NUMBER,
      name: 'giftCount',
      label: 'Gift count',
      description:
        'Gifts made by the current members.',
      icon: 'IconHash',
      formula: {
        expression: 'sum(members.giftCount)',
        evaluation: 'STORED',
      },
    },
    {
      universalIdentifier: HOUSEHOLD_LAST_GIFT_DATE_FIELD_UNIVERSAL_IDENTIFIER,
      type: FieldType.DATE,
      name: 'lastGiftDate',
      label: 'Last gift date',
      description:
        'Date of the latest gift from a current member.',
      icon: 'IconCalendarEvent',
      formula: {
        expression: 'max(members.lastGiftDate)',
        evaluation: 'STORED',
      },
    },
  ],
});
