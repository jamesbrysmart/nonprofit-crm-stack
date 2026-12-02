import { givingGifts } from 'src/gift-lifecycle/giving-totals';
import type { CoreApiClient } from 'twenty-client-sdk/core';
import { extractConnection } from 'src/core-api/core-api-results';
import {
  sumReportingValues,
  type Money,
} from 'src/reporting-currency/reporting-currency';
import type { RollupDefinition } from 'src/rollups/rollup-engine';
import {
  collectIds,
  type RollupGift,
} from 'src/rollups/rollup-gifts';
import { chunkArray } from 'src/utils/chunk-array';
import { normalizeString } from 'src/utils/normalize-string';

export type CompanyOpportunity = {
  id: string;
  companyId?: string | null;
  applicationDeadline?: string | null;
  fundingPeriodEnd?: string | null;
  awardedAmount?: Money;
};

export type CompanyRollupFields = {
  lifetimeGiftAmount?: Money;
  lastGiftDate: string | null;
  awardedOpportunityAmount?: Money;
  awardedOpportunityCount: number;
  nextApplicationDeadline: string | null;
  nextFundingPeriodEnd: string | null;
};

const TARGET_QUERY_CHUNK_SIZE = 25;
const OPPORTUNITY_QUERY_PAGE_SIZE = 200;

const toDate = (value: string | null | undefined) =>
  normalizeString(value).split('T')[0] || null;

const nearestDateFrom = (
  today: string,
  dates: Array<string | null | undefined>,
) =>
  dates
    .map(toDate)
    .filter((date): date is string => date !== null && date >= today)
    .sort()[0] ?? null;

export const computeCompanyRollupFields = (
  gifts: RollupGift[],
  opportunities: CompanyOpportunity[],
  reportingCurrencyCode: string | null,
  today: string,
): CompanyRollupFields => {
  const counted = givingGifts(gifts);
  const lastGift = [...counted].sort((left, right) =>
    normalizeString(right.giftDate).localeCompare(normalizeString(left.giftDate)),
  )[0];
  const awarded = opportunities.filter(
    (opportunity) => Math.round(opportunity.awardedAmount?.amountMicros ?? 0) !== 0,
  );

  // Awards keep their own currency; only those in the reporting currency are
  // totalled, so commitments in other currencies are never added at face value.
  return {
    ...(reportingCurrencyCode
      ? {
          lifetimeGiftAmount: sumReportingValues(counted, reportingCurrencyCode).total,
          awardedOpportunityAmount: sumReportingValues(
            awarded.map((opportunity) => ({ amount: opportunity.awardedAmount })),
            reportingCurrencyCode,
          ).total,
        }
      : {}),
    lastGiftDate: toDate(lastGift?.giftDate),
    awardedOpportunityCount: awarded.length,
    nextApplicationDeadline: nearestDateFrom(
      today,
      opportunities.map((opportunity) => opportunity.applicationDeadline),
    ),
    nextFundingPeriodEnd: nearestDateFrom(
      today,
      opportunities.map((opportunity) => opportunity.fundingPeriodEnd),
    ),
  };
};

const loadOpportunityPages = async (
  client: CoreApiClient,
  filter: Record<string, unknown>,
  onOpportunity: (opportunity: CompanyOpportunity) => void,
) => {
  let cursor: string | undefined;

  for (;;) {
    const result = await client.query({
      opportunities: {
        __args: {
          first: OPPORTUNITY_QUERY_PAGE_SIZE,
          ...(cursor ? { after: cursor } : {}),
          filter,
        },
        edges: {
          node: {
            id: true,
            companyId: true,
            applicationDeadline: true,
            fundingPeriodEnd: true,
            awardedAmount: { amountMicros: true, currencyCode: true },
          },
        },
        pageInfo: { hasNextPage: true, endCursor: true },
      },
    } as never);
    const connection = extractConnection<CompanyOpportunity>(result, 'opportunities');

    connection.edges.forEach((edge) => onOpportunity(edge.node));

    if (
      connection.pageInfo?.hasNextPage !== true ||
      typeof connection.pageInfo.endCursor !== 'string'
    ) {
      return;
    }

    cursor = connection.pageInfo.endCursor;
  }
};

// Opportunities by company: for the given companies, or for every company
// that has one when companyIds is null.
const loadOpportunitiesByCompany = async (
  client: CoreApiClient,
  companyIds: string[] | null,
) => {
  const byCompany = new Map<string, CompanyOpportunity[]>(
    (companyIds ?? []).map((id) => [id, []]),
  );
  const add = (opportunity: CompanyOpportunity) => {
    const companyId = normalizeString(opportunity.companyId);

    if (companyId === '') {
      return;
    }

    if (companyIds === null && !byCompany.has(companyId)) {
      byCompany.set(companyId, []);
    }

    byCompany.get(companyId)?.push(opportunity);
  };

  if (companyIds === null) {
    await loadOpportunityPages(client, { companyId: { is: 'NOT_NULL' } }, add);
  } else {
    for (const chunk of chunkArray(collectIds(companyIds), TARGET_QUERY_CHUNK_SIZE)) {
      await loadOpportunityPages(client, { companyId: { in: chunk } }, add);
    }
  }

  return byCompany;
};

export const companyRollupDefinition: RollupDefinition<
  CompanyRollupFields,
  CompanyOpportunity[]
> = {
  name: 'company',
  relation: 'companyId',
  objectPlural: 'companies',
  fields: {
    lifetimeGiftAmount: 'amount',
    lastGiftDate: 'value',
    awardedOpportunityAmount: 'amount',
    awardedOpportunityCount: 'count',
    nextApplicationDeadline: 'value',
    nextFundingPeriodEnd: 'value',
  },
  existingRollupsFilter: {
    or: [
      { lastGiftDate: { is: 'NOT_NULL' } },
      { awardedOpportunityCount: { gt: 0 } },
      { nextApplicationDeadline: { is: 'NOT_NULL' } },
      { nextFundingPeriodEnd: { is: 'NOT_NULL' } },
    ],
  },
  loadExtra: loadOpportunitiesByCompany,
  compute: (gifts, { reportingCurrencyCode, today }, opportunities) =>
    computeCompanyRollupFields(gifts, opportunities ?? [], reportingCurrencyCode, today),
};

// The companies an Opportunity event affects: before and after the change, so
// moving an opportunity updates both companies.
export const companyIdsOfOpportunityEvents = (
  events: Array<{
    properties: {
      before?: { companyId?: string | null } | null;
      after?: { companyId?: string | null } | null;
    };
  }>,
) =>
  collectIds(
    events.flatMap((event) => [
      event.properties.before?.companyId,
      event.properties.after?.companyId,
    ]),
  );
