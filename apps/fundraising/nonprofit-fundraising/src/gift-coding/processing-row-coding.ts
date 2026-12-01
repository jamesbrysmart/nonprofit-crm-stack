import type { CoreApiClient } from 'twenty-client-sdk/core';
import type { BatchProcessingRow } from 'src/batch-processing/batch-processing.types';
import {
  loadGiftCodingLookups,
  resolveGiftCoding,
  type GiftCodingCandidate,
} from 'src/gift-coding/gift-coding-policy';
import {
  deriveFundraiserSoftCreditSelection,
  loadAppealSourceFundraisersById,
} from 'src/soft-credits/fundraiser-soft-credit';
import { normalizeString } from 'src/utils/normalize-string';

const rowCoding = (row: BatchProcessingRow): GiftCodingCandidate => ({
  appealId: row.appeal?.id,
  appealSourceId: row.appealSource?.id,
  fundId: row.fund?.id,
});

const agreementCoding = (row: BatchProcessingRow): GiftCodingCandidate => ({
  appealId: row.recurringAgreement?.appeal?.id,
  appealSourceId: row.recurringAgreement?.appealSource?.id,
  fundId: row.recurringAgreement?.fund?.id,
});

// Applies the shared coding policy and fundraiser credit to staged rows just
// before they are committed, for single, selected and whole-batch processing.
export const resolveCodingForProcessingRows = async (
  client: CoreApiClient,
  rows: BatchProcessingRow[],
): Promise<BatchProcessingRow[]> => {
  if (rows.length === 0) {
    return rows;
  }

  const lookups = await loadGiftCodingLookups(
    client,
    rows.flatMap((row) => [rowCoding(row), agreementCoding(row)]),
  );
  const codings = rows.map((row) =>
    resolveGiftCoding(
      { specific: [rowCoding(row), agreementCoding(row)] },
      lookups,
    ),
  );
  const fundraisers = await loadAppealSourceFundraisersById(client, [
    ...rows.map((row) => normalizeString(row.appealSource?.id)),
    ...codings.map((coding) => coding.appealSourceId),
  ]);

  return rows.map((row, index) => {
    const coding = codings[index] ?? rowCoding(row);
    const appealId = normalizeString(coding.appealId);
    const appealSourceId = normalizeString(coding.appealSourceId);
    const fundId = normalizeString(coding.fundId);
    const credit = deriveFundraiserSoftCreditSelection({
      currentSoftCredit: {
        softCreditPersonId: normalizeString(row.softCreditPerson?.id),
        softCreditCompanyId: normalizeString(row.softCreditCompany?.id),
        softCreditType: normalizeString(row.softCreditType),
      },
      currentAppealSourceFundraiser:
        fundraisers[normalizeString(row.appealSource?.id)],
      nextAppealSourceFundraiser: fundraisers[appealSourceId],
      requestedSoftCreditSelection: { mode: 'unchanged' },
    });

    return {
      ...row,
      appeal: appealId === '' ? null : { id: appealId },
      appealSource:
        appealSourceId === ''
          ? null
          : {
              ...row.appealSource,
              id: appealSourceId,
              appeal: {
                id: lookups.appealIdBySourceId.get(appealSourceId) ?? null,
              },
            },
      fund: fundId === '' ? null : { ...row.fund, id: fundId },
      ...(credit.mode === 'set'
        ? {
            softCreditPerson:
              credit.softCreditPersonId === ''
                ? null
                : { id: credit.softCreditPersonId },
            softCreditCompany:
              credit.softCreditCompanyId === ''
                ? null
                : { id: credit.softCreditCompanyId },
            softCreditType: credit.softCreditType,
          }
        : {}),
      ...(credit.mode === 'clear'
        ? { softCreditPerson: null, softCreditCompany: null, softCreditType: null }
        : {}),
    };
  });
};
