import { normalizeString } from 'src/utils/normalize-string';

// "Anna Smith – Parent of – Ben Smith". Missing parts are left out.
export const buildRelationshipName = (args: {
  personName?: string | null;
  relationshipLabel?: string | null;
  relatedPersonName?: string | null;
  relatedOrganisationName?: string | null;
}): string =>
  [
    args.personName,
    args.relationshipLabel,
    args.relatedPersonName,
    args.relatedOrganisationName,
  ]
    .map(normalizeString)
    .filter((part) => part !== '')
    .join(' – ');
