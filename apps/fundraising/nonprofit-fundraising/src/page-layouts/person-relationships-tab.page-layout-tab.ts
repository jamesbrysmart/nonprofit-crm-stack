import {
  definePageLayoutTab,
  PageLayoutTabLayoutMode,
  STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';
import {
  PERSON_RELATED_TO_VIEW_UNIVERSAL_IDENTIFIER,
  PERSON_RELATIONSHIPS_VIEW_UNIVERSAL_IDENTIFIER,
  RELATED_TO_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
  RELATIONSHIPS_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default definePageLayoutTab({
  universalIdentifier: '707dbf17-ea78-4b91-b0db-2e5652e4dc93',
  pageLayoutUniversalIdentifier:
    STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.personRecordPage
      .universalIdentifier,
  title: 'Relationships',
  // After Twenty's Home tab (10): the first tab becomes the narrow left column.
  position: 12,
  icon: 'IconAffiliate',
  layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
  widgets: [
    {
      universalIdentifier: '2e1fae90-4322-4990-b91f-2365f7cb7601',
      title: 'Relationships',
      type: 'FIELD',
      configuration: {
        configurationType: 'FIELD',
        fieldMetadataId:
          RELATIONSHIPS_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
        fieldDisplayMode: 'TABLE',
        viewId: PERSON_RELATIONSHIPS_VIEW_UNIVERSAL_IDENTIFIER,
      },
    },
    {
      universalIdentifier: 'a3e0b77e-728a-43b9-aaa7-0fe07d6c2401',
      title: 'Related to',
      type: 'FIELD',
      configuration: {
        configurationType: 'FIELD',
        fieldMetadataId: RELATED_TO_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
        fieldDisplayMode: 'TABLE',
        viewId: PERSON_RELATED_TO_VIEW_UNIVERSAL_IDENTIFIER,
      },
    },
  ],
});
