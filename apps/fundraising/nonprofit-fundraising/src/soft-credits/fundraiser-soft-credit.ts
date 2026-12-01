import { CoreApiClient } from 'twenty-client-sdk/core';
import { extractConnectionNodes } from 'src/core-api/core-api-results';
import type {
  ResolvedSoftCreditSelection,
  SoftCreditType,
} from 'src/soft-credits/soft-credit-integrity';
import { normalizeString } from 'src/utils/normalize-string';

export type AppealSourceFundraiser = {
  fundraiserPersonId: string;
  fundraiserCompanyId: string;
};

export type ExistingSoftCreditState = {
  softCreditPersonId: string;
  softCreditCompanyId: string;
  softCreditType: string;
};

const EMPTY_APPEAL_SOURCE_FUNDRAISER: AppealSourceFundraiser = {
  fundraiserPersonId: '',
  fundraiserCompanyId: '',
};

export const loadAppealSourceFundraisersById = async (
  client: CoreApiClient,
  appealSourceIds: string[],
): Promise<Record<string, AppealSourceFundraiser>> => {
  const normalizedIds = [...new Set(appealSourceIds.map(normalizeString))].filter(
    (appealSourceId) => appealSourceId !== '',
  );

  if (normalizedIds.length === 0) {
    return {};
  }

  const result = await client.query({
    appealSources: {
      __args: {
        first: normalizedIds.length,
        filter: {
          id: {
            in: normalizedIds,
          },
        },
      },
      edges: {
        node: {
          id: true,
          fundraiserPerson: {
            id: true,
          },
          fundraiserCompany: {
            id: true,
          },
        },
      },
    },
  });

  const records = extractConnectionNodes<{
    id?: string | null;
    fundraiserPerson?: { id?: string | null } | null;
    fundraiserCompany?: { id?: string | null } | null;
  }>(result, 'appealSources');

  return Object.fromEntries(
    records
      .map((record) => {
        const appealSourceId = normalizeString(record.id);

        if (appealSourceId === '') {
          return null;
        }

        return [
          appealSourceId,
          {
            fundraiserPersonId: normalizeString(record.fundraiserPerson?.id),
            fundraiserCompanyId: normalizeString(record.fundraiserCompany?.id),
          },
        ];
      })
      .filter(
        (
          entry,
        ): entry is [string, AppealSourceFundraiser] => entry !== null,
      ),
  );
};

const hasLinkedFundraiser = (appealSourceFundraiser: AppealSourceFundraiser) =>
  appealSourceFundraiser.fundraiserPersonId !== '' ||
  appealSourceFundraiser.fundraiserCompanyId !== '';

export const isFundraiserSoftCreditDerivedFromAppealSource = ({
  softCredit,
  appealSourceFundraiser,
}: {
  softCredit: ExistingSoftCreditState;
  appealSourceFundraiser: AppealSourceFundraiser;
}) => {
  if (!hasLinkedFundraiser(appealSourceFundraiser)) {
    return false;
  }

  if (normalizeString(softCredit.softCreditType).toUpperCase() !== 'FUNDRAISER') {
    return false;
  }

  if (appealSourceFundraiser.fundraiserPersonId !== '') {
    return (
      normalizeString(softCredit.softCreditPersonId) ===
        appealSourceFundraiser.fundraiserPersonId &&
      normalizeString(softCredit.softCreditCompanyId) === ''
    );
  }

  if (appealSourceFundraiser.fundraiserCompanyId !== '') {
    return (
      normalizeString(softCredit.softCreditCompanyId) ===
        appealSourceFundraiser.fundraiserCompanyId &&
      normalizeString(softCredit.softCreditPersonId) === ''
    );
  }

  return false;
};

const buildFundraiserSoftCreditSelection = ({
  fundraiserPersonId,
  fundraiserCompanyId,
}: AppealSourceFundraiser): ResolvedSoftCreditSelection => ({
  mode: 'set',
  softCreditPersonId: fundraiserPersonId,
  softCreditCompanyId: fundraiserCompanyId,
  softCreditType: 'FUNDRAISER' satisfies SoftCreditType,
});

export const deriveFundraiserSoftCreditSelection = ({
  currentSoftCredit,
  currentAppealSourceFundraiser,
  nextAppealSourceFundraiser,
  requestedSoftCreditSelection,
}: {
  currentSoftCredit: ExistingSoftCreditState;
  currentAppealSourceFundraiser?: AppealSourceFundraiser;
  nextAppealSourceFundraiser?: AppealSourceFundraiser;
  requestedSoftCreditSelection: ResolvedSoftCreditSelection;
}): ResolvedSoftCreditSelection => {
  if (requestedSoftCreditSelection.mode !== 'unchanged') {
    return requestedSoftCreditSelection;
  }

  const normalizedCurrentAppealSourceFundraiser =
    currentAppealSourceFundraiser ?? EMPTY_APPEAL_SOURCE_FUNDRAISER;
  const normalizedNextAppealSourceFundraiser =
    nextAppealSourceFundraiser ?? EMPTY_APPEAL_SOURCE_FUNDRAISER;

  const isCurrentCreditDerived = isFundraiserSoftCreditDerivedFromAppealSource({
    softCredit: currentSoftCredit,
    appealSourceFundraiser: normalizedCurrentAppealSourceFundraiser,
  });
  const hasCurrentCredit =
    normalizeString(currentSoftCredit.softCreditPersonId) !== '' ||
    normalizeString(currentSoftCredit.softCreditCompanyId) !== '';

  // Credit someone recorded by hand is never replaced by derivation.
  if (hasLinkedFundraiser(normalizedNextAppealSourceFundraiser)) {
    return !hasCurrentCredit || isCurrentCreditDerived
      ? buildFundraiserSoftCreditSelection(normalizedNextAppealSourceFundraiser)
      : requestedSoftCreditSelection;
  }

  if (isCurrentCreditDerived) {
    return {
      mode: 'clear',
      softCreditPersonId: '',
      softCreditCompanyId: '',
      softCreditType: '',
    };
  }

  return requestedSoftCreditSelection;
};
