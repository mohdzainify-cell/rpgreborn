import { px } from '../../shared/drawBaseStall.js';

export function animatePotionsShop(c, x, y, w, h, timeSec) {
  // Floating alchemical vapor bubbles rising from the flasks
  const colors = ['#fb7185', '#38bdf8', '#c084fc'];
  for (let i = 0; i < 3; i += 1) {
    const phase = (timeSec * 0.9 + i * 0.37) % 1;
    const bx = x + 16 + i * 30 + Math.round(Math.sin(timeSec * 4 + i * 2) * 2);
    const by = y + 36 - Math.round(phase * 14);
    c.save();
    c.globalAlpha = 1 - phase;
    px(c, bx, by, 2, 2, colors[i]);
    c.restore();
  }
}
