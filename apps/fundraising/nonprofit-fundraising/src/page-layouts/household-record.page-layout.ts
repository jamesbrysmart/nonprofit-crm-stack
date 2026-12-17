import {
  definePageLayout,
  PageLayoutTabLayoutMode,
} from 'twenty-sdk/define';
import {
  GIFTS_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_DETAILS_VIEW_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_GIFTS_VIEW_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_MEMBERS_VIEW_UNIVERSAL_IDENTIFIER,
  HOUSEHOLD_OBJECT_UNIVERSAL_IDENTIFIER,
  MEMBERS_ON_HOUSEHOLD_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default definePageLayout({
  universalIdentifier: '35688d49-92cd-41f6-9271-cbb3d1023a14',
  name: 'Household Record Page',
  type: 'RECORD_PAGE',
  objectUniversalIdentifier: HOUSEHOLD_OBJECT_UNIVERSAL_IDENTIFIER,
  tabs: [
    {
      universalIdentifier: '583e8507-f627-45df-a799-79cf65094e2a',
      title: 'Home',
      position: 0,
      icon: 'IconHome',
      layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
      widgets: [
        {
          universalIdentifier: 'bb0e9d81-c042-4c61-b78c-f9876bf4d7a8',
          title: 'Household details',
          type: 'FIELDS',
          configuration: {
            configurationType: 'FIELDS',
            viewUniversalIdentifier:
              HOUSEHOLD_DETAILS_VIEW_UNIVERSAL_IDENTIFIER,
          },
        },
      ],
    },
    {
      universalIdentifier: 'ff502e2c-47d6-4d5f-9b7a-05df5da3e6b6',
      title: 'Household',
      position: 100,
      icon: 'IconUsers',
      layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
      widgets: [
        {
          universalIdentifier: '6685b965-e938-4270-9daf-2aec40366fbe',
          title: 'Members',
          type: 'FIELD',
          configuration: {
            configurationType: 'FIELD',
            fieldMetadataId: MEMBERS_ON_HOUSEHOLD_FIELD_UNIVERSAL_IDENTIFIER,
            fieldDisplayMode: 'TABLE',
            viewId: HOUSEHOLD_MEMBERS_VIEW_UNIVERSAL_IDENTIFIER,
          },
        },
        {
          universalIdentifier: '2b89892e-1c29-452f-abe5-78de0ba61096',
          title: 'Gifts from members',
          type: 'FIELD',
          configuration: {
            configurationType: 'FIELD',
            fieldMetadataId: MEMBERS_ON_HOUSEHOLD_FIELD_UNIVERSAL_IDENTIFIER,
            nestedRelationFieldMetadataId:
              GIFTS_ON_PERSON_FIELD_UNIVERSAL_IDENTIFIER,
            fieldDisplayMode: 'TABLE',
            viewId: HOUSEHOLD_GIFTS_VIEW_UNIVERSAL_IDENTIFIER,
            isUIEditable: false,
          },
        },
      ],
    },
    {
      universalIdentifier: '84254eb6-f5a7-4f0f-b71b-b4e6f9566531',
      title: 'Timeline',
      position: 200,
      icon: 'IconTimelineEvent',
      layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
      widgets: [
        {
          universalIdentifier: '72385435-256b-4db2-b13a-e198738a9788',
          title: 'Timeline',
          type: 'TIMELINE',
          configuration: {
            configurationType: 'TIMELINE',
          },
        },
      ],
    },
    {
      universalIdentifier: '79f3c20a-eff9-4728-8c55-9af09b4f8ddd',
      title: 'Tasks',
      position: 300,
      icon: 'IconCheckbox',
      layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
      widgets: [
        {
          universalIdentifier: '1288edb7-8ba5-4596-9862-634cf55d9209',
          title: 'Tasks',
          type: 'TASKS',
          configuration: {
            configurationType: 'TASKS',
          },
        },
      ],
    },
    {
      universalIdentifier: 'a23504d2-f2d5-475d-ae6d-36eecd75db2a',
      title: 'Notes',
      position: 400,
      icon: 'IconNotes',
      layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
      widgets: [
        {
          universalIdentifier: 'e1de8d54-5405-46b4-8ad7-260f5085a2e7',
          title: 'Notes',
          type: 'NOTES',
          configuration: {
            configurationType: 'NOTES',
          },
        },
      ],
    },
    {
      universalIdentifier: 'c2a4acba-edf6-45ff-9368-bb55d5a273ed',
      title: 'Files',
      position: 500,
      icon: 'IconPaperclip',
      layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
      widgets: [
        {
          universalIdentifier: '1126acfb-2937-405c-845f-88d4b0630474',
          title: 'Files',
          type: 'FILES',
          configuration: {
            configurationType: 'FILES',
          },
        },
      ],
    },
  ],
});
