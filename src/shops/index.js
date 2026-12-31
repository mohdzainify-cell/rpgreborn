import { WEAPONS_CONFIG } from './weapons/config.js';
import { ARMOURY_CONFIG } from './armoury/config.js';
import { POTIONS_CONFIG } from './potions/config.js';
import { BLACKSMITH_CONFIG } from './blacksmith/config.js';

import { renderWeaponsShop } from './weapons/render.js';
import { renderArmouryShop } from './armoury/render.js';
import { renderPotionsShop } from './potions/render.js';
import { renderBlacksmithShop } from './blacksmith/render.js';

export const SHOP_CONFIGS = [
  WEAPONS_CONFIG,
  ARMOURY_CONFIG,
  POTIONS_CONFIG,
  BLACKSMITH_CONFIG,
];

const RENDERERS = {
  weapon_shop: renderWeaponsShop,
  armoury: renderArmouryShop,
  potion_shop: renderPotionsShop,
  blacksmith: renderBlacksmithShop,
};

export function drawModular25DShop(c, shop, isNear, timeSec) {
  const fn = RENDERERS[shop?.id];
  if (!fn) return false;
  fn(c, shop, isNear, timeSec);
  return true;
}
