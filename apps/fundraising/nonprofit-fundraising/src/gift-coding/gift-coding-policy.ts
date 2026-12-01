import type { CoreApiClient } from 'twenty-client-sdk/core';
import { extractConnectionNodes } from 'src/core-api/core-api-results';
import { chunkArray } from 'src/utils/chunk-array';
import { normalizeString } from 'src/utils/normalize-string';

export type GiftCoding = {
  appealId: string;
  appealSourceId: string;
  fundId: string;
};

export type GiftCodingCandidate = {
  appealId?: string | null;
  appealSourceId?: string | null;
  fundId?: string | null;
};

export type GiftCodingLookups = {
  appealIdBySourceId: ReadonlyMap<string, string>;
  // Every appeal found, with '' when it has no default fund.
  defaultFundIdByAppealId: ReadonlyMap<string, string>;
};

const LOOKUP_PAGE_SIZE = 200;

const normalizeCandidate = (candidate: GiftCodingCandidate): GiftCoding => ({
  appealId: normalizeString(candidate.appealId),
  appealSourceId: normalizeString(candidate.appealSourceId),
  fundId: normalizeString(candidate.fundId),
});

// The coding policy shared by every intake route.
//
// `specific` lists candidates from most to least specific: explicit row,
// payment or operator coding, then recurring agreement coding. `defaults` are
// broad fallbacks such as batch defaults. The first candidate naming an appeal,
// directly or through its source, decides the appeal. Later candidates only
// fill blanks, and only when they agree with that appeal, so the result is a
// coherent appeal, source and fund. The fund comes from the most specific
// agreeing candidate, then the appeal's default fund, then an agreeing default.
export const resolveGiftCoding = (
  {
    specific,
    defaults = [],
  }: {
    specific: GiftCodingCandidate[];
    defaults?: GiftCodingCandidate[];
  },
  lookups: GiftCodingLookups,
): GiftCoding => {
  const specificCandidates = specific.map(normalizeCandidate);
  const defaultCandidates = defaults.map(normalizeCandidate);
  const appealOf = (candidate: GiftCoding) =>
    candidate.appealId ||
    lookups.appealIdBySourceId.get(candidate.appealSourceId) ||
    '';

  let appealId = '';
  let appealSourceId = '';

  for (const candidate of [...specificCandidates, ...defaultCandidates]) {
    const candidateAppealId = appealOf(candidate);
    const decidesAppeal = appealId === '' && candidateAppealId !== '';

    if (decidesAppeal) {
      appealId = candidateAppealId;
    } else if (candidateAppealId !== '' && candidateAppealId !== appealId) {
      continue;
    }

    // The deciding candidate keeps its own source, so validation still sees an
    // explicit conflict; a later source fills in only if it shares the appeal.
    const sourceAppealId =
      lookups.appealIdBySourceId.get(candidate.appealSourceId) ?? '';

    if (
      appealSourceId === '' &&
      candidate.appealSourceId !== '' &&
      (decidesAppeal || sourceAppealId === '' || sourceAppealId === appealId)
    ) {
      appealSourceId = candidate.appealSourceId;
    }
  }

  const agreesWithAppeal = (candidate: GiftCoding) => {
    const candidateAppealId = appealOf(candidate);

    return candidateAppealId === '' || candidateAppealId === appealId;
  };
  const firstAgreeingFund = (candidates: GiftCoding[]) =>
    candidates.find(
      (candidate) => candidate.fundId !== '' && agreesWithAppeal(candidate),
    )?.fundId ?? '';

  return {
    appealId,
    appealSourceId,
    fundId:
      firstAgreeingFund(specificCandidates) ||
      lookups.defaultFundIdByAppealId.get(appealId) ||
      firstAgreeingFund(defaultCandidates),
  };
};

const uniqueIds = (ids: Array<string | null | undefined>) => [
  ...new Set(ids.map(normalizeString).filter((id) => id !== '')),
];

// Reads each source's appeal, then each appeal's default fund, as separate
// queries rather than one nested relation path.
export const loadGiftCodingLookups = async (
  client: CoreApiClient,
  candidates: GiftCodingCandidate[],
): Promise<GiftCodingLookups> => {
  const appealIdBySourceId = new Map<string, string>();
  const defaultFundIdByAppealId = new Map<string, string>();

  for (const sourceIds of chunkArray(
    uniqueIds(candidates.map((candidate) => candidate.appealSourceId)),
    LOOKUP_PAGE_SIZE,
  )) {
    const result = await client.query({
      appealSources: {
        __args: { first: sourceIds.length, filter: { id: { in: sourceIds } } },
        edges: { node: { id: true, appeal: { id: true } } },
      },
    });

    for (const source of extractConnectionNodes<{
      id: string;
      appeal?: { id?: string | null } | null;
    }>(result, 'appealSources')) {
      appealIdBySourceId.set(source.id, normalizeString(source.appeal?.id));
    }
  }

  for (const appealIds of chunkArray(
    uniqueIds([
      ...candidates.map((candidate) => candidate.appealId),
      ...appealIdBySourceId.values(),
    ]),
    LOOKUP_PAGE_SIZE,
  )) {
    const result = await client.query({
      appeals: {
        __args: { first: appealIds.length, filter: { id: { in: appealIds } } },
        edges: { node: { id: true, defaultFund: { id: true } } },
      },
    });

    for (const appeal of extractConnectionNodes<{
      id: string;
      defaultFund?: { id?: string | null } | null;
    }>(result, 'appeals')) {
      defaultFundIdByAppealId.set(
        appeal.id,
        normalizeString(appeal.defaultFund?.id),
      );
    }
  }

  return { appealIdBySourceId, defaultFundIdByAppealId };
};

// A correction applies the appeal's default fund only when it changes the
// appeal or source. A fund cleared on an otherwise unchanged gift stays blank.
export const resolveCorrectedGiftCoding = async (
  client: CoreApiClient,
  {
    current,
    requested,
  }: {
    current: GiftCodingCandidate;
    requested: GiftCodingCandidate;
  },
): Promise<GiftCoding> => {
  const resolved = resolveGiftCoding(
    { specific: [requested] },
    await loadGiftCodingLookups(client, [requested]),
  );
  const attributionChanged =
    resolved.appealId !== normalizeString(current.appealId) ||
    resolved.appealSourceId !== normalizeString(current.appealSourceId);

  return {
    ...resolved,
    fundId:
      normalizeString(requested.fundId) ||
      (attributionChanged ? resolved.fundId : ''),
  };
};
