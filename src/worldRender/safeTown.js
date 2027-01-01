import {
  AFK_ZONE,
  ARENA_ZONE,
  DUEL_BOX,
  PLAZA_FOUNTAIN,
  SAFE_ZONE,
} from '../gameData.js';
import { hash2D, px } from '../renderWorldObjects.js';
import {
  FOUNTAIN_BASIN_COLLIDER,
  FOUNTAIN_MOSAIC_RADIUS,
  drawFountainMosaicPlaza,
  drawGrandWaterFountain,
  drawTossedCoinsArc,
} from './fountainArt.js';
import { drawLanternLight, drawScatteredLight } from './lighting.js';

export { FOUNTAIN_MOSAIC_RADIUS };

const CX = PLAZA_FOUNTAIN.x; // 7358
const CY = PLAZA_FOUNTAIN.y; // 5012

// Symmetrical expanded cobblestone plaza centered on (CX, CY)
const PLAZA = {
  x: Math.round(CX - 392),
  y: Math.round(CY - 304),
  w: 784,
  h: 608,
};

const PX0 = PLAZA.x;
const PY0 = PLAZA.y;
const PX1 = PLAZA.x + PLAZA.w;
const PY1 = PLAZA.y + PLAZA.h;

function formatCompactCoins(n) {
  const v = Math.max(0, Math.floor(Number(n) || 0));
  if (v < 1000) return `${v}c`;
  const units = [
    [1e12, 'T'],
    [1e9, 'B'],
    [1e6, 'M'],
    [1e3, 'K'],
  ];
  for (let i = 0; i < units.length; i += 1) {
    const [div, suf] = units[i];
    if (v >= div) {
      const scaled = v / div;
      const rounded = scaled >= 100 ? Math.round(scaled) : Math.round(scaled * 10) / 10;
      if (rounded >= 1000 && i > 0) return `1${units[i - 1][1]} c`;
      const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace(/\.0$/, '');
      return `${text}${suf} c`;
    }
  }
  return `${v}c`;
}

// Symmetrical 2.5D shop pairs mirrored around CX:
// Weapons <-> Armoury, Potions <-> Blacksmith (Curios removed)
export const SAFE_TOWN_SHOP_PAIRS = {
  weapons: { id: 'weapons', label: 'WEAPONS', x: CX - 260, y: CY - 196, w: 120, h: 72 },
  armoury: { id: 'armoury', label: 'ARMOURY', x: CX + 140, y: CY - 196, w: 120, h: 72 },
  potions: { id: 'potions', label: 'POTIONS', x: CX - 260, y: CY + 168, w: 120, h: 72 },
  blacksmith: {
    id: 'blacksmith',
    label: 'BLACKSMITH',
    x: 7458,
    y: 5178,
    w: 120,
    h: 72,
    minLevel: 5,
  },
};

export const BLACKSMITH_SHOP = SAFE_TOWN_SHOP_PAIRS.blacksmith;

let lastRenderState = null;
let plazaCobbleCache = null;

// --- Safe Town Props (Full Detail, Solid Hitboxes, Clear of Shop Mats) ---
const SAFE_TOWN_PROPS = [
  // Top 2 Large Park Benches — Facing DOWN
  {
    id: 'bench_nw',
    kind: 'bench',
    facing: 'down',
    x: CX - 208,
    y: CY - 92,
    sortY: CY - 84,
    collider: { x: CX - 250, y: CY - 112, w: 84, h: 9 },
    seatHitbox: { x: CX - 262, y: CY - 120, w: 108, h: 66 },
    seats: [
      { x: CX - 228, y: CY - 92, facing: 'down' },
      { x: CX - 188, y: CY - 92, facing: 'down' },
    ],
    exitPos: { x: CX - 208, y: CY - 56 },
  },
  {
    id: 'bench_ne',
    kind: 'bench',
    facing: 'down',
    x: CX + 208,
    y: CY - 92,
    sortY: CY - 84,
    collider: { x: CX + 166, y: CY - 112, w: 84, h: 9 },
    seatHitbox: { x: CX + 154, y: CY - 120, w: 108, h: 66 },
    seats: [
      { x: CX + 188, y: CY - 92, facing: 'down' },
      { x: CX + 228, y: CY - 92, facing: 'down' },
    ],
    exitPos: { x: CX + 208, y: CY - 56 },
  },

  // Bottom 2 Large Park Benches — Facing UP (clear of buy mats)
  {
    id: 'bench_sw',
    kind: 'bench',
    facing: 'up',
    x: CX - 208,
    y: CY + 92,
    sortY: CY + 112,
    collider: { x: CX - 250, y: CY + 106, w: 84, h: 9 },
    seatHitbox: { x: CX - 262, y: CY + 70, w: 108, h: 66 },
    seats: [
      { x: CX - 228, y: CY + 92, facing: 'up' },
      { x: CX - 188, y: CY + 92, facing: 'up' },
    ],
    exitPos: { x: CX - 208, y: CY + 62 },
  },
  {
    id: 'bench_se',
    kind: 'bench',
    facing: 'up',
    x: CX + 208,
    y: CY + 92,
    sortY: CY + 112,
    collider: { x: CX + 166, y: CY + 106, w: 84, h: 9 },
    seatHitbox: { x: CX + 154, y: CY + 70, w: 108, h: 66 },
    seats: [
      { x: CX + 188, y: CY + 92, facing: 'up' },
      { x: CX + 228, y: CY + 92, facing: 'up' },
    ],
    exitPos: { x: CX + 208, y: CY + 62 },
  },


  // 12 Symmetrical Streetlamps (4 per side, sharing the 4 corners)
  ...[
    // 4 Corners
    [PX0 + 28, PY0 + 28],
    [PX1 - 28, PY0 + 28],
    [PX0 + 28, PY1 - 28],
    [PX1 - 28, PY1 - 28],
    // Top edge (2 inner)
    [CX - 121, PY0 + 28],
    [CX + 121, PY0 + 28],
    // Bottom edge (2 inner)
    [CX - 121, PY1 - 28],
    [CX + 121, PY1 - 28],
    // Left & Right edges (2 inner each, aligned with benches & framing Duel Box)
    [PX0 + 28, CY - 92],
    [PX0 + 28, CY + 92],
    [PX1 - 28, CY - 92],
    [PX1 - 28, CY + 92],
  ].map(([lx, ly], idx) => ({
    id: `lamp_${idx}`,
    kind: 'lamp',
    x: lx,
    y: ly,
    sortY: ly + 8,
    collider: { x: lx - 8, y: ly - 4, w: 16, h: 14 },
  })),

  // 4 Stone Flower Planters (symmetrically spaced, clear of lamps & hedges)
  ...[
    [CX - 296, PY0 + 25],
    [CX + 296, PY0 + 25],
    [CX - 296, PY1 - 25],
    [CX + 296, PY1 - 25],
  ].map(([fx, fy], idx) => ({
    id: `planter_${idx}`,
    kind: 'planter',
    x: fx,
    y: fy,
    sortY: fy + 14,
    collider: { x: fx - 23, y: fy - 11, w: 46, h: 24 },
  })),

  // 4 Trimmed Garden Hedges (symmetrically spaced between planters & inner lamps)
  ...[
    [CX - 202, PY0 + 24],
    [CX + 202, PY0 + 24],
    [CX - 202, PY1 - 24],
    [CX + 202, PY1 - 24],
  ].map(([hx, hy], idx) => ({
    id: `hedge_${idx}`,
    kind: 'hedge',
    x: hx,
    y: hy,
    sortY: hy + 11,
    collider: { x: hx - 31, y: hy - 11, w: 62, h: 22 },
  })),

  // 2 Merchant Supply Crate & Barrel Clusters
  {
    id: 'crates_e',
    kind: 'crates',
    x: PX1 - 44,
    y: CY - 160,
    sortY: CY - 146,
    collider: { x: PX1 - 66, y: CY - 174, w: 44, h: 28 },
  },
  {
    id: 'crates_w',
    kind: 'crates',
    x: PX0 + 44,
    y: CY - 160,
    sortY: CY - 146,
    collider: { x: PX0 + 22, y: CY - 174, w: 44, h: 28 },
  },

  // Town Notice Board (NW plaza)
  {
    id: 'notice_board',
    kind: 'notice_board',
    x: PX0 + 112,
    y: PY0 + 78,
    sortY: PY0 + 92,
    collider: { x: PX0 + 90, y: PY0 + 70, w: 44, h: 20 },
  },
];

export function getSafeTownColliders() {
  return [
    FOUNTAIN_BASIN_COLLIDER,
    ...SAFE_TOWN_PROPS.map((p) => p.collider),
  ];
}

export function getSafeTownBenches() {
  return SAFE_TOWN_PROPS.filter((p) => p.kind === 'bench');
}

export function getSafeTownYProps(
  minX = -Infinity,
  minY = -Infinity,
  maxX = Infinity,
  maxY = Infinity
) {
  const out = [];
  for (const p of SAFE_TOWN_PROPS) {
    if (p.x + 80 < minX || p.x - 80 > maxX || p.y + 80 < minY || p.y - 80 > maxY) continue;
    out.push({ kind: 'town_prop', sortY: p.sortY, data: p });
  }
  return out;
}


function ensurePlazaCobbleCanvas() {
  if (plazaCobbleCache) return plazaCobbleCache;

  const size = 192;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const c = off.getContext('2d');

  // ~1% mortar bed using Corporate Gray (#6E6F71)
  c.fillStyle = '#6E6F71';
  c.fillRect(0, 0, size, size);

  const palette = [
    '#808080', // Pure Gray
    '#676765', // Simple Gray
    '#6E6F71', // Corporate Gray
    '#808080',
    '#676765',
    '#767675',
    '#6B6B6B',
  ];

  const rows = 12;
  const cols = 12;
  const cellW = size / cols;
  const cellH = size / rows;

  for (let r = 0; r < rows; r += 1) {
    const rowOffset = (r % 2) * (cellW * 0.5);
    for (let col = 0; col < cols; col += 1) {
      const h1 = hash2D(col * 1.73 + r * 0.31, r * 2.19);
      const h2 = hash2D(col * 3.11, r * 5.07 + col * 0.13);
      const h3 = hash2D(r * 7.41, col * 2.83);

      const baseCol = palette[Math.floor(h1 * palette.length) % palette.length];
      const rx = cellW * (0.54 + h2 * 0.08);
      const ry = cellH * (0.50 + h3 * 0.07);
      const rot = (h2 - 0.5) * 0.32;

      for (const ox of [-size, 0, size]) {
        for (const oy of [-size, 0, size]) {
          const cx = col * cellW + rowOffset + cellW * 0.5 + (h3 - 0.5) * 1.5 + ox;
          const cy = r * cellH + cellH * 0.5 + (h1 - 0.5) * 1.2 + oy;
          if (cx + rx < -4 || cx - rx > size + 4 || cy + ry < -4 || cy - ry > size + 4) continue;

          c.save();
          c.translate(cx, cy);
          c.rotate(rot);

          c.fillStyle = '#6E6F71';
          c.beginPath();
          c.ellipse(0, 0.4, rx + 0.35, ry + 0.35, 0, 0, Math.PI * 2);
          c.fill();

          c.fillStyle = baseCol;
          c.beginPath();
          c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          c.fill();

          c.fillStyle = 'rgba(128, 128, 128, 0.35)';
          c.beginPath();
          c.ellipse(-rx * 0.22, -ry * 0.26, rx * 0.56, ry * 0.34, 0, 0, Math.PI * 2);
          c.fill();

          c.restore();
        }
      }
    }
  }

  plazaCobbleCache = off;
  return off;
}

function drawDuelArenaGround(c, minX, minY, maxX, maxY, timeSec) {
  const ar = ARENA_ZONE;
  if (ar.x + ar.w < minX - 24 || ar.x > maxX + 24 || ar.y + ar.h < minY - 24 || ar.y > maxY + 24) return;

  px(c, ar.x - 8, ar.y - 8, ar.w + 16, ar.h + 16, 'rgba(0, 0, 0, 0.36)');
  px(c, ar.x - 4, ar.y - 4, ar.w + 8, ar.h + 8, '#1e293b');
  px(c, ar.x, ar.y, ar.w, ar.h, '#475569');
  px(c, ar.x + 4, ar.y + 4, ar.w - 8, ar.h - 8, '#64748b');

  px(c, ar.x + 14, ar.y + 14, ar.w - 28, ar.h - 28, '#29170a');
  px(c, ar.x + 18, ar.y + 18, ar.w - 36, ar.h - 36, '#78350f');

  const sx0 = ar.x + 22;
  const sy0 = ar.y + 22;
  const sw = ar.w - 44;
  const sh = ar.h - 44;
  px(c, sx0, sy0, sw, sh, '#c89b5e');
  px(c, sx0 + 4, sy0 + 4, sw - 8, sh - 8, '#d4a96a');

  const tx0 = Math.max(sx0, Math.floor(minX / 48) * 48);
  const ty0 = Math.max(sy0, Math.floor(minY / 48) * 48);
  const tx1 = Math.min(sx0 + sw, Math.ceil(maxX / 48) * 48);
  const ty1 = Math.min(sy0 + sh, Math.ceil(maxY / 48) * 48);
  for (let ty = ty0; ty < ty1; ty += 48) {
    for (let tx = tx0; tx < tx1; tx += 48) {
      const h = hash2D(tx * 0.13, ty * 0.17);
      if (h > 0.55) px(c, tx + 6, ty + 8, 22, 10, '#c29252');
      else if (h < 0.28) px(c, tx + 14, ty + 20, 14, 6, '#dfb97e');
    }
  }

  const acx = ar.x + ar.w / 2;
  const acy = ar.y + ar.h / 2;
  c.save();
  c.strokeStyle = 'rgba(120, 53, 15, 0.55)';
  c.lineWidth = 4;
  c.beginPath();
  c.arc(acx, acy, 128, 0, Math.PI * 2);
  c.stroke();

  c.strokeStyle = 'rgba(254, 240, 138, 0.5)';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(acx, acy, 118, 0, Math.PI * 2);
  c.stroke();
  c.beginPath();
  c.moveTo(acx, sy0 + 8);
  c.lineTo(acx, sy0 + sh - 8);
  c.stroke();

  c.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  c.beginPath();
  c.arc(ar.x + 116, acy, 26, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = 'rgba(244, 63, 94, 0.55)';
  c.beginPath();
  c.arc(ar.x + ar.w - 116, acy, 26, 0, Math.PI * 2);
  c.stroke();
  c.restore();

  px(c, ar.x + ar.w - 22, acy - 44, 26, 88, '#334155');
  px(c, ar.x + ar.w - 18, acy - 36, 18, 72, '#92400e');
  px(c, ar.x + ar.w - 14, acy - 36, 10, 72, '#78350f');

  const braziers = [
    [ar.x + 12, ar.y + 12],
    [ar.x + ar.w - 12, ar.y + 12],
    [ar.x + 12, ar.y + ar.h - 12],
    [ar.x + ar.w - 12, ar.y + ar.h - 12],
  ];
  for (const [bx, by] of braziers) {
    px(c, bx - 9, by - 9, 18, 18, '#1e293b');
    px(c, bx - 6, by - 6, 12, 12, '#475569');
    px(c, bx - 4, by - 5, 8, 8, '#f97316');
    px(c, bx - 2, by - 4, 4, 5, Math.sin(timeSec * 11 + bx) > 0 ? '#fef08a' : '#ffffff');
    drawScatteredLight(c, bx, by - 2, 54, '#f97316', { intensity: 0.34, flicker: 0.08, timeSec, motes: 2 });
  }
}

function drawAfkPlatform(c, minX, minY, maxX, maxY, state, timeSec) {
  const af = AFK_ZONE;
  if (af.x + af.w < minX - 20 || af.x > maxX + 20 || af.y + af.h < minY - 20 || af.y > maxY + 20) return;

  const active = Boolean(state.inAfkZone);

  px(c, af.x - 8, af.y - 6, af.w + 16, af.h + 16, 'rgba(0, 0, 0, 0.38)');
  px(c, af.x - 5, af.y - 5, af.w + 10, af.h + 10, '#78350f');
  px(c, af.x - 3, af.y - 3, af.w + 6, af.h + 6, '#ca8a04');
  px(c, af.x, af.y, af.w, af.h, active ? '#92400e' : '#57422a');

  const step = 20;
  for (let py = af.y + 4; py < af.y + af.h - 4; py += step) {
    for (let pxPos = af.x + 4; pxPos < af.x + af.w - 4; pxPos += step) {
      const tw = Math.min(step - 2, af.x + af.w - 4 - pxPos);
      const th = Math.min(step - 2, af.y + af.h - 4 - py);
      if (tw <= 0 || th <= 0) continue;
      const alt = ((Math.floor((pxPos - af.x) / step) + Math.floor((py - af.y) / step)) % 2) === 0;
      const col = active ? (alt ? '#d97706' : '#b45309') : (alt ? '#8c7252' : '#735b3f');
      px(c, pxPos, py, tw, th, col);
      px(c, pxPos, py, tw, 2, 'rgba(254, 243, 199, 0.22)');
    }
  }

  const cx = Math.round(af.x + af.w / 2);
  const cy = Math.round(af.y + af.h / 2);
  c.save();
  c.fillStyle = '#78350f';
  c.beginPath();
  c.arc(cx, cy, 17, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = active ? '#facc15' : '#eab308';
  c.beginPath();
  c.arc(cx, cy, 14, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#fef08a';
  c.fillRect(cx - 2, cy - 8, 4, 16);
  c.fillRect(cx - 5, cy - 5, 10, 3);
  c.fillRect(cx - 5, cy + 2, 10, 3);
  c.restore();

  for (const [gx, gy] of [
    [af.x + 2, af.y + 2],
    [af.x + af.w - 10, af.y + 2],
    [af.x + 2, af.y + af.h - 10],
    [af.x + af.w - 10, af.y + af.h - 10],
  ]) {
    px(c, gx, gy, 8, 8, '#451a03');
    px(c, gx + 1, gy + 1, 6, 6, '#facc15');
    px(c, gx + 2, gy + 2, 3, 3, Math.sin(timeSec * 5 + gx) > 0 ? '#ffffff' : '#fef08a');
  }

  c.save();
  c.strokeStyle = active ? '#fef08a' : '#facc15';
  c.lineWidth = 2.5;
  c.strokeRect(af.x + 1, af.y + 1, af.w - 2, af.h - 2);
  c.restore();

  if (active) {
    const fillW = Math.round((af.w - 16) * Math.max(0, Math.min(1, state.afkProgress || 0)));
    px(c, af.x + 8, af.y + af.h - 14, af.w - 16, 7, '#0f172a');
    px(c, af.x + 9, af.y + af.h - 13, Math.max(0, fillW - 2), 5, '#facc15');
  }
}

function drawSafeTownPerimeterFence(c, minX, minY, maxX, maxY) {
  const sz = SAFE_ZONE;
  const roadX = 7000;
  const roadY = 5000;
  const gateHalf = 66;

  const drawWallH = (x0, x1, y) => {
    if (x1 < minX || x0 > maxX || y + 16 < minY || y - 16 > maxY || x1 <= x0) return;
    px(c, x0, y - 4, x1 - x0, 10, '#1e293b');
    px(c, x0, y - 2, x1 - x0, 6, '#64748b');
    px(c, x0, y - 2, x1 - x0, 2, '#94a3b8');
    for (let x = x0; x <= x1; x += 48) {
      px(c, x - 4, y - 7, 8, 14, '#334155');
      px(c, x - 3, y - 6, 6, 4, '#cbd5e1');
    }
  };

  const drawWallV = (x, y0, y1) => {
    if (x + 16 < minX || x - 16 > maxX || y1 < minY || y0 > maxY || y1 <= y0) return;
    px(c, x - 4, y0, 10, y1 - y0, '#1e293b');
    px(c, x - 2, y0, 6, y1 - y0, '#64748b');
    for (let y = y0; y <= y1; y += 48) {
      px(c, x - 5, y - 4, 10, 8, '#334155');
      px(c, x - 4, y - 3, 8, 3, '#cbd5e1');
    }
  };

  drawWallH(sz.x, roadX - gateHalf, sz.y);
  drawWallH(roadX + gateHalf, sz.x + sz.w, sz.y);
  drawWallH(sz.x, roadX - gateHalf, sz.y + sz.h);
  drawWallH(roadX + gateHalf, sz.x + sz.w, sz.y + sz.h);
  drawWallV(sz.x, sz.y, roadY - gateHalf);
  drawWallV(sz.x, roadY + gateHalf, sz.y + sz.h);
  drawWallV(sz.x + sz.w, sz.y, roadY - gateHalf);
  drawWallV(sz.x + sz.w, roadY + gateHalf, sz.y + sz.h);

  c.save();
  c.strokeStyle = 'rgba(74, 222, 128, 0.24)';
  c.lineWidth = 2;
  c.strokeRect(sz.x + 2, sz.y + 2, sz.w - 4, sz.h - 4);
  c.restore();
}

export function drawSafeTownGround(c, minX, minY, maxX, maxY, stateOrTime, maybeTime) {
  const state = typeof stateOrTime === 'object' && stateOrTime !== null ? stateOrTime : lastRenderState || {};
  const timeSec =
    typeof maybeTime === 'number'
      ? maybeTime
      : typeof stateOrTime === 'number'
        ? stateOrTime
        : performance.now() / 1000;
  if (typeof stateOrTime === 'object' && stateOrTime !== null) lastRenderState = stateOrTime;

  drawDuelArenaGround(c, minX, minY, maxX, maxY, timeSec);
  drawAfkPlatform(c, minX, minY, maxX, maxY, state, timeSec);

  const sz = SAFE_ZONE;
  if (sz.x + sz.w < minX - 40 || sz.x > maxX + 40 || sz.y + sz.h < minY - 40 || sz.y > maxY + 40) return;

  drawSafeTownPerimeterFence(c, minX, minY, maxX, maxY);

  // World-locked river-cobble plaza (Simple Gray, Pure Gray, Corporate Gray, ~1% gap)
  if (PLAZA.x + PLAZA.w >= minX - 16 && PLAZA.x <= maxX + 16 && PLAZA.y + PLAZA.h >= minY - 16 && PLAZA.y <= maxY + 16) {
    px(c, PLAZA.x - 16, CY - 40, 18, 80, '#6E6F71');
    px(c, PLAZA.x - 14, CY - 36, 16, 72, '#808080');

    px(c, PLAZA.x - 8, PLAZA.y - 8, PLAZA.w + 16, PLAZA.h + 16, 'rgba(15, 23, 42, 0.30)');
    px(c, PLAZA.x - 5, PLAZA.y - 5, PLAZA.w + 10, PLAZA.h + 10, '#6E6F71');
    px(c, PLAZA.x - 2, PLAZA.y - 2, PLAZA.w + 4, PLAZA.h + 4, '#676765');

    const cobbleCanvas = ensurePlazaCobbleCanvas();
    const drawX0 = Math.max(PLAZA.x, Math.floor(minX));
    const drawY0 = Math.max(PLAZA.y, Math.floor(minY));
    const drawX1 = Math.min(PLAZA.x + PLAZA.w, Math.ceil(maxX));
    const drawY1 = Math.min(PLAZA.y + PLAZA.h, Math.ceil(maxY));

    c.save();
    c.beginPath();
    c.rect(PLAZA.x, PLAZA.y, PLAZA.w, PLAZA.h);
    c.clip();

    const tileW = cobbleCanvas.width;
    const tileH = cobbleCanvas.height;
    const startCol = Math.floor((drawX0 - PLAZA.x) / tileW);
    const endCol = Math.ceil((drawX1 - PLAZA.x) / tileW);
    const startRow = Math.floor((drawY0 - PLAZA.y) / tileH);
    const endRow = Math.ceil((drawY1 - PLAZA.y) / tileH);

    for (let row = startRow; row < endRow; row += 1) {
      for (let col = startCol; col < endCol; col += 1) {
        c.drawImage(cobbleCanvas, PLAZA.x + col * tileW, PLAZA.y + row * tileH);
      }
    }
    c.restore();
  }

  drawFountainMosaicPlaza(c, minX, minY, maxX, maxY);

  if (state.inFountainCircle) {
    c.save();
    c.strokeStyle = `rgba(250, 204, 21, ${(0.38 + Math.sin(timeSec * 4) * 0.16).toFixed(3)})`;
    c.lineWidth = 2.5;
    c.setLineDash([8, 6]);
    c.beginPath();
    c.arc(CX, CY, FOUNTAIN_MOSAIC_RADIUS + 4, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }

  const db = DUEL_BOX;
  if (db.x + db.w >= minX && db.x <= maxX && db.y + db.h >= minY && db.y <= maxY) {
    px(c, db.x - 4, db.y - 4, db.w + 8, db.h + 8, '#0f172a');
    px(c, db.x, db.y, db.w, db.h, state.inDuelBox ? '#14532d' : '#1e293b');
    px(c, db.x + 6, db.y + 6, db.w - 12, db.h - 12, state.inDuelBox ? '#166534' : '#263449');
    c.strokeStyle = state.arenaBusy ? '#38bdf8' : '#facc15';
    c.lineWidth = 2;
    c.strokeRect(db.x + 2, db.y + 2, db.w - 4, db.h - 4);
  }
}

export function drawSafeTownFountain(c, arg1, arg2) {
  let timeSec = performance.now() / 1000;
  let state = lastRenderState;
  if (typeof arg1 === 'number') {
    timeSec = arg1;
    if (arg2 && typeof arg2 === 'object') {
      state = arg2;
      lastRenderState = arg2;
    }
  } else if (arg1 && typeof arg1 === 'object') {
    state = arg1;
    lastRenderState = arg1;
    if (typeof arg2 === 'number') timeSec = arg2;
  }

  drawGrandWaterFountain(c, timeSec, state?.fountain);
  if (state?.tossedCoins?.length) {
    drawTossedCoinsArc(c, state.tossedCoins, timeSec * 1000);
  }

  if (state?.inFountainCircle && !state?.inActiveDuel) {
    const total = Number(state.fountain?.totalCoins || 0);
    c.save();
    c.font = 'bold 11px monospace';
    c.textAlign = 'center';
    const label = `⛲ WISHING FOUNTAIN · ${formatCompactCoins(total)} LIFETIME`;
    const w = c.measureText(label).width + 16;
    c.fillStyle = 'rgba(9, 15, 29, 0.86)';
    c.fillRect(Math.round(CX - w / 2), Math.round(CY - 108), w, 20);
    c.strokeStyle = '#f59e0b';
    c.lineWidth = 1.2;
    c.strokeRect(Math.round(CX - w / 2), Math.round(CY - 108), w, 20);
    c.fillStyle = '#fef08a';
    c.fillText(label, CX, Math.round(CY - 94));
    c.restore();
  }
}

export function drawBlacksmith25DShop(c, shop = BLACKSMITH_SHOP, isNear = false, timeSec = 0) {
  const x = Math.round(shop.x);
  const y = Math.round(shop.y);
  const w = shop.w || 120;
  const h = shop.h || 72;
  const lvl = Number(lastRenderState?.player?.level || 1);
  const unlocked = lvl >= (shop.minLevel || 5);

  // Ground drop shadow
  px(c, x - 8, y + h - 2, w + 16, 16, 'rgba(0, 0, 0, 0.36)');

  // Front buy mat (matches Weapons / Potions shops)
  px(c, x + Math.round(w / 2 - 22), y + h + 4, 44, 14, '#5c2d0e');
  px(c, x + Math.round(w / 2 - 18), y + h + 6, 36, 10, '#c2410c');

  // 2.5D wooden stall walls & interior
  px(c, x, y + 18, w, h - 18, '#3b2416');
  px(c, x + 4, y + 22, w - 8, h - 24, '#5c3821');
  px(c, x + 8, y + 24, w - 16, 20, '#29170a');

  // Weapon rack & glowing forge hearth inside stall
  px(c, x + 14, y + 26, 4, 14, '#94a3b8');
  px(c, x + 22, y + 26, 4, 14, '#cbd5e1');
  px(c, x + Math.round(w / 2 - 14), y + 26, 28, 16, '#1e293b');
  px(c, x + Math.round(w / 2 - 10), y + 29, 20, 11, Math.sin(timeSec * 9) > 0 ? '#f97316' : '#fb923c');
  px(c, x + Math.round(w / 2 - 5), y + 32, 10, 6, '#fef08a');

  // Wooden counter + iron anvil
  px(c, x + 6, y + h - 24, w - 12, 22, '#78350f');
  px(c, x + 6, y + h - 24, w - 12, 4, '#d97706');
  for (let pxPos = x + 12; pxPos < x + w - 14; pxPos += 10) {
    px(c, pxPos, y + h - 20, 2, 18, '#451a03');
  }
  px(c, x + w - 34, y + h - 30, 18, 8, '#334155');
  px(c, x + w - 32, y + h - 32, 14, 4, '#94a3b8');

  // 2.5D striped awning (charcoal + forged orange)
  px(c, x - 6, y - 4, w + 12, 6, '#451a03');
  const stripeW = 15;
  for (let i = 0; i < Math.ceil((w + 8) / stripeW); i += 1) {
    const sx = x - 4 + i * stripeW;
    const sw = Math.min(stripeW, x + w + 4 - sx);
    if (sw <= 0) continue;
    px(c, sx, y + 2, sw, 20, i % 2 === 0 ? '#c2410c' : '#334155');
    px(c, sx, y + 22, sw, 4, i % 2 === 0 ? '#7c2d12' : '#1e293b');
  }

  // Hanging side lanterns with warm glow
  for (const lx of [x + 4, x + w - 8]) {
    px(c, lx, y + 24, 5, 7, '#f59e0b');
    px(c, lx + 1, y + 25, 3, 5, '#fef08a');
    drawScatteredLight(c, lx + 2, y + 27, 26, '#f59e0b', { intensity: 0.28, flicker: 0.06, timeSec, motes: 0 });
  }

  if (isNear) {
    c.save();
    c.strokeStyle = unlocked ? '#fdba74' : '#fca5a5';
    c.lineWidth = 2;
    c.strokeRect(x - 6, y - 6, w + 12, h + 14);
    c.restore();
  }

  // Floating sign matching WEAPONS / POTIONS header style
  const signW = 94;
  const signX = Math.round(x + w / 2 - signW / 2);
  const signY = y - 24;
  px(c, signX, signY, signW, 16, '#0f172a');
  c.save();
  c.strokeStyle = unlocked ? '#fb923c' : '#f87171';
  c.lineWidth = 1.5;
  c.strokeRect(signX, signY, signW, 16);
  c.font = 'bold 9px monospace';
  c.textAlign = 'center';
  c.fillStyle = unlocked ? '#fed7aa' : '#fca5a5';
  c.fillText(unlocked ? 'BLACKSMITH [E]' : 'BLACKSMITH LV.5', x + w / 2, signY + 11);
  c.restore();
}

export function drawSafeTownProp(c, prop, timeSec, nearBenchId) {
  const activeBenchId = nearBenchId || lastRenderState?.nearBenchId || '';
  const x = Math.round(prop.x);
  const y = Math.round(prop.y);

  if (prop.kind === 'blacksmith_shop') {
    const p = lastRenderState?.player;
    const isNear = p
      ? Math.hypot((p.x || 0) + 16 - (prop.x + prop.w / 2), (p.y || 0) + 20 - (prop.y + prop.h / 2)) <= 105
      : false;
    drawBlacksmith25DShop(c, prop, isNear, timeSec);
    return;
  }

  if (prop.kind === 'bench') {
    const isNear = activeBenchId === prop.id;
    const facingDown = prop.facing === 'down';

    if (isNear) {
      c.save();
      c.strokeStyle = 'rgba(250, 204, 21, 0.72)';
      c.lineWidth = 1.5;
      c.setLineDash([4, 3]);
      c.strokeRect(prop.seatHitbox.x, prop.seatHitbox.y, prop.seatHitbox.w, prop.seatHitbox.h);
      c.restore();
    }

    if (facingDown) {
      px(c, x - 44, y + 11, 88, 9, 'rgba(0, 0, 0, 0.34)');
      px(c, x - 43, y - 22, 86, 15, '#1c1008');
      px(c, x - 41, y - 21, 82, 5, '#b45309');
      px(c, x - 41, y - 21, 82, 1, '#fbbf24');
      px(c, x - 41, y - 14, 82, 5, '#92400e');
      px(c, x - 41, y - 14, 82, 1, '#d97706');
      for (const sx of [x - 35, x - 12, x + 12, x + 35]) {
        px(c, sx - 1, y - 22, 3, 15, '#334155');
        px(c, sx, y - 21, 1, 13, '#94a3b8');
      }
      px(c, x - 44, y - 7, 88, 16, '#29170a');
      px(c, x - 42, y - 6, 84, 5, '#d97706');
      px(c, x - 42, y - 6, 84, 1, '#fde68a');
      px(c, x - 42, y, 84, 5, '#b45309');
      px(c, x - 42, y, 84, 1, '#f59e0b');
      px(c, x - 42, y + 5, 84, 3, '#78350f');
      for (const lx of [x - 39, x - 4, x + 31]) {
        px(c, lx, y + 8, 8, 8, '#1e293b');
        px(c, lx + 1, y + 8, 6, 6, '#64748b');
        px(c, lx + 1, y + 8, 6, 2, '#cbd5e1');
      }
      px(c, x - 45, y - 11, 5, 19, '#1e293b');
      px(c, x - 44, y - 10, 3, 15, '#94a3b8');
      px(c, x + 40, y - 11, 5, 19, '#1e293b');
      px(c, x + 41, y - 10, 3, 15, '#94a3b8');
    } else {
      px(c, x - 44, y + 11, 88, 10, 'rgba(0, 0, 0, 0.32)');
      for (const lx of [x - 40, x - 4, x + 32]) {
        px(c, lx, y + 4, 8, 12, '#334155');
        px(c, lx + 1, y + 4, 6, 10, '#64748b');
        px(c, lx + 1, y + 4, 6, 2, '#94a3b8');
      }
      const seatTop = y - 10;
      px(c, x - 43, seatTop - 1, 86, 17, '#29170a');
      px(c, x - 41, seatTop, 82, 4, '#92400e');
      px(c, x - 41, seatTop, 82, 1, '#d97706');
      px(c, x - 41, seatTop + 5, 82, 4, '#78350f');
      px(c, x - 41, seatTop + 5, 82, 1, '#b45309');
      px(c, x - 41, seatTop + 10, 82, 4, '#6b2f0c');
      const backY = y + 5;
      px(c, x - 43, backY, 86, 13, '#1c1008');
      px(c, x - 41, backY + 1, 82, 4, '#b45309');
      px(c, x - 41, backY + 1, 82, 1, '#f59e0b');
      px(c, x - 41, backY + 7, 82, 4, '#92400e');
      for (const sx of [x - 34, x - 12, x + 12, x + 34]) {
        px(c, sx - 1, backY, 3, 13, '#334155');
        px(c, sx, backY + 1, 1, 11, '#94a3b8');
      }
      px(c, x - 44, seatTop - 4, 5, 18, '#1e293b');
      px(c, x - 43, seatTop - 3, 3, 14, '#64748b');
      px(c, x + 39, seatTop - 4, 5, 18, '#1e293b');
      px(c, x + 40, seatTop - 3, 3, 14, '#64748b');
    }
  } else if (prop.kind === 'lamp') {
    px(c, x - 10, y + 6, 20, 7, 'rgba(0, 0, 0, 0.35)');
    px(c, x - 7, y - 2, 14, 11, '#1e293b');
    px(c, x - 5, y - 1, 10, 8, '#475569');
    px(c, x - 5, y - 1, 10, 2, '#94a3b8');
    px(c, x - 3, y - 40, 6, 40, '#0f172a');
    px(c, x - 2, y - 39, 3, 38, '#334155');
    px(c, x - 1, y - 38, 1, 36, '#64748b');
    px(c, x - 8, y - 44, 16, 4, '#0f172a');
    px(c, x - 6, y - 47, 12, 4, '#334155');
    px(c, x - 2, y - 50, 4, 4, '#64748b');
    px(c, x - 6, y - 41, 12, 11, '#0f172a');
    px(c, x - 4, y - 40, 8, 9, '#f59e0b');
    px(c, x - 2, y - 38, 4, 5, Math.sin(timeSec * 8 + x) > 0 ? '#ffffff' : '#fef08a');

    drawLanternLight(c, x, y - 36, y + 4, '#f59e0b', {
      intensity: 0.44,
      spread: 64,
      timeSec,
    });
  } else if (prop.kind === 'planter') {
    const sw = Math.round(Math.sin(timeSec * 2.4 + x * 0.05) * 1);
    // Ground shadow + stepped carved-stone base
    px(c, x - 25, y + 10, 50, 7, 'rgba(0, 0, 0, 0.36)');
    px(c, x - 24, y + 6, 48, 8, '#0f172a');
    px(c, x - 23, y + 7, 46, 5, '#475569');
    px(c, x - 23, y + 7, 46, 1, '#94a3b8');
    // Main stone masonry basin
    px(c, x - 22, y - 9, 44, 18, '#0f172a');
    px(c, x - 20, y - 7, 40, 14, '#64748b');
    // Recessed carved stone front panel + corner pilasters
    px(c, x - 16, y - 1, 32, 7, '#475569');
    px(c, x - 15, y, 30, 5, '#526072');
    px(c, x - 15, y, 30, 1, '#334155');
    px(c, x - 15, y + 4, 30, 1, '#94a3b8');
    px(c, x - 20, y - 3, 3, 10, '#94a3b8');
    px(c, x + 17, y - 3, 3, 10, '#334155');
    px(c, x - 1, y - 1, 2, 7, '#334155');
    // Wide beveled top rim
    px(c, x - 23, y - 10, 46, 6, '#1e293b');
    px(c, x - 22, y - 9, 44, 4, '#cbd5e1');
    px(c, x - 22, y - 9, 44, 1, '#f1f5f9');
    px(c, x - 22, y - 6, 44, 1, '#64748b');
    // Dark soil bed + pebble specks
    px(c, x - 18, y - 7, 36, 5, '#27170e');
    px(c, x - 17, y - 6, 34, 3, '#3b2416');
    px(c, x - 12, y - 5, 3, 1, '#5c3a1a');
    px(c, x + 6, y - 4, 3, 1, '#5c3a1a');
    // Layered leafy foliage mounds
    px(c, x - 17, y - 12, 34, 9, '#052e16');
    px(c, x - 16, y - 13, 13, 8, '#14532d');
    px(c, x - 6, y - 16, 14, 11, '#15803d');
    px(c, x + 5, y - 13, 12, 8, '#14532d');
    px(c, x - 14, y - 12, 9, 5, '#16a34a');
    px(c, x - 4, y - 15, 10, 6, '#22c55e');
    px(c, x + 6, y - 12, 8, 5, '#16a34a');
    px(c, x - 2, y - 15, 5, 2, '#4ade80');
    // Trailing ivy vines draping over the front rim
    px(c, x - 14, y - 5, 3, 6, '#15803d');
    px(c, x - 13, y - 3, 2, 3, '#22c55e');
    px(c, x + 12, y - 5, 3, 5, '#15803d');
    px(c, x + 13, y - 3, 2, 2, '#4ade80');
    // Detailed multi-tone flower clusters (rose, marigold, lavender, bluebell)
    px(c, x - 13 + sw, y - 14, 5, 5, '#be123c');
    px(c, x - 12 + sw, y - 13, 3, 3, '#fb7185');
    px(c, x - 11 + sw, y - 12, 1, 1, '#ffe4e6');
    px(c, x - 2 + sw, y - 18, 6, 5, '#ca8a04');
    px(c, x - 1 + sw, y - 17, 4, 3, '#facc15');
    px(c, x + sw, y - 16, 2, 1, '#fef9c3');
    px(c, x + 8 + sw, y - 14, 5, 5, '#7e22ce');
    px(c, x + 9 + sw, y - 13, 3, 3, '#c084fc');
    px(c, x + 10 + sw, y - 12, 1, 1, '#f3e8ff');
    px(c, x - 6 + sw, y - 10, 4, 3, '#0284c7');
    px(c, x - 5 + sw, y - 9, 2, 1, '#bae6fd');
    px(c, x + 3 + sw, y - 10, 4, 3, '#e11d48');
    px(c, x + 4 + sw, y - 9, 2, 1, '#fecdd3');
  } else if (prop.kind === 'hedge') {
    const sw = Math.round(Math.sin(timeSec * 2.0 + x * 0.07) * 1);
    // Ground shadow + low cut-stone garden curb
    px(c, x - 33, y + 7, 66, 7, 'rgba(0, 0, 0, 0.34)');
    px(c, x - 31, y + 3, 62, 7, '#0f172a');
    px(c, x - 30, y + 4, 60, 5, '#475569');
    px(c, x - 30, y + 4, 60, 1, '#94a3b8');
    px(c, x - 16, y + 4, 1, 5, '#1e293b');
    px(c, x, y + 4, 1, 5, '#1e293b');
    px(c, x + 16, y + 4, 1, 5, '#1e293b');
    // Rounded sculpted boxwood silhouette (3 overlapping organic mounds)
    px(c, x - 30, y - 11, 60, 17, '#052e16');
    px(c, x - 26, y - 14, 52, 6, '#052e16');
    px(c, x - 28, y - 9, 56, 14, '#064e3b');
    px(c, x - 27, y - 11, 54, 12, '#14532d');
    // Three distinct domed foliage clusters
    px(c, x - 26, y - 12, 18, 11, '#15803d');
    px(c, x - 10, y - 14, 20, 13, '#15803d');
    px(c, x + 8, y - 12, 18, 11, '#15803d');
    // Mid-tone leaf texture puffs
    px(c, x - 24, y - 11, 13, 6, '#16a34a');
    px(c, x - 8, y - 13, 15, 7, '#16a34a');
    px(c, x + 10, y - 11, 13, 6, '#16a34a');
    // Sunlit top-left leaf highlights
    px(c, x - 22, y - 11, 8, 3, '#22c55e');
    px(c, x - 6, y - 13, 10, 3, '#22c55e');
    px(c, x + 11, y - 11, 8, 3, '#22c55e');
    px(c, x - 20, y - 11, 4, 1, '#4ade80');
    px(c, x - 4, y - 13, 5, 1, '#4ade80');
    px(c, x + 13, y - 11, 4, 1, '#4ade80');
    // Deep recessed leaf shadow pockets & twig peeks for depth
    px(c, x - 12, y - 5, 4, 4, '#052e16');
    px(c, x + 6, y - 4, 4, 4, '#052e16');
    px(c, x - 22, y - 2, 5, 3, '#052e16');
    px(c, x + 17, y - 2, 5, 3, '#052e16');
    px(c, x - 19, y + 2, 3, 2, '#3b2416');
    px(c, x + 14, y + 2, 3, 2, '#3b2416');
    // Tiny blossoms & buds tucked into the hedge
    px(c, x - 20 + sw, y - 8, 3, 3, '#f472b6');
    px(c, x - 19 + sw, y - 7, 1, 1, '#fce7f3');
    px(c, x - 3 + sw, y - 10, 3, 3, '#fde047');
    px(c, x - 2 + sw, y - 9, 1, 1, '#fef9c3');
    px(c, x + 14 + sw, y - 8, 3, 3, '#f472b6');
    px(c, x + 15 + sw, y - 7, 1, 1, '#fce7f3');
    px(c, x + 4 + sw, y - 5, 2, 2, '#fef9c3');
    px(c, x - 13 + sw, y - 4, 2, 2, '#fef9c3');
  } else if (prop.kind === 'crates') {
    px(c, x - 24, y + 10, 48, 8, 'rgba(0, 0, 0, 0.35)');
    px(c, x - 22, y - 14, 24, 24, '#29170a');
    px(c, x - 20, y - 12, 20, 20, '#92400e');
    px(c, x - 20, y - 12, 20, 3, '#d97706');
    px(c, x - 19, y - 3, 18, 2, '#451a03');
    px(c, x + 3, y - 10, 18, 22, '#1c1008');
    px(c, x + 5, y - 8, 14, 18, '#78350f');
    px(c, x + 5, y - 4, 14, 2, '#64748b');
    px(c, x + 5, y + 4, 14, 2, '#64748b');
    px(c, x + 7, y - 7, 10, 3, '#b45309');
  } else if (prop.kind === 'notice_board') {
    px(c, x - 24, y + 8, 48, 7, 'rgba(0, 0, 0, 0.35)');
    px(c, x - 20, y - 24, 5, 34, '#451a03');
    px(c, x + 15, y - 24, 5, 34, '#451a03');
    px(c, x - 24, y - 32, 48, 6, '#5c2d0e');
    px(c, x - 22, y - 31, 44, 2, '#92400e');
    px(c, x - 20, y - 26, 40, 22, '#3b2416');
    px(c, x - 18, y - 24, 36, 18, '#784e27');
    px(c, x - 14, y - 21, 9, 11, '#fef3c7');
    px(c, x - 11, y - 22, 3, 2, '#ef4444');
    px(c, x - 2, y - 20, 10, 12, '#fde68a');
    px(c, x + 2, y - 21, 3, 2, '#38bdf8');
    px(c, x + 10, y - 19, 7, 9, '#f1f5f9');
  }
}
