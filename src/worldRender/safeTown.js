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

// --- All Safe Town Props with Explicit Solid Hitboxes & Bench Seat Zones ---
const SAFE_TOWN_PROPS = [
  // 4 Large Ornate Park Benches (86px wide, 2 seats each, walk-in seat hitbox + solid backrest!)
  {
    id: 'bench_nw',
    kind: 'bench',
    facing: 'down',
    x: CX - 224,
    y: CY - 104,
    sortY: CY - 92,
    collider: { x: CX - 266, y: CY - 122, w: 84, h: 11 },
    seatHitbox: { x: CX - 270, y: CY - 118, w: 92, h: 42 },
    seats: [
      { x: CX - 244, y: CY - 118, facing: 'down' },
      { x: CX - 204, y: CY - 118, facing: 'down' },
    ],
  },
  {
    id: 'bench_ne',
    kind: 'bench',
    facing: 'down',
    x: CX + 224,
    y: CY - 104,
    sortY: CY - 92,
    collider: { x: CX + 182, y: CY - 122, w: 84, h: 11 },
    seatHitbox: { x: CX + 178, y: CY - 118, w: 92, h: 42 },
    seats: [
      { x: CX + 204, y: CY - 118, facing: 'down' },
      { x: CX + 244, y: CY - 118, facing: 'down' },
    ],
  },
  {
    id: 'bench_sw',
    kind: 'bench',
    facing: 'up',
    x: CX - 224,
    y: CY + 104,
    sortY: CY + 116,
    collider: { x: CX - 266, y: CY + 108, w: 84, h: 11 },
    seatHitbox: { x: CX - 270, y: CY + 78, w: 92, h: 42 },
    seats: [
      { x: CX - 244, y: CY + 82, facing: 'up' },
      { x: CX - 204, y: CY + 82, facing: 'up' },
    ],
  },
  {
    id: 'bench_se',
    kind: 'bench',
    facing: 'up',
    x: CX + 224,
    y: CY + 104,
    sortY: CY + 116,
    collider: { x: CX + 182, y: CY + 108, w: 84, h: 11 },
    seatHitbox: { x: CX + 178, y: CY + 78, w: 92, h: 42 },
    seats: [
      { x: CX + 204, y: CY + 82, facing: 'up' },
      { x: CX + 244, y: CY + 82, facing: 'up' },
    ],
  },

  // 8 Ornate Wrought-Iron Streetlamps (4 flanking the mosaic plaza, 4 at courtyard corners)
  ...[
    [CX - 168, CY - 140],
    [CX + 168, CY - 140],
    [CX - 168, CY + 140],
    [CX + 168, CY + 140],
    [TC.x + 28, TC.y + 28],
    [TC.x + TC.w - 28, TC.y + 28],
    [TC.x + 28, TC.y + TC.h - 28],
    [TC.x + TC.w - 28, TC.y + TC.h - 28],
  ].map(([lx, ly], idx) => ({
    id: `lamp_${idx}`,
    kind: 'lamp',
    x: lx,
    y: ly,
    sortY: ly + 8,
    collider: { x: lx - 8, y: ly - 4, w: 16, h: 14 },
  })),

  // 4 Carved Stone Flower Planters
  ...[
    [CX - 306, CY - 58],
    [CX - 306, CY + 58],
    [CX + 306, CY - 58],
    [CX + 306, CY + 58],
  ].map(([fx, fy], idx) => ({
    id: `planter_${idx}`,
    kind: 'planter',
    x: fx,
    y: fy,
    sortY: fy + 14,
    collider: { x: fx - 22, y: fy - 12, w: 44, h: 26 },
  })),

  // 4 Trimmed Courtyard Hedges
  ...[
    [TC.x + 92, TC.y + 18],
    [TC.x + TC.w - 92, TC.y + 18],
    [TC.x + 92, TC.y + TC.h - 18],
    [TC.x + TC.w - 92, TC.y + TC.h - 18],
  ].map(([hx, hy], idx) => ({
    id: `hedge_${idx}`,
    kind: 'hedge',
    x: hx,
    y: hy,
    sortY: hy + 10,
    collider: { x: hx - 30, y: hy - 10, w: 60, h: 20 },
  })),

  // 2 Merchant Barrel & Supply Crate Clusters (near East Courtyard edge)
  {
    id: 'crates_ne',
    kind: 'crates',
    x: TC.x + TC.w - 44,
    y: CY - 148,
    sortY: CY - 134,
    collider: { x: TC.x + TC.w - 66, y: CY - 162, w: 44, h: 28 },
  },
  {
    id: 'crates_se',
    kind: 'crates',
    x: TC.x + TC.w - 44,
    y: CY + 148,
    sortY: CY + 162,
    collider: { x: TC.x + TC.w - 66, y: CY + 134, w: 44, h: 28 },
  },

  // Town Notice Board (West entrance of courtyard)
  {
    id: 'notice_board',
    kind: 'notice_board',
    x: TC.x + 48,
    y: CY - 146,
    sortY: CY - 132,
    collider: { x: TC.x + 26, y: CY - 154, w: 44, h: 20 },
  },
];

/**
 * Returns solid collision boxes for EVERY Safe Town prop + the Grand Fountain basin.
 */
export function getSafeTownColliders() {
  return [
    FOUNTAIN_BASIN_COLLIDER,
    ...SAFE_TOWN_PROPS.map((p) => p.collider),
  ];
}

/**
 * Returns all large Safe Town benches with their walk-in seat hitboxes and seat positions.
 */
export function getSafeTownBenches() {
  return SAFE_TOWN_PROPS.filter((p) => p.kind === 'bench');
}

export function getSafeTownYProps(minX, minY, maxX, maxY) {
  const out = [];
  for (const p of SAFE_TOWN_PROPS) {
    if (p.x + 80 < minX || p.x - 80 > maxX || p.y + 80 < minY || p.y - 80 > maxY) continue;
    out.push({ kind: 'town_prop', sortY: p.sortY, data: p });
  }
  return out;
}

export function drawSafeTownGround(c, minX, minY, maxX, maxY, state, timeSec) {
  const sz = SAFE_ZONE;
  if (sz.x + sz.w < minX - 40 || sz.x > maxX + 40 || sz.y + sz.h < minY - 40 || sz.y > maxY + 40) return;

  // 1. Safe Town Perimeter Stone Wall & Grass Lawn Base
  px(c, sz.x - 6, sz.y - 6, sz.w + 12, sz.h + 12, '#1e293b');
  px(c, sz.x, sz.y, sz.w, sz.h, '#2e5939');

  // Subtle textured town lawn tufts
  const vx0 = Math.max(sz.x + 12, Math.floor(minX / 64) * 64);
  const vy0 = Math.max(sz.y + 12, Math.floor(minY / 64) * 64);
  const vx1 = Math.min(sz.x + sz.w - 12, Math.ceil(maxX / 64) * 64);
  const vy1 = Math.min(sz.y + sz.h - 12, Math.ceil(maxY / 64) * 64);
  for (let ty = vy0; ty < vy1; ty += 64) {
    for (let tx = vx0; tx < vx1; tx += 64) {
      const h = hash2D(tx * 0.13, ty * 0.19);
      if (h > 0.35) {
        px(c, tx + 8, ty + 10, 26, 16, h > 0.7 ? '#366843' : '#295033');
      }
    }
  }

  // 2. Broad Stone Roads linking Town Gates -> Courtyard -> Duel Box -> Shops
  // Horizontal Main Avenue through courtyard center
  px(c, sz.x, CY - 42, sz.w, 84, '#334155');
  px(c, sz.x, CY - 36, sz.w, 72, '#64748b');
  // Vertical North-South Avenue through courtyard center
  px(c, CX - 42, sz.y, 84, sz.h, '#334155');
  px(c, CX - 36, sz.y, 72, sz.h, '#64748b');

  // 3. Central Paved Town Courtyard Slab
  px(c, TC.x - 6, TC.y - 6, TC.w + 12, TC.h + 12, '#334155');
  px(c, TC.x, TC.y, TC.w, TC.h, '#7c8694');
  // Individual chiseled cobblestone courtyard tiles
  const cx0 = Math.max(TC.x, Math.floor(minX / 36) * 36);
  const cy0 = Math.max(TC.y, Math.floor(minY / 36) * 36);
  const cx1 = Math.min(TC.x + TC.w, Math.ceil(maxX / 36) * 36);
  const cy1 = Math.min(TC.y + TC.h, Math.ceil(maxY / 36) * 36);
  for (let py = cy0; py < cy1; py += 36) {
    for (let pxPos = cx0; pxPos < cx1; pxPos += 36) {
      const h = hash2D(pxPos * 0.21, py * 0.17);
      const tileCol = h > 0.66 ? '#94a3b8' : h > 0.33 ? '#8693a3' : '#788494';
      px(c, pxPos + 2, py + 2, 32, 32, tileCol);
      px(c, pxPos + 2, py + 2, 32, 2, 'rgba(255,255,255,0.16)');
      px(c, pxPos + 2, py + 32, 32, 2, 'rgba(15,23,42,0.22)');
    }
  }

  // 4. Intricate Concentric Stone Mosaic Tile Plaza beneath the Grand Fountain
  drawFountainMosaicPlaza(c, minX, minY, maxX, maxY);

  // Subtle golden wishing-circle shimmer rim when standing inside the mosaic circle
  if (state.inFountainCircle) {
    c.save();
    c.strokeStyle = `rgba(250, 204, 21, ${(0.35 + Math.sin(timeSec * 4) * 0.15).toFixed(3)})`;
    c.lineWidth = 2.5;
    c.setLineDash([8, 6]);
    c.beginPath();
    c.arc(CX, CY, FOUNTAIN_MOSAIC_RADIUS + 4, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }

  // 5. Duel Arena Courtyard Floor
  const ar = ARENA_ZONE;
  if (ar.x + ar.w >= minX && ar.x <= maxX && ar.y + ar.h >= minY && ar.y <= maxY) {
    px(c, ar.x - 6, ar.y - 6, ar.w + 12, ar.h + 12, '#0f172a');
    px(c, ar.x, ar.y, ar.w, ar.h, '#451a03');
    px(c, ar.x + 12, ar.y + 12, ar.w - 24, ar.h - 24, '#78350f');
    px(c, ar.x + 18, ar.y + 18, ar.w - 36, ar.h - 36, '#b45309');
    px(c, ar.x + 24, ar.y + 24, ar.w - 48, ar.h - 48, '#d97706');
    c.save();
    c.strokeStyle = 'rgba(254, 240, 138, 0.35)';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(ar.x + ar.w / 2, ar.y + ar.h / 2, 110, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.moveTo(ar.x + ar.w / 2, ar.y + 24);
    c.lineTo(ar.x + ar.w / 2, ar.y + ar.h - 24);
    c.stroke();
    c.restore();
  }

  // 6. Duel Queue Box
  const db = DUEL_BOX;
  if (db.x + db.w >= minX && db.x <= maxX && db.y + db.h >= minY && db.y <= maxY) {
    px(c, db.x - 3, db.y - 3, db.w + 6, db.h + 6, '#0f172a');
    px(c, db.x, db.y, db.w, db.h, state.inDuelBox ? '#14532d' : '#1e293b');
    c.strokeStyle = state.arenaBusy ? '#38bdf8' : '#facc15';
    c.lineWidth = 2;
    c.strokeRect(db.x + 2, db.y + 2, db.w - 4, db.h - 4);
  }

  // 7. AFK Reward Box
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

  // 8. Safe Zone Border Trim Pillars
  c.save();
  c.strokeStyle = 'rgba(74, 222, 128, 0.35)';
  c.lineWidth = 3;
  c.strokeRect(sz.x + 2, sz.y + 2, sz.w - 4, sz.h - 4);
  c.restore();
}

export function drawSafeTownFountain(c, timeSec, state = null) {
  drawGrandWaterFountain(c, timeSec, state?.fountain);
  if (state?.tossedCoins?.length) {
    drawTossedCoinsArc(c, state.tossedCoins, timeSec * 1000);
  }
}

export function drawSafeTownProp(c, prop, timeSec, nearBenchId = '') {
  const x = Math.round(prop.x);
  const y = Math.round(prop.y);

  if (prop.kind === 'bench') {
    // Large Ornate Park Bench (86px wide x 34px tall)
    const isNear = nearBenchId === prop.id;
    const facingDown = prop.facing === 'down';

    // Cast drop shadow
    px(c, x - 44, y + 11, 88, 10, 'rgba(0, 0, 0, 0.32)');
    if (isNear) {
      c.save();
      c.strokeStyle = 'rgba(250, 204, 21, 0.65)';
      c.lineWidth = 1.5;
      c.setLineDash([4, 3]);
      c.strokeRect(prop.seatHitbox.x, prop.seatHitbox.y, prop.seatHitbox.w, prop.seatHitbox.h);
      c.restore();
    }

    // Carved stone pedestal legs (left, center brace, right)
    for (const lx of [x - 40, x - 4, x + 32]) {
      px(c, lx, y + 4, 8, 12, '#334155');
      px(c, lx + 1, y + 4, 6, 10, '#64748b');
      px(c, lx + 1, y + 4, 6, 2, '#94a3b8');
    }

    // Wide Warm Oak Timber Seat Planks (3 planks)
    const seatTop = facingDown ? y - 4 : y - 10;
    px(c, x - 43, seatTop - 1, 86, 17, '#29170a');
    px(c, x - 41, seatTop, 82, 4, '#92400e');
    px(c, x - 41, seatTop, 82, 1, '#d97706');
    px(c, x - 41, seatTop + 5, 82, 4, '#78350f');
    px(c, x - 41, seatTop + 5, 82, 1, '#b45309');
    px(c, x - 41, seatTop + 10, 82, 4, '#6b2f0c');
    // Wrought-iron slat bolts
    for (const bx of [x - 36, x, x + 36]) {
      px(c, bx - 1, seatTop + 1, 2, 2, '#1e293b');
      px(c, bx - 1, seatTop + 11, 2, 2, '#1e293b');
    }

    // Tall Ornate Backrest (top edge if facing south, bottom edge if facing north)
    const backY = facingDown ? y - 18 : y + 5;
    px(c, x - 43, backY, 86, 13, '#1c1008');
    px(c, x - 41, backY + 1, 82, 4, '#b45309');
    px(c, x - 41, backY + 1, 82, 1, '#f59e0b');
    px(c, x - 41, backY + 7, 82, 4, '#92400e');
    // Iron vertical scrollwork struts
    for (const sx of [x - 34, x - 12, x + 12, x + 34]) {
      px(c, sx - 1, backY, 3, 13, '#334155');
      px(c, sx, backY + 1, 1, 11, '#94a3b8');
    }

    // Curved Wrought-Iron Armrests on both ends
    px(c, x - 44, seatTop - 4, 5, 18, '#1e293b');
    px(c, x - 43, seatTop - 3, 3, 14, '#64748b');
    px(c, x + 39, seatTop - 4, 5, 18, '#1e293b');
    px(c, x + 40, seatTop - 3, 3, 14, '#64748b');
  } else if (prop.kind === 'lamp') {
    // Ornate Wrought-Iron Streetlamp with Non-Circular Directional Lantern Light!
    px(c, x - 10, y + 6, 20, 7, 'rgba(0, 0, 0, 0.35)');
    // Octagonal stone & iron plinth
    px(c, x - 7, y - 2, 14, 11, '#1e293b');
    px(c, x - 5, y - 1, 10, 8, '#475569');
    px(c, x - 5, y - 1, 10, 2, '#94a3b8');
    // Tall fluted iron pole
    px(c, x - 3, y - 40, 6, 40, '#0f172a');
    px(c, x - 2, y - 39, 3, 38, '#334155');
    px(c, x - 1, y - 38, 1, 36, '#64748b');
    // Decorative cross-bracket & lantern hood
    px(c, x - 8, y - 44, 16, 4, '#0f172a');
    px(c, x - 6, y - 47, 12, 4, '#334155');
    px(c, x - 2, y - 50, 4, 4, '#64748b');
    // Glass lantern cage & glowing amber flame
    px(c, x - 6, y - 41, 12, 11, '#0f172a');
    px(c, x - 4, y - 40, 8, 9, '#f59e0b');
    px(c, x - 2, y - 38, 4, 5, Math.sin(timeSec * 8 + x) > 0 ? '#ffffff' : '#fef08a');

    // Realistic non-circular downward lantern light cone & stone glints
    drawLanternLight(c, x, y - 36, y + 4, '#f59e0b', {
      intensity: 0.44,
      spread: 64,
      timeSec,
    });
  } else if (prop.kind === 'planter') {
    // Carved Stone Flower Planter Box
    px(c, x - 24, y + 9, 48, 8, 'rgba(0, 0, 0, 0.34)');
    px(c, x - 22, y - 10, 44, 24, '#1e293b');
    px(c, x - 20, y - 8, 40, 20, '#64748b');
    px(c, x - 20, y - 8, 40, 3, '#cbd5e1');
    px(c, x - 17, y - 4, 34, 12, '#3b2416');
    // Lush greenery & swaying colorful blossoms
    const sw = Math.round(Math.sin(timeSec * 2.5 + x) * 1);
    px(c, x - 15, y - 10, 30, 12, '#15803d');
    px(c, x - 12, y - 13, 24, 9, '#22c55e');
    px(c, x - 10 + sw, y - 12, 4, 4, '#f43f5e');
    px(c, x - 1 + sw, y - 15, 5, 4, '#facc15');
    px(c, x + 8 + sw, y - 11, 4, 4, '#c084fc');
    px(c, x - 4 + sw, y - 7, 4, 3, '#38bdf8');
  } else if (prop.kind === 'hedge') {
    // Trimmed Courtyard Hedge
    px(c, x - 32, y + 7, 64, 7, 'rgba(0, 0, 0, 0.32)');
    px(c, x - 30, y - 12, 60, 22, '#052e16');
    px(c, x - 28, y - 10, 56, 18, '#14532d');
    px(c, x - 26, y - 10, 52, 8, '#166534');
    px(c, x - 22, y - 9, 44, 4, '#22c55e');
    // Small white hedge blossoms
    px(c, x - 16, y - 6, 3, 3, '#fef9c3');
    px(c, x + 2, y - 8, 3, 3, '#f472b6');
    px(c, x + 18, y - 5, 3, 3, '#fef9c3');
  } else if (prop.kind === 'crates') {
    // Merchant Timber Crates & Banded Oak Barrel
    px(c, x - 24, y + 10, 48, 8, 'rgba(0, 0, 0, 0.35)');
    // Back wooden crate
    px(c, x - 22, y - 14, 24, 24, '#29170a');
    px(c, x - 20, y - 12, 20, 20, '#92400e');
    px(c, x - 20, y - 12, 20, 3, '#d97706');
    px(c, x - 19, y - 3, 18, 2, '#451a03');
    // Banded oak barrel beside crate
    px(c, x + 3, y - 10, 18, 22, '#1c1008');
    px(c, x + 5, y - 8, 14, 18, '#78350f');
    px(c, x + 5, y - 4, 14, 2, '#64748b');
    px(c, x + 5, y + 4, 14, 2, '#64748b');
    px(c, x + 7, y - 7, 10, 3, '#b45309');
  } else if (prop.kind === 'notice_board') {
    // Wooden Town Notice Board with Pinned Parchment Flyers
    px(c, x - 24, y + 8, 48, 7, 'rgba(0, 0, 0, 0.35)');
    // Twin timber posts
    px(c, x - 20, y - 24, 5, 34, '#451a03');
    px(c, x + 15, y - 24, 5, 34, '#451a03');
    // Roof eaves & cork board
    px(c, x - 24, y - 32, 48, 6, '#5c2d0e');
    px(c, x - 22, y - 31, 44, 2, '#92400e');
    px(c, x - 20, y - 26, 40, 22, '#3b2416');
    px(c, x - 18, y - 24, 36, 18, '#784e27');
    // Pinned parchment quest notices
    px(c, x - 14, y - 21, 9, 11, '#fef3c7');
    px(c, x - 11, y - 22, 3, 2, '#ef4444');
    px(c, x - 2, y - 20, 10, 12, '#fde68a');
    px(c, x + 2, y - 21, 3, 2, '#38bdf8');
    px(c, x + 10, y - 19, 7, 9, '#f1f5f9');
  }
}
