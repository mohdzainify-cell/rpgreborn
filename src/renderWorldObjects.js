import { ITEM_DEFS } from './gameData.js';

export function hash2D(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

// Snaps rectangles to integer coordinates for sharp 16-bit pixel edges
export function px(c, x, y, w, h, color) {
  if (color) c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function drawTownFountain(c, cx, cy, timeSec) {
  // Ground shadow
  px(c, cx - 38, cy - 8, 78, 36, 'rgba(0,0,0,0.38)');

  // Outer carved stone basin
  px(c, cx - 34, cy - 24, 68, 48, '#1e293b');
  px(c, cx - 32, cy - 22, 64, 44, '#475569');
  px(c, cx - 30, cy - 20, 60, 40, '#64748b');
  px(c, cx - 30, cy - 22, 60, 3, '#cbd5e1');
  px(c, cx - 28, cy + 14, 56, 8, '#334155');
  // Basin stone seams
  for (let i = -22; i <= 22; i += 14) {
    px(c, cx + i, cy + 14, 2, 8, '#1e293b');
    px(c, cx + i + 1, cy - 22, 2, 3, '#94a3b8');
  }

  // Deep shimmering water pool
  px(c, cx - 25, cy - 15, 50, 28, '#075985');
  px(c, cx - 23, cy - 13, 46, 24, '#0284c7');
  px(c, cx - 20, cy - 10, 40, 18, '#0ea5e9');

  // Animated concentric water ripples
  const rip = Math.floor((timeSec * 4) % 3) * 4;
  px(c, cx - 10 - rip, cy - 4, 20 + rip * 2, 2, 'rgba(186,230,253,0.75)');
  px(c, cx - 8 - rip, cy + 4, 16 + rip * 2, 2, 'rgba(224,242,254,0.55)');

  // Central carved pedestal & upper bowl
  px(c, cx - 9, cy - 28, 18, 28, '#334155');
  px(c, cx - 7, cy - 28, 12, 26, '#64748b');
  px(c, cx - 5, cy - 28, 6, 24, '#94a3b8');
  px(c, cx - 12, cy - 32, 24, 6, '#475569');
  px(c, cx - 10, cy - 32, 20, 3, '#cbd5e1');

  // Animated water jet & splashing droplets
  const jetH = 7 + Math.floor(Math.sin(timeSec * 10) * 2);
  px(c, cx - 4, cy - 32 - jetH, 8, jetH, '#7dd3fc');
  px(c, cx - 2, cy - 34 - jetH, 4, 4, '#f0f9ff');
  const dropOff = Math.floor((timeSec * 16) % 12);
  px(c, cx - 9 - dropOff, cy - 30 + dropOff, 2, 2, '#bae6fd');
  px(c, cx + 7 + dropOff, cy - 30 + dropOff, 2, 2, '#bae6fd');
  px(c, cx - 6 - dropOff * 0.7, cy - 28 + dropOff, 2, 2, '#e0f2fe');
  px(c, cx + 5 + dropOff * 0.7, cy - 28 + dropOff, 2, 2, '#e0f2fe');

  // Floating green heal sparkle inside Safe Town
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

  // Ground shadow & interaction rug
  px(c, x + 2, y + 12, w + 6, h - 4, 'rgba(2, 6, 23, 0.42)');
  px(c, qm.standX - 20, y + h + 2, 40, 14, isNear ? '#facc15' : '#78350f');
  px(c, qm.standX - 18, y + h + 4, 36, 10, isNear ? '#a16207' : '#92400e');
  px(c, qm.standX - 14, y + h + 6, 28, 6, isNear ? '#fde047' : '#b45309');

  // Guild bounty board frame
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
  // Corkboard grain lines
  px(c, bx + 6, by + 16, bw - 12, 1, 'rgba(60,36,18,0.35)');
  px(c, bx + 6, by + 26, bw - 12, 1, 'rgba(60,36,18,0.35)');

  // Pinned quest parchments with wax seals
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

  // Shingled golden mini roof over the board
  for (let row = 0; row < 4; row += 1) {
    const ry = by - row * 3;
    const rw = bw + 12 - row * 4;
    const rx = bx - 6 + row * 2;
    px(c, rx, ry, rw, 4, row % 2 === 0 ? '#b45309' : '#78350f');
    px(c, rx, ry, 4, 3, '#fbbf24');
    px(c, rx + rw - 4, ry, 4, 3, '#451a03');
  }
  px(c, bx + 4, by - 12, bw - 8, 2, '#fde047');

  // Scroll barrel + rolled parchments
  px(c, bx - 12, y + 36, 16, 6, 'rgba(0,0,0,0.35)');
  px(c, bx - 11, y + 25, 13, 15, '#4a2e14');
  px(c, bx - 9, y + 27, 9, 11, '#78350f');
  px(c, bx - 11, y + 29, 13, 2, '#334155');
  px(c, bx - 11, y + 35, 13, 2, '#334155');
  px(c, bx - 8, y + 20, 4, 7, '#fef3c7');
  px(c, bx - 8, y + 18, 4, 2, '#ef4444');
  px(c, bx - 3, y + 21, 3, 6, '#fde68a');

  // Warm guild lantern
  c.fillStyle = 'rgba(250, 204, 21, 0.24)';
  c.beginPath();
  c.arc(bx + bw + 2, by + 8, 18 + Math.sin(timeSec * 6) * 2, 0, Math.PI * 2);
  c.fill();
  px(c, bx + bw, by, 4, 2, '#334155');
  px(c, bx + bw - 1, by + 2, 6, 6, '#facc15');
  px(c, bx + bw + 1, by + 4, 2, 2, '#fef9c3');

  // Animated Elder Quest Master NPC
  const nx = x + 64;
  const ny = y + 20;
  px(c, nx - 8, ny + 18, 22, 6, 'rgba(0,0,0,0.42)');
  px(c, nx - 2, ny + 14, 6, 6, '#27170e');
  px(c, nx + 6, ny + 14, 6, 6, '#27170e');
  px(c, nx - 4, ny + bob, 18, 16, '#14532d');
  px(c, nx - 2, ny + 2 + bob, 14, 14, '#15803d');
  px(c, nx + 2, ny + 2 + bob, 6, 14, '#facc15');
  px(c, nx + 4, ny + 2 + bob, 2, 14, '#fef08a');
  px(c, nx - 6, ny + 2 + bob, 3, 10, '#166534');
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
  const bob = Math.floor(Math.sin(timeSec * 3.2) * 1.5);
  const blink = Math.sin(timeSec * 0.9 + (type === 'smith' ? 0 : type === 'armourer' ? 1 : 2)) > 0.96;

  px(c, x - 8, y + 18, 22, 6, 'rgba(0,0,0,0.42)');

  if (type === 'smith') {
    const swing = Math.sin(timeSec * 6.5) > 0.55;
    px(c, x - 2, y + 14, 6, 6, '#27170e');
    px(c, x + 6, y + 14, 6, 6, '#27170e');
    px(c, x - 4, y + 2 + bob, 18, 14, '#334155');
    px(c, x - 2, y + 4 + bob, 14, 12, '#78350f');
    px(c, x + 2, y + 8 + bob, 6, 2, '#facc15');
    px(c, x - 8, y + 2 + bob, 4, 10, '#d99b66');
    px(c, x + 14, y + 2 + bob, 4, 8, '#d99b66');
    px(c, x - 2, y - 10 + bob, 14, 12, '#e2a872');
    px(c, x - 2, y - 2 + bob, 14, 6, '#2d1c12');
    px(c, x - 2, y - 12 + bob, 14, 4, '#dc2626');
    px(c, x + 12, y - 10 + bob, 4, 4, '#991b1b');
    if (!blink) {
      px(c, x + 2, y - 6 + bob, 2, 2, '#0f172a');
      px(c, x + 8, y - 6 + bob, 2, 2, '#0f172a');
    }
    const hx = x - (swing ? 12 : 14);
    const hy = y - (swing ? 10 : -2) + bob;
    px(c, hx + 2, hy + 2, 2, 10, '#78350f');
    px(c, hx - 2, hy, 8, 4, '#64748b');
    px(c, hx - 2, hy, 8, 2, '#cbd5e1');
  } else if (type === 'armourer') {
    px(c, x - 2, y + 14, 6, 6, '#1e293b');
    px(c, x + 6, y + 14, 6, 6, '#1e293b');
    px(c, x - 4, y + 2 + bob, 18, 14, '#475569');
    px(c, x - 2, y + 4 + bob, 14, 12, '#94a3b8');
    px(c, x + 2, y + 6 + bob, 6, 4, '#facc15');
    px(c, x - 2, y - 10 + bob, 14, 12, '#e2a872');
    px(c, x - 4, y - 14 + bob, 18, 8, '#334155');
    px(c, x - 2, y - 12 + bob, 14, 4, '#64748b');
    px(c, x + 2, y - 18 + bob, 6, 4, '#38bdf8');
    if (!blink) {
      px(c, x + 2, y - 6 + bob, 2, 2, '#0f172a');
      px(c, x + 8, y - 6 + bob, 2, 2, '#0f172a');
    }
    px(c, x + 13, y + bob, 8, 12, '#cbd5e1');
    px(c, x + 15, y + 2 + bob, 4, 8, '#3b82f6');
    px(c, x + 16, y + 4 + bob, 2, 4, '#fde047');
  } else {
    px(c, x - 2, y + 14, 6, 6, '#1e1b4b');
    px(c, x + 6, y + 14, 6, 6, '#1e1b4b');
    px(c, x - 4, y + 2 + bob, 18, 14, '#581c87');
    px(c, x - 2, y + 2 + bob, 14, 14, '#7e22ce');
    px(c, x + 2, y + 2 + bob, 6, 14, '#f8fafc');
    px(c, x + 4, y + 6 + bob, 2, 8, '#facc15');
    px(c, x - 2, y - 10 + bob, 14, 12, '#f1c27d');
    px(c, x - 4, y - 14 + bob, 18, 4, '#3b0764');
    px(c, x, y - 20 + bob, 10, 6, '#4c1d95');
    px(c, x + 2, y - 24 + bob, 6, 4, '#6b21a8');
    px(c, x, y - 14 + bob, 10, 2, '#facc15');
    if (!blink) {
      px(c, x + 1, y - 7 + bob, 4, 4, '#fbbf24');
      px(c, x + 7, y - 7 + bob, 4, 4, '#fbbf24');
      px(c, x + 2, y - 6 + bob, 2, 2, '#0f172a');
      px(c, x + 8, y - 6 + bob, 2, 2, '#0f172a');
    }
    const lift = Math.floor(Math.sin(timeSec * 4) * 2);
    px(c, x + 14, y + 2 + bob + lift, 6, 6, '#dc2626');
    px(c, x + 16, y + bob + lift, 2, 2, '#e2e8f0');
    px(c, x + 15, y + 3 + bob + lift, 2, 2, '#fecaca');
  }
}

export function draw25DShop(c, shop, isNear, timeSec) {
  const { x, y, w, h } = shop;
  const isWeapons = shop.id === 'weapon_shop';
  const isArmoury = shop.id === 'armoury';

  // Deep grounded shadow & doorstep mat
  px(c, x + 6, y + 20, w + 12, h - 6, 'rgba(2, 6, 23, 0.42)');
  px(c, shop.doorX - 18, y + h - 2, 36, 12, '#1e293b');
  px(c, shop.doorX - 16, y + h, 32, 8, '#64748b');
  px(c, shop.doorX - 12, y + h + 8, 24, 10, isNear ? '#4ade80' : '#78350f');
  if (isNear) {
    px(c, shop.doorX - 10, y + h + 10, 20, 6, '#15803d');
  }

  // Front & shaded side wall
  px(c, x + w - 4, y + 18, 9, h - 18, '#1e293b');
  px(c, x, y + 18, w, h - 18, isArmoury ? '#cbd5e1' : '#e2d7c3');
  // Subtle stucco / masonry shading lines
  px(c, x + 4, y + 26, w - 8, 1, 'rgba(15,23,42,0.12)');
  px(c, x + 4, y + 38, w - 8, 1, 'rgba(15,23,42,0.12)');

  // Heavy stone foundation bricks
  px(c, x, y + h - 20, w, 20, '#334155');
  for (let bx = x + 2; bx < x + w - 6; bx += 14) {
    px(c, bx, y + h - 18, 12, 7, hash2D(bx, y) > 0.4 ? '#64748b' : '#58697e');
    px(c, bx, y + h - 18, 10, 2, '#94a3b8');
    px(c, bx + 4, y + h - 9, 10, 7, '#526071');
    px(c, bx + 4, y + h - 9, 8, 2, '#7a8ea6');
  }

  // Timber framing & cross beams
  const beamCol = isArmoury ? '#334155' : '#5c3a1a';
  const beamDark = isArmoury ? '#1e293b' : '#422811';
  px(c, x, y + 18, 6, h - 18, beamCol);
  px(c, x + w - 6, y + 18, 6, h - 18, beamDark);
  px(c, x, y + h - 22, w, 4, beamCol);
  px(c, x, y + 22, w, 4, beamDark);

  // Leaded windows with flower boxes
  for (const wx of [x + 12, x + w - 30]) {
    px(c, wx - 2, y + 30, 22, 20, '#3d2514');
    px(c, wx, y + 32, 18, 16, isWeapons ? '#f59e0b' : isArmoury ? '#38bdf8' : '#fb7185');
    px(c, wx + 2, y + 34, 14, 12, isWeapons ? '#fef08a' : isArmoury ? '#e0f2fe' : '#fecdd3');
    px(c, wx + 8, y + 32, 2, 16, '#3d2514');
    px(c, wx, y + 39, 18, 2, '#3d2514');
    // Window sill & flowers
    px(c, wx - 2, y + 48, 22, 4, '#6b4423');
    px(c, wx - 2, y + 48, 20, 2, '#a16207');
    if (!isArmoury) {
      px(c, wx + 2, y + 45, 3, 3, '#16a34a');
      px(c, wx + 3, y + 43, 2, 2, isWeapons ? '#fde047' : '#f43f5e');
      px(c, wx + 12, y + 45, 3, 3, '#16a34a');
      px(c, wx + 13, y + 43, 2, 2, '#38bdf8');
    }
  }

  // Reinforced doorway
  const dx = shop.doorX - 11;
  px(c, dx - 3, y + h - 30, 28, 30, '#3d2514');
  px(c, dx, y + h - 28, 22, 28, '#1e1b4b');
  px(c, dx + 2, y + h - 26, 14, 24, isArmoury ? '#475569' : '#6b4423');
  px(c, dx + 4, y + h - 24, 10, 8, isArmoury ? '#64748b' : '#854d0e');
  if (isArmoury) {
    px(c, dx + 3, y + h - 18, 2, 2, '#cbd5e1');
    px(c, dx + 13, y + h - 18, 2, 2, '#cbd5e1');
  }
  px(c, dx + 13, y + h - 14, 3, 3, '#facc15');

  // Layered shingled 2.5D roof with highlight & ridge cap
  const roofDark = isWeapons ? '#1e3a8a' : isArmoury ? '#334155' : '#881337';
  const roofMid = isWeapons ? '#2563eb' : isArmoury ? '#475569' : '#be123c';
  const roofLight = isWeapons ? '#60a5fa' : isArmoury ? '#cbd5e1' : '#fb7185';
  const roofRidge = isWeapons ? '#dbeafe' : isArmoury ? '#f8fafc' : '#ffe4e6';

  for (let row = 0; row < 12; row += 1) {
    const ry = y + 22 - row * 4;
    const inset = row * 3;
    const rw = w + 16 - inset * 2;
    const rx = x - 8 + inset;
    px(c, rx, ry, rw, 5, row % 2 === 0 ? roofMid : roofDark);
    for (let sx = rx + 2; sx < rx + rw - 6; sx += 10) {
      px(c, sx, ry + 3, 8, 2, roofDark);
      px(c, sx + 1, ry, 6, 2, row > 8 ? roofLight : roofMid);
    }
    px(c, rx, ry, 4, 4, roofLight);
    px(c, rx + rw - 4, ry, 4, 4, '#0f172a');
  }
  px(c, x + w / 2 - 22, y - 24, 44, 5, '#334155');
  px(c, x + w / 2 - 22, y - 24, 44, 2, roofRidge);

  // Glowing hanging lantern
  const lx = shop.doorX + 18;
  const ly = y + 28;
  c.fillStyle = 'rgba(253, 224, 71, 0.24)';
  c.beginPath();
  c.arc(lx + 2, ly + 8, 18 + Math.sin(timeSec * 5 + x) * 2, 0, Math.PI * 2);
  c.fill();
  px(c, lx, ly, 4, 4, '#334155');
  px(c, lx - 2, ly + 4, 8, 8, '#facc15');
  px(c, lx, ly + 6, 4, 4, '#fef9c3');

  // Hanging emblem sign
  const signX = x - 8;
  const signY = y + 24;
  px(c, signX - 2, signY - 2, 16, 4, '#334155');
  px(c, signX - 10, signY + 2, 18, 16, '#4a2e14');
  px(c, signX - 8, signY + 4, 14, 12, '#78350f');
  if (isWeapons) {
    px(c, signX - 2, signY + 6, 2, 6, '#e2e8f0');
    px(c, signX - 5, signY + 10, 8, 2, '#facc15');
    px(c, signX - 2, signY + 12, 2, 3, '#3d2514');
  } else if (isArmoury) {
    px(c, signX - 4, signY + 6, 6, 8, '#cbd5e1');
    px(c, signX - 3, signY + 7, 4, 6, '#3b82f6');
  } else {
    px(c, signX - 4, signY + 8, 6, 6, '#ef4444');
    px(c, signX - 2, signY + 6, 2, 2, '#e2e8f0');
  }

  if (isWeapons) {
    // Chimney with drifting pixel smoke
    const chX = x + w - 22;
    const chY = y - 28;
    px(c, chX, chY, 16, 24, '#475569');
    px(c, chX + 2, chY, 10, 22, '#7c2d12');
    px(c, chX - 2, chY - 4, 20, 6, '#334155');
    px(c, chX, chY - 4, 16, 2, '#94a3b8');
    for (let i = 0; i < 4; i += 1) {
      const prog = (timeSec * 0.45 + i * 0.25) % 1;
      const sx = chX + 6 + Math.sin(timeSec * 2 + i * 2) * 5 + prog * 10;
      const sy = chY - 8 - prog * 30;
      const sz = Math.round(4 + prog * 6);
      c.fillStyle = `rgba(203, 213, 225, ${(1 - prog) * 0.55})`;
      px(c, sx, sy, sz, sz);
    }

    // Outdoor forge fire
    const fx = x - 44;
    const fy = y + 32;
    px(c, fx, fy + 26, 36, 10, 'rgba(0,0,0,0.42)');
    px(c, fx, fy, 34, 30, '#334155');
    px(c, fx + 2, fy + 2, 30, 26, '#475569');
    px(c, fx + 4, fy + 6, 26, 18, '#0f172a');
    const fireH = 6 + Math.floor(Math.sin(timeSec * 14) * 3);
    px(c, fx + 8, fy + 24 - fireH, 18, fireH, '#ea580c');
    px(c, fx + 12, fy + 24 - fireH + 2, 10, Math.max(2, fireH - 2), '#facc15');
    px(c, fx + 14, fy + 20, 6, 4, '#fef9c3');
    c.fillStyle = 'rgba(249, 115, 22, 0.16)';
    c.beginPath();
    c.arc(fx + 17, fy + 16, 28, 0, Math.PI * 2);
    c.fill();

    // Anvil + quench bucket
    const ax = shop.doorX - 38;
    const ay = y + h + 6;
    px(c, ax - 2, ay + 12, 20, 6, 'rgba(0,0,0,0.38)');
    px(c, ax, ay + 4, 16, 12, '#6b4423');
    px(c, ax + 2, ay + 2, 12, 4, '#a16207');
    px(c, ax - 2, ay - 4, 20, 6, '#334155');
    px(c, ax + 2, ay - 6, 14, 4, '#64748b');
    if (Math.sin(timeSec * 6.5) > 0.72) {
      px(c, ax + 6, ay - 10, 2, 2, '#fef08a');
      px(c, ax + 12, ay - 12, 2, 2, '#fb923c');
    }
    px(c, ax + 20, ay + 4, 10, 10, '#5c3a1a');
    px(c, ax + 22, ay + 4, 6, 4, '#38bdf8');

    // Weapon display rack (wooden / iron / obsidian)
    const rx = x + w + 8;
    const ry = y + 36;
    px(c, rx, ry + 26, 36, 6, 'rgba(0,0,0,0.35)');
    px(c, rx + 2, ry, 4, 28, '#5c3a1a');
    px(c, rx + 30, ry, 4, 28, '#5c3a1a');
    px(c, rx, ry + 6, 36, 4, '#78350f');
    px(c, rx, ry + 18, 36, 4, '#78350f');
    px(c, rx + 8, ry + 2, 2, 18, '#d4a373');
    px(c, rx + 18, ry, 4, 20, '#e2e8f0');
    px(c, rx + 28, ry + 2, 3, 18, '#c084fc');

    drawPixelShopkeeper(c, shop.doorX - 24, y + h - 4, 'smith', timeSec);
  } else if (isArmoury) {
    // Outdoor armor stand mannequin + shield rack
    const mx = x - 34;
    const my = y + 34;
    px(c, mx, my + 24, 26, 6, 'rgba(0,0,0,0.35)');
    px(c, mx + 10, my + 12, 6, 16, '#5c3a1a');
    px(c, mx + 4, my + 2, 18, 16, '#cbd5e1');
    px(c, mx + 8, my + 4, 10, 12, '#64748b');
    px(c, mx + 8, my - 6, 10, 8, '#94a3b8');
    px(c, mx + 11, my - 10, 4, 4, '#facc15');

    const sx = x + w + 8;
    const sy = y + 36;
    px(c, sx, sy + 24, 30, 6, 'rgba(0,0,0,0.35)');
    px(c, sx + 2, sy, 26, 26, '#475569');
    px(c, sx + 6, sy + 6, 8, 12, '#3b82f6');
    px(c, sx + 16, sy + 6, 8, 12, '#15803d');

    drawPixelShopkeeper(c, shop.doorX + 20, y + h - 4, 'armourer', timeSec);
  } else {
    // Potion display shelves + striped cloth awning
    const sx = x - 44;
    const sy = y + 36;
    px(c, sx, sy + 28, 38, 6, 'rgba(0,0,0,0.36)');
    px(c, sx, sy + 2, 36, 28, '#4a2e14');
    px(c, sx + 2, sy + 6, 32, 8, '#1e293b');
    px(c, sx + 2, sy + 18, 32, 8, '#1e293b');
    px(c, sx + 6, sy + 8, 4, 6, '#ef4444');
    px(c, sx + 12, sy + 8, 4, 6, '#38bdf8');
    px(c, sx + 18, sy + 8, 4, 6, '#4ade80');
    px(c, sx + 24, sy + 8, 4, 6, '#facc15');
    for (let i = 0; i < 6; i += 1) {
      px(c, sx - 2 + i * 7, sy - 4, 7, 6, i % 2 === 0 ? '#be123c' : '#fef2f2');
    }

    // Bubbling cauldron
    const cx = x + w + 24;
    const cy = y + 54;
    px(c, cx - 14, cy + 8, 28, 6, 'rgba(0,0,0,0.38)');
    px(c, cx - 10, cy + 6, 20, 4, '#5c3a1a');
    px(c, cx - 6, cy + 2, 12, 6, Math.sin(timeSec * 12) > 0 ? '#f97316' : '#facc15');
    px(c, cx - 12, cy - 10, 24, 16, '#1e293b');
    px(c, cx - 10, cy - 8, 20, 12, '#334155');
    px(c, cx - 14, cy - 12, 28, 4, '#475569');
    px(c, cx - 10, cy - 12, 20, 4, '#f43f5e');
    for (let i = 0; i < 3; i += 1) {
      const prog = (timeSec * 0.7 + i * 0.33) % 1;
      px(c, cx - 6 + i * 6, cy - 14 - prog * 18, 4, 4, `rgba(253, 164, 175, ${1 - prog})`);
    }
    drawPixelShopkeeper(c, shop.doorX + 20, y + h - 4, 'alchemist', timeSec);
  }
}

export function drawRuinPillar(c, p) {
  px(c, p.x + 2, p.y + p.h - 4, p.w, 6, 'rgba(0,0,0,0.46)');
  px(c, p.x, p.y - 22, p.w, p.h + 18, '#1e293b');
  px(c, p.x + 4, p.y - 20, p.w - 8, p.h + 14, '#64748b');
  px(c, p.x + 6, p.y - 20, 6, p.h + 10, '#94a3b8');
  px(c, p.x + 2, p.y - 24, p.w - 4, 6, '#475569');
  // Overgrown moss cap + glowing cyan rune
  px(c, p.x + 4, p.y - 24, 12, 4, '#4d7c0f');
  px(c, p.x + 18, p.y - 20, 6, 4, '#65a30d');
  px(c, p.x + 12, p.y - 8, 8, 4, '#38bdf8');
  px(c, p.x + 14, p.y - 4, 4, 4, '#e0f2fe');
}

export function drawRock(c, rock) {
  px(c, rock.x + 2, rock.y + rock.h - 4, rock.w, 6, 'rgba(0,0,0,0.34)');
  px(c, rock.x + 2, rock.y + 4, rock.w - 4, rock.h - 4, '#334155');
  px(c, rock.x + 4, rock.y + 2, rock.w - 8, rock.h - 6, '#64748b');
  px(c, rock.x + 6, rock.y + 2, rock.w - 14, 6, '#94a3b8');
  px(c, rock.x + 8, rock.y + 4, 6, 2, '#e2e8f0');
}

export function drawTree(c, tree, timeSec, idx) {
  const sway = Math.round(Math.sin(timeSec * 1.4 + idx * 1.3) * 2);
  const cx = tree.x + tree.w / 2;

  px(c, cx - 22, tree.y + tree.h - 18, 46, 12, 'rgba(0,0,0,0.36)');
  px(c, cx - 10, tree.y + 48, 22, 38, '#3b2416');
  px(c, cx - 8, tree.y + 48, 12, 36, '#6b4423');
  px(c, cx - 4, tree.y + 62, 4, 10, '#4a2d18');
  px(c, cx - 12, tree.y + 80, 6, 6, '#4a2d18');
  px(c, cx + 8, tree.y + 80, 6, 6, '#3b2416');

  px(c, cx - 30 + sway, tree.y + 22, 60, 30, '#143828');
  px(c, cx - 26 + sway, tree.y + 10, 52, 36, '#1e523a');
  px(c, cx - 22 + sway, tree.y + 6, 42, 28, '#2d7a55');
  px(c, cx - 16 + sway, tree.y + 4, 28, 18, '#40916c');
  px(c, cx - 10 + sway, tree.y + 6, 14, 8, '#74c69d');
  px(c, cx + 8 + sway, tree.y + 16, 10, 6, '#52b788');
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
  } else {
    px(c, x - 5, y - 5, 10, 10, def.color || '#94a3b8');
  }
}
