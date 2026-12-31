import {
  AFK_ZONE,
  ARENA_ZONE,
  DUEL_BOX,
  PLAZA_FOUNTAIN,
  SAFE_ZONE,
  TOWN_COURTYARD,
} from '../gameData.js';
import { hash2D, px } from '../renderWorldObjects.js';
import {
  FOUNTAIN_BASIN_COLLIDER,
  FOUNTAIN_MOSAIC_RADIUS,
  drawFountainMosaicPlaza,
  drawGrandWaterFountain,
  drawTossedCoinsArc,
} from './fountainArt.js';
import { drawLanternLight } from './lighting.js';

export { FOUNTAIN_MOSAIC_RADIUS };

const CX = PLAZA_FOUNTAIN.x;
const CY = PLAZA_FOUNTAIN.y;
const TC = TOWN_COURTYARD;

// Expanded cobblestone plaza that cleanly encloses all 3 shops, Elder Aldric, benches & mosaic
const PLAZA = (() => {
  const left = Math.max(SAFE_ZONE.x + 24, DUEL_BOX.x + DUEL_BOX.w + 16);
  const right = Math.min(SAFE_ZONE.x + SAFE_ZONE.w - 28, TC.x + TC.w + 112);
  const top = Math.max(SAFE_ZONE.y + 28, TC.y - 96);
  const bottom = Math.min(SAFE_ZONE.y + SAFE_ZONE.h - 28, TC.y + TC.h + 96);
  return {
    x: Math.round(left),
    y: Math.round(top),
    w: Math.round(right - left),
    h: Math.round(bottom - top),
  };
})();

const PX0 = PLAZA.x;
const PY0 = PLAZA.y;
const PX1 = PLAZA.x + PLAZA.w;
const PY1 = PLAZA.y + PLAZA.h;

// Cached render state so restored renderer.js calls work even with 2-arg signatures
let lastRenderState = null;

// --- All Safe Town Props with Solid Hitboxes & Neatly Aligned Architectural Placement ---
const SAFE_TOWN_PROPS = [
  // 4 Large Ornate Park Benches flanking the mosaic plaza (86px wide, 2 seats each)
  {
    id: 'bench_nw',
    kind: 'bench',
    facing: 'down',
    x: CX - 234,
    y: CY - 104,
    sortY: CY - 92,
    collider: { x: CX - 276, y: CY - 122, w: 84, h: 11 },
    seatHitbox: { x: CX - 280, y: CY - 118, w: 92, h: 42 },
    seats: [
      { x: CX - 254, y: CY - 118, facing: 'down' },
      { x: CX - 214, y: CY - 118, facing: 'down' },
    ],
  },
  {
    id: 'bench_ne',
    kind: 'bench',
    facing: 'down',
    x: CX + 234,
    y: CY - 104,
    sortY: CY - 92,
    collider: { x: CX + 192, y: CY - 122, w: 84, h: 11 },
    seatHitbox: { x: CX + 188, y: CY - 118, w: 92, h: 42 },
    seats: [
      { x: CX + 214, y: CY - 118, facing: 'down' },
      { x: CX + 254, y: CY - 118, facing: 'down' },
    ],
  },
  {
    id: 'bench_sw',
    kind: 'bench',
    facing: 'up',
    x: CX - 234,
    y: CY + 104,
    sortY: CY + 116,
    collider: { x: CX - 276, y: CY + 108, w: 84, h: 11 },
    seatHitbox: { x: CX - 280, y: CY + 78, w: 92, h: 42 },
    seats: [
      { x: CX - 254, y: CY + 82, facing: 'up' },
      { x: CX - 214, y: CY + 82, facing: 'up' },
    ],
  },
  {
    id: 'bench_se',
    kind: 'bench',
    facing: 'up',
    x: CX + 234,
    y: CY + 104,
    sortY: CY + 116,
    collider: { x: CX + 192, y: CY + 108, w: 84, h: 11 },
    seatHitbox: { x: CX + 188, y: CY + 78, w: 92, h: 42 },
    seats: [
      { x: CX + 214, y: CY + 82, facing: 'up' },
      { x: CX + 254, y: CY + 82, facing: 'up' },
    ],
  },

  // 8 Wrought-Iron Streetlamps: 4 Plaza Corners + 4 West/East Avenue Gateways (zero scattered inner lamps)
  ...[
    [PX0 + 22, PY0 + 26],
    [PX1 - 22, PY0 + 26],
    [PX0 + 22, PY1 - 22],
    [PX1 - 22, PY1 - 22],
    [PX0 + 18, CY - 58],
    [PX0 + 18, CY + 58],
    [PX1 - 18, CY - 58],
    [PX1 - 18, CY + 58],
  ].map(([lx, ly], idx) => ({
    id: `lamp_${idx}`,
    kind: 'lamp',
    x: lx,
    y: ly,
    sortY: ly + 8,
    collider: { x: lx - 8, y: ly - 4, w: 16, h: 14 },
  })),

  // 4 Carved Stone Flower Planters neatly lining the West & East plaza borders
  ...[
    [PX0 + 28, CY - 144],
    [PX0 + 28, CY + 144],
    [PX1 - 28, CY - 144],
    [PX1 - 28, CY + 144],
  ].map(([fx, fy], idx) => ({
    id: `planter_${idx}`,
    kind: 'planter',
    x: fx,
    y: fy,
    sortY: fy + 14,
    collider: { x: fx - 22, y: fy - 12, w: 44, h: 26 },
  })),

  // 4 Trimmed Perimeter Hedges along the top & bottom cobblestone curbs (clear of all shops & Elder Aldric)
  ...[
    [PX0 + 112, PY0 + 18],
    [CX - 86, PY0 + 18],
    [CX - 86, PY1 - 18],
    [PX1 - 92, PY1 - 18],
  ].map(([hx, hy], idx) => ({
    id: `hedge_${idx}`,
    kind: 'hedge',
    x: hx,
    y: hy,
    sortY: hy + 10,
    collider: { x: hx - 30, y: hy - 10, w: 60, h: 20 },
  })),

  // 2 Merchant Supply Crate & Barrel Clusters tucked cleanly along the far East plaza edge
  {
    id: 'crates_ne',
    kind: 'crates',
    x: PX1 - 38,
    y: PY0 + 82,
    sortY: PY0 + 96,
    collider: { x: PX1 - 60, y: PY0 + 68, w: 44, h: 28 },
  },
  {
    id: 'crates_se',
    kind: 'crates',
    x: PX1 - 38,
    y: PY1 - 82,
    sortY: PY1 - 68,
    collider: { x: PX1 - 60, y: PY1 - 96, w: 44, h: 28 },
  },

  // Town Notice Board in the open NW plaza space
  {
    id: 'notice_board',
    kind: 'notice_board',
    x: PX0 + 92,
    y: PY0 + 62,
    sortY: PY0 + 76,
    collider: { x: PX0 + 70, y: PY0 + 54, w: 44, h: 20 },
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

export function drawSafeTownGround(c, minX, minY, maxX, maxY, stateOrTime, maybeTime) {
  const state = typeof stateOrTime === 'object' && stateOrTime !== null ? stateOrTime : lastRenderState || {};
  const timeSec =
    typeof maybeTime === 'number'
      ? maybeTime
      : typeof stateOrTime === 'number'
        ? stateOrTime
        : performance.now() / 1000;
  if (typeof stateOrTime === 'object' && stateOrTime !== null) lastRenderState = stateOrTime;

  const sz = SAFE_ZONE;
  if (sz.x + sz.w < minX - 40 || sz.x > maxX + 40 || sz.y + sz.h < minY - 40 || sz.y > maxY + 40) return;

  // NOTE: Do NOT paint a flat green fill over SAFE_ZONE — let wilderness.js's rich pixel-art grass show through!

  // 1. Stone Town Avenues connecting Safe Town gates into the Expanded Cobblestone Plaza
  px(c, sz.x, CY - 42, sz.w, 84, '#334155');
  px(c, sz.x, CY - 36, sz.w, 72, '#64748b');
  px(c, CX - 42, sz.y, 84, sz.h, '#334155');
  px(c, CX - 36, sz.y, 72, sz.h, '#64748b');

  // 2. Expanded Chiseled Cobblestone Plaza Slab (enclosing shops, Elder Aldric, benches & fountain)
  px(c, PLAZA.x - 8, PLAZA.y - 8, PLAZA.w + 16, PLAZA.h + 16, 'rgba(15, 23, 42, 0.35)');
  px(c, PLAZA.x - 5, PLAZA.y - 5, PLAZA.w + 10, PLAZA.h + 10, '#334155');
  px(c, PLAZA.x - 2, PLAZA.y - 2, PLAZA.w + 4, PLAZA.h + 4, '#94a3b8');
  px(c, PLAZA.x, PLAZA.y, PLAZA.w, PLAZA.h, '#6f7a88');

  const tile = 32;
  const cx0 = Math.max(PLAZA.x, Math.floor(minX / tile) * tile);
  const cy0 = Math.max(PLAZA.y, Math.floor(minY / tile) * tile);
  const cx1 = Math.min(PLAZA.x + PLAZA.w, Math.ceil(maxX / tile) * tile);
  const cy1 = Math.min(PLAZA.y + PLAZA.h, Math.ceil(maxY / tile) * tile);
  for (let py = cy0; py < cy1; py += tile) {
    const rowShift = ((Math.floor(py / tile) % 2) * tile) / 2;
    for (let pxPos = cx0 - tile; pxPos < cx1; pxPos += tile) {
      const tx = Math.max(PLAZA.x + 2, pxPos + rowShift);
      const txEnd = Math.min(PLAZA.x + PLAZA.w - 2, pxPos + rowShift + tile - 2);
      const tyEnd = Math.min(PLAZA.y + PLAZA.h - 2, py + tile - 2);
      const tw = txEnd - tx;
      const th = tyEnd - (py + 2);
      if (tw <= 2 || th <= 2) continue;
      const h = hash2D(tx * 0.21, py * 0.17);
      const tileCol = h > 0.7 ? '#8e9aa9' : h > 0.36 ? '#808d9d' : '#737f8f';
      px(c, tx, py + 2, tw, th, tileCol);
      px(c, tx, py + 2, tw, 2, 'rgba(255, 255, 255, 0.14)');
      px(c, tx, py + th, tw, 2, 'rgba(15, 23, 42, 0.20)');
    }
  }

  // 3. Concentric Stone Mosaic Tile Plaza beneath the Grand Fountain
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

  // 4. Duel Queue Box
  const db = DUEL_BOX;
  if (db.x + db.w >= minX && db.x <= maxX && db.y + db.h >= minY && db.y <= maxY) {
    px(c, db.x - 3, db.y - 3, db.w + 6, db.h + 6, '#0f172a');
    px(c, db.x, db.y, db.w, db.h, state.inDuelBox ? '#14532d' : '#1e293b');
    c.strokeStyle = state.arenaBusy ? '#38bdf8' : '#facc15';
    c.lineWidth = 2;
    c.strokeRect(db.x + 2, db.y + 2, db.w - 4, db.h - 4);
  }

  // 5. AFK Reward Box
  const af = AFK_ZONE;
  if (af.x + af.w >= minX && af.x <= maxX && af.y + af.h >= minY && af.y <= maxY) {
    px(c, af.x - 3, af.y - 3, af.w + 6, af.h + 6, '#0f172a');
    px(c, af.x, af.y, af.w, af.h, state.inAfkZone ? '#422006' : '#1e293b');
    c.strokeStyle = '#facc15';
    c.lineWidth = 2;
    c.strokeRect(af.x + 2, af.y + 2, af.w - 4, af.h - 4);
    if (state.inAfkZone) {
      const fillW = Math.round((af.w - 12) * Math.max(0, Math.min(1, state.afkProgress || 0)));
      px(c, af.x + 6, af.y + af.h - 12, af.w - 12, 6, '#0f172a');
      px(c, af.x + 6, af.y + af.h - 12, fillW, 6, '#facc15');
    }
  }

  // 6. Safe Zone Sanctuary Border Trim
  c.save();
  c.strokeStyle = 'rgba(74, 222, 128, 0.34)';
  c.lineWidth = 3;
  c.strokeRect(sz.x + 2, sz.y + 2, sz.w - 4, sz.h - 4);
  c.restore();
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
    const label = `⛲ WISHING FOUNTAIN · ${total.toLocaleString()}c LIFETIME`;
    const w = c.measureText(label).width + 16;
    c.fillStyle = 'rgba(9, 15, 29, 0.86)';
    c.fillRect(Math.round(CX - w / 2), Math.round(CY - 128), w, 20);
    c.strokeStyle = '#f59e0b';
    c.lineWidth = 1.2;
    c.strokeRect(Math.round(CX - w / 2), Math.round(CY - 128), w, 20);
    c.fillStyle = '#fef08a';
    c.fillText(label, CX, Math.round(CY - 114));
    c.restore();
  }
}

export function drawSafeTownProp(c, prop, timeSec, nearBenchId) {
  const activeBenchId = nearBenchId || lastRenderState?.nearBenchId || '';
  const x = Math.round(prop.x);
  const y = Math.round(prop.y);

  if (prop.kind === 'bench') {
    const isNear = activeBenchId === prop.id;
    const facingDown = prop.facing === 'down';

    px(c, x - 44, y + 11, 88, 10, 'rgba(0, 0, 0, 0.32)');
    if (isNear) {
      c.save();
      c.strokeStyle = 'rgba(250, 204, 21, 0.65)';
      c.lineWidth = 1.5;
      c.setLineDash([4, 3]);
      c.strokeRect(prop.seatHitbox.x, prop.seatHitbox.y, prop.seatHitbox.w, prop.seatHitbox.h);
      c.restore();
    }

    for (const lx of [x - 40, x - 4, x + 32]) {
      px(c, lx, y + 4, 8, 12, '#334155');
      px(c, lx + 1, y + 4, 6, 10, '#64748b');
      px(c, lx + 1, y + 4, 6, 2, '#94a3b8');
    }

    const seatTop = facingDown ? y - 4 : y - 10;
    px(c, x - 43, seatTop - 1, 86, 17, '#29170a');
    px(c, x - 41, seatTop, 82, 4, '#92400e');
    px(c, x - 41, seatTop, 82, 1, '#d97706');
    px(c, x - 41, seatTop + 5, 82, 4, '#78350f');
    px(c, x - 41, seatTop + 5, 82, 1, '#b45309');
    px(c, x - 41, seatTop + 10, 82, 4, '#6b2f0c');
    for (const bx of [x - 36, x, x + 36]) {
      px(c, bx - 1, seatTop + 1, 2, 2, '#1e293b');
      px(c, bx - 1, seatTop + 11, 2, 2, '#1e293b');
    }

    const backY = facingDown ? y - 18 : y + 5;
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
    px(c, x - 24, y + 9, 48, 8, 'rgba(0, 0, 0, 0.34)');
    px(c, x - 22, y - 10, 44, 24, '#1e293b');
    px(c, x - 20, y - 8, 40, 20, '#64748b');
    px(c, x - 20, y - 8, 40, 3, '#cbd5e1');
    px(c, x - 17, y - 4, 34, 12, '#3b2416');
    const sw = Math.round(Math.sin(timeSec * 2.5 + x) * 1);
    px(c, x - 15, y - 10, 30, 12, '#15803d');
    px(c, x - 12, y - 13, 24, 9, '#22c55e');
    px(c, x - 10 + sw, y - 12, 4, 4, '#f43f5e');
    px(c, x - 1 + sw, y - 15, 5, 4, '#facc15');
    px(c, x + 8 + sw, y - 11, 4, 4, '#c084fc');
    px(c, x - 4 + sw, y - 7, 4, 3, '#38bdf8');
  } else if (prop.kind === 'hedge') {
    px(c, x - 32, y + 7, 64, 7, 'rgba(0, 0, 0, 0.32)');
    px(c, x - 30, y - 12, 60, 22, '#052e16');
    px(c, x - 28, y - 10, 56, 18, '#14532d');
    px(c, x - 26, y - 10, 52, 8, '#166534');
    px(c, x - 22, y - 9, 44, 4, '#22c55e');
    px(c, x - 16, y - 6, 3, 3, '#fef9c3');
    px(c, x + 2, y - 8, 3, 3, '#f472b6');
    px(c, x + 18, y - 5, 3, 3, '#fef9c3');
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
