import { drawBase25DStall, drawShopKeeper, px } from '../shared/drawBaseStall.js';
import { animateArmouryShop } from './animations/index.js';

const THEME = {
  stripeA: '#334155',
  stripeB: '#cbd5e1',
  fringeA: '#1e293b',
  fringeB: '#94a3b8',
  matColor: '#475569',
  highlight: '#e2e8f0',
};

export function renderArmouryShop(c, shop, isNear, timeSec) {
  drawBase25DStall(c, shop, THEME, isNear, timeSec, (x, y, w, h) => {
    // Left iron breastplate stand
    px(c, x + 11, y + 24, 10, 11, '#64748b');
    px(c, x + 12, y + 25, 8, 4, '#94a3b8');
    // Right gilded kite shield + cloak
    px(c, x + w - 23, y + 24, 9, 11, '#1e3a8a');
    px(c, x + w - 22, y + 25, 7, 9, '#3b82f6');
    px(c, x + w - 19, y + 26, 1, 7, '#facc15');
    px(c, x + w - 12, y + 24, 5, 12, '#6d28d9');

    // Keeper Thorne
    drawShopKeeper(
      c,
      Math.round(x + w / 2),
      y + 34,
      { outfit: '#334155', accent: '#94a3b8', hat: 'helm', hatColor: '#64748b' },
      timeSec
    );

    animateArmouryShop(c, x, y, w, h, timeSec);
  });
}
