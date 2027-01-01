import { drawLanternLight } from '../../worldRender/lighting.js';
export function px(c, x, y, w, h, col) {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function drawShopKeeper(c, cx, cy, style, timeSec) {
  const bob = Math.sin(timeSec * 3.2 + cx * 0.05) > 0.35 ? -1 : 0;
  const y = cy + bob;

  // Shoulders / torso
  px(c, cx - 7, y + 6, 14, 9, style.outfit);
  px(c, cx - 5, y + 7, 10, 4, style.accent);
  // Head
  px(c, cx - 5, y - 3, 10, 9, '#f1c27d');
  // Eyes
  px(c, cx - 3, y + 1, 2, 2, '#0f172a');
  px(c, cx + 1, y + 1, 2, 2, '#0f172a');

  if (style.hat === 'headband') {
    px(c, cx - 6, y - 4, 12, 3, style.hatColor);
    px(c, cx - 5, y - 6, 10, 2, '#3b2416');
  } else if (style.hat === 'helm') {
    px(c, cx - 6, y - 6, 12, 5, '#64748b');
    px(c, cx - 5, y - 5, 10, 2, '#cbd5e1');
  } else if (style.hat === 'wizard') {
    px(c, cx - 7, y - 4, 14, 2, style.hatColor);
    px(c, cx - 5, y - 8, 10, 4, style.hatColor);
    px(c, cx - 3, y - 11, 6, 3, style.accent);
  } else if (style.hat === 'goggles') {
    px(c, cx - 6, y - 5, 12, 3, '#1e293b');
    px(c, cx - 4, y - 4, 3, 2, '#f97316');
    px(c, cx + 1, y - 4, 3, 2, '#f97316');
  }
}

export function drawBase25DStall(c, shop, theme, isNear, timeSec, drawInterior) {
  const x = Math.round(shop.x);
  const y = Math.round(shop.y);
  const w = shop.w || 96;
  const h = shop.h || 68;

  // Ground drop shadow
  px(c, x - 6, y + h - 2, w + 12, 14, 'rgba(0, 0, 0, 0.36)');

  // Front buy mat
  px(c, x + Math.round(w / 2 - 20), y + h + 4, 40, 12, '#3b2416');
  px(c, x + Math.round(w / 2 - 17), y + h + 6, 34, 8, theme.matColor);
  px(c, x + Math.round(w / 2 - 15), y + h + 7, 30, 2, 'rgba(255,255,255,0.20)');

  // Back frame & interior recess
  px(c, x, y + 16, w, h - 16, '#29170a');
  px(c, x + 3, y + 19, w - 6, h - 21, theme.wallBg || '#452815');
  px(c, x + 6, y + 21, w - 12, 24, theme.interiorBg || '#1f130c');

  // Shop-specific interior (shelves, forge, keeper, etc.)
  drawInterior(x, y, w, h);

  // Front wooden counter
  px(c, x + 3, y + h - 22, w - 6, 21, '#5c2d0e');
  px(c, x + 3, y + h - 22, w - 6, 4, '#b45309');
  px(c, x + 3, y + h - 22, w - 6, 1, '#f59e0b');
  for (let pxPos = x + 10; pxPos < x + w - 10; pxPos += 9) {
    px(c, pxPos, y + h - 18, 2, 16, '#3b1d08');
  }

  // Timber corner posts
  px(c, x + 2, y + 18, 4, h - 18, '#3b2416');
  px(c, x + w - 6, y + 18, 4, h - 18, '#3b2416');

  // 2.5D Striped awning roof
  px(c, x - 5, y - 4, w + 10, 5, '#1e130c');
  const stripeW = 13;
  for (let i = 0; i < Math.ceil((w + 8) / stripeW); i += 1) {
    const sx = x - 4 + i * stripeW;
    const sw = Math.min(stripeW, x + w + 4 - sx);
    if (sw <= 0) continue;
    const isA = i % 2 === 0;
    px(c, sx, y + 1, sw, 17, isA ? theme.stripeA : theme.stripeB);
    px(c, sx, y + 1, sw, 2, 'rgba(255,255,255,0.22)');
    px(c, sx, y + 18, sw, 4, isA ? theme.fringeA : theme.fringeB);
  }

  // Hanging side lanterns with non-circular scattered volumetric cones
  for (const lx of [x + 2, x + w - 7]) {
    px(c, lx - 1, y + 20, 7, 2, '#1e293b');
    px(c, lx, y + 21, 5, 7, '#0f172a');
    px(c, lx + 1, y + 22, 3, 5, '#f59e0b');
    px(c, lx + 2, y + 23, 1, 3, '#fffbeb');
    drawLanternLight(c, lx + 2, y + 25, y + h - 8, '#f59e0b', {
      intensity: 0.28,
      coreColor: '#fef9c3',
      spread: 24,
      timeSec,
      seed: lx * 0.19 + y * 0.11,
    });
  }
    // Hover / near-interact highlight (doormat only)
  if (isNear) {
    const matX = x + Math.round(w / 2 - 20);
    const matY = y + h + 4;
    const matW = 40;
    const matH = 12;
    const pulse = 0.72 + Math.sin(timeSec * 6) * 0.28;
    c.save();
    c.globalAlpha = 0.22 * pulse;
    c.fillStyle = theme.highlight || '#fde047';
    c.fillRect(matX, matY, matW, matH);
    c.globalAlpha = pulse;
    c.strokeStyle = theme.highlight || '#fde047';
    c.lineWidth = 2;
    c.strokeRect(matX - 2, matY - 2, matW + 4, matH + 4);
    c.restore();
  }
}