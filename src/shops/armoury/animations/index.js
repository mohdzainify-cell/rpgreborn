import { px } from '../../shared/drawBaseStall.js';

export function animateArmouryShop(c, x, y, w, h, timeSec) {
  const t = (timeSec * 0.85) % 2.6;
  if (t < 0.45) {
    px(c, x + 13, y + 26, 3, 2, '#ffffff');
    px(c, x + 14, y + 25, 1, 4, '#e2e8f0');
  } else if (t > 1.3 && t < 1.75) {
    px(c, x + w - 20, y + 27, 3, 2, '#fef08a');
    px(c, x + w - 19, y + 26, 1, 4, '#ffffff');
  }
}
