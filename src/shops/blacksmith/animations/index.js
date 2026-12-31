import { px } from '../../shared/drawBaseStall.js';

export function animateBlacksmithShop(c, x, y, w, h, timeSec) {
  // 1. Flickering forge fire inside hearth
  const flicker = Math.sin(timeSec * 14) > 0;
  px(c, x + 12, y + 28, 16, 10, flicker ? '#f97316' : '#ea580c');
  px(c, x + 15, y + 30, 10, 6, flicker ? '#fef08a' : '#facc15');
  px(c, x + 18, y + 32, 4, 3, '#ffffff');

  // 2. Rising forge embers
  for (let i = 0; i < 4; i += 1) {
    const p = (timeSec * 1.15 + i * 0.27) % 1;
    const ex = x + 14 + (i * 4) + Math.round(Math.sin(timeSec * 5 + i) * 2);
    const ey = y + 32 - Math.round(p * 18);
    c.save();
    c.globalAlpha = 1 - p;
    px(c, ex, ey, 2, 2, i % 2 === 0 ? '#fef08a' : '#fb923c');
    c.restore();
  }

  // 3. Rhythmic hammer-on-anvil spark burst every ~2.2 seconds
  const strike = (timeSec % 2.2) / 2.2;
  if (strike < 0.16) {
    const sp = strike / 0.16;
    const ax = x + w - 20;
    const ay = y + h - 28;
    const spread = Math.round(sp * 9);
    px(c, ax - spread, ay - Math.round(sp * 6), 2, 2, '#fef08a');
    px(c, ax + spread, ay - Math.round(sp * 5), 2, 2, '#fb923c');
    px(c, ax, ay - Math.round(sp * 9), 2, 2, '#ffffff');
  }
}
