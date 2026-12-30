import {
  AFK_ZONE,
  ARENA_ZONE,
  DUEL_BOX,
  PLAZA_FOUNTAIN,
  SAFE_ZONE,
  TOWN_CENTER,
  TOWN_COURTYARD,
} from '../gameData.js';
import {
  drawAfkBox,
  drawDuelArena,
  drawDuelBox,
  hash2D,
  px,
} from '../renderWorldObjects.js';

// Precomputed Y-sorted props inside Safe Town (none overlap Shops, Quest Master, Arena, Duel Box or Spawn)
const cx = PLAZA_FOUNTAIN.x;
const cy = PLAZA_FOUNTAIN.y;
const court = TOWN_COURTYARD;

const SAFE_TOWN_PROPS = [
  // 4 Ornate Plaza Lanterns framing the fountain mosaic
  { kind: 'lantern', x: cx - 76, y: cy - 54, sortY: cy - 48 },
  { kind: 'lantern', x: cx + 74, y: cy - 54, sortY: cy - 48 },
  { kind: 'lantern', x: cx - 76, y: cy + 56, sortY: cy + 62 },
  { kind: 'lantern', x: cx + 74, y: cy + 56, sortY: cy + 62 },

  // 2 Courtyard West Entrance Lanterns
  { kind: 'lantern', x: court.x + 8, y: TOWN_CENTER.y - 44, sortY: TOWN_CENTER.y - 38 },
  { kind: 'lantern', x: court.x + 8, y: TOWN_CENTER.y + 44, sortY: TOWN_CENTER.y + 50 },

  // 4 Wooden Park Benches around the plaza
  { kind: 'bench_v', x: cx - 114, y: cy - 16, sortY: cy + 16 },
  { kind: 'bench_v', x: cx + 96, y: cy - 16, sortY: cy + 16 },
  { kind: 'bench_h', x: court.x + 124, y: court.y + 38, sortY: court.y + 54 },
  { kind: 'bench_h', x: court.x + 216, y: court.y + court.h - 46, sortY: court.y + court.h - 30 },

  // 4 Fluttering Royal Banners (Town Gates + Arena)
  { kind: 'banner', x: TOWN_CENTER.x - 46, y: SAFE_ZONE.y + 18, color: '#2563eb', trim: '#facc15', sortY: SAFE_ZONE.y + 30 },
  { kind: 'banner', x: TOWN_CENTER.x + 42, y: SAFE_ZONE.y + 18, color: '#2563eb', trim: '#facc15', sortY: SAFE_ZONE.y + 30 },
  { kind: 'banner', x: TOWN_CENTER.x - 46, y: SAFE_ZONE.y + SAFE_ZONE.h - 24, color: '#2563eb', trim: '#facc15', sortY: SAFE_ZONE.y + SAFE_ZONE.h - 12 },
  { kind: 'banner', x: TOWN_CENTER.x + 42, y: SAFE_ZONE.y + SAFE_ZONE.h - 24, color: '#2563eb', trim: '#facc15', sortY: SAFE_ZONE.y + SAFE_ZONE.h - 12 },
  { kind: 'banner', x: DUEL_BOX.x - 14, y: DUEL_BOX.y - 12, color: '#b91c1c', trim: '#facc15', sortY: DUEL_BOX.y },
  { kind: 'banner', x: DUEL_BOX.x - 14, y: DUEL_BOX.y + DUEL_BOX.h + 8, color: '#b91c1c', trim: '#facc15', sortY: DUEL_BOX.y + DUEL_BOX.h + 20 },

  // Crossroads Wooden Signpost
  { kind: 'signpost', x: TOWN_CENTER.x - 48, y: TOWN_CENTER.y - 96, sortY: TOWN_CENTER.y - 82 },

  // Market Crates & Barrels tucked next to the plaza corners
  { kind: 'crates', x: court.x + court.w - 34, y: court.y + 92, sortY: court.y + 114 },
  { kind: 'crates', x: court.x + court.w - 34, y: court.y + court.h - 118, sortY: court.y + court.h - 96 },
];

function drawFlowerbed(c, x, y, w, h, timeSec) {
  px(c, x - 3, y - 3, w + 6, h + 6, '#1e293b');
  px(c, x - 2, y - 2, w + 4, h + 4, '#64748b');
  px(c, x - 1, y - 1, w + 2, 2, '#cbd5e1');
  px(c, x, y, w, h, '#3b2416');
  px(c, x + 2, y + 2, w - 4, h - 4, '#29170d');

  const flowerCols = ['#f43f5e', '#facc15', '#38bdf8', '#f472b6', '#fef08a', '#fb923c'];
  const sway = Math.round(Math.sin(timeSec * 2.5 + x) * 0.8);
  for (let fx = x + 4; fx < x + w - 6; fx += 9) {
    for (let fy = y + 4; fy < y + h - 5; fy += 8) {
      const s = hash2D(fx * 2.1, fy * 3.3);
      const col = flowerCols[Math.floor(s * flowerCols.length) % flowerCols.length];
      px(c, fx - 1, fy + 2, 5, 4, '#14532d');
      px(c, fx, fy + 1, 4, 3, '#22c55e');
      px(c, fx + 1 + sway, fy - 1, 3, 3, col);
      px(c, fx + 2 + sway, fy - 1, 1, 1, '#ffffff');
    }
  }
}

function drawTrimmedHedge(c, x, y, w, h) {
  px(c, x, y + 4, w, h, 'rgba(0, 0, 0, 0.30)');
  px(c, x, y, w, h, '#052e16');
  px(c, x + 2, y + 1, w - 4, h - 4, '#14532d');
  px(c, x + 3, y + 1, w - 6, Math.max(4, h - 8), '#166534');
  for (let hx = x + 5; hx < x + w - 7; hx += 10) {
    px(c, hx, y + 2, 6, 3, '#22c55e');
    px(c, hx + 2, y + 6, 4, 2, '#15803d');
  }
}

function drawTownWallSegmentH(c, x, y, w, trimCol) {
  if (w <= 4) return;
  px(c, x, y + 4, w, 9, 'rgba(0, 0, 0, 0.28)');
  px(c, x, y - 2, w, 10, '#1e293b');
  px(c, x, y - 1, w, 7, '#475569');
  px(c, x, y - 1, w, 2, '#94a3b8');
  for (let bx = x + 6; bx < x + w - 10; bx += 20) {
    px(c, bx, y, 2, 6, '#334155');
    px(c, bx + 4, y + 1, 10, 2, trimCol);
  }
}

function drawTownWallSegmentV(c, x, y, h, trimCol) {
  if (h <= 4) return;
  px(c, x + 4, y, 7, h, 'rgba(0, 0, 0, 0.25)');
  px(c, x - 2, y, 10, h, '#1e293b');
  px(c, x - 1, y, 7, h, '#475569');
  px(c, x - 1, y, 2, h, '#94a3b8');
  for (let by = y + 6; by < y + h - 10; by += 20) {
    px(c, x, by, 6, 2, '#334155');
    px(c, x + 1, by + 4, 2, 10, trimCol);
  }
}

function drawBrazierPillar(c, x, y, trimCol, timeSec) {
  px(c, x - 10, y + 6, 20, 8, 'rgba(0,0,0,0.35)');
  px(c, x - 9, y - 10, 18, 20, '#0f172a');
  px(c, x - 7, y - 8, 14, 16, '#475569');
  px(c, x - 8, y - 11, 16, 4, '#64748b');
  px(c, x - 6, y - 11, 12, 2, '#cbd5e1');
  const flicker = Math.sin(timeSec * 9 + x) > 0;
  c.fillStyle = `${trimCol}30`;
  c.beginPath();
  c.arc(x, y - 12, 24, 0, Math.PI * 2);
  c.fill();
  px(c, x - 4, y - 15, 8, 5, '#7c2d12');
  px(c, x - 3, y - 17, 6, 5, '#f97316');
  px(c, x - 2, y - (flicker ? 19 : 18), 4, 4, '#fef08a');
}

// 1. Ground Layer for Safe Town (Lawn, Cobblestone Courtyard, Mosaic Ring, Flowerbeds, Walls, Arena/AFK/DuelBox)
export function drawSafeTownGround(c, minX, minY, maxX, maxY, state, timeSec) {
  if (
    SAFE_ZONE.x + SAFE_ZONE.w < minX - 40 ||
    SAFE_ZONE.x > maxX + 40 ||
    SAFE_ZONE.y + SAFE_ZONE.h < minY - 40 ||
    SAFE_ZONE.y > maxY + 40
  ) {
    return;
  }

  // Manicured lush royal lawn inside Safe Town
  px(c, SAFE_ZONE.x, SAFE_ZONE.y, SAFE_ZONE.w, SAFE_ZONE.h, '#225e3b');
  const stripeW = 48;
  for (let sx = SAFE_ZONE.x; sx < SAFE_ZONE.x + SAFE_ZONE.w; sx += stripeW * 2) {
    const w = Math.min(stripeW, SAFE_ZONE.x + SAFE_ZONE.w - sx);
    px(c, sx, SAFE_ZONE.y, w, SAFE_ZONE.h, 'rgba(74, 222, 128, 0.06)');
  }

  // Subtle clover & lawn blades across Safe Town grass
  const cell = 72;
  const cx0 = Math.max(Math.floor(SAFE_ZONE.x / cell), Math.floor(minX / cell));
  const cy0 = Math.max(Math.floor(SAFE_ZONE.y / cell), Math.floor(minY / cell));
  const cx1 = Math.min(Math.floor((SAFE_ZONE.x + SAFE_ZONE.w) / cell), Math.ceil(maxX / cell));
  const cy1 = Math.min(Math.floor((SAFE_ZONE.y + SAFE_ZONE.h) / cell), Math.ceil(maxY / cell));
  for (let gy = cy0; gy <= cy1; gy += 1) {
    for (let gx = cx0; gx <= cx1; gx += 1) {
      const s = hash2D(gx * 5.1, gy * 3.9);
      const wx = gx * cell + 14 + Math.floor(s * 42);
      const wy = gy * cell + 14 + Math.floor(hash2D(gx + 7, gy) * 42);
      if (wx < SAFE_ZONE.x + 14 || wx > SAFE_ZONE.x + SAFE_ZONE.w - 14 || wy < SAFE_ZONE.y + 14 || wy > SAFE_ZONE.y + SAFE_ZONE.h - 14) continue;
      px(c, wx, wy, 2, 5, '#4ade80');
      px(c, wx + 3, wy + 1, 2, 4, '#22c55e');
      if (s > 0.72) px(c, wx + 7, wy - 1, 3, 3, '#fef08a');
    }
  }

  // Redraw road sections cleanly inside Safe Town so they meet the plaza seamlessly
  const roadW = 64;
  const roadY = TOWN_CENTER.y - roadW / 2;
  const roadX = TOWN_CENTER.x - roadW / 2;
  px(c, SAFE_ZONE.x, roadY - 4, SAFE_ZONE.w, roadW + 8, '#3b2b1d');
  px(c, roadX - 4, SAFE_ZONE.y, roadW + 8, SAFE_ZONE.h, '#3b2b1d');
  px(c, SAFE_ZONE.x, roadY, SAFE_ZONE.w, roadW, '#735539');
  px(c, roadX, SAFE_ZONE.y, roadW, SAFE_ZONE.h, '#735539');
  px(c, SAFE_ZONE.x, roadY + 7, SAFE_ZONE.w, roadW - 14, '#8f6e4d');
  px(c, roadX + 7, SAFE_ZONE.y, roadW - 14, SAFE_ZONE.h, '#8f6e4d');

  // Grand Stone Cobblestone Courtyard (TOWN_COURTYARD)
  px(c, court.x - 8, court.y - 6, court.w + 16, court.h + 16, 'rgba(0, 0, 0, 0.25)');
  px(c, court.x - 6, court.y - 6, court.w + 12, court.h + 12, '#1e293b');
  px(c, court.x - 3, court.y - 3, court.w + 6, court.h + 6, '#94a3b8');
  px(c, court.x, court.y, court.w, court.h, '#475569');

  // Detailed hand-laid cobblestone tiles with subtle mortar & warm limestone accents
  for (let ty = court.y + 4; ty < court.y + court.h - 10; ty += 14) {
    const rowOff = Math.floor((ty - court.y) / 14) % 2 === 0 ? 0 : 12;
    for (let tx = court.x + 4 + rowOff; tx < court.x + court.w - 20; tx += 24) {
      const shade = hash2D(tx * 1.7, ty * 2.3);
      const base = shade > 0.78 ? '#7b8fa6' : shade > 0.45 ? '#64748b' : shade > 0.2 ? '#59697d' : '#516073';
      px(c, tx, ty, 21, 11, base);
      px(c, tx, ty, 20, 2, 'rgba(241, 245, 249, 0.24)');
      px(c, tx, ty + 10, 21, 1, 'rgba(15, 23, 42, 0.35)');
      if (shade > 0.92) px(c, tx + 2, ty + 8, 4, 2, '#166534'); // tiny decorative moss speck
    }
  }

  // Concentric Plaza Mosaic Ring & Golden Compass Points centered dead-on PLAZA_FOUNTAIN
  c.save();
  c.fillStyle = '#334155';
  c.beginPath(); c.arc(cx, cy, 102, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#64748b';
  c.beginPath(); c.arc(cx, cy, 95, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#cbd5e1';
  c.lineWidth = 2;
  c.beginPath(); c.arc(cx, cy, 95, 0, Math.PI * 2); c.stroke();

  c.fillStyle = '#475569';
  c.beginPath(); c.arc(cx, cy, 76, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#ca8a04';
  c.lineWidth = 2.5;
  c.beginPath(); c.arc(cx, cy, 76, 0, Math.PI * 2); c.stroke();

  // 8 Radial inlaid brass rays pointing outward from the fountain
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    c.strokeStyle = i % 2 === 0 ? '#eab308' : '#94a3b8';
    c.lineWidth = i % 2 === 0 ? 3 : 1.5;
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 32);
    c.lineTo(cx + Math.cos(a) * 94, cy + Math.sin(a) * 94);
    c.stroke();
  }
  c.restore();

  // Ornamental Courtyard Flowerbeds & Trimmed Boxwood Hedges
  drawFlowerbed(c, court.x + 14, court.y + 14, 82, 24, timeSec);
  drawFlowerbed(c, court.x + 14, court.y + 104, 48, 22, timeSec);
  drawFlowerbed(c, court.x + 14, court.y + 246, 48, 22, timeSec);
  drawFlowerbed(c, court.x + court.w - 82, court.y + 116, 66, 24, timeSec);
  drawFlowerbed(c, court.x + court.w - 82, court.y + 236, 66, 24, timeSec);

  drawTrimmedHedge(c, court.x + 118, court.y + 10, 110, 14);
  drawTrimmedHedge(c, court.x + 190, court.y + court.h - 24, 150, 14);

  // AFK Box, Duel Arena & Duel Queue Box
  drawAfkBox(c, AFK_ZONE, Boolean(state.inAfkZone), Number(state.afkProgress) || 0, timeSec);
  drawDuelArena(c, ARENA_ZONE, Boolean(state.arenaBusy), timeSec);
  drawDuelBox(
    c,
    DUEL_BOX,
    Number(state.arenaQueueCount) || 0,
    Boolean(state.inDuelBox || state.isSpectating),
    Boolean(state.arenaBusy),
    timeSec
  );

  // Ornate Safe Zone Stone Perimeter Walls with Open Road Gates & Corner Braziers
  const trimCol = state.inCombat ? '#f87171' : '#4ade80';
  const sz = SAFE_ZONE;
  const gapPad = 14;
  // Top & Bottom Walls (split around North/South road)
  drawTownWallSegmentH(c, sz.x, sz.y, roadX - gapPad - sz.x, trimCol);
  drawTownWallSegmentH(c, roadX + roadW + gapPad, sz.y, sz.x + sz.w - (roadX + roadW + gapPad), trimCol);
  drawTownWallSegmentH(c, sz.x, sz.y + sz.h - 6, roadX - gapPad - sz.x, trimCol);
  drawTownWallSegmentH(c, roadX + roadW + gapPad, sz.y + sz.h - 6, sz.x + sz.w - (roadX + roadW + gapPad), trimCol);
  // Left & Right Walls (split around West/East road)
  drawTownWallSegmentV(c, sz.x, sz.y, roadY - gapPad - sz.y, trimCol);
  drawTownWallSegmentV(c, sz.x, roadY + roadW + gapPad, sz.y + sz.h - (roadY + roadW + gapPad), trimCol);
  drawTownWallSegmentV(c, sz.x + sz.w - 6, sz.y, roadY - gapPad - sz.y, trimCol);
  drawTownWallSegmentV(c, sz.x + sz.w - 6, roadY + roadW + gapPad, sz.y + sz.h - (roadY + roadW + gapPad), trimCol);

  // Gatepost Braziers at all 4 roads & 4 town corners
  const pillars = [
    [sz.x + 2, sz.y + 2], [sz.x + sz.w - 2, sz.y + 2],
    [sz.x + 2, sz.y + sz.h - 2], [sz.x + sz.w - 2, sz.y + sz.h - 2],
    [roadX - gapPad, sz.y + 2], [roadX + roadW + gapPad, sz.y + 2],
    [roadX - gapPad, sz.y + sz.h - 2], [roadX + roadW + gapPad, sz.y + sz.h - 2],
    [sz.x + 2, roadY - gapPad], [sz.x + 2, roadY + roadW + gapPad],
    [sz.x + sz.w - 2, roadY - gapPad], [sz.x + sz.w - 2, roadY + roadW + gapPad],
  ];
  for (const [bx, by] of pillars) {
    if (bx >= minX - 30 && bx <= maxX + 30 && by >= minY - 30 && by <= maxY + 30) {
      drawBrazierPillar(c, bx, by, trimCol, timeSec);
    }
  }
}

// 2. Centered Grand Plaza Fountain (Y-sorted so players walk behind the top rim & in front of the base; matches FOUNTAIN_HITBOX!)
export function drawSafeTownFountain(c, timeSec) {
  const x = Math.round(PLAZA_FOUNTAIN.x);
  const y = Math.round(PLAZA_FOUNTAIN.y);

  // Ground drop shadow
  c.fillStyle = 'rgba(0, 0, 0, 0.38)';
  c.beginPath();
  c.ellipse(x, y + 22, 46, 18, 0, 0, Math.PI * 2);
  c.fill();

  // Carved Stone Outer Basin (84x52 matching FOUNTAIN_HITBOX)
  c.fillStyle = '#1e293b';
  c.beginPath(); c.ellipse(x, y + 6, 44, 27, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#475569';
  c.beginPath(); c.ellipse(x, y + 3, 43, 26, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#94a3b8';
  c.beginPath(); c.ellipse(x, y - 1, 41, 24, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#cbd5e1';
  c.beginPath(); c.ellipse(x, y - 3, 39, 22, 0, 0, Math.PI * 2); c.fill();

  // Deep shimmering turquoise water pool
  c.fillStyle = '#0369a1';
  c.beginPath(); c.ellipse(x, y - 1, 34, 18, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#0ea5e9';
  c.beginPath(); c.ellipse(x, y - 2, 30, 15, 0, 0, Math.PI * 2); c.fill();

  // Golden wishing coins glinting beneath the water
  px(c, x - 18, y + 4, 3, 2, '#facc15');
  px(c, x + 14, y + 6, 3, 2, '#fde047');
  px(c, x + 20, y - 4, 2, 2, '#facc15');

  // Expanding animated water ripples
  const r1 = 10 + ((timeSec * 16) % 20);
  const r2 = 10 + ((timeSec * 16 + 10) % 20);
  c.save();
  c.strokeStyle = 'rgba(224, 242, 254, 0.65)';
  c.lineWidth = 1.5;
  c.beginPath(); c.ellipse(x, y - 2, r1, r1 * 0.52, 0, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = 'rgba(186, 230, 253, 0.45)';
  c.beginPath(); c.ellipse(x, y - 2, r2, r2 * 0.52, 0, 0, Math.PI * 2); c.stroke();
  c.restore();

  // Central Tiered Stone Pedestal & Bowl
  px(c, x - 11, y - 12, 22, 14, '#334155');
  px(c, x - 9, y - 14, 18, 12, '#64748b');
  px(c, x - 15, y - 22, 30, 8, '#475569');
  px(c, x - 13, y - 24, 26, 6, '#cbd5e1');
  px(c, x - 10, y - 23, 20, 4, '#38bdf8');
  px(c, x - 5, y - 34, 10, 14, '#64748b');
  px(c, x - 4, y - 36, 8, 10, '#cbd5e1');
  px(c, x - 3, y - 39, 6, 4, '#facc15'); // golden finial top

  // 4 Animated Water Jets arcing into the basin + splashing foam droplets
  const jetBob = Math.sin(timeSec * 10) * 1.5;
  c.save();
  c.strokeStyle = '#bae6fd';
  c.lineWidth = 2.2;
  for (const dir of [-1, 1]) {
    c.beginPath();
    c.moveTo(x + dir * 2, y - 37);
    c.quadraticCurveTo(x + dir * 16, y - 44 + jetBob, x + dir * 22, y - 4);
    c.stroke();
  }
  c.strokeStyle = '#e0f2fe';
  c.lineWidth = 1.6;
  for (const dir of [-1, 1]) {
    c.beginPath();
    c.moveTo(x + dir * 8, y - 22);
    c.quadraticCurveTo(x + dir * 18, y - 20 - jetBob, x + dir * 24, y + 3);
    c.stroke();
  }
  c.restore();

  // White water crown & splash sparkles
  px(c, x - 4, y - 42 + Math.round(jetBob), 8, 3, '#e0f2fe');
  px(c, x - 2, y - 44 - Math.round(jetBob), 4, 3, '#ffffff');
  if (Math.sin(timeSec * 14) > 0) {
    px(c, x - 23, y - 5, 3, 3, '#ffffff');
    px(c, x + 21, y - 5, 3, 3, '#ffffff');
    px(c, x - 14, y + 4, 2, 2, '#e0f2fe');
    px(c, x + 13, y + 4, 2, 2, '#e0f2fe');
  }
}

// 3. Y-Sorted Town Props (Lanterns, Benches, Fluttering Banners, Signpost, Market Crates)
export function getSafeTownYProps(minX, minY, maxX, maxY) {
  const out = [];
  for (const p of SAFE_TOWN_PROPS) {
    if (p.x >= minX - 50 && p.x <= maxX + 50 && p.y >= minY - 50 && p.y <= maxY + 50) {
      out.push({ kind: 'town_prop', sortY: p.sortY, data: p });
    }
  }
  return out;
}

export function drawSafeTownProp(c, prop, timeSec) {
  const x = Math.round(prop.x);
  const y = Math.round(prop.y);

  if (prop.kind === 'lantern') {
    const glow = 0.22 + Math.sin(timeSec * 6.5 + x) * 0.04;
    c.fillStyle = `rgba(251, 191, 36, ${glow.toFixed(3)})`;
    c.beginPath(); c.arc(x + 2, y - 14, 28, 0, Math.PI * 2); c.fill();
    px(c, x - 4, y + 5, 12, 4, 'rgba(0,0,0,0.34)');
    px(c, x - 3, y + 3, 10, 4, '#1e293b');
    px(c, x, y - 16, 4, 20, '#334155');
    px(c, x + 1, y - 16, 1, 18, '#64748b');
    px(c, x - 3, y - 22, 10, 8, '#0f172a');
    px(c, x - 2, y - 21, 8, 6, '#f59e0b');
    px(c, x - 1, y - 20, 6, 4, '#fef08a');
    px(c, x - 4, y - 24, 12, 2, '#475569');
    px(c, x, y - 26, 4, 2, '#94a3b8');
  } else if (prop.kind === 'bench_h') {
    px(c, x - 2, y + 12, 44, 6, 'rgba(0,0,0,0.32)');
    px(c, x + 2, y + 8, 4, 8, '#1e293b');
    px(c, x + 34, y + 8, 4, 8, '#1e293b');
    px(c, x, y, 40, 11, '#451a03');
    px(c, x + 1, y + 1, 38, 4, '#92400e');
    px(c, x + 1, y + 6, 38, 4, '#78350f');
    px(c, x + 1, y + 1, 38, 1, '#b45309');
    px(c, x, y - 2, 3, 12, '#334155');
    px(c, x + 37, y - 2, 3, 12, '#334155');
  } else if (prop.kind === 'bench_v') {
    px(c, x - 2, y + 28, 22, 6, 'rgba(0,0,0,0.30)');
    px(c, x, y, 18, 30, '#451a03');
    px(c, x + 2, y + 2, 6, 26, '#92400e');
    px(c, x + 10, y + 2, 6, 26, '#78350f');
    px(c, x + 2, y + 2, 2, 26, '#b45309');
    px(c, x - 1, y, 20, 3, '#334155');
    px(c, x - 1, y + 27, 20, 3, '#334155');
  } else if (prop.kind === 'banner') {
    const wave = Math.round(Math.sin(timeSec * 4.5 + x) * 2);
    px(c, x - 4, y + 8, 12, 5, 'rgba(0,0,0,0.35)');
    px(c, x, y - 26, 4, 36, '#5c3a1a');
    px(c, x - 1, y - 28, 6, 3, '#facc15');
    px(c, x + 4, y - 24, 14, 18, prop.color || '#2563eb');
    px(c, x + 10 + wave, y - 22, 8, 14, prop.color || '#2563eb');
    px(c, x + 4, y - 24, 14, 2, prop.trim || '#facc15');
    px(c, x + 4, y - 8, 14, 2, prop.trim || '#facc15');
    px(c, x + 9, y - 18, 4, 6, prop.trim || '#facc15');
  } else if (prop.kind === 'signpost') {
    px(c, x - 6, y + 10, 16, 5, 'rgba(0,0,0,0.32)');
    px(c, x, y - 16, 5, 28, '#5c3a1a');
    px(c, x + 1, y - 16, 2, 26, '#78350f');
    px(c, x - 12, y - 14, 28, 7, '#92400e');
    px(c, x - 11, y - 13, 26, 2, '#d97706');
    px(c, x - 8, y - 5, 24, 6, '#78350f');
    px(c, x - 7, y - 4, 20, 2, '#b45309');
  } else if (prop.kind === 'crates') {
    px(c, x - 2, y + 14, 28, 6, 'rgba(0,0,0,0.32)');
    // Wooden crate
    px(c, x, y, 16, 16, '#451a03');
    px(c, x + 2, y + 2, 12, 12, '#92400e');
    px(c, x + 2, y + 2, 12, 2, '#b45309');
    px(c, x + 7, y + 2, 2, 12, '#78350f');
    // Round barrel beside it
    px(c, x + 14, y + 4, 12, 14, '#3b2416');
    px(c, x + 15, y + 5, 10, 12, '#78350f');
    px(c, x + 14, y + 8, 12, 2, '#64748b');
    px(c, x + 14, y + 14, 12, 2, '#64748b');
  }
}
