import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { postTwentyRest } from 'src/app-api/twenty-rest-client';
import { RELATIONSHIP_OBJECT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { extractConnectionNodes } from 'src/core-api/core-api-results';
import { createCoreApiClient } from 'src/core-api/rate-limit-retry';
import { buildRelationshipName } from 'src/relationships/relationship-name';
import { chunkArray } from 'src/utils/chunk-array';

type PersonName = { firstName?: string | null; lastName?: string | null };

type RelationshipRecord = {
  id: string;
  name?: string | null;
  relationshipType?: string | null;
  person?: { name?: PersonName | null } | null;
  relatedPerson?: { name?: PersonName | null } | null;
  relatedOrganisation?: { name?: string | null } | null;
};

type RelationshipObjectMetadata = {
  fieldsList?: Array<{ name?: string | null; options?: unknown }> | null;
};

const CHUNK_SIZE = 60;

const PERSON_NAME_SELECTION = { name: { firstName: true, lastName: true } };

const formatPersonName = (person: RelationshipRecord['person']) =>
  [person?.name?.firstName, person?.name?.lastName].filter(Boolean).join(' ');

// Read from the workspace, so options it has added or renamed are used.
const loadRelationshipLabels = async (): Promise<Map<string, string>> => {
  const result = await new MetadataApiClient().query({
    objects: {
      __args: {
        filter: {
          universalIdentifier: { eq: RELATIONSHIP_OBJECT_UNIVERSAL_IDENTIFIER },
        },
        paging: { first: 1 },
      },
      edges: { node: { fieldsList: { name: true, options: true } } },
    },
  });
  const [relationshipObject] = extractConnectionNodes<RelationshipObjectMetadata>(
    result,
    'objects',
  );
  const options = relationshipObject?.fieldsList?.find(
    (field) => field.name === 'relationshipType',
  )?.options;

  if (!Array.isArray(options)) {
    throw new Error('Could not read the relationship options.');
  }

  return new Map(
    options.map((option: { value: string; label: string }) => [
      option.value,
      option.label,
    ]),
  );
};

const loadRelationships = async (ids: string[]) =>
  extractConnectionNodes<RelationshipRecord>(
    await createCoreApiClient().query({
      relationships: {
        __args: { first: ids.length, filter: { id: { in: ids } } },
        edges: {
          node: {
            id: true,
            name: true,
            relationshipType: true,
            person: PERSON_NAME_SELECTION,
            relatedPerson: PERSON_NAME_SELECTION,
            relatedOrganisation: { name: true },
          },
        },
      },
    }),
    'relationships',
  );

// Names are not refreshed when a person, organisation or option is renamed.
export const syncRelationshipNames = async (relationshipIds: string[]) => {
  const ids = [...new Set(relationshipIds)];

  if (ids.length === 0) {
    return { updatedCount: 0 };
  }

  const labels = await loadRelationshipLabels();
  let updatedCount = 0;

  for (const idChunk of chunkArray(ids, CHUNK_SIZE)) {
    const changes = (await loadRelationships(idChunk)).flatMap((relationship) => {
      const name = buildRelationshipName({
        personName: formatPersonName(relationship.person),
        relationshipLabel: labels.get(relationship.relationshipType ?? ''),
        relatedPersonName: formatPersonName(relationship.relatedPerson),
        relatedOrganisationName: relationship.relatedOrganisation?.name,
      });

      return name === (relationship.name ?? '')
        ? []
        : [{ id: relationship.id, name }];
    });

    if (changes.length > 0) {
      await postTwentyRest<unknown>({
        path: '/rest/batch/relationships?upsert=true&depth=0',
        body: changes,
      });
    }

    updatedCount += changes.length;
  }

  return { updatedCount };
};
