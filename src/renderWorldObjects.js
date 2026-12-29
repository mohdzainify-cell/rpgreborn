import { ITEM_DEFS, WORLD_BORDER, WORLD_H, WORLD_W } from './gameData.js';

export function hash2D(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

// Snaps rectangles to integer coordinates for razor-sharp 16-bit pixel art
export function px(c, x, y, w, h, color) {
  if (color) c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawWallTorch(c, x, y, timeSec, seed) {
  const flicker = Math.sin(timeSec * 14 + seed) > 0;
  const glowR = 20 + Math.sin(timeSec * 8 + seed) * 2.5;
  c.fillStyle = 'rgba(251, 146, 60, 0.16)';
  c.beginPath();
  c.arc(x + 2, y - 2, glowR, 0, Math.PI * 2);
  c.fill();

  px(c, x, y, 4, 8, '#1e293b');
  px(c, x + 1, y - 2, 2, 4, '#475569');
  px(c, x - 1, y - 6, 6, 5, '#ea580c');
  px(c, x, y - (flicker ? 9 : 8), 4, 5, '#facc15');
  px(c, x + 1, y - 6, 2, 3, '#fef9c3');
}

function drawCornerTower(c, tx, ty, timeSec) {
  const size = 64;
  px(c, tx - 6, ty - 4, size + 12, size + 12, 'rgba(2, 6, 23, 0.55)');
  px(c, tx, ty, size, size, '#0f172a');
  px(c, tx + 3, ty + 3, size - 6, size - 6, '#334155');
  px(c, tx + 6, ty + 6, size - 12, size - 12, '#475569');
  px(c, tx + 9, ty + 9, size - 18, size - 18, '#64748b');

  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      const bx = tx + 11 + col * 14;
      const by = ty + 11 + row * 14;
      px(c, bx, by, 12, 12, (row + col) % 2 === 0 ? '#526071' : '#64748b');
      px(c, bx, by, 12, 2, '#94a3b8');
    }
  }

  const merlons = [
    [tx + 2, ty + 2], [tx + 24, ty + 2], [tx + 46, ty + 2],
    [tx + 2, ty + 46], [tx + 24, ty + 46], [tx + 46, ty + 46],
    [tx + 2, ty + 24], [tx + 46, ty + 24],
  ];
  for (const [mx, my] of merlons) {
    px(c, mx, my, 16, 16, '#1e293b');
    px(c, mx + 2, my + 2, 12, 12, '#94a3b8');
    px(c, mx + 2, my + 2, 12, 3, '#cbd5e1');
  }

  px(c, tx + 24, ty + 24, 16, 16, '#1e293b');
  px(c, tx + 26, ty + 26, 12, 12, '#334155');
  drawWallTorch(c, tx + 30, ty + 30, timeSec, tx * 0.01 + ty * 0.01);
}

// High medieval stone fortress walls around the world edge
export function drawHighStoneWalls(c, minX, minY, maxX, maxY, timeSec) {
  const left = WORLD_BORDER.x;
  const top = WORLD_BORDER.y;
  const right = WORLD_BORDER.x + WORLD_BORDER.w;
  const bottom = WORLD_BORDER.y + WORLD_BORDER.h;
  const wallT = 48;
  const seg = 32;

  if (minY <= top + 28) {
    const sx0 = Math.max(0, Math.floor((minX - 64) / seg) * seg);
    const sx1 = Math.min(WORLD_W, Math.ceil((maxX + 64) / seg) * seg);
    px(c, sx0, 0, sx1 - sx0, top, '#0f172a');
    px(c, sx0, top, sx1 - sx0, 12, 'rgba(2, 6, 23, 0.48)');

    for (let x = sx0; x < sx1; x += seg) {
      const h = hash2D(x * 0.1, 1);
      px(c, x, 0, seg, 16, '#475569');
      px(c, x + 2, 2, seg - 4, 12, '#64748b');
      px(c, x + 2, 2, seg - 4, 2, '#94a3b8');

      if ((x / seg) % 2 === 0) {
        px(c, x + 2, 12, seg - 4, 10, '#1e293b');
        px(c, x + 4, 12, seg - 8, 7, '#94a3b8');
        px(c, x + 4, 12, seg - 8, 2, '#e2e8f0');
      }

      px(c, x, 20, seg, top - 20, '#334155');
      px(c, x + 1, 22, 14, 8, h > 0.5 ? '#526071' : '#475569');
      px(c, x + 17, 22, 14, 8, h > 0.3 ? '#475569' : '#58697e');
      px(c, x + 1, 22, 13, 2, '#7a8ea6');
      px(c, x + 17, 22, 13, 2, '#7a8ea6');

      px(c, x + 8, 32, 16, 7, '#475569');
      px(c, x + 8, 32, 15, 2, '#64748b');
      px(c, x + 1, 41, 30, 6, '#1e293b');

      if (h > 0.72) {
        px(c, x + 6, 20, 6, 8, '#3f6212');
        px(c, x + 8, 26, 3, 7, '#65a30d');
      }
      if ((x / seg) % 8 === 4 && x > left + 60 && x < right - 60) {
        drawWallTorch(c, x + 14, 34, timeSec, x * 0.03);
      }
    }
  }

  if (maxY >= bottom - 28) {
    const sx0 = Math.max(0, Math.floor((minX - 64) / seg) * seg);
    const sx1 = Math.min(WORLD_W, Math.ceil((maxX + 64) / seg) * seg);
    px(c, sx0, bottom - 12, sx1 - sx0, 12, 'rgba(2, 6, 23, 0.35)');
    px(c, sx0, bottom, sx1 - sx0, WORLD_H - bottom, '#0f172a');

    for (let x = sx0; x < sx1; x += seg) {
      const h = hash2D(x * 0.1, 2);
      px(c, x, bottom, seg, wallT, '#334155');
      if ((x / seg) % 2 === 0) {
        px(c, x + 2, bottom - 4, seg - 4, 12, '#1e293b');
        px(c, x + 4, bottom - 2, seg - 8, 8, '#94a3b8');
        px(c, x + 4, bottom - 2, seg - 8, 2, '#e2e8f0');
      } else {
        px(c, x + 2, bottom + 2, seg - 4, 8, '#475569');
      }
      px(c, x + 2, bottom + 12, seg - 4, 16, h > 0.5 ? '#64748b' : '#58697e');
      px(c, x + 2, bottom + 12, seg - 4, 2, '#94a3b8');
      px(c, x + 2, bottom + 30, seg - 4, 14, '#1e293b');
      if ((x / seg) % 8 === 4 && x > left + 60 && x < right - 60) {
        drawWallTorch(c, x + 14, bottom + 14, timeSec, x * 0.05 + 3);
      }
    }
  }

  if (minX <= left + 28) {
    const sy0 = Math.max(0, Math.floor((minY - 64) / seg) * seg);
    const sy1 = Math.min(WORLD_H, Math.ceil((maxY + 64) / seg) * seg);
    px(c, 0, sy0, left, sy1 - sy0, '#0f172a');
    px(c, left, sy0, 12, sy1 - sy0, 'rgba(2, 6, 23, 0.45)');

    for (let y = sy0; y < sy1; y += seg) {
      const h = hash2D(3, y * 0.1);
      px(c, 0, y, left, seg, '#334155');
      px(c, 6, y + 2, 22, seg - 4, h > 0.5 ? '#64748b' : '#58697e');
      px(c, 6, y + 2, 22, 2, '#94a3b8');
      if ((y / seg) % 2 === 0) {
        px(c, left - 16, y + 2, 16, seg - 4, '#1e293b');
        px(c, left - 14, y + 4, 12, seg - 8, '#94a3b8');
        px(c, left - 14, y + 4, 12, 2, '#e2e8f0');
      } else {
        px(c, left - 12, y + 2, 12, seg - 4, '#475569');
      }
      if ((y / seg) % 8 === 4 && y > top + 60 && y < bottom - 60) {
        drawWallTorch(c, left - 10, y + 16, timeSec, y * 0.04 + 1);
      }
    }
  }

  if (maxX >= right - 28) {
    const sy0 = Math.max(0, Math.floor((minY - 64) / seg) * seg);
    const sy1 = Math.min(WORLD_H, Math.ceil((maxY + 64) / seg) * seg);
    px(c, right - 10, sy0, 10, sy1 - sy0, 'rgba(2, 6, 23, 0.36)');
    px(c, right, sy0, WORLD_W - right, sy1 - sy0, '#0f172a');

    for (let y = sy0; y < sy1; y += seg) {
      const h = hash2D(4, y * 0.1);
      px(c, right, y, wallT, seg, '#334155');
      if ((y / seg) % 2 === 0) {
        px(c, right, y + 2, 16, seg - 4, '#1e293b');
        px(c, right + 2, y + 4, 12, seg - 8, '#94a3b8');
        px(c, right + 2, y + 4, 12, 2, '#e2e8f0');
      } else {
        px(c, right, y + 2, 12, seg - 4, '#475569');
      }
      px(c, right + 18, y + 2, 22, seg - 4, h > 0.5 ? '#64748b' : '#58697e');
      px(c, right + 18, y + 2, 22, 2, '#94a3b8');
      if ((y / seg) % 8 === 4 && y > top + 60 && y < bottom - 60) {
        drawWallTorch(c, right + 8, y + 16, timeSec, y * 0.04 + 7);
      }
    }
  }

  const corners = [
    [0, 0],
    [WORLD_W - 64, 0],
    [0, WORLD_H - 64],
    [WORLD_W - 64, WORLD_H - 64],
  ];
  for (const [tx, ty] of corners) {
    if (tx + 72 >= minX && tx - 8 <= maxX && ty + 72 >= minY && ty - 8 <= maxY) {
      drawCornerTower(c, tx, ty, timeSec);
    }
  }
}

// Square Duel Colosseum Arena inside Safe Town
export function drawDuelArena(c, arena, isBusy, timeSec) {
  const { x, y, w, h } = arena;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const wallT = 18;

  // Outer drop shadow & heavy stone masonry walls
  px(c, x - 6, y - 4, w + 16, h + 16, 'rgba(2, 6, 23, 0.52)');
  px(c, x, y, w, h, '#1e293b');
  px(c, x + 3, y + 3, w - 6, h - 6, '#475569');
  px(c, x + 5, y + 5, w - 10, h - 10, '#64748b');

  // Stone wall block detailing along perimeter
  for (let bx = x + 6; bx < x + w - 20; bx += 28) {
    px(c, bx, y + 5, 24, 10, '#94a3b8');
    px(c, bx, y + 5, 24, 2, '#cbd5e1');
    px(c, bx, y + h - 15, 24, 10, '#475569');
    px(c, bx, y + h - 15, 24, 2, '#94a3b8');
  }
  for (let by = y + 20; by < y + h - 20; by += 28) {
    px(c, x + 5, by, 10, 24, '#64748b');
    px(c, x + 5, by, 2, 24, '#94a3b8');
    px(c, x + w - 15, by, 10, 24, '#475569');
    px(c, x + w - 15, by, 2, 24, '#94a3b8');
  }

  // Interior sandy colosseum floor
  const ix = x + wallT;
  const iy = y + wallT;
  const iw = w - wallT * 2;
  const ih = h - wallT * 2;
  px(c, ix, iy, iw, ih, '#b08959');
  px(c, ix + 2, iy + 2, iw - 4, ih - 4, '#c29b6a');

  // Subtle sand tiles & scuffs
  const tile = 32;
  for (let sy = iy + 6; sy < iy + ih - 12; sy += tile) {
    for (let sx = ix + 6; sx < ix + iw - 12; sx += tile) {
      const sh = hash2D(sx * 0.13, sy * 0.17);
      if (sh > 0.62) {
        px(c, sx + 4, sy + 6, 18, 12, '#b88f5e');
      } else if (sh < 0.28) {
        px(c, sx + 8, sy + 10, 14, 10, '#cfa978');
      }
    }
  }

  // Crimson combat border trim inside walls
  const trimCol = isBusy ? '#ef4444' : '#991b1b';
  px(c, ix, iy, iw, 4, trimCol);
  px(c, ix, iy + ih - 4, iw, 4, trimCol);
  px(c, ix, iy, 4, ih, trimCol);
  px(c, ix + iw - 4, iy, 4, ih, trimCol);

  // Centerline & Battle Ring Emblem
  px(c, cx - 2, iy + 24, 4, ih - 48, 'rgba(127, 29, 29, 0.35)');
  c.save();
  c.strokeStyle = isBusy ? 'rgba(239, 68, 68, 0.65)' : 'rgba(153, 27, 27, 0.45)';
  c.lineWidth = 4;
  c.beginPath();
  c.arc(cx, cy, 74, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = 'rgba(250, 204, 21, 0.45)';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(cx, cy, 52, 0, Math.PI * 2);
  c.stroke();
  c.restore();

  // P1 & P2 starting duel marks (west & east)
  for (const [mx, col] of [[x + 116, '#38bdf8'], [x + w - 116, '#fb7185']]) {
    px(c, mx - 18, cy - 18, 36, 36, 'rgba(15, 23, 42, 0.25)');
    px(c, mx - 16, cy - 16, 32, 3, col);
    px(c, mx - 16, cy + 13, 32, 3, col);
    px(c, mx - 16, cy - 16, 3, 32, col);
    px(c, mx + 13, cy - 16, 3, 32, col);
  }

  // East decorative iron gate facing the Duel Queue Box
  const gy = cy - 42;
  px(c, x + w - 20, gy, 22, 84, '#1e293b');
  px(c, x + w - 18, gy + 4, 18, 76, isBusy ? '#7f1d1d' : '#334155');
  for (let barY = gy + 10; barY < gy + 74; barY += 12) {
    px(c, x + w - 16, barY, 14, 4, isBusy ? '#f87171' : '#94a3b8');
  }
  px(c, x + w - 20, gy - 6, 22, 8, '#facc15');
  px(c, x + w - 20, gy + 82, 22, 8, '#facc15');

  // 4 Corner stone pillars with blazing braziers
  const corners = [
    [x + 6, y + 6],
    [x + w - 22, y + 6],
    [x + 6, y + h - 22],
    [x + w - 22, y + h - 22],
  ];
  for (const [bx, by] of corners) {
    px(c, bx, by, 16, 16, '#0f172a');
    px(c, bx + 2, by + 2, 12, 12, '#334155');
    drawWallTorch(c, bx + 6, by + 8, timeSec, bx * 0.02 + by * 0.02);
  }
}

// Small Duel Queue Box right outside the Arena's east gate
export function drawDuelBox(c, box, queueCount, isInside, isBusy, timeSec) {
  const { x, y, w, h } = box;
  const cx = x + w / 2;
  const cy = y + h / 2;

  const activeGlow = isBusy
    ? 'rgba(239, 68, 68, 0.22)'
    : isInside || queueCount > 0
      ? `rgba(56, 189, 248, ${(0.18 + Math.sin(timeSec * 5) * 0.06).toFixed(3)})`
      : 'rgba(248, 113, 113, 0.12)';
  px(c, x - 6, y - 6, w + 12, h + 12, activeGlow);

  // Outer border frame
  px(c, x - 2, y - 2, w + 4, h + 4, isBusy ? '#ef4444' : isInside || queueCount > 0 ? '#38bdf8' : '#b91c1c');
  px(c, x, y, w, h, '#1e293b');
  px(c, x + 4, y + 4, w - 8, h - 8, '#0f172a');

  // Two fighter standing pads (top & bottom inside the queue box)
  const pad1Lit = queueCount >= 1;
  const pad2Lit = queueCount >= 2;
  px(c, x + 12, y + 12, w - 24, 32, pad1Lit ? '#1e3a8a' : '#1e293b');
  px(c, x + 14, y + 14, w - 28, 28, pad1Lit ? '#2563eb' : '#334155');
  px(c, x + 12, y + h - 44, w - 24, 32, pad2Lit ? '#7f1d1d' : '#1e293b');
  px(c, x + 14, y + h - 42, w - 28, 28, pad2Lit ? '#dc2626' : '#334155');

  // Crossed pixel swords emblem in center
  px(c, cx - 10, cy - 10, 4, 4, '#e2e8f0');
  px(c, cx - 6, cy - 6, 4, 4, '#e2e8f0');
  px(c, cx - 2, cy - 2, 4, 4, '#facc15');
  px(c, cx + 2, cy + 2, 4, 4, '#e2e8f0');
  px(c, cx + 6, cy + 6, 4, 4, '#e2e8f0');
  px(c, cx + 6, cy - 10, 4, 4, '#e2e8f0');
  px(c, cx + 2, cy - 6, 4, 4, '#e2e8f0');
  px(c, cx - 6, cy + 2, 4, 4, '#e2e8f0');
  px(c, cx - 10, cy + 6, 4, 4, '#e2e8f0');

  // Corner status beacons
  const lampCol = isBusy ? '#ef4444' : queueCount >= 2 ? '#4ade80' : queueCount === 1 ? '#38bdf8' : '#facc15';
  for (const [lx, ly] of [[x - 2, y - 2], [x + w - 4, y - 2], [x - 2, y + h - 4], [x + w - 4, y + h - 4]]) {
    px(c, lx, ly, 6, 6, '#0f172a');
    px(c, lx + 1, ly + 1, 4, 4, lampCol);
  }
}

// Top-right Safe Town AFK Box (awards 3 coins per full 60-second minute)
export function drawAfkBox(c, box, isInside, afkProgress, timeSec) {
  const { x, y, w, h } = box;

  if (isInside) {
    const glowAlpha = 0.14 + Math.sin(timeSec * 4) * 0.05;
    px(c, x - 6, y - 6, w + 12, h + 12, `rgba(250, 204, 21, ${glowAlpha.toFixed(3)})`);
  }

  px(c, x - 3, y - 2, w + 8, h + 8, 'rgba(2, 6, 23, 0.45)');
  px(c, x - 2, y - 2, w + 4, h + 4, isInside ? '#facc15' : '#451a03');
  px(c, x, y, w, h, '#3b2416');

  const tile = 12;
  for (let ry = y + 4; ry < y + h - 6; ry += tile) {
    for (let rx = x + 4; rx < x + w - 6; rx += tile) {
      const tw = Math.min(tile, x + w - 4 - rx);
      const th = Math.min(tile, y + h - 4 - ry);
      const odd = (Math.floor((rx - x) / tile) + Math.floor((ry - y) / tile)) % 2 === 0;
      const col = isInside
        ? odd ? '#854d0e' : '#713f12'
        : odd ? '#5c3a1a' : '#4a2e14';
      px(c, rx, ry, tw, th, col);
      px(c, rx, ry, tw, 1, isInside ? 'rgba(254, 240, 138, 0.28)' : 'rgba(217, 119, 6, 0.18)');
    }
  }

  const rx = x + 16;
  const ry = y + 16;
  const rw = w - 32;
  const rh = h - 34;
  px(c, rx - 2, ry - 2, rw + 4, rh + 4, isInside ? '#fef08a' : '#ca8a04');
  px(c, rx, ry, rw, rh, '#7f1d1d');
  px(c, rx + 2, ry + 2, rw - 4, rh - 4, '#991b1b');

  const coinW = Math.floor((timeSec * 4) % 4) === 2 ? 4 : 8;
  const cx = x + w / 2;
  const cy = y + h / 2 - 2;
  px(c, cx - coinW / 2 - 1, cy - 5, coinW + 2, 10, '#78350f');
  px(c, cx - coinW / 2, cy - 4, coinW, 8, '#fbbf24');
  px(c, cx - Math.max(1, coinW / 2 - 1), cy - 2, Math.max(2, coinW - 2), 2, '#fef9c3');

  px(c, cx - 16, y + h - 4, 32, 6, '#92400e');
  px(c, cx - 14, y + h - 3, 28, 3, '#facc15');

  const chX = x + w - 18;
  const chY = y + 5;
  px(c, chX, chY, 13, 10, '#27170e');
  px(c, chX + 1, chY + 2, 11, 7, '#78350f');
  px(c, chX + 1, chY + 1, 11, 3, '#fbbf24');
  px(c, chX + 3, chY, 7, 2, '#fef08a');
  px(c, chX + 5, chY + 4, 3, 3, '#facc15');

  const posts = [
    [x - 2, y - 4],
    [x + w - 4, y - 4],
    [x - 2, y + h - 6],
    [x + w - 4, y + h - 6],
  ];
  for (const [pxPos, pyPos] of posts) {
    px(c, pxPos, pyPos, 6, 8, '#27170e');
    px(c, pxPos + 1, pyPos + 1, 4, 6, '#78350f');
    const glow = Math.sin(timeSec * 6 + pxPos) > 0 ? '#fef08a' : '#facc15';
    px(c, pxPos + 1, pyPos - 2, 4, 4, glow);
  }

  if (isInside) {
    for (let i = 0; i < 4; i += 1) {
      const prog = (timeSec * 0.75 + i * 0.25) % 1;
      const sx = x + 14 + i * 24 + Math.round(Math.sin(timeSec * 4 + i) * 3);
      const sy = y + h - 14 - Math.round(prog * 34);
      px(c, sx, sy, 3, 3, '#fef08a');
    }

    const barX = x + 8;
    const barY = y + h - 9;
    const barW = w - 16;
    const ratio = Math.max(0, Math.min(1, Number(afkProgress) || 0));
    px(c, barX - 1, barY - 1, barW + 2, 6, '#0f172a');
    px(c, barX, barY, Math.round(barW * ratio), 4, '#facc15');
    px(c, barX, barY, Math.round(barW * ratio), 1, '#fef9c3');
  }
}

export function drawTownFountain(c, cx, cy, timeSec) {
  px(c, cx - 38, cy - 8, 78, 36, 'rgba(0,0,0,0.38)');

  px(c, cx - 34, cy - 24, 68, 48, '#1e293b');
  px(c, cx - 32, cy - 22, 64, 44, '#475569');
  px(c, cx - 30, cy - 20, 60, 40, '#64748b');
  px(c, cx - 30, cy - 22, 60, 3, '#cbd5e1');
  px(c, cx - 28, cy + 14, 56, 8, '#334155');
  for (let i = -22; i <= 22; i += 14) {
    px(c, cx + i, cy + 14, 2, 8, '#1e293b');
    px(c, cx + i + 1, cy - 22, 2, 3, '#94a3b8');
  }

  px(c, cx - 25, cy - 15, 50, 28, '#075985');
  px(c, cx - 23, cy - 13, 46, 24, '#0284c7');
  px(c, cx - 20, cy - 10, 40, 18, '#0ea5e9');

  const rip = Math.floor((timeSec * 4) % 3) * 4;
  px(c, cx - 10 - rip, cy - 4, 20 + rip * 2, 2, 'rgba(186,230,253,0.78)');
  px(c, cx - 8 - rip, cy + 4, 16 + rip * 2, 2, 'rgba(224,242,254,0.58)');

  px(c, cx - 9, cy - 28, 18, 28, '#334155');
  px(c, cx - 7, cy - 28, 12, 26, '#64748b');
  px(c, cx - 5, cy - 28, 6, 24, '#94a3b8');
  px(c, cx - 12, cy - 32, 24, 6, '#475569');
  px(c, cx - 10, cy - 32, 20, 3, '#cbd5e1');

  const jetH = 7 + Math.floor(Math.sin(timeSec * 10) * 2);
  px(c, cx - 4, cy - 32 - jetH, 8, jetH, '#7dd3fc');
  px(c, cx - 2, cy - 34 - jetH, 4, 4, '#f0f9ff');
  const dropOff = Math.floor((timeSec * 16) % 12);
  px(c, cx - 9 - dropOff, cy - 30 + dropOff, 2, 2, '#bae6fd');
  px(c, cx + 7 + dropOff, cy - 30 + dropOff, 2, 2, '#bae6fd');

  const plusY = cy - 42 - Math.floor((timeSec * 14) % 18);
  px(c, cx + 18, plusY, 2, 6, '#4ade80');
  px(c, cx + 16, plusY + 2, 6, 2, '#4ade80');
  const plusY2 = cy - 36 - Math.floor(((timeSec + 0.5) * 14) % 18);
  px(c, cx - 22, plusY2, 2, 6, '#86efac');
  px(c, cx - 24, plusY2 + 2, 6, 2, '#86efac');
}

export function drawQuestMaster(c, qm, isNear, timeSec) {
  const { x, y, w, h } = qm;
  const bob = Math.floor(Math.sin(timeSec * 2.8) * 1.5);
  const blink = Math.sin(timeSec * 0.75 + 1.1) > 0.96;

  px(c, x + 2, y + 12, w + 6, h - 4, 'rgba(2, 6, 23, 0.42)');
  px(c, qm.standX - 20, y + h + 2, 40, 14, isNear ? '#facc15' : '#78350f');
  px(c, qm.standX - 18, y + h + 4, 36, 10, isNear ? '#a16207' : '#92400e');
  px(c, qm.standX - 14, y + h + 6, 28, 6, isNear ? '#fde047' : '#b45309');

  const bx = x + 4;
  const by = y - 16;
  const bw = 50;
  const bh = 42;
  px(c, bx + 3, y + 22, 7, 20, '#3b2416');
  px(c, bx + 4, y + 22, 4, 20, '#6b4423');
  px(c, bx + bw - 10, y + 22, 7, 20, '#3b2416');
  px(c, bx + bw - 9, y + 22, 4, 20, '#6b4423');
  px(c, bx, by, bw, bh, '#3d2514');
  px(c, bx + 2, by + 2, bw - 4, bh - 4, '#6b4423');
  px(c, bx + 4, by + 6, bw - 8, bh - 12, '#8b5e34');
  px(c, bx + 6, by + 16, bw - 12, 1, 'rgba(60,36,18,0.35)');
  px(c, bx + 6, by + 26, bw - 12, 1, 'rgba(60,36,18,0.35)');

  const scrolls = [
    [bx + 7, by + 9, '#fef3c7', '#ef4444'],
    [bx + 19, by + 7, '#fde68a', '#3b82f6'],
    [bx + 32, by + 10, '#fef9c3', '#f59e0b'],
    [bx + 12, by + 22, '#fef3c7', '#a855f7'],
    [bx + 27, by + 23, '#fde68a', '#22c55e'],
  ];
  for (const [sx, sy, paper, seal] of scrolls) {
    px(c, sx + 1, sy + 1, 9, 11, 'rgba(0,0,0,0.28)');
    px(c, sx, sy, 9, 11, paper);
    px(c, sx + 3, sy, 2, 2, seal);
    px(c, sx + 2, sy + 4, 5, 1, 'rgba(68,48,30,0.55)');
    px(c, sx + 2, sy + 6, 4, 1, 'rgba(68,48,30,0.45)');
    px(c, sx + 2, sy + 8, 5, 1, 'rgba(68,48,30,0.35)');
  }

  for (let row = 0; row < 4; row += 1) {
    const ry = by - row * 3;
    const rw = bw + 12 - row * 4;
    const rx = bx - 6 + row * 2;
    px(c, rx, ry, rw, 4, row % 2 === 0 ? '#b45309' : '#78350f');
    px(c, rx, ry, 4, 3, '#fbbf24');
    px(c, rx + rw - 4, ry, 4, 3, '#451a03');
  }
  px(c, bx + 4, by - 12, bw - 8, 2, '#fde047');

  px(c, bx - 12, y + 36, 16, 6, 'rgba(0,0,0,0.35)');
  px(c, bx - 11, y + 25, 13, 15, '#4a2e14');
  px(c, bx - 9, y + 27, 9, 11, '#78350f');
  px(c, bx - 11, y + 29, 13, 2, '#334155');
  px(c, bx - 11, y + 35, 13, 2, '#334155');
  px(c, bx - 8, y + 20, 4, 7, '#fef3c7');
  px(c, bx - 8, y + 18, 4, 2, '#ef4444');
  px(c, bx - 3, y + 21, 3, 6, '#fde68a');

  c.fillStyle = 'rgba(250, 204, 21, 0.24)';
  c.beginPath();
  c.arc(bx + bw + 2, by + 8, 18 + Math.sin(timeSec * 6) * 2, 0, Math.PI * 2);
  c.fill();
  px(c, bx + bw, by, 4, 2, '#334155');
  px(c, bx + bw - 1, by + 2, 6, 6, '#facc15');
  px(c, bx + bw + 1, by + 4, 2, 2, '#fef9c3');

  const nx = x + 64;
  const ny = y + 20;
  px(c, nx - 8, ny + 18, 22, 6, 'rgba(0,0,0,0.42)');
  px(c, nx - 2, ny + 14, 6, 6, '#27170e');
  px(c, nx + 6, ny + 14, 6, 6, '#27170e');
  px(c, nx - 4, ny + bob, 18, 16, '#14532d');
  px(c, nx - 2, ny + 2 + bob, 14, 14, '#15803d');
  px(c, nx + 2, ny + 2 + bob, 6, 14, '#facc15');
  px(c, nx + 4, ny + 2 + bob, 2, 14, '#fef08a');
  px(c, nx - 2, ny - 12 + bob, 14, 12, '#f1c27d');
  px(c, nx - 2, ny - 4 + bob, 14, 6, '#e2e8f0');
  px(c, nx, ny + 2 + bob, 10, 4, '#cbd5e1');
  if (!blink) {
    px(c, nx + 2, ny - 8 + bob, 2, 2, '#0f172a');
    px(c, nx + 8, ny - 8 + bob, 2, 2, '#0f172a');
  }
  px(c, nx + 1, ny - 10 + bob, 4, 2, '#e2e8f0');
  px(c, nx + 7, ny - 10 + bob, 4, 2, '#e2e8f0');
  px(c, nx - 4, ny - 16 + bob, 18, 4, '#78350f');
  px(c, nx - 2, ny - 20 + bob, 14, 4, '#b45309');
  px(c, nx + 10, ny - 22 + bob, 4, 6, '#fde047');
  px(c, nx - 8, ny + 4 + bob, 6, 4, '#fef3c7');
  px(c, nx - 6, ny + 4 + bob, 2, 4, '#ef4444');
  px(c, nx + 14, ny - 10 + bob, 3, 28, '#5c3a1a');
  px(c, nx + 13, ny - 14 + bob, 5, 5, '#facc15');
  px(c, nx + 14, ny - 13 + bob, 3, 3, '#fef9c3');
}

export function drawPixelShopkeeper(c, x, y, type, timeSec) {
  const bob = Math.floor(Math.sin(timeSec * 3.0) * 1.2);
  const blink = Math.sin(timeSec * 0.85 + (type === 'smith' ? 0 : type === 'armourer' ? 1.4 : 2.7)) > 0.96;

  if (type === 'smith') {
    px(c, x - 5, y + 2 + bob, 18, 14, '#334155');
    px(c, x - 3, y + 4 + bob, 14, 12, '#78350f');
    px(c, x + 1, y + 7 + bob, 6, 2, '#facc15');
    px(c, x - 7, y + 4 + bob, 3, 8, '#d99b66');
    px(c, x + 12, y + 4 + bob, 3, 8, '#d99b66');
    px(c, x - 3, y - 9 + bob, 14, 11, '#e2a872');
    px(c, x - 3, y - 2 + bob, 14, 5, '#2d1c12');
    px(c, x - 3, y - 11 + bob, 14, 4, '#dc2626');
    px(c, x + 11, y - 9 + bob, 3, 4, '#991b1b');
    if (!blink) {
      px(c, x + 1, y - 6 + bob, 2, 2, '#0f172a');
      px(c, x + 7, y - 6 + bob, 2, 2, '#0f172a');
    }
    const lift = Math.sin(timeSec * 5) > 0.5 ? -3 : 0;
    px(c, x - 10, y + 1 + bob + lift, 2, 8, '#78350f');
    px(c, x - 12, y - 2 + bob + lift, 6, 4, '#94a3b8');
  } else if (type === 'armourer') {
    px(c, x - 5, y + 2 + bob, 18, 14, '#334155');
    px(c, x - 3, y + 4 + bob, 14, 12, '#94a3b8');
    px(c, x + 1, y + 6 + bob, 6, 4, '#facc15');
    px(c, x - 3, y - 9 + bob, 14, 11, '#e2a872');
    px(c, x - 5, y - 13 + bob, 18, 7, '#334155');
    px(c, x - 3, y - 11 + bob, 14, 3, '#64748b');
    px(c, x + 1, y - 16 + bob, 6, 3, '#38bdf8');
    if (!blink) {
      px(c, x + 1, y - 6 + bob, 2, 2, '#0f172a');
      px(c, x + 7, y - 6 + bob, 2, 2, '#0f172a');
    }
  } else {
    px(c, x - 5, y + 2 + bob, 18, 14, '#581c87');
    px(c, x - 3, y + 2 + bob, 14, 14, '#7e22ce');
    px(c, x + 1, y + 2 + bob, 6, 14, '#f8fafc');
    px(c, x + 3, y + 6 + bob, 2, 8, '#facc15');
    px(c, x - 3, y - 9 + bob, 14, 11, '#f1c27d');
    px(c, x - 5, y - 13 + bob, 18, 4, '#3b0764');
    px(c, x - 1, y - 18 + bob, 10, 5, '#4c1d95');
    px(c, x + 1, y - 22 + bob, 6, 4, '#6b21a8');
    px(c, x - 1, y - 13 + bob, 10, 2, '#facc15');
    if (!blink) {
      px(c, x + 1, y - 6 + bob, 2, 2, '#0f172a');
      px(c, x + 7, y - 6 + bob, 2, 2, '#0f172a');
    }
    const lift = Math.floor(Math.sin(timeSec * 4) * 1.5);
    px(c, x + 12, y + 2 + bob + lift, 5, 6, '#ef4444');
    px(c, x + 13, y + bob + lift, 3, 2, '#e2e8f0');
  }
}

export function draw25DShop(c, shop, isNear, timeSec) {
  const { x, y, w, h } = shop;
  const isWeapons = shop.id === 'weapon_shop';
  const isArmoury = shop.id === 'armoury';

  px(c, x - 4, y + 18, w + 16, h - 2, 'rgba(2, 6, 23, 0.44)');
  px(c, shop.doorX - 24, y + h + 2, 48, 14, isNear ? '#4ade80' : '#4a2e14');
  px(c, shop.doorX - 22, y + h + 4, 44, 10, isNear ? '#166534' : '#7c2d12');
  px(c, shop.doorX - 18, y + h + 6, 36, 6, isNear ? '#86efac' : '#b45309');

  px(c, x + 4, y + 10, w - 8, h - 18, '#29170b');
  px(c, x + 6, y + 12, w - 12, h - 22, '#422512');
  for (let py = y + 18; py < y + h - 14; py += 8) {
    px(c, x + 6, py, w - 12, 1, '#261409');
    px(c, x + 6, py + 1, w - 12, 1, 'rgba(180, 120, 60, 0.16)');
  }

  px(c, x + 8, y + 26, w - 16, 4, '#78350f');
  px(c, x + 8, y + 26, w - 16, 1, '#b45309');
  px(c, x + 8, y + 40, w - 16, 4, '#78350f');
  px(c, x + 8, y + 40, w - 16, 1, '#b45309');

  if (isWeapons) {
    px(c, x + 13, y + 14, 3, 12, '#cbd5e1');
    px(c, x + 11, y + 22, 7, 2, '#475569');
    px(c, x + 23, y + 13, 3, 13, '#f8fafc');
    px(c, x + 21, y + 22, 7, 2, '#facc15');
    px(c, x + 33, y + 12, 4, 14, '#3b0764');
    px(c, x + 34, y + 13, 2, 12, '#c084fc');
    px(c, x + 31, y + 22, 8, 2, '#facc15');
    px(c, x + 56, y + 13, 3, 13, '#083344');
    px(c, x + 58, y + 14, 2, 11, '#22d3ee');
    px(c, x + 68, y + 16, 2, 10, '#78350f');
    px(c, x + 67, y + 13, 4, 4, '#f97316');
    px(c, x + 76, y + 16, 2, 10, '#1e3a8a');
    px(c, x + 75, y + 13, 4, 4, '#38bdf8');
    px(c, x + 83, y + 16, 2, 10, '#1e293b');
    px(c, x + 82, y + 13, 4, 4, '#facc15');
  } else if (isArmoury) {
    px(c, x + 12, y + 14, 10, 12, '#64748b');
    px(c, x + 15, y + 15, 4, 10, '#cbd5e1');
    px(c, x + 26, y + 14, 12, 12, '#991b1b');
    px(c, x + 30, y + 15, 4, 10, '#facc15');
    px(c, x + 58, y + 14, 10, 12, '#065f46');
    px(c, x + 61, y + 15, 4, 10, '#34d399');
    px(c, x + 72, y + 14, 12, 12, '#0284c7');
    px(c, x + 76, y + 15, 4, 10, '#fef08a');
  } else {
    const bottleColors = ['#ef4444', '#ef4444', '#38bdf8', '#38bdf8', '#4ade80', '#facc15', '#c084fc'];
    for (let i = 0; i < bottleColors.length; i += 1) {
      const bx = x + 12 + i * 11;
      px(c, bx + 1, y + 16, 3, 2, '#e2e8f0');
      px(c, bx, y + 18, 5, 8, bottleColors[i]);
      px(c, bx + 1, y + 19, 2, 2, 'rgba(255,255,255,0.65)');
    }
    for (let i = 0; i < 6; i += 1) {
      const bx = x + 14 + i * 12;
      if (i === 2 || i === 3) continue;
      const col = i % 2 === 0 ? '#fb7185' : '#38bdf8';
      px(c, bx + 1, y + 32, 3, 2, '#cbd5e1');
      px(c, bx, y + 34, 5, 6, col);
    }
  }

  drawPixelShopkeeper(
    c,
    x + w / 2 - 4,
    y + h - 26,
    isWeapons ? 'smith' : isArmoury ? 'armourer' : 'alchemist',
    timeSec
  );

  px(c, x + 2, y + h - 22, w - 4, 22, '#3b2416');
  px(c, x + 4, y + h - 20, w - 8, 18, '#6b4423');
  for (let cx = x + 12; cx < x + w - 8; cx += 10) {
    px(c, cx, y + h - 18, 2, 16, '#4a2c16');
  }
  px(c, x, y + h - 24, w, 6, '#5c3a1a');
  px(c, x + 1, y + h - 24, w - 2, 3, '#a16207');
  px(c, x + 2, y + h - 24, w - 4, 1, '#eab308');

  if (isWeapons) {
    px(c, x + 12, y + h - 26, 14, 3, '#e2e8f0');
    px(c, x + 10, y + h - 27, 3, 5, '#facc15');
    px(c, x + w - 26, y + h - 27, 12, 3, '#34d399');
    px(c, x + w - 15, y + h - 28, 4, 4, '#facc15');
  } else if (isArmoury) {
    px(c, x + 14, y + h - 29, 8, 6, '#94a3b8');
    px(c, x + 16, y + h - 31, 4, 2, '#facc15');
    px(c, x + w - 24, y + h - 29, 8, 7, '#3b82f6');
    px(c, x + w - 22, y + h - 27, 4, 3, '#facc15');
  } else {
    px(c, x + 14, y + h - 29, 5, 6, '#ef4444');
    px(c, x + 15, y + h - 31, 3, 2, '#f8fafc');
    px(c, x + 22, y + h - 29, 5, 6, '#38bdf8');
    px(c, x + 23, y + h - 31, 3, 2, '#f8fafc');
    px(c, x + w - 22, y + h - 28, 7, 4, '#64748b');
  }

  px(c, x + 1, y + 6, 6, h - 6, '#3b2416');
  px(c, x + 2, y + 6, 3, h - 6, '#78350f');
  px(c, x + w - 7, y + 6, 6, h - 6, '#3b2416');
  px(c, x + w - 6, y + 6, 3, h - 6, '#78350f');

  const stripeA = isWeapons ? '#1d4ed8' : isArmoury ? '#334155' : '#be123c';
  const stripeB = isWeapons ? '#dbeafe' : isArmoury ? '#cbd5e1' : '#ffe4e6';
  const roofTop = isWeapons ? '#1e3a8a' : isArmoury ? '#1e293b' : '#881337';

  px(c, x - 6, y - 16, w + 12, 26, '#27170e');
  const numStripes = 8;
  const sw = Math.floor((w + 12) / numStripes);
  for (let i = 0; i < numStripes; i += 1) {
    const sx = x - 6 + i * sw;
    const col = i % 2 === 0 ? stripeA : stripeB;
    px(c, sx, y - 14, sw, 22, col);
    px(c, sx, y - 14, sw, 4, i % 2 === 0 ? roofTop : '#94a3b8');
    px(c, sx + 1, y + 8, sw - 2, 4, col);
    px(c, sx + 2, y + 12, sw - 4, 2, '#0f172a');
  }
  px(c, x - 8, y - 17, w + 16, 4, '#4a2e14');
  px(c, x - 6, y - 17, w + 12, 2, '#a16207');

  for (const lx of [x + 4, x + w - 6]) {
    const ly = y + 14;
    c.fillStyle = 'rgba(253, 224, 71, 0.22)';
    c.beginPath();
    c.arc(lx + 1, ly + 4, 15 + Math.sin(timeSec * 5 + lx) * 1.5, 0, Math.PI * 2);
    c.fill();
    px(c, lx - 1, ly, 5, 6, '#facc15');
    px(c, lx, ly + 1, 3, 3, '#fef9c3');
  }

  if (isWeapons) {
    const fx = x - 30;
    const fy = y + 36;
    px(c, fx, fy + 22, 24, 6, 'rgba(0,0,0,0.4)');
    px(c, fx, fy + 2, 22, 22, '#334155');
    px(c, fx + 3, fy + 5, 16, 14, '#0f172a');
    const fh = 5 + Math.floor(Math.sin(timeSec * 14) * 2.5);
    px(c, fx + 5, fy + 19 - fh, 12, fh, '#ea580c');
    px(c, fx + 7, fy + 19 - fh + 2, 8, Math.max(2, fh - 2), '#facc15');
    px(c, x + w + 6, y + 48, 16, 12, '#5c3a1a');
    px(c, x + w + 4, y + 42, 20, 6, '#334155');
    px(c, x + w + 6, y + 40, 14, 3, '#94a3b8');
  } else if (isArmoury) {
    px(c, x - 24, y + 36, 16, 20, '#5c3a1a');
    px(c, x - 26, y + 34, 20, 14, '#cbd5e1');
    px(c, x - 22, y + 36, 12, 10, '#64748b');
    px(c, x - 21, y + 27, 10, 7, '#94a3b8');
    px(c, x + w + 6, y + 44, 16, 16, '#4a2e14');
    px(c, x + w + 8, y + 46, 12, 12, '#78350f');
  } else {
    const cx = x + w + 18;
    const cy = y + 52;
    px(c, cx - 12, cy + 6, 24, 6, 'rgba(0,0,0,0.38)');
    px(c, cx - 6, cy + 2, 12, 5, Math.sin(timeSec * 12) > 0 ? '#f97316' : '#facc15');
    px(c, cx - 11, cy - 8, 22, 14, '#1e293b');
    px(c, cx - 9, cy - 6, 18, 10, '#334155');
    px(c, cx - 10, cy - 10, 20, 4, '#f43f5e');
    for (let i = 0; i < 3; i += 1) {
      const prog = (timeSec * 0.7 + i * 0.33) % 1;
      px(c, cx - 5 + i * 5, cy - 12 - prog * 16, 3, 3, `rgba(253, 164, 175, ${1 - prog})`);
    }
    px(c, x - 22, y + 46, 16, 14, '#4a2e14');
    px(c, x - 20, y + 48, 12, 10, '#78350f');
    px(c, x - 18, y + 43, 8, 4, '#4ade80');
  }
}

export function drawRuinPillar(c, p) {
  px(c, p.x + 2, p.y + p.h - 4, p.w, 6, 'rgba(0,0,0,0.46)');
  px(c, p.x, p.y - 24, p.w, p.h + 20, '#1e293b');
  px(c, p.x + 3, p.y - 22, p.w - 6, p.h + 16, '#64748b');
  px(c, p.x + 5, p.y - 22, 6, p.h + 12, '#94a3b8');
  px(c, p.x + 2, p.y - 26, p.w - 4, 6, '#475569');
  px(c, p.x + 4, p.y - 26, 12, 4, '#4d7c0f');
  px(c, p.x + 18, p.y - 22, 6, 4, '#65a30d');
  px(c, p.x + 12, p.y - 10, 8, 4, '#38bdf8');
  px(c, p.x + 14, p.y - 6, 4, 4, '#e0f2fe');
}

export function drawRock(c, rock) {
  px(c, rock.x + 2, rock.y + rock.h - 4, rock.w, 6, 'rgba(0,0,0,0.34)');
  px(c, rock.x + 2, rock.y + 4, rock.w - 4, rock.h - 4, '#1e293b');
  px(c, rock.x + 4, rock.y + 2, rock.w - 8, rock.h - 6, '#475569');
  px(c, rock.x + 6, rock.y + 2, rock.w - 12, 7, '#64748b');
  px(c, rock.x + 8, rock.y + 3, 8, 3, '#94a3b8');
  px(c, rock.x + 6, rock.y + rock.h - 8, 6, 3, '#3f6212');
}

export function drawTree(c, tree, timeSec, idx) {
  const sway = Math.round(Math.sin(timeSec * 1.4 + idx * 1.3) * 2);
  const cx = tree.x + tree.w / 2;

  px(c, cx - 22, tree.y + tree.h - 18, 46, 12, 'rgba(0,0,0,0.38)');
  px(c, cx - 10, tree.y + 48, 22, 38, '#2b180e');
  px(c, cx - 8, tree.y + 48, 12, 36, '#5c3a1a');
  px(c, cx - 6, tree.y + 52, 4, 28, '#784c24');
  px(c, cx - 13, tree.y + 80, 7, 6, '#3b2416');
  px(c, cx + 8, tree.y + 80, 7, 6, '#2b180e');

  px(c, cx - 32 + sway, tree.y + 22, 64, 30, '#0f2d1e');
  px(c, cx - 28 + sway, tree.y + 10, 56, 36, '#1a4731');
  px(c, cx - 24 + sway, tree.y + 6, 46, 28, '#266847');
  px(c, cx - 18 + sway, tree.y + 4, 32, 18, '#388e60');
  px(c, cx - 12 + sway, tree.y + 6, 16, 8, '#6ee7b7');
  px(c, cx + 8 + sway, tree.y + 16, 12, 6, '#4ade80');
  px(c, cx - 22 + sway, tree.y + 20, 10, 6, '#2d7a55');
}

export function drawDummy(c, d) {
  const shake = d.hurtTimer > 0 ? Math.round((Math.random() - 0.5) * 4) : 0;
  const x = d.x + shake;
  const y = d.y;
  px(c, x + 4, y + d.h - 8, 24, 6, 'rgba(0,0,0,0.36)');
  px(c, x + 12, y + 12, 8, 28, '#4a2e14');
  px(c, x + 14, y + 12, 4, 26, '#78350f');
  px(c, x + 4, y + 18, 24, 4, '#78350f');
  px(c, x + 8, y + 12, 16, 18, d.hurtTimer > 0 ? '#fca5a5' : '#ca9e67');
  px(c, x + 10, y + 14, 12, 14, d.hurtTimer > 0 ? '#fecaca' : '#e2c08d');
  px(c, x + 10, y + 2, 12, 12, d.hurtTimer > 0 ? '#fca5a5' : '#e2c08d');
  px(c, x + 12, y + 16, 8, 8, '#f8fafc');
  px(c, x + 14, y + 18, 4, 4, '#dc2626');
}

export function drawCoin(c, coin, timeSec) {
  const bob = Math.round(Math.sin(timeSec * 4.2 + (coin.bobPhase || 0)) * 2);
  const frame = Math.floor((timeSec * 6 + (coin.bobPhase || 0)) % 4);
  const w = frame === 1 || frame === 3 ? 6 : frame === 2 ? 4 : 10;
  const x = Math.round(coin.x);
  const y = Math.round(coin.y - 6 + bob);

  px(c, x - 6, coin.y + 2, 12, 4, 'rgba(0,0,0,0.34)');
  px(c, x - w / 2 - 2, y - 6, w + 4, 12, '#92400e');
  px(c, x - w / 2, y - 4, w, 8, '#fbbf24');
  px(c, x - Math.max(2, w / 2 - 2), y - 2, Math.max(2, w - 4), 2, '#fef08a');
}

export function drawDroppedItem(c, drop, timeSec) {
  const def = ITEM_DEFS[drop.itemId];
  if (!def) return;
  const bob = Math.round(Math.sin(timeSec * 3.5 + (drop.bobPhase || 0)) * 2);
  const x = Math.round(drop.x);
  const y = Math.round(drop.y - 6 + bob);

  px(c, x - 8, drop.y + 4, 16, 4, 'rgba(0,0,0,0.35)');
  px(c, x - 10, y - 10, 20, 20, def.color || '#38bdf8');
  px(c, x - 8, y - 8, 16, 16, '#0f172a');

  if (drop.itemId === 'health_potion' || drop.itemId === 'speed_potion') {
    px(c, x - 2, y - 6, 4, 2, '#cbd5e1');
    px(c, x - 4, y - 4, 8, 8, drop.itemId === 'speed_potion' ? '#38bdf8' : '#dc2626');
    px(c, x - 2, y - 2, 2, 2, drop.itemId === 'speed_potion' ? '#e0f2fe' : '#fecaca');
  } else if (def.type === 'weapon') {
    px(c, x - 1, y - 6, 3, 10, def.color || '#e2e8f0');
    px(c, x - 4, y + 2, 9, 2, '#facc15');
    px(c, x - 1, y + 4, 3, 3, '#5c3a1a');
  } else {
    px(c, x - 5, y - 5, 10, 10, def.color || '#94a3b8');
    px(c, x - 2, y - 4, 4, 8, '#f8fafc');
  }
}
