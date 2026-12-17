import {
  defineNavigationMenuItem,
  NavigationMenuItemType,
} from 'twenty-sdk/define';
import {
  RELATIONSHIPS_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  RELATIONSHIPS_VIEW_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineNavigationMenuItem({
  universalIdentifier: RELATIONSHIPS_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  name: 'relationships-navigation-menu-item',
  icon: 'IconAffiliate',
  color: 'purple',
  position: 9,
  type: NavigationMenuItemType.VIEW,
  viewUniversalIdentifier: RELATIONSHIPS_VIEW_UNIVERSAL_IDENTIFIER,
});
