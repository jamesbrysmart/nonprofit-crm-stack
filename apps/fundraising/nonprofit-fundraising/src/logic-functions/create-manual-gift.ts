import { CoreApiClient } from 'twenty-client-sdk/core';
import { defineLogicFunction, type RoutePayload } from 'twenty-sdk/define';
import { extractMutationRecord, extractQueryRecord } from 'src/core-api/core-api-results';
import { recomputeAppealRollups } from 'src/appeal-rollups/appeal-rollups';
import { recomputeAppealSourceRollups } from 'src/appeal-source-rollups/appeal-source-rollups';
import { recomputeCompanyRollups } from 'src/company-rollups/company-rollups';
import { recomputeDonorRollups } from 'src/donor-rollups/donor-rollups';
import { buildGiftAidIntake } from 'src/gift-aid/gift-aid-intake';
import { isRecurringAgreementForDonor } from 'src/recurring/recurring.model';
import {
  advanceRecurringAgreementExpectation,
  loadRecurringAgreementForGift,
} from 'src/recurring/recurring.service';
import { resolveAppealSourceSelection } from 'src/appeal-sources/appeal-source-integrity';
import {
  loadGiftCodingLookups,
  resolveGiftCoding,
  type GiftCodingCandidate,
} from 'src/gift-coding/gift-coding-policy';
import { resolveSoftCreditSelection } from 'src/soft-credits/soft-credit-integrity';
import {
  deriveFundraiserSoftCreditSelection,
  loadAppealSourceFundraisersById,
} from 'src/soft-credits/fundraiser-soft-credit';
import type {
  ManualGiftCompanyChoice,
  ManualGiftDonorChoice,
  ManualGiftEntryRequest,
  ManualGiftEntryResponse,
} from 'src/manual-gift-entry/manual-gift-entry.types';
import {
  getManualGiftCompanyChoice,
  getManualGiftDonorChoice,
  getManualGiftDonorType,
  normalizeManualGiftMailingAddress,
  normalizeRequiredGiftDate,
} from 'src/manual-gift-entry/manual-gift-normalization';
import { buildManualGiftPayload } from 'src/manual-gift-entry/manual-gift-payload';
import {
  withGiftReportingValue,
} from 'src/reporting-currency/gift-reporting-value';
import { parseManualGiftAmountMicros } from 'src/manual-gift-entry/manual-gift-normalization';
import { getReportingCurrencyCode } from 'src/reporting-currency/reporting-currency';
import { normalizeString } from 'src/utils/normalize-string';
import { createCoreApiClient } from 'src/core-api/rate-limit-retry';

// The operator's selection comes first, then the linked agreement's coding,
// under the shared gift coding policy.
const resolveManualGiftCoding = async (
  client: CoreApiClient,
  body: ManualGiftEntryRequest,
  agreementCoding: GiftCodingCandidate | null,
) => {
  // Refuses a selected source that belongs to another appeal.
  const selection = await resolveAppealSourceSelection({
    client,
    appealId: normalizeString(body.selectedAppealId),
    appealSourceId: normalizeString(body.selectedAppealSourceId),
  });
  const operatorCoding: GiftCodingCandidate = {
    appealId: selection.appealId,
    appealSourceId: selection.appealSourceId,
    fundId: normalizeString(body.selectedFundId),
  };
  const candidates = agreementCoding
    ? [operatorCoding, agreementCoding]
    : [operatorCoding];
  const lookups = await loadGiftCodingLookups(client, candidates);

  if (
    selection.appealId !== '' &&
    !lookups.defaultFundIdByAppealId.has(selection.appealId)
  ) {
    throw new Error('Selected appeal was not found');
  }

  return resolveGiftCoding({ specific: candidates }, lookups);
};

const ensurePersonForManualGift = async (
  client: CoreApiClient,
  body: ManualGiftEntryRequest,
) => {
  const donorFirstName = normalizeString(body.donorFirstName);
  const donorLastName = normalizeString(body.donorLastName);
  const donorEmail = normalizeString(body.donorEmail);
  const donorMailingAddress = normalizeManualGiftMailingAddress(
    body.donorMailingAddress,
  );

  const result = await client.mutation({
    createPerson: {
      __args: {
        data: {
          name: {
            firstName: donorFirstName,
            lastName: donorLastName,
          },
          ...(donorEmail !== ''
            ? {
                emails: {
                  primaryEmail: donorEmail,
                },
              }
            : {}),
          ...(donorMailingAddress
            ? {
                mailingAddress: donorMailingAddress,
              }
            : {}),
        },
      },
      id: true,
    },
  });

  const personId = extractMutationRecord<{ id?: string | null }>(
    result,
    'createPerson',
  )?.id;

  if (typeof personId !== 'string' || personId === '') {
    throw new Error('Create person response missing id');
  }

  return personId;
};

const ensureCompanyForManualGift = async (
  client: CoreApiClient,
  body: ManualGiftEntryRequest,
) => {
  const companyName = normalizeString(body.companyName);

  const result = await client.mutation({
    createCompany: {
      __args: {
        data: {
          name: companyName,
        },
      },
      id: true,
    },
  });

  const companyId = extractMutationRecord<{ id?: string | null }>(
    result,
    'createCompany',
  )?.id;

  if (typeof companyId !== 'string' || companyId === '') {
    throw new Error('Create company response missing id');
  }

  return companyId;
};

const getSelectedExistingDonorId = (
  body: ManualGiftEntryRequest,
  donorChoice: ManualGiftDonorChoice | null,
) => {
  if (donorChoice !== 'USE_EXISTING') {
    return null;
  }

  const selectedDonorId = normalizeString(body.selectedDonorId);

  if (selectedDonorId === '') {
    throw new Error('Select an existing donor before creating the gift');
  }

  return selectedDonorId;
};

const getSelectedExistingCompanyId = (
  body: ManualGiftEntryRequest,
  companyChoice: ManualGiftCompanyChoice | null,
) => {
  if (companyChoice !== 'USE_EXISTING') {
    return null;
  }

  const selectedCompanyId = normalizeString(body.selectedCompanyId);

  if (selectedCompanyId === '') {
    throw new Error('Select an existing company before creating the gift');
  }

  return selectedCompanyId;
};

const validateOpportunityCompany = async (
  client: CoreApiClient,
  args: {
    opportunityId: string;
    companyId: string | null;
    isNewCompany: boolean;
  },
) => {
  if (args.opportunityId === '') {
    return;
  }

  if (args.isNewCompany) {
    throw new Error(
      'Selected opportunity does not belong to the selected company',
    );
  }

  const result = await client.query({
    opportunity: {
      __args: {
        filter: {
          id: { eq: args.opportunityId },
        },
      },
      id: true,
      company: {
        id: true,
      },
    },
  });

  const opportunity = extractQueryRecord<{
    id?: string | null;
    company?: { id?: string | null } | null;
  }>(result, 'opportunity');

  if (!opportunity?.id) {
    throw new Error('Selected opportunity was not found');
  }

  if (
    args.companyId !== null &&
    normalizeString(opportunity.company?.id) !== args.companyId
  ) {
    throw new Error(
      'Selected opportunity does not belong to the selected company',
    );
  }
};

const validateRecurringAgreementDonor = async (
  client: CoreApiClient,
  args: {
    recurringAgreementId: string;
    donorId: string | null;
  },
) => {
  if (args.recurringAgreementId === '') {
    return null;
  }

  const agreement = await loadRecurringAgreementForGift(
    client,
    args.recurringAgreementId,
  );

  if (!agreement) {
    throw new Error('Selected recurring agreement was not found');
  }

  if (
    !isRecurringAgreementForDonor({
      agreementDonorId: agreement.donorId,
      giftDonorId: args.donorId,
    })
  ) {
    throw new Error(
      'Selected recurring agreement belongs to a different donor',
    );
  }

  return agreement;
};

export const createManualGiftHandler = async (
  event: RoutePayload<ManualGiftEntryRequest>,
): Promise<ManualGiftEntryResponse> => {
  const body = event.body ?? ({} as ManualGiftEntryRequest);
  const donorType = getManualGiftDonorType(body.donorType);
  const isAnonymousManualGift =
    donorType === 'INDIVIDUAL' && body.isAnonymousDonor === true;
  const client = createCoreApiClient();
  const donorChoice =
    donorType === 'INDIVIDUAL' && !isAnonymousManualGift
      ? getManualGiftDonorChoice(body.donorChoice)
      : null;
  const companyChoice =
    donorType === 'COMPANY'
      ? getManualGiftCompanyChoice(body.companyChoice)
      : null;
  // Check every rule before the first write, so a refused gift leaves no new
  // donor or company behind. Donor and company are linked as relations below.
  const payload = buildManualGiftPayload({ body, donorType });
  const recurringAgreementId = normalizeString(payload.recurringAgreementId);
  const existingDonorId = getSelectedExistingDonorId(body, donorChoice);
  const existingCompanyId = getSelectedExistingCompanyId(body, companyChoice);
  if (isAnonymousManualGift && recurringAgreementId !== '') {
    throw new Error(
      'Anonymous donor gifts cannot be linked to recurring agreements',
    );
  }
  const agreement = await validateRecurringAgreementDonor(client, {
    recurringAgreementId,
    donorId: existingDonorId,
  });
  const { appealId, appealSourceId, fundId } = await resolveManualGiftCoding(
    client,
    body,
    agreement?.coding ?? null,
  );
  const softCreditSelection = resolveSoftCreditSelection({
    softCreditPersonId: body.selectedSoftCreditPersonId,
    softCreditCompanyId: body.selectedSoftCreditCompanyId,
    softCreditType: body.selectedSoftCreditType,
    treatUndefinedAsUnchanged: true,
  });
  const appealSourceFundraisers = await loadAppealSourceFundraisersById(client, [
    appealSourceId,
  ]);
  const resolvedSoftCreditSelection = deriveFundraiserSoftCreditSelection({
    currentSoftCredit: {
      softCreditPersonId: '',
      softCreditCompanyId: '',
      softCreditType: '',
    },
    nextAppealSourceFundraiser: appealSourceFundraisers[appealSourceId],
    requestedSoftCreditSelection: softCreditSelection,
  });
  const opportunityId = normalizeString(
    body.selectedOpportunityId as string | undefined,
  );
  await validateOpportunityCompany(client, {
    opportunityId,
    companyId: existingCompanyId,
    isNewCompany: companyChoice === 'CREATE_NEW',
  });

  const donorId =
    donorType !== 'INDIVIDUAL' || isAnonymousManualGift
      ? null
      : existingDonorId ?? (await ensurePersonForManualGift(client, body));
  const companyId =
    donorType !== 'COMPANY'
      ? null
      : existingCompanyId ?? (await ensureCompanyForManualGift(client, body));
  const giftData = {
    ...payload,
    ...(donorId ? buildGiftAidIntake(body, donorId) : {}),
  } as Record<string, unknown>;
  delete giftData.donorId;
  delete giftData.companyId;
  delete giftData.opportunityId;
  delete giftData.recurringAgreementId;

  const reportingCurrencyCode = getReportingCurrencyCode();
  const enteredReportingAmountMicros = parseManualGiftAmountMicros(
    body.reportingAmountValue,
  );
  const giftDataWithReporting = withGiftReportingValue(
    giftData as { amount?: { amountMicros?: number | null; currencyCode?: string | null } },
    reportingCurrencyCode && enteredReportingAmountMicros !== null
      ? {
          amountMicros: enteredReportingAmountMicros,
          currencyCode: reportingCurrencyCode,
        }
      : null,
    reportingCurrencyCode,
  );

  const result = await client.mutation({
    createGift: {
      __args: {
        data: {
          ...giftDataWithReporting,
          ...(donorId
            ? {
                donor: {
                  connect: {
                    where: {
                      id: donorId,
                    },
                  },
                },
              }
            : {}),
          ...(companyId
            ? {
                company: {
                  connect: {
                    where: {
                      id: companyId,
                    },
                  },
                },
              }
            : {}),
          ...(opportunityId !== ''
            ? {
                opportunity: {
                  connect: {
                    where: {
                      id: opportunityId,
                    },
                  },
                },
              }
            : {}),
          ...(appealId !== ''
            ? {
                appeal: {
                  connect: {
                    where: {
                      id: appealId,
                    },
                  },
                },
              }
            : {}),
          ...(appealSourceId !== ''
            ? {
                appealSource: {
                  connect: {
                    where: {
                      id: appealSourceId,
                    },
                  },
                },
              }
            : {}),
          ...(fundId !== ''
            ? {
                fund: {
                  connect: {
                    where: {
                      id: fundId,
                    },
                  },
                },
              }
            : {}),
          ...(resolvedSoftCreditSelection.mode === 'set' &&
          resolvedSoftCreditSelection.softCreditPersonId !== ''
            ? {
                softCreditPerson: {
                  connect: {
                    where: {
                      id: resolvedSoftCreditSelection.softCreditPersonId,
                    },
                  },
                },
              }
            : {}),
          ...(resolvedSoftCreditSelection.mode === 'set' &&
          resolvedSoftCreditSelection.softCreditCompanyId !== ''
            ? {
                softCreditCompany: {
                  connect: {
                    where: {
                      id: resolvedSoftCreditSelection.softCreditCompanyId,
                    },
                  },
                },
              }
            : {}),
          ...(resolvedSoftCreditSelection.mode === 'set'
            ? {
                softCreditType: resolvedSoftCreditSelection.softCreditType,
              }
            : {}),
          ...(recurringAgreementId !== ''
            ? {
                recurringAgreement: {
                  connect: {
                    where: {
                      id: recurringAgreementId,
                    },
                  },
                },
              }
            : {}),
        },
      },
      id: true,
    },
  });

  const giftId = extractMutationRecord<{ id?: string | null }>(
    result,
    'createGift',
  )?.id;

  if (typeof giftId !== 'string' || giftId === '') {
    throw new Error('Create gift response missing id');
  }

  if (recurringAgreementId !== '') {
    await advanceRecurringAgreementExpectation(
      client,
      recurringAgreementId,
      normalizeRequiredGiftDate(body.giftDate),
    );
  }

  if (donorId) {
    try {
      await recomputeDonorRollups(client, [donorId]);
    } catch (error) {
      console.warn(
        'Non-blocking donor rollup recompute failed after manual gift create',
        donorId,
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  if (companyId) {
    try {
      await recomputeCompanyRollups(client, [companyId]);
    } catch (error) {
      console.warn(
        'Non-blocking company rollup recompute failed after manual gift create',
        companyId,
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  if (appealId !== '') {
    try {
      await recomputeAppealRollups(client, [appealId]);
    } catch (error) {
      console.warn(
        'Non-blocking appeal rollup recompute failed after manual gift create',
        appealId,
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  if (appealSourceId !== '') {
    try {
      await recomputeAppealSourceRollups(client, [appealSourceId]);
    } catch (error) {
      console.warn(
        'Non-blocking appeal source rollup recompute failed after manual gift create',
        appealSourceId,
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  return {
    giftId,
    donorType,
    donorId,
    companyId,
    isAnonymousDonor: isAnonymousManualGift,
    donorChoice,
    companyChoice,
    recurringAgreementId: recurringAgreementId === '' ? null : recurringAgreementId,
  };
};

export default defineLogicFunction({
  universalIdentifier: '8d3f92ec-9432-48d2-a0fd-ec12eb0e512f',
  name: 'create-manual-gift',
  description:
    'Creates a committed gift after explicit donor choice in the manual entry flow.',
  timeoutSeconds: 15,
  handler: createManualGiftHandler,
  httpRouteTriggerSettings: {
    path: '/manual-gift-entry/create-gift',
    httpMethod: 'POST',
    isAuthRequired: true,
  },
});
