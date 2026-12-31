import { px } from '../../shared/drawBaseStall.js';

export function animateWeaponsShop(c, x, y, w, h, timeSec) {
  // Periodic steel glint sweeping across blades on the back rack
  const cycle = (timeSec * 0.7) % 2.4;
  if (cycle < 0.7) {
    const p = cycle / 0.7;
    const gx = x + 12 + Math.round(p * (w - 28));
    px(c, gx, y + 24 + Math.round((1 - p) * 6), 2, 4, '#ffffff');
    px(c, gx - 1, y + 25 + Math.round((1 - p) * 6), 4, 2, 'rgba(147, 197, 253, 0.75)');
  }
}
