import { drawBase25DStall, drawShopKeeper, px } from '../shared/drawBaseStall.js';
import { animatePotionsShop } from './animations/index.js';

const THEME = {
  stripeA: '#be123c',
  stripeB: '#ffe4e6',
  fringeA: '#881337',
  fringeB: '#fda4af',
  matColor: '#be123c',
  highlight: '#fda4af',
};

export function renderPotionsShop(c, shop, isNear, timeSec) {
  drawBase25DStall(c, shop, THEME, isNear, timeSec, (x, y, w, h) => {
    // Potion shelves (HP red, Speed cyan, Invis purple)
    px(c, x + 9, y + 31, 22, 2, '#78350f');
    px(c, x + w - 31, y + 31, 22, 2, '#78350f');
    const bottles = [
      [x + 11, '#ef4444'],
      [x + 18, '#38bdf8'],
      [x + 25, '#a855f7'],
      [x + w - 29, '#22c55e'],
      [x + w - 22, '#f43f5e'],
      [x + w - 15, '#38bdf8'],
    ];
    for (const [bx, col] of bottles) {
      px(c, bx, y + 26, 4, 5, col);
      px(c, bx + 1, y + 24, 2, 2, '#e2e8f0');
    }

    // Keeper Mirella
    drawShopKeeper(
      c,
      Math.round(x + w / 2),
      y + 34,
      { outfit: '#581c87', accent: '#c084fc', hat: 'wizard', hatColor: '#6b21a8' },
      timeSec
    );

    animatePotionsShop(c, x, y, w, h, timeSec);
  });
}
