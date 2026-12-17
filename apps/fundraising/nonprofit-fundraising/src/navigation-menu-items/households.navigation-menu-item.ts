import {
  defineNavigationMenuItem,
  NavigationMenuItemType,
} from 'twenty-sdk/define';
import {
  HOUSEHOLDS_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  HOUSEHOLDS_VIEW_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineNavigationMenuItem({
  universalIdentifier: HOUSEHOLDS_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIER,
  name: 'households-navigation-menu-item',
  icon: 'IconHome',
  color: 'blue',
  position: 8,
  type: NavigationMenuItemType.VIEW,
  viewUniversalIdentifier: HOUSEHOLDS_VIEW_UNIVERSAL_IDENTIFIER,
});
