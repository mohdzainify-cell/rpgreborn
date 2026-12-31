import { drawBase25DStall, drawShopKeeper, px } from '../shared/drawBaseStall.js';
import { animateBlacksmithShop } from './animations/index.js';

const THEME = {
  stripeA: '#c2410c',
  stripeB: '#1e293b',
  fringeA: '#7c2d12',
  fringeB: '#0f172a',
  matColor: '#c2410c',
  wallBg: '#3b2416',
  interiorBg: '#1c120d',
  highlight: '#fdba74',
};

export function renderBlacksmithShop(c, shop, isNear, timeSec) {
  drawBase25DStall(c, shop, THEME, isNear, timeSec, (x, y, w, h) => {
    // Stone forge hearth (left side)
    px(c, x + 9, y + 23, 22, 18, '#334155');
    px(c, x + 11, y + 25, 18, 14, '#1e293b');

    // Heavy iron anvil on counter (right side)
    px(c, x + w - 27, y + h - 27, 16, 6, '#334155');
    px(c, x + w - 25, y + h - 29, 12, 3, '#94a3b8');

    // Keeper Vulcan
    drawShopKeeper(
      c,
      Math.round(x + w / 2 + 4),
      y + 34,
      { outfit: '#292524', accent: '#f97316', hat: 'goggles', hatColor: '#1e293b' },
      timeSec
    );

    animateBlacksmithShop(c, x, y, w, h, timeSec);
  });
}
