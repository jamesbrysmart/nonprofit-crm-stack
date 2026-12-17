import {
  definePageLayoutTab,
  PageLayoutTabLayoutMode,
  STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';
import {
  COMPANY_PEOPLE_RELATIONSHIPS_VIEW_UNIVERSAL_IDENTIFIER,
  PEOPLE_RELATIONSHIPS_ON_COMPANY_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default definePageLayoutTab({
  universalIdentifier: '5a248c15-7fb7-4478-95a7-a8407b3d8b25',
  pageLayoutUniversalIdentifier:
    STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.companyRecordPage
      .universalIdentifier,
  title: 'Relationships',
  // After Twenty's Home tab (10): the first tab becomes the narrow left column.
  position: 12,
  icon: 'IconAffiliate',
  layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
  widgets: [
    {
      universalIdentifier: '48b80423-2221-42c9-9131-20b5d22935db',
      title: 'People',
      type: 'FIELD',
      configuration: {
        configurationType: 'FIELD',
        fieldMetadataId:
          PEOPLE_RELATIONSHIPS_ON_COMPANY_FIELD_UNIVERSAL_IDENTIFIER,
        fieldDisplayMode: 'TABLE',
        viewId: COMPANY_PEOPLE_RELATIONSHIPS_VIEW_UNIVERSAL_IDENTIFIER,
      },
    },
  ],
});
