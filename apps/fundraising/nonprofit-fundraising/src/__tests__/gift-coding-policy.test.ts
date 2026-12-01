import { describe, expect, it } from 'vitest';
import type { CoreApiClient } from 'twenty-client-sdk/core';
import {
  resolveCorrectedGiftCoding,
  resolveGiftCoding,
  type GiftCodingLookups,
} from 'src/gift-coding/gift-coding-policy';

// Marathon and Spring appeal sources, a Regular giving appeal with a monthly
// form source, and an appeal with no default fund.
const lookups: GiftCodingLookups = {
  appealIdBySourceId: new Map([
    ['sarahs_page', 'marathon'],
    ['toms_page', 'marathon'],
    ['spring_mailing', 'spring'],
    ['monthly_form', 'regular'],
  ]),
  defaultFundIdByAppealId: new Map([
    ['marathon', 'childrens_ward'],
    ['spring', 'general'],
    ['regular', 'unrestricted'],
    ['no_default', ''],
  ]),
};

const regularAgreement = {
  appealId: 'regular',
  appealSourceId: 'monthly_form',
  fundId: 'building',
};

describe('gift coding policy', () => {
  it.each([
    {
      scenario: '1: resolved source evidence beats a batch default source',
      specific: [{ appealSourceId: 'sarahs_page' }],
      defaults: [{ appealSourceId: 'spring_mailing' }],
      expected: { appealId: 'marathon', appealSourceId: 'sarahs_page', fundId: 'childrens_ward' },
    },
    {
      scenario: '3: the source’s appeal supplies the default fund',
      specific: [{ appealSourceId: 'sarahs_page' }],
      expected: { appealId: 'marathon', appealSourceId: 'sarahs_page', fundId: 'childrens_ward' },
    },
    {
      scenario: '3: an explicit fund wins over the appeal default',
      specific: [{ appealSourceId: 'sarahs_page', fundId: 'general' }],
      expected: { appealId: 'marathon', appealSourceId: 'sarahs_page', fundId: 'general' },
    },
    {
      scenario: '4: the row’s appeal default beats a batch default fund',
      specific: [{ appealId: 'marathon' }],
      defaults: [{ appealId: 'spring', fundId: 'general' }],
      expected: { appealId: 'marathon', appealSourceId: '', fundId: 'childrens_ward' },
    },
    {
      scenario: '4: a batch fund with no appeal fills an appeal without a default',
      specific: [{ appealId: 'no_default' }],
      defaults: [{ fundId: 'general' }],
      expected: { appealId: 'no_default', appealSourceId: '', fundId: 'general' },
    },
    {
      scenario: '4: a batch source from another appeal is not used',
      specific: [{ appealId: 'marathon' }],
      defaults: [{ appealSourceId: 'spring_mailing' }],
      expected: { appealId: 'marathon', appealSourceId: '', fundId: 'childrens_ward' },
    },
    {
      scenario: '5: an uncoded renewal takes the agreement’s coding',
      specific: [{}, regularAgreement],
      expected: { appealId: 'regular', appealSourceId: 'monthly_form', fundId: 'building' },
    },
    {
      scenario: '6: payment coding for another appeal takes nothing from the agreement',
      specific: [{ appealId: 'spring' }, regularAgreement],
      expected: { appealId: 'spring', appealSourceId: '', fundId: 'general' },
    },
    {
      scenario: '7: an agreement for the same appeal fills source and fund',
      specific: [{ appealId: 'regular' }, regularAgreement],
      expected: { appealId: 'regular', appealSourceId: 'monthly_form', fundId: 'building' },
    },
    {
      scenario: '7: an agreement fund with no appeal still applies',
      specific: [{ appealId: 'spring' }, { fundId: 'building' }],
      expected: { appealId: 'spring', appealSourceId: '', fundId: 'building' },
    },
    {
      scenario: 'explicit conflicting appeal and source are kept for validation to refuse',
      specific: [{ appealId: 'spring', appealSourceId: 'sarahs_page' }],
      expected: { appealId: 'spring', appealSourceId: 'sarahs_page', fundId: 'general' },
    },
  ])('$scenario', ({ specific, defaults, expected }) => {
    expect(resolveGiftCoding({ specific, defaults }, lookups)).toEqual(expected);
  });
});

describe('coding corrections', () => {
  const client = {
    query: async (query: Record<string, unknown>) => {
      if ('appealSources' in query) {
        return {
          appealSources: {
            edges: [...lookups.appealIdBySourceId].map(([id, appealId]) => ({
              node: { id, appeal: { id: appealId } },
            })),
          },
        };
      }
      return {
        appeals: {
          edges: [...lookups.defaultFundIdByAppealId].map(([id, fundId]) => ({
            node: { id, defaultFund: fundId === '' ? null : { id: fundId } },
          })),
        },
      };
    },
  } as unknown as CoreApiClient;

  it('10: keeps a cleared fund blank when the appeal and source are unchanged', async () => {
    await expect(
      resolveCorrectedGiftCoding(client, {
        current: { appealId: 'marathon', appealSourceId: 'sarahs_page' },
        requested: { appealId: 'marathon', appealSourceId: 'sarahs_page', fundId: '' },
      }),
    ).resolves.toMatchObject({ fundId: '' });
  });

  it('applies the new appeal’s default fund when the source changes', async () => {
    await expect(
      resolveCorrectedGiftCoding(client, {
        current: { appealId: 'spring', appealSourceId: 'spring_mailing' },
        requested: { appealId: 'marathon', appealSourceId: 'toms_page', fundId: '' },
      }),
    ).resolves.toEqual({
      appealId: 'marathon',
      appealSourceId: 'toms_page',
      fundId: 'childrens_ward',
    });
  });
});
