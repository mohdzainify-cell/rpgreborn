import { drawBase25DStall, drawShopKeeper, px } from '../shared/drawBaseStall.js';
import { animateWeaponsShop } from './animations/index.js';

const THEME = {
  stripeA: '#1d4ed8',
  stripeB: '#dbeafe',
  fringeA: '#1e3a8a',
  fringeB: '#93c5fd',
  matColor: '#1d4ed8',
  highlight: '#93c5fd',
};

export function renderWeaponsShop(c, shop, isNear, timeSec) {
  drawBase25DStall(c, shop, THEME, isNear, timeSec, (x, y, w, h) => {
    // Back weapon rack (sword, staff, twin daggers, gold blade)
    px(c, x + 12, y + 23, 3, 14, '#cbd5e1');
    px(c, x + 10, y + 34, 7, 2, '#f59e0b');
    px(c, x + 22, y + 22, 2, 16, '#92400e');
    px(c, x + 21, y + 22, 4, 4, '#38bdf8');
    px(c, x + w - 26, y + 24, 2, 12, '#e2e8f0');
    px(c, x + w - 21, y + 24, 2, 12, '#e2e8f0');
    px(c, x + w - 14, y + 23, 3, 14, '#fde047');

    // Keeper Garrick
    drawShopKeeper(
      c,
      Math.round(x + w / 2),
      y + 34,
      { outfit: '#991b1b', accent: '#f59e0b', hat: 'headband', hatColor: '#ef4444' },
      timeSec
    );

    animateWeaponsShop(c, x, y, w, h, timeSec);
  });
}
