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

// Symmetrical 2.5D shop pairs mirrored around CX:
// Weapons <-> Armoury, and Potions <-> Blacksmith (Curios removed)
export const SAFE_TOWN_SHOP_PAIRS = {
  weapons: { id: 'weapons', label: 'WEAPONS', x: CX - 260, y: CY - 196, w: 120, h: 72 },
  armoury: { id: 'armoury', label: 'ARMOURY', x: CX + 140, y: CY - 196, w: 120, h: 72 },
  potions: { id: 'potions', label: 'POTIONS', x: CX - 260, y: CY + 168, w: 120, h: 72 },
  blacksmith: {
    id: 'blacksmith',
    label: 'BLACKSMITH',
    x: CX + 140,
    y: CY + 168,
    w: 120,
    h: 72,
    minLevel: 5,
  },
};

export const BLACKSMITH_SHOP = SAFE_TOWN_SHOP_PAIRS.blacksmith;

let lastRenderState = null;
let plazaCobbleCache = null;

const SAFE_TOWN_PROPS = [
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
  {
    id: 'bench_sw',
    kind: 'bench',
    facing: 'up',
    x: CX - 102,
    y: CY + 236,
    sortY: CY + 246,
    collider: { x: CX - 144, y: CY + 240, w: 84, h: 9 },
    seatHitbox: { x: CX - 156, y: CY + 204, w: 108, h: 66 },
    seats: [
      { x: CX - 122, y: CY + 226, facing: 'up' },
      { x: CX - 82, y: CY + 226, facing: 'up' },
    ],
    exitPos: { x: CX - 102, y: CY + 196 },
  },
  {
    id: 'bench_se',
    kind: 'bench',
    facing: 'up',
    x: CX + 200,
    y: CY + 114,
    sortY: CY + 124,
    collider: { x: CX + 158, y: CY + 118, w: 84, h: 9 },
    seatHitbox: { x: CX + 146, y: CY + 82, w: 108, h: 66 },
    seats: [
      { x: CX + 180, y: CY + 104, facing: 'up' },
      { x: CX + 220, y: CY + 104, facing: 'up' },
    ],
    exitPos: { x: CX + 200, y: CY + 74 },
  },
  ...[
    [PX0 + 28, PY0 + 28],
    [PX1 - 28, PY0 + 28],
    [PX0 + 28, PY1 - 28],
    [PX1 - 28, PY1 - 28],
    [PX0 + 28, CY],
    [PX1 - 28, CY],
    [CX - 180, PY0 + 28],
    [CX + 180, PY0 + 28],
  ].map(([lx, ly], idx) => ({
    id: `lamp_${idx}`,
    kind: 'lamp',
    x: lx,
    y: ly,
    sortY: ly + 8,
    collider: { x: lx - 8, y: ly - 4, w: 16, h: 14 },
  })),
  ...[
    [PX0 + 76, PY0 + 28],
    [PX1 - 76, PY0 + 28],
    [PX0 + 76, PY1 - 28],
    [PX1 - 76, PY1 - 28],
  ].map(([fx, fy], idx) => ({
    id: `planter_${idx}`,
    kind: 'planter',
    x: fx,
    y: fy,
    sortY: fy + 14,
    collider: { x: fx - 22, y: fy - 12, w: 44, h: 26 },
  })),
  ...[
    [CX - 280, PY0 + 22],
    [CX + 280, PY0 + 22],
    [CX - 240, PY1 - 22],
    [CX + 240, PY1 - 22],
  ].map(([hx, hy], idx) => ({
    id: `hedge_${idx}`,
    kind: 'hedge',
    x: hx,
    y: hy,
    sortY: hy + 10,
    collider: { x: hx - 30, y: hy - 10, w: 60, h: 20 },
  })),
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

  c.fillStyle = '#6E6F71';
  c.fillRect(0, 0, size, size);

  const palette = ['#808080', '#676765', '#6E6F71', '#808080', '#676765', '#767675', '#6B6B6B'];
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
  px(c, ar.x + 14, ar.y + 14, ar.w - 28, ar.h - 28, '#29170a');
  px(c, ar.x + 22, ar.y + 22, ar.w - 44, ar.h - 44, '#c89b5e');
  const braziers = [
    [ar.x + 12, ar.y + 12],
    [ar.x + ar.w - 12, ar.y + 12],
    [ar.x + 12, ar.y + ar.h - 12],
    [ar.x + ar.w - 12, ar.y + ar.h - 12],
  ];
  for (const [bx, by] of braziers) {
    px(c, bx - 6, by - 6, 12, 12, '#f97316');
    drawScatteredLight(c, bx, by - 2, 54, '#f97316', { intensity: 0.34, flicker: 0.08, timeSec, motes: 2 });
  }
}

function drawAfkPlatform(c, minX, minY, maxX, maxY, state, timeSec) {
  const af = AFK_ZONE;
  if (af.x + af.w < minX - 20 || af.x > maxX + 20 || af.y + af.h < minY - 20 || af.y > maxY + 20) return;
  const active = Boolean(state.inAfkZone);
  px(c, af.x - 5, af.y - 5, af.w + 10, af.h + 10, '#78350f');
  px(c, af.x, af.y, af.w, af.h, active ? '#92400e' : '#57422a');
  const cx = Math.round(af.x + af.w / 2);
  const cy = Math.round(af.y + af.h / 2);
  c.save();
  c.fillStyle = active ? '#facc15' : '#eab308';
  c.beginPath();
  c.arc(cx, cy, 14, 0, Math.PI * 2);
  c.fill();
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
    px(c, x0, y - 2, x1 - x0, 6, '#64748b');
  };
  const drawWallV = (x, y0, y1) => {
    if (x + 16 < minX || x - 16 > maxX || y1 < minY || y0 > maxY || y1 <= y0) return;
    px(c, x - 2, y0, 6, y1 - y0, '#64748b');
  };
  drawWallH(sz.x, roadX - gateHalf, sz.y);
  drawWallH(roadX + gateHalf, sz.x + sz.w, sz.y);
  drawWallH(sz.x, roadX - gateHalf, sz.y + sz.h);
  drawWallH(roadX + gateHalf, sz.x + sz.w, sz.y + sz.h);
  drawWallV(sz.x, sz.y, roadY - gateHalf);
  drawWallV(sz.x, roadY + gateHalf, sz.y + sz.h);
  drawWallV(sz.x + sz.w, sz.y, roadY - gateHalf);
  drawWallV(sz.x + sz.w, roadY + gateHalf, sz.y + sz.h);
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

  if (PLAZA.x + PLAZA.w >= minX - 16 && PLAZA.x <= maxX + 16 && PLAZA.y + PLAZA.h >= minY - 16 && PLAZA.y <= maxY + 16) {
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

  const db = DUEL_BOX;
  if (db.x + db.w >= minX && db.x <= maxX && db.y + db.h >= minY && db.y <= maxY) {
    px(c, db.x, db.y, db.w, db.h, state.inDuelBox ? '#14532d' : '#1e293b');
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
    if (arg2 && typeof arg2 === 'object') { state = arg2; lastRenderState = arg2; }
  } else if (arg1 && typeof arg1 === 'object') {
    state = arg1; lastRenderState = arg1;
    if (typeof arg2 === 'number') timeSec = arg2;
  }
  drawGrandWaterFountain(c, timeSec, state?.fountain);
  if (state?.tossedCoins?.length) drawTossedCoinsArc(c, state.tossedCoins, timeSec * 1000);
}

export function drawBlacksmith25DShop(c, shop = BLACKSMITH_SHOP, isNear = false, timeSec = 0) {
  const x = Math.round(shop.x);
  const y = Math.round(shop.y);
  const w = shop.w || 120;
  const h = shop.h || 72;
  const lvl = Number(lastRenderState?.player?.level || 1);
  const unlocked = lvl >= (shop.minLevel || 5);

  // Ground shadow + 2.5D depth walls
  px(c, x - 6, y + h - 4, w + 12, 14, 'rgba(0,0,0,0.42)');
  px(c, x, y + 20, w, h - 20, '#2a1810');
  px(c, x + 4, y + 24, w - 8, h - 26, '#4a2c1d');
  // Pitched 2.5D roof with ember stripes
  px(c, x - 8, y - 4, w + 16, 28, '#0f172a');
  px(c, x - 6, y - 2, w + 12, 24, '#9a3412');
  for (let sx = x + 4; sx < x + w - 10; sx += 24) {
    px(c, sx, y - 2, 12, 24, '#f97316');
  }
  // Counter, glowing forge hearth & anvil
  px(c, x + 10, y + h - 26, w - 20, 24, '#3b2416');
  px(c, x + Math.round(w / 2 - 14), y + 26, 28, 18, Math.sin(timeSec * 8) > 0 ? '#fb923c' : '#ea580c');
  px(c, x + Math.round(w / 2 - 10), y + h - 22, 20, 10, '#64748b');

  if (isNear) {
    c.save();
    c.strokeStyle = unlocked ? '#fdba74' : '#fca5a5';
    c.lineWidth = 2;
    c.strokeRect(x - 4, y - 6, w + 8, h + 12);
    c.restore();
  }

  c.save();
  c.font = 'bold 10px monospace';
  c.textAlign = 'center';
  c.fillStyle = unlocked ? '#fed7aa' : '#fca5a5';
  c.fillText(unlocked ? 'BLACKSMITH [E]' : 'BLACKSMITH (LV.5)', x + w / 2, y - 10);
  c.restore();
}

export function drawSafeTownProp(c, prop, timeSec, nearBenchId) {
  const activeBenchId = nearBenchId || lastRenderState?.nearBenchId || '';
  const x = Math.round(prop.x);
  const y = Math.round(prop.y);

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
      px(c, x - 44, y + 11, 88, 9, 'rgba(0,0,0,0.34)');
      px(c, x - 42, y - 21, 84, 15, '#92400e');
      px(c, x - 42, y - 6, 84, 15, '#b45309');
    } else {
      px(c, x - 44, y + 11, 88, 10, 'rgba(0,0,0,0.32)');
      px(c, x - 42, y - 10, 84, 15, '#78350f');
      px(c, x - 42, y + 5, 84, 13, '#92400e');
    }
  } else if (prop.kind === 'lamp') {
    px(c, x - 3, y - 40, 6, 40, '#1e293b');
    px(c, x - 4, y - 40, 8, 9, '#f59e0b');
    drawLanternLight(c, x, y - 36, y + 4, '#f59e0b', { intensity: 0.44, spread: 64, timeSec });
  } else if (prop.kind === 'planter') {
    px(c, x - 20, y - 8, 40, 20, '#64748b');
    px(c, x - 12, y - 13, 24, 9, '#22c55e');
  } else if (prop.kind === 'hedge') {
    px(c, x - 28, y - 10, 56, 18, '#166534');
  } else if (prop.kind === 'crates') {
    px(c, x - 20, y - 12, 20, 20, '#92400e');
    px(c, x + 5, y - 8, 14, 18, '#78350f');
  } else if (prop.kind === 'notice_board') {
    px(c, x - 20, y - 26, 40, 22, '#784e27');
  }
}
