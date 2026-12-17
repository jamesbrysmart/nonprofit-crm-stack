import { describe, expect, it } from 'vitest';
import { buildRelationshipName } from 'src/relationships/relationship-name';

describe('buildRelationshipName', () => {
  it('reads from the person to the related person', () => {
    expect(
      buildRelationshipName({
        personName: 'Anna Smith',
        relationshipLabel: 'Parent of',
        relatedPersonName: 'Ben Smith',
      }),
    ).toBe('Anna Smith – Parent of – Ben Smith');
  });

  it('uses the organisation for a relationship with one', () => {
    expect(
      buildRelationshipName({
        personName: 'Anna Smith',
        relationshipLabel: 'Trustee of',
        relatedOrganisationName: 'Arts Council',
      }),
    ).toBe('Anna Smith – Trustee of – Arts Council');
  });

  it('leaves out missing parts', () => {
    expect(
      buildRelationshipName({
        personName: 'Anna Smith',
        relationshipLabel: null,
        relatedPersonName: ' ',
      }),
    ).toBe('Anna Smith');
    expect(buildRelationshipName({})).toBe('');
  });
});
