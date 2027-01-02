import {
  AFK_ZONE,
  ARENA_CIRCLE,
  ARENA_SPECTATOR_SEATS,
  ARENA_ZONE,
  DUEL_BOX,
  PLAZA_FOUNTAIN,
  SAFE_ZONE,
} from '../gameData.js';
import { drawDuelBox, hash2D, px } from '../renderWorldObjects.js';
import {
  FOUNTAIN_BASIN_COLLIDER,
  FOUNTAIN_MOSAIC_RADIUS,
  drawFountainMosaicPlaza,
  drawGrandWaterFountain,
  drawTossedCoinsArc,
} from './fountainArt.js';
import { drawLanternLight, drawScatteredLight } from './lighting.js';
import { drawModularSafeTownTerrain } from './tiles/terrainTiles.js';
import { drawMedievalHouse25D } from './sprites/houseSprites.js';
import { drawDetailedFlowerBed, drawDetailedVegPatch, drawDetailedFenceH, drawDetailedFlagstone } from './sprites/gardenSprites.js';
const USE_MODULAR_TERRAIN = true;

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
  // Top 2 Large Park Benches ? Facing DOWN (walk-in seat, player renders in front)
  {
    id: 'bench_nw',
    kind: 'bench',
    facing: 'down',
    x: CX - 208,
    y: CY - 92,
    sortY: CY - 96,
    collider: { x: CX - 250, y: CY - 112, w: 84, h: 9 },
    seatHitbox: { x: CX - 244, y: CY - 104, w: 72, h: 24 },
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
    sortY: CY - 96,
    collider: { x: CX + 166, y: CY - 112, w: 84, h: 9 },
    seatHitbox: { x: CX + 172, y: CY - 104, w: 72, h: 24 },
    seats: [
      { x: CX + 188, y: CY - 92, facing: 'down' },
      { x: CX + 228, y: CY - 92, facing: 'down' },
    ],
    exitPos: { x: CX + 208, y: CY - 56 },
  },

  // Bottom 2 Large Park Benches ? Facing UP (walk-in seat, backrest renders in front)
  {
    id: 'bench_sw',
    kind: 'bench',
    facing: 'up',
    x: CX - 208,
    y: CY + 92,
    sortY: CY + 112,
    collider: { x: CX - 250, y: CY + 106, w: 84, h: 9 },
    seatHitbox: { x: CX - 244, y: CY + 78, w: 72, h: 24 },
    seats: [
      { x: CX - 228, y: CY + 92, facing: 'up' },
      { x: CX - 188, y: CY + 92, facing: 'up' },
    ],
    exitPos: { x: CX - 208, y: CY + 60 },
  },
  {
    id: 'bench_se',
    kind: 'bench',
    facing: 'up',
    x: CX + 208,
    y: CY + 92,
    sortY: CY + 112,
    collider: { x: CX + 166, y: CY + 106, w: 84, h: 9 },
    seatHitbox: { x: CX + 172, y: CY + 78, w: 72, h: 24 },
    seats: [
      { x: CX + 188, y: CY + 92, facing: 'up' },
      { x: CX + 228, y: CY + 92, facing: 'up' },
    ],
    exitPos: { x: CX + 208, y: CY + 60 },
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

// --- MEDIEVAL SETTLEMENT PROPS ---
(() => {
  const sz = SAFE_ZONE;
  const rx = Math.round(sz.x + sz.w / 2); // 7000
  const acx = ARENA_CIRCLE.cx;            // 6390
  const acy = ARENA_CIRCLE.cy;            // 4980
  const WALKABLE_KINDS = new Set(['wildflower_patch', 'flower_pot', 'watering_can']);
  const getTightCollider = (kind, x, y, w, h) => {
    if (WALKABLE_KINDS.has(kind)) return null;
    switch (kind) {
      case 'medieval_house':
        return { x: x + 6, y: y + 36, w: w - 12, h: h - 38 };
      case 'ticket_booth':
        return { x: x + 3, y: y + 18, w: w - 6, h: h - 20 };
      case 'oak_tree':
      case 'fantasy_tree':
        return { x: x + 12, y: y + 28, w: 12, h: 14 };
      case 'young_tree':
        return { x: x + 9, y: y + 22, w: 8, h: 12 };
      case 'tournament_banner':
        return { x: x + 4, y: y + 26, w: 6, h: 8 };
      case 'iron_lamp':
        return { x: x + 3, y: y + 24, w: 6, h: 8 };
      case 'small_corner_lantern':
        return { x: x + 2, y: y + 15, w: 8, h: 8 };
      case 'tall_stone_pillar':
        return { x: x + 2, y: y + 24, w: 14, h: 12 };
      case 'stone_pillar':
      case 'small_stone_pillar':
        return { x: x + 2, y: y + Math.round(h * 0.58), w: w - 4, h: Math.round(h * 0.38) };
      case 'warrior_statue':
        return { x: x + 3, y: y + 26, w: w - 6, h: 14 };
      case 'stone_brazier':
      case 'stone_monument':
      case 'arena_crest_plinth':
      case 'stone_planter':
      case 'stone_birdbath':
        return { x: x + 2, y: y + Math.round(h * 0.5), w: w - 4, h: Math.round(h * 0.45) };
      case 'wood_stool_bench':
        return { x: x + 1, y: y + 5, w: w - 2, h: 9 };
      case 'garden_bush':
      case 'mossy_rock_cluster':
        return { x: x + 2, y: y + 4, w: w - 4, h: h - 5 };
      case 'tourney_board':
        return { x: x + 3, y: y + 20, w: w - 6, h: 10 };
      case 'outdoor_furnace':
        return { x: x + 2, y: y + 12, w: w - 4, h: h - 14 };
      default:
        return { x: x + 2, y: y + Math.round(h * 0.45), w: Math.max(4, w - 4), h: Math.max(4, Math.round(h * 0.5)) };
    }
  };
  const addProp = (id, kind, x, y, w, h, extra = {}) => {
    const { noCollider, collider, ...rest } = extra;
    const finalCollider = WALKABLE_KINDS.has(kind)
      ? null
      : (collider || getTightCollider(kind, x, y, w, h));
    SAFE_TOWN_PROPS.push({
      id, kind, x, y, w, h,
      sortY: rest.sortY ?? (y + h),
      collider: finalCollider,
      ...rest,
    });
  };

  // --- PART B: FOUR RESIDENTIAL PROPERTIES (exact preserved positions) ---
  // Northern-left House 1 (6712, 4596)
  addProp('house_nw_1', 'medieval_house', 6712, 4596, 112, 72, { roof: '#7c2d12', trim: '#b45309' });
  addProp('nw1_barrel', 'single_barrel', 6826, 4646, 12, 16, { noCollider: true });
  addProp('nw1_firewood', 'firewood_stack', 6690, 4648, 20, 14, { noCollider: true });
  addProp('nw1_tree', 'young_tree', 6674, 4666, 26, 36, { collider: { x: 6682, y: 4688, w: 10, h: 12 } });

  // Northern-left House 2 (6848, 4596)
  addProp('house_nw_2', 'medieval_house', 6848, 4596, 112, 72, { roof: '#475569', trim: '#94a3b8' });
  addProp('nw2_bench', 'wood_stool_bench', 6864, 4676, 36, 16, { noCollider: true });
  addProp('nw2_crates', 'crate_stack', 6944, 4650, 20, 18, { noCollider: true });

  // Southern-left House 1 (6712, 5320)
  addProp('house_sw_1', 'medieval_house', 6712, 5320, 112, 72, { roof: '#475569', trim: '#94a3b8' });
  addProp('sw1_pot_l', 'flower_pot', 6746, 5312, 10, 12, { noCollider: true, flower: '#fb7185' });
  addProp('sw1_pot_r', 'flower_pot', 6780, 5312, 10, 12, { noCollider: true, flower: '#facc15' });
  addProp('sw1_cart', 'wheelbarrow', 6686, 5354, 24, 16, { noCollider: true });
  addProp('sw1_firewood', 'firewood_stack', 6826, 5370, 20, 14, { noCollider: true });

  // Southern-left House 2 (6848, 5320)
  addProp('house_sw_2', 'medieval_house', 6848, 5320, 112, 72, { roof: '#7c2d12', trim: '#b45309' });
  addProp('sw2_water_barrel', 'water_barrel', 6948, 5366, 14, 16, { noCollider: true });

  // Section 1 isolated residential accents (noCollider: true ? preserves all collision boundaries)
  addProp('nw1_birdbath', 'stone_birdbath', 6732, 4698, 12, 16, { noCollider: true });
  addProp('nw2_watering_can', 'watering_can', 6900, 4696, 10, 10, { noCollider: true });
  addProp('sw1_bush_l', 'garden_bush', 6706, 5304, 14, 12, { noCollider: true, berry: '#fb7185' });
  addProp('sw1_bush_r', 'garden_bush', 6808, 5304, 14, 12, { noCollider: true, berry: '#facc15' });
  addProp('sw2_table', 'garden_table', 6902, 5306, 20, 14, { noCollider: true });
  // --- PART C: COLOSSEUM EXTERIOR (Northern Entrance & Outer Surroundings) ---
  // Northern Entrance (cx=6390, y~4660): 2 tall pillars, red & blue banners, 2 stone braziers
  addProp('col_n_pillar_w', 'tall_stone_pillar', acx - 48, 4620, 18, 38);
  addProp('col_n_pillar_e', 'tall_stone_pillar', acx + 30, 4620, 18, 38);
  addProp('col_n_banner_red', 'tournament_banner', acx - 72, 4624, 14, 34, { color: '#b91c1c', trim: '#ca8a04' });
  addProp('col_n_banner_blue', 'tournament_banner', acx + 58, 4624, 14, 34, { color: '#1d4ed8', trim: '#ca8a04' });
  addProp('col_n_brazier_w', 'stone_brazier', acx - 30, 4642, 16, 20);
  addProp('col_n_brazier_e', 'stone_brazier', acx + 14, 4642, 16, 20);
  // Outer Colosseum surroundings (spaced cleanly away from circular wall)
  addProp('col_monument_nw', 'stone_monument', 6096, 4688, 22, 34);
  addProp('col_monument_sw', 'stone_monument', 6096, 5248, 22, 34);
  addProp('col_bench_w', 'wood_stool_bench', 6044, 4968, 36, 16, { noCollider: true });
  addProp('col_bench_s', 'wood_stool_bench', acx - 18, 5334, 36, 16, { noCollider: true });

  // Section 2 isolated Colosseum exterior decorations (noCollider: true)
  addProp('col_ticket_booth', 'ticket_booth', acx - 118, 4614, 56, 38, { noCollider: true });
  addProp('col_crest_w', 'arena_crest_plinth', acx - 60, 4660, 14, 20, { noCollider: true, color: '#b91c1c' });
  addProp('col_crest_e', 'arena_crest_plinth', acx + 46, 4660, 14, 20, { noCollider: true, color: '#1d4ed8' });
  addProp('col_wait_bench_ne', 'wood_stool_bench', acx + 92, 4636, 36, 16, { noCollider: true });
  addProp('col_wait_planter_ne', 'stone_planter', acx + 134, 4636, 16, 16, { noCollider: true, flower: '#facc15' });
  addProp('col_wait_bench_se', 'wood_stool_bench', acx + 92, 5306, 36, 16, { noCollider: true });
  addProp('col_wait_planter_se', 'stone_planter', acx + 134, 5306, 16, 16, { noCollider: true, flower: '#38bdf8' });
  addProp('col_small_pillar_w', 'small_stone_pillar', acx - 138, 4628, 14, 24, { noCollider: true });
  addProp('col_small_pillar_e', 'small_stone_pillar', acx + 74, 4628, 14, 24, { noCollider: true });
  addProp('col_s_banner_red', 'tournament_banner', acx - 46, 5318, 14, 34, { noCollider: true, color: '#b91c1c', trim: '#ca8a04' });
  addProp('col_s_banner_blue', 'tournament_banner', acx + 32, 5318, 14, 34, { noCollider: true, color: '#1d4ed8', trim: '#ca8a04' });
  // --- PART D: DUEL BOX TOURNAMENT AREA (clean ? platform & Duel Box only) ---
  // --- PART E: CENTRAL NORTH-SOUTH ROAD (non-uniform lamps & monuments) ---
  addProp('road_lamp_nw', 'iron_lamp', rx - 40, 4648, 12, 32, { collider: { x: rx - 38, y: 4670, w: 8, h: 10 } });
  addProp('road_lamp_ne', 'iron_lamp', rx + 28, 4792, 12, 32, { collider: { x: rx + 30, y: 4814, w: 8, h: 10 } });
  addProp('road_lamp_sw', 'iron_lamp', rx - 40, 5178, 12, 32, { collider: { x: rx - 38, y: 5200, w: 8, h: 10 } });
  addProp('road_lamp_se', 'iron_lamp', rx + 28, 5336, 12, 32, { collider: { x: rx + 30, y: 5358, w: 8, h: 10 } });
  addProp('road_monument_n', 'stone_monument', rx + 34, 4684, 20, 30);
  addProp('road_monument_s', 'stone_monument', rx - 54, 5268, 20, 30);

  // --- PART F: CENTRAL SAFE TOWN PLAZA (4 Shops & Wishing Fountain) ---
  // Weapon Shop (7300, 4784): 2 weapon display racks, crates, weapon sign
  addProp('wpn_rack_l', 'weapon_rack', 7262, 4802, 32, 24, { noCollider: true });
  addProp('wpn_rack_r', 'weapon_rack', 7400, 4802, 32, 24, { noCollider: true });
  addProp('wpn_crates', 'crate_stack', 7268, 4832, 20, 18, { noCollider: true });
  addProp('wpn_sign', 'weapon_sign', 7404, 4832, 14, 22, { noCollider: true });
  // Armoury (7640, 4784): 2 armour stands, shield display, storage crates
  addProp('arm_stand_l', 'armour_stand', 7614, 4804, 18, 28, { noCollider: true });
  addProp('arm_stand_r', 'armour_stand', 7742, 4804, 18, 28, { noCollider: true });
  addProp('arm_shield', 'shield_display', 7614, 4836, 16, 18, { noCollider: true });
  addProp('arm_crates', 'crate_stack', 7742, 4834, 20, 18, { noCollider: true });
  // Potion Shop (7300, 5172): colourful potion bottles, wooden barrels, flower pot
  addProp('pot_bottles', 'potion_display', 7270, 5192, 24, 20, { noCollider: true });
  addProp('pot_barrels', 'barrel_cluster', 7400, 5194, 20, 18, { noCollider: true });
  addProp('pot_flower', 'flower_pot', 7282, 5224, 10, 12, { noCollider: true, flower: '#a855f7' });
  // Blacksmith (7640, 5172): anvil, outdoor furnace w/ gentle orange glow, ingot table, crates
  addProp('bs_anvil', 'blacksmith_anvil', 7612, 5204, 20, 16, { noCollider: true });
  addProp('bs_furnace', 'outdoor_furnace', 7606, 5172, 26, 28, { noCollider: true });
  addProp('bs_ingots', 'ingot_table', 7744, 5196, 24, 18, { noCollider: true });
  addProp('bs_crates', 'crate_stack', 7746, 5222, 20, 18, { noCollider: true });

  // --- PART G: THREE DISTINCT TREE VARIETIES (exact preserved positions) ---
  const treeSpots = [
    [6664, 4606, 'oak_tree'],     [6914, 4694, 'fantasy_tree'], [6664, 4768, 'young_tree'],
    [6664, 5332, 'oak_tree'],     [6914, 5248, 'young_tree'],   [6664, 5192, 'fantasy_tree'],
    [7148, 4588, 'oak_tree'],     [7348, 4576, 'fantasy_tree'], [7686, 4584, 'young_tree'],
    [7156, 5352, 'young_tree'],   [7412, 5362, 'oak_tree'],     [7764, 5348, 'fantasy_tree'],
  ];
  treeSpots.forEach(([tx, ty, kind], idx) => {
    addProp(`town_tree_${idx}`, kind, tx, ty, 36, 44, { collider: { x: tx + 10, y: ty + 26, w: 16, h: 16 } });
  });

  // Section 3 isolated grass-area groupings (noCollider: true ? preserves open walking space)
  addProp('lawn_ne_bench', 'wood_stool_bench', 7222, 4618, 36, 16, { noCollider: true });
  addProp('lawn_ne_bush', 'garden_bush', 7264, 4616, 14, 12, { noCollider: true, berry: '#facc15' });
  addProp('lawn_ne_rocks', 'mossy_rock_cluster', 7488, 4612, 22, 14, { noCollider: true });
  addProp('lawn_ne_flowers', 'wildflower_patch', 7516, 4620, 20, 14, { noCollider: true, c1: '#f8fafc', c2: '#38bdf8' });
  addProp('lawn_ne_tree', 'young_tree', 7544, 4592, 26, 36, { noCollider: true });
  addProp('lawn_se_bench', 'wood_stool_bench', 7236, 5368, 36, 16, { noCollider: true });
  addProp('lawn_se_flowers', 'wildflower_patch', 7280, 5372, 20, 14, { noCollider: true, c1: '#fb7185', c2: '#facc15' });
  addProp('lawn_se_rocks', 'mossy_rock_cluster', 7546, 5366, 22, 14, { noCollider: true });
  addProp('lawn_se_bush', 'garden_bush', 7574, 5364, 14, 12, { noCollider: true, berry: '#fb7185' });
  addProp('lawn_se_tree', 'young_tree', 7602, 5346, 26, 36, { noCollider: true });
  addProp('lawn_nw_tree', 'young_tree', 6048, 4588, 26, 36, { noCollider: true });
  addProp('lawn_nw_rocks', 'mossy_rock_cluster', 6084, 4618, 22, 14, { noCollider: true });
  addProp('lawn_nw_flowers', 'wildflower_patch', 6054, 4634, 20, 14, { noCollider: true, c1: '#c084fc', c2: '#facc15' });
  addProp('lawn_sw_tree', 'young_tree', 6048, 5344, 26, 36, { noCollider: true });
  addProp('lawn_sw_bush', 'garden_bush', 6084, 5368, 14, 12, { noCollider: true, berry: '#38bdf8' });
  addProp('lawn_sw_flowers', 'wildflower_patch', 6056, 5386, 20, 14, { noCollider: true, c1: '#f8fafc', c2: '#facc15' });
  addProp('lawn_e_rocks', 'mossy_rock_cluster', 7934, 4886, 22, 14, { noCollider: true });
  addProp('lawn_e_flowers', 'wildflower_patch', 7938, 5138, 20, 14, { noCollider: true, c1: '#facc15', c2: '#fb7185' });

  // Section 4 isolated central intersection corner lanterns (noCollider: true)
  const interY = Math.round(sz.y + sz.h / 2);
  addProp('inter_lantern_nw', 'small_corner_lantern', rx - 38, interY - 38, 12, 24, { noCollider: true });
  addProp('inter_lantern_ne', 'small_corner_lantern', rx + 26, interY - 38, 12, 24, { noCollider: true });
  addProp('inter_lantern_sw', 'small_corner_lantern', rx - 38, interY + 18, 12, 24, { noCollider: true });
  addProp('inter_lantern_se', 'small_corner_lantern', rx + 26, interY + 18, 12, 24, { noCollider: true });
})();
const GARDEN_FENCE_COLLIDERS = [
  { x: 6704, y: 4695, w: 50, h: 8 },  // NW House 1 fence
  { x: 6704, y: 5293, w: 46, h: 8 },  // SW House 1 left fence
  { x: 6786, y: 5293, w: 42, h: 8 },  // SW House 1 right fence
  { x: 6846, y: 5293, w: 112, h: 8 }, // SW House 2 fence
];

export function getSafeTownColliders() {
  const out = [FOUNTAIN_BASIN_COLLIDER, ...GARDEN_FENCE_COLLIDERS];
  for (const p of SAFE_TOWN_PROPS) {
    const col = p.collider;
    if (col && col.w > 0 && col.h > 0) out.push(col);
  }
  return out;
}

export function getSafeTownBenches() {
  return SAFE_TOWN_PROPS.filter((p) => p.kind === 'bench');
}

// --- WANDERING SAFE TOWN NPCS ---
const SAFE_TOWN_NPCS = [
  { id: 'npc_leo', name: 'Leo', shirt: '#2563eb', trim: '#93c5fd', pants: '#1e293b', hair: '#451a03', skin: '#f1c27d', hat: null, speed: 34, waypoints: [[CX - 210, CY - 105], [CX + 210, CY - 105], [CX + 210, CY - 55], [CX - 210, CY - 55]] },
  { id: 'npc_maya', name: 'Maya', shirt: '#be185d', trim: '#f9a8d4', pants: '#334155', hair: '#1c1917', skin: '#e0ac69', hat: 'band', speed: 36, waypoints: [[CX - 210, CY + 95], [CX + 210, CY + 95], [CX + 180, CY + 145], [CX - 180, CY + 145]] },
  { id: 'npc_sam', name: 'Sam', shirt: '#15803d', trim: '#86efac', pants: '#3f3f46', hair: '#78350f', skin: '#f1c27d', hat: 'cap', speed: 30, waypoints: [[CX - 92, CY - 74], [CX + 92, CY - 74], [CX + 92, CY + 74], [CX - 92, CY + 74]] },
  { id: 'npc_nora', name: 'Nora', shirt: '#7c3aed', trim: '#ddd6fe', pants: '#1e293b', hair: '#92400e', skin: '#ffdbac', hat: null, speed: 32, waypoints: [[6766, 4694], [6904, 4694], [7120, 4694], [6904, 4694]] },
  { id: 'npc_finn', name: 'Finn', shirt: '#b45309', trim: '#fde68a', pants: '#292524', hair: '#f59e0b', skin: '#f1c27d', hat: 'hood', speed: 33, waypoints: [[6766, 5412], [6904, 5412], [7120, 5412], [6904, 5412]] },
  { id: 'npc_clara', name: 'Clara', shirt: '#0f766e', trim: '#99f6e4', pants: '#1e293b', hair: '#7c2d12', skin: '#ffdbac', hat: 'band', speed: 35, waypoints: [[6956, 4994], [PX0 - 24, 4994], [PX0 + 36, 4994], [PX0 - 24, 4994]] },
  { id: 'npc_owen', name: 'Owen', shirt: '#991b1b', trim: '#fca5a5', pants: '#1f2937', hair: '#18181b', skin: '#c68642', hat: 'cap', speed: 31, waypoints: [[CX - 14, PY0 - 18], [CX - 14, 4660], [CX + 14, 4660], [CX + 14, PY0 - 18]] },
  { id: 'npc_ruby', name: 'Ruby', shirt: '#c2410c', trim: '#fed7aa', pants: '#334155', hair: '#3b0764', skin: '#e0ac69', hat: null, speed: 34, waypoints: [[CX - 14, PY1 + 20], [CX - 14, 5390], [CX + 14, 5390], [CX + 14, PY1 + 20]] },
  { id: 'npc_eli', name: 'Eli', shirt: '#0369a1', trim: '#bae6fd', pants: '#1e293b', hair: '#52525b', skin: '#f1c27d', hat: 'hood', speed: 29, waypoints: [[PX1 - 68, CY - 120], [PX1 - 68, CY + 120], [PX1 - 120, CY + 120], [PX1 - 120, CY - 120]] },
  { id: 'npc_tess', name: 'Tess', shirt: '#4d7c0f', trim: '#d9f99d', pants: '#27272a', hair: '#713f12', skin: '#ffdbac', hat: 'band', speed: 33, waypoints: [[PX0 + 52, PY0 + 58], [PX0 + 52, PY1 - 58], [PX0 + 110, PY1 - 58], [PX0 + 110, PY0 + 58]] },
].map((n, idx) => ({
  ...n,
  kind: 'town_npc',
  x: n.waypoints[0][0],
  y: n.waypoints[0][1],
  wpIdx: 1 % n.waypoints.length,
  waitTimer: (idx % 4) * 0.65,
  facing: 'down',
  walkPhase: idx * 1.1,
  moving: false,
}));

let lastNpcTickMs = 0;
function updateSafeTownNpcs() {
  const now = performance.now();
  if (!lastNpcTickMs) { lastNpcTickMs = now; return; }
  const dt = Math.min(0.08, Math.max(0, (now - lastNpcTickMs) / 1000));
  lastNpcTickMs = now;
  if (dt <= 0) return;
  for (let i = 0; i < SAFE_TOWN_NPCS.length; i += 1) {
    const npc = SAFE_TOWN_NPCS[i];
    if (npc.waitTimer > 0) {
      npc.waitTimer = Math.max(0, npc.waitTimer - dt);
      npc.moving = false;
      continue;
    }
    const target = npc.waypoints[npc.wpIdx];
    const dx = target[0] - npc.x;
    const dy = target[1] - npc.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= 3) {
      npc.x = target[0];
      npc.y = target[1];
      npc.wpIdx = (npc.wpIdx + 1) % npc.waypoints.length;
      npc.waitTimer = 1.4 + ((i * 7 + npc.wpIdx * 3) % 5) * 0.45;
      npc.moving = false;
      continue;
    }
    const step = Math.min(dist, npc.speed * dt);
    npc.x += (dx / dist) * step;
    npc.y += (dy / dist) * step;
    npc.moving = true;
    npc.walkPhase += dt * 7.5;
    if (Math.abs(dx) >= Math.abs(dy)) npc.facing = dx >= 0 ? 'right' : 'left';
    else npc.facing = dy >= 0 ? 'down' : 'up';
  }
}

function drawTownNpcPixel(c, npc, timeSec = 0) {
  const x = Math.round(npc.x - 16);
  const y = Math.round(npc.y - 34);
  const stride = npc.moving ? Math.round(Math.sin(npc.walkPhase) * 2.5) : 0;
  const bob = npc.moving ? Math.abs(Math.round(Math.sin(npc.walkPhase) * 1.4)) : Math.round(Math.sin(timeSec * 2.4 + npc.walkPhase) * 0.6);

  // Soft ground shadow
  px(c, x + 7, y + 34, 18, 5, 'rgba(0, 0, 0, 0.30)');
  px(c, x + 9, y + 35, 14, 3, 'rgba(0, 0, 0, 0.20)');

  // Animated legs & boots
  px(c, x + 10, y + 27 + Math.max(0, stride), 5, 7, npc.pants);
  px(c, x + 17, y + 27 + Math.max(0, -stride), 5, 7, npc.pants);
  px(c, x + 9, y + 32 + Math.max(0, stride), 6, 3, '#292524');
  px(c, x + 17, y + 32 + Math.max(0, -stride), 6, 3, '#292524');

  // Torso / tunic with collar, trim, and belt
  const by = y + 16 - bob;
  px(c, x + 8, by - 1, 16, 13, '#1e1b18');
  px(c, x + 9, by, 14, 11, npc.shirt);
  px(c, x + 9, by, 14, 2, npc.trim);
  px(c, x + 9, by + 7, 14, 2, '#292524');
  px(c, x + 14, by + 7, 4, 2, '#facc15');

  // Swinging arms
  px(c, x + 6, by + 1 - stride, 3, 8, npc.shirt);
  px(c, x + 23, by + 1 + stride, 3, 8, npc.shirt);
  px(c, x + 6, by + 8 - stride, 3, 2, npc.skin);
  px(c, x + 23, by + 8 + stride, 3, 2, npc.skin);

  // Head
  const hy = y + 4 - bob;
  px(c, x + 9, hy - 1, 14, 13, '#1e1b18');
  px(c, x + 10, hy, 12, 11, npc.skin);

  // Hair / Hat
  px(c, x + 9, hy - 1, 14, 4, npc.hair);
  if (npc.facing !== 'up') {
    px(c, x + 9, hy + 2, 2, 4, npc.hair);
    px(c, x + 21, hy + 2, 2, 4, npc.hair);
  } else {
    px(c, x + 10, hy + 2, 12, 8, npc.hair);
  }
  if (npc.hat === 'cap') {
    px(c, x + 8, hy - 3, 16, 4, npc.shirt);
    px(c, x + 9, hy - 3, 14, 1, npc.trim);
  } else if (npc.hat === 'band') {
    px(c, x + 9, hy + 1, 14, 2, npc.trim);
  } else if (npc.hat === 'hood') {
    px(c, x + 8, hy - 2, 16, 5, npc.shirt);
    px(c, x + 8, hy + 2, 2, 8, npc.shirt);
    px(c, x + 22, hy + 2, 2, 8, npc.shirt);
  }

  // Eyes (shift with facing)
  if (npc.facing !== 'up') {
    const ex = npc.facing === 'left' ? -1 : npc.facing === 'right' ? 1 : 0;
    px(c, x + 12 + ex, hy + 5, 2, 3, '#0f172a');
    px(c, x + 18 + ex, hy + 5, 2, 3, '#0f172a');
    px(c, x + 12 + ex, hy + 5, 1, 1, '#ffffff');
    px(c, x + 18 + ex, hy + 5, 1, 1, '#ffffff');
  }

  // Overhead Name + (NPC) tag
  const label = `${npc.name} (NPC)`;
  c.save();
  c.font = 'bold 10px monospace';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const tw = Math.ceil(c.measureText(label).width);
  const lx = Math.round(npc.x);
  const ly = hy - 9;
  c.fillStyle = 'rgba(15, 23, 42, 0.78)';
  c.fillRect(lx - Math.ceil(tw / 2) - 4, ly - 6, tw + 8, 12);
  c.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  c.lineWidth = 1;
  c.strokeRect(lx - Math.ceil(tw / 2) - 3.5, ly - 5.5, tw + 7, 11);
  c.fillStyle = '#f8fafc';
  c.fillText(label, lx, ly + 0.5);
  c.restore();
}
// --- END WANDERING SAFE TOWN NPCS ---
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
    updateSafeTownNpcs();
  for (const npc of SAFE_TOWN_NPCS) {
    if (npc.x >= minX - 48 && npc.x <= maxX + 48 && npc.y >= minY - 48 && npc.y <= maxY + 48) {
      out.push({ kind: 'town_prop', sortY: Math.round(npc.y), data: npc });
    }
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

let arenaColosseumCache = null;

function ensureArenaColosseumCanvas() {
  if (arenaColosseumCache) return arenaColosseumCache;
  const size = ARENA_ZONE.w + 24;
  const half = size / 2;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const g = off.getContext('2d');
  g.imageSmoothingEnabled = false;

  const pitR = ARENA_CIRCLE.pitRadius;
  const wallR = ARENA_CIRCLE.wallRadius;
  const outerR = ARENA_CIRCLE.outerRadius;

  // 1. Soft exterior ground shadow + stone outer foundation
  g.fillStyle = 'rgba(0, 0, 0, 0.40)';
  g.beginPath(); g.arc(half, half + 4, outerR + 9, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#242936';
  g.beginPath(); g.arc(half, half, outerR + 4, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#9f9789';
  g.beginPath(); g.arc(half, half, outerR, 0, Math.PI * 2); g.fill();

  // 2. Stepped Amphitheater Grandstands (5 concentric stone seating tiers)
  const tierRings = [
    { r: outerR - 3, col: '#c6beb0', edge: '#6d665b' },
    { r: outerR - 16, col: '#d4ccc0', edge: '#7b7366' },
    { r: outerR - 30, col: '#c9c0b2', edge: '#6d665b' },
    { r: outerR - 44, col: '#dad3c7', edge: '#7f776a' },
    { r: outerR - 58, col: '#cfc7b9', edge: '#686156' },
  ];
  for (const tr of tierRings) {
    g.fillStyle = tr.edge;
    g.beginPath(); g.arc(half, half, tr.r + 2, 0, Math.PI * 2); g.fill();
    g.fillStyle = tr.col;
    g.beginPath(); g.arc(half, half, tr.r, 0, Math.PI * 2); g.fill();
  }

  // 3. Textured upper-stand masonry & subtle mosaic bench flecks (like reference amphitheater)
  const crowdCols = ['#7c6a58', '#5b534a', '#8d6e53', '#64748b', '#9a5b42', '#b49a78', '#475569', '#a8a29e'];
  for (let ring = 0; ring < 4; ring += 1) {
    const rr = wallR + 12 + ring * 15;
    const steps = 76 + ring * 14;
    for (let i = 0; i < steps; i += 1) {
      const ang = (i / steps) * Math.PI * 2;
      const deg = ((ang * 180) / Math.PI + 360) % 360;
      // Keep North Imperial Box & West/East gate tunnels clear
      if ((deg > 248 && deg < 292) || (deg > 165 && deg < 195) || deg < 15 || deg > 345) continue;
      const h1 = hash2D(i * 1.7 + ring * 5.3, ring * 9.1 + i * 0.4);
      if (h1 < 0.28) continue;
      const sx = Math.round(half + Math.cos(ang) * rr);
      const sy = Math.round(half + Math.sin(ang) * rr);
      g.fillStyle = crowdCols[Math.floor(h1 * crowdCols.length) % crowdCols.length];
      g.fillRect(sx - 2, sy - 2, 4, 4);
    }
  }

  // 4. Radial marble stairways & section dividers
  g.save();
  g.strokeStyle = 'rgba(241, 236, 226, 0.72)';
  g.lineWidth = 4;
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    g.beginPath();
    g.moveTo(half + Math.cos(a) * (wallR + 1), half + Math.sin(a) * (wallR + 1));
    g.lineTo(half + Math.cos(a) * (outerR - 1), half + Math.sin(a) * (outerR - 1));
    g.stroke();
    g.strokeStyle = 'rgba(51, 65, 85, 0.42)';
    g.lineWidth = 1.5;
    g.stroke();
    g.strokeStyle = 'rgba(241, 236, 226, 0.72)';
    g.lineWidth = 4;
  }
  g.restore();

  // 5. Designated 24 Spectator Seats (clean carved marble benches with royal cushions)
  for (const s of ARENA_SPECTATOR_SEATS) {
    const sx = Math.round(half + (s.x - ARENA_CIRCLE.cx));
    const sy = Math.round(half + (s.y - ARENA_CIRCLE.cy));
    g.save();
    g.translate(sx, sy);
    g.rotate(s.angle + Math.PI / 2);
    g.fillStyle = '#1e293b';
    g.fillRect(-10, -7, 20, 14);
    g.fillStyle = '#e7e1d5';
    g.fillRect(-9, -6, 18, 12);
    g.fillStyle = s.tier === 1 ? '#991b1b' : '#1e3a8a';
    g.fillRect(-7, -4, 14, 8);
    g.fillStyle = s.tier === 1 ? '#dc2626' : '#2563eb';
    g.fillRect(-6, -3, 12, 3);
    g.fillStyle = '#facc15';
    g.fillRect(-7, -4, 2, 2);
    g.fillRect(5, -4, 2, 2);
    g.restore();
  }

  // 6. Bright Ivory Marble Balustrade Ring & Dark Slate Inner Podium Wall
  g.fillStyle = '#78716c';
  g.beginPath(); g.arc(half, half, wallR + 3, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#f2ede2';
  g.beginPath(); g.arc(half, half, wallR + 1, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#d6cfc2';
  g.beginPath(); g.arc(half, half, wallR - 5, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#2a3142';
  g.beginPath(); g.arc(half, half, wallR - 7, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#3c4559';
  g.beginPath(); g.arc(half, half, wallR - 11, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#1e2433';
  g.beginPath(); g.arc(half, half, pitR + 3, 0, Math.PI * 2); g.fill();

  // Wall bays & terracotta/bronze decorative plaques around the podium wall
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    g.save();
    g.translate(half + Math.cos(a) * (pitR + 9), half + Math.sin(a) * (pitR + 9));
    g.rotate(a + Math.PI / 2);
    if (i % 3 === 1) {
      // Warm terracotta & bronze plaque (matching reference arena rim)
      g.fillStyle = '#431407';
      g.fillRect(-10, -4, 20, 8);
      g.fillStyle = '#b45309';
      g.fillRect(-9, -3, 18, 6);
      g.fillStyle = '#ea580c';
      g.fillRect(-6, -2, 12, 4);
      g.fillStyle = '#fde68a';
      g.fillRect(-2, -1, 4, 2);
    } else {
      // Dark recessed stone wall alcove
      g.fillStyle = '#141926';
      g.fillRect(-8, -3, 16, 6);
      g.fillStyle = '#475569';
      g.fillRect(-8, -4, 16, 1);
    }
    g.restore();
  }

  // 7. Luminous Cream-Sand Circular Combat Floor with Soft Rim Shadow
  const sandGrad = g.createRadialGradient(half, half - 6, 16, half, half, pitR);
  sandGrad.addColorStop(0, '#f3ecd8');
  sandGrad.addColorStop(0.56, '#e8dec4');
  sandGrad.addColorStop(0.84, '#cbbda1');
  sandGrad.addColorStop(0.95, '#9d907b');
  sandGrad.addColorStop(1, '#6e6559');
  g.fillStyle = sandGrad;
  g.beginPath(); g.arc(half, half, pitR, 0, Math.PI * 2); g.fill();

  // Subtle sand texture ripples & faint ceremonial center ring
  g.save();
  g.beginPath(); g.arc(half, half, pitR - 2, 0, Math.PI * 2); g.clip();
  for (let y = half - pitR; y < half + pitR; y += 18) {
    for (let x = half - pitR; x < half + pitR; x += 18) {
      const h = hash2D(x * 0.19, y * 0.23);
      if (h > 0.68) {
        g.fillStyle = 'rgba(148, 132, 106, 0.14)';
        g.fillRect(x, y, 8, 3);
      } else if (h < 0.22) {
        g.fillStyle = 'rgba(255, 252, 240, 0.22)';
        g.fillRect(x + 3, y + 4, 6, 2);
      }
    }
  }
  g.strokeStyle = 'rgba(166, 146, 114, 0.22)';
  g.lineWidth = 2;
  g.beginPath(); g.arc(half, half, 72, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(half, half, pitR - 14, 0, Math.PI * 2); g.stroke();
  g.restore();

  // 8. North Imperial Viewing Box (top-center architectural tribunal from reference)
  const bx = Math.round(half - 56);
  const by = Math.round(half - outerR + 2);
  g.fillStyle = 'rgba(0, 0, 0, 0.42)';
  g.fillRect(bx - 4, by + 6, 120, 82);
  g.fillStyle = '#292524';
  g.fillRect(bx, by, 112, 82);
  g.fillStyle = '#57534e';
  g.fillRect(bx + 3, by + 3, 106, 76);
  g.fillStyle = '#d6d3d1';
  g.fillRect(bx + 6, by + 6, 100, 32);
  g.fillStyle = '#a8a29e';
  g.fillRect(bx + 12, by + 12, 88, 22);
  // Carved wood & bronze balustrade overlooking the sand
  g.fillStyle = '#3b2416';
  g.fillRect(bx + 4, by + 40, 104, 38);
  g.fillStyle = '#5c3a1a';
  g.fillRect(bx + 8, by + 44, 96, 28);
  g.fillStyle = '#78350f';
  g.fillRect(bx + 14, by + 50, 84, 18);
  // Two crimson-wood imperial pillars
  g.fillStyle = '#7c2d12';
  g.fillRect(bx + 24, by + 38, 10, 36);
  g.fillRect(bx + 78, by + 38, 10, 36);
  g.fillStyle = '#b45309';
  g.fillRect(bx + 26, by + 40, 4, 32);
  g.fillRect(bx + 80, by + 40, 4, 32);
  g.fillStyle = '#e7e1d5';
  g.fillRect(bx + 2, by + 74, 108, 6);

  // 9. Opposite Fighter Entry Gates (West Gate & East Gate with iron portcullises)
  const drawFighterGate = (side) => {
    const isWest = side === 'west';
    const gx = isWest ? Math.round(half - outerR + 6) : Math.round(half + pitR - 4);
    const gw = outerR - pitR - 2;
    const gy = Math.round(half - 34 + (isWest ? 0 : 20));
    const gh = 68;
    // Heavy stone gatehouse walls & arch frame
    g.fillStyle = '#1e293b';
    g.fillRect(gx, gy - 4, gw, gh + 8);
    g.fillStyle = '#64748b';
    g.fillRect(gx + 2, gy - 2, gw - 4, 10);
    g.fillRect(gx + 2, gy + gh - 8, gw - 4, 10);
    g.fillStyle = '#cbd5e1';
    g.fillRect(gx + 3, gy - 1, gw - 6, 3);
    g.fillRect(gx + 3, gy + gh - 7, gw - 6, 3);
    // Dark recessed stone tunnel passage
    g.fillStyle = '#0f172a';
    g.fillRect(gx + 4, gy + 8, gw - 8, gh - 16);
    g.fillStyle = '#1e293b';
    g.fillRect(gx + 6, gy + 11, gw - 12, gh - 22);
    // Flagstone threshold extending slightly onto the sand pit
    const threshX = isWest ? Math.round(half - pitR - 4) : Math.round(half + pitR - 14);
    g.fillStyle = '#57534e';
    g.fillRect(threshX, gy + 10, 18, gh - 20);
    g.fillStyle = '#78716c';
    g.fillRect(threshX + 2, gy + 12, 14, gh - 24);
    // Raised iron portcullis grate & bronze trim right at the mouth of the gate
    const barX = isWest ? Math.round(half - pitR - 10) : Math.round(half + pitR + 2);
    g.fillStyle = '#475569';
    g.fillRect(barX, gy + 8, 8, gh - 16);
    for (let byOff = gy + 10; byOff <= gy + gh - 14; byOff += 8) {
      g.fillStyle = '#0f172a';
      g.fillRect(barX + 1, byOff, 6, 3);
      g.fillStyle = '#94a3b8';
      g.fillRect(barX + 2, byOff + 3, 4, 2);
    }
    // Team-accent bronze banner strip (Sky Blue West vs Crimson East)
    const accentX = isWest ? gx + gw - 16 : gx + 10;
    g.fillStyle = isWest ? '#0284c7' : '#dc2626';
    g.fillRect(accentX, gy + 1, 6, 6);
    g.fillRect(accentX, gy + gh - 7, 6, 6);
  };
  drawFighterGate('west');
  drawFighterGate('east');

  arenaColosseumCache = off;
  return off;
}

function drawDuelArenaGround(c, minX, minY, maxX, maxY, timeSec) {
  const ar = ARENA_ZONE;
  if (ar.x + ar.w < minX - 30 || ar.x > maxX + 30 || ar.y + ar.h < minY - 30 || ar.y > maxY + 30) return;

  const colosseum = ensureArenaColosseumCanvas();
  c.drawImage(colosseum, Math.round(ar.x - 12), Math.round(ar.y - 12));

  // Live flickering bronze braziers flanking the West & East fighter gates
  const acx = ARENA_CIRCLE.cx;
  const acy = ARENA_CIRCLE.cy;
  const r = ARENA_CIRCLE.pitRadius + 10;
  const torches = [
    [acx - r, acy - 36],
    [acx - r, acy + 36],
    [acx + r, acy - 16],
    [acx + r, acy + 56],
  ];
  for (const [tx, ty] of torches) {
    px(c, tx - 5, ty - 5, 10, 10, '#1e293b');
    px(c, tx - 4, ty - 4, 8, 8, '#475569');
    px(c, tx - 3, ty - 3, 6, 6, '#f97316');
    px(c, tx - 1, ty - 2, 3, 3, Math.sin(timeSec * 12 + tx + ty) > 0 ? '#fef08a' : '#ffffff');
    drawScatteredLight(c, tx, ty - 1, 36, '#f97316', { intensity: 0.28, flicker: 0.09, timeSec, motes: 2 });
  }
}

let afkTileCache = null;

function ensureAfkTileCanvas(size) {
  if (afkTileCache && afkTileCache.width === size) return afkTileCache;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const g = off.getContext('2d');
  const s = size;
  const h = s / 2;

  // Rich metallic gold ceramic base (replaces flat yellow)
  const goldGrad = g.createLinearGradient(0, 0, s, s);
  goldGrad.addColorStop(0, '#f3ca52');
  goldGrad.addColorStop(0.5, '#d49b27');
  goldGrad.addColorStop(1, '#b87d14');
  g.fillStyle = goldGrad;
  g.fillRect(0, 0, s, s);

  // Warm golden sheen toward the center
  const sheenGrad = g.createRadialGradient(h, h, s * 0.05, h, h, s * 0.68);
  sheenGrad.addColorStop(0, 'rgba(254, 240, 138, 0.42)');
  sheenGrad.addColorStop(1, 'rgba(146, 94, 14, 0.20)');
  g.fillStyle = sheenGrad;
  g.fillRect(0, 0, s, s);

  const drawQuadrant = (sx, sy) => {
    g.save();
    g.translate(h, h);
    g.scale(sx, sy);

    // Outer corner faceted star tip (light cyan + deep blue)
    g.fillStyle = '#38d2f7';
    g.beginPath();
    g.moveTo(h, h);
    g.lineTo(h * 0.56, h);
    g.lineTo(h * 0.79, h * 0.79);
    g.closePath();
    g.fill();

    g.fillStyle = '#0277bd';
    g.beginPath();
    g.moveTo(h, h);
    g.lineTo(h, h * 0.56);
    g.lineTo(h * 0.79, h * 0.79);
    g.closePath();
    g.fill();

    // Stepped cobalt-blue geometric frame band
    g.strokeStyle = '#0277bd';
    g.lineWidth = Math.max(4, s * 0.072);
    g.lineJoin = 'miter';
    g.beginPath();
    g.moveTo(0, h * 0.96);
    g.lineTo(h * 0.34, h * 0.62);
    g.lineTo(h * 0.62, h * 0.62);
    g.lineTo(h * 0.62, h * 0.34);
    g.lineTo(h * 0.96, 0);
    g.stroke();

    g.strokeStyle = 'rgba(56, 210, 247, 0.35)';
    g.lineWidth = Math.max(1.5, s * 0.02);
    g.stroke();

    // Central 8-pointed star quadrant (faceted two-tone blue/cyan)
    g.fillStyle = '#38d2f7';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(h * 0.48, h * 0.19);
    g.lineTo(h * 0.20, h * 0.20);
    g.closePath();
    g.fill();

    g.fillStyle = '#0277bd';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(h * 0.19, h * 0.48);
    g.lineTo(h * 0.20, h * 0.20);
    g.closePath();
    g.fill();

    g.fillStyle = '#0277bd';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(h * 0.48, h * 0.19);
    g.lineTo(h * 0.34, 0);
    g.closePath();
    g.fill();

    g.fillStyle = '#38d2f7';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(h * 0.19, h * 0.48);
    g.lineTo(0, h * 0.34);
    g.closePath();
    g.fill();

    g.restore();
  };

  drawQuadrant(1, 1);
  drawQuadrant(-1, 1);
  drawQuadrant(1, -1);
  drawQuadrant(-1, -1);

  // Crisp 2x2 ceramic tile grout lines
  g.strokeStyle = 'rgba(69, 26, 3, 0.55)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(h, 0); g.lineTo(h, s);
  g.moveTo(0, h); g.lineTo(s, h);
  g.stroke();

  afkTileCache = off;
  return off;
}

function drawAfkPlatform(c, minX, minY, maxX, maxY, state, timeSec) {
  const af = AFK_ZONE;
  if (af.x + af.w < minX - 20 || af.x > maxX + 20 || af.y + af.h < minY - 20 || af.y > maxY + 20) return;

  const active = Boolean(state.inAfkZone);
  const side = Math.max(af.w, af.h);

  // Ground shadow + golden outer curb
  px(c, af.x - 8, af.y - 6, af.w + 16, af.h + 16, 'rgba(0, 0, 0, 0.38)');
  px(c, af.x - 5, af.y - 5, af.w + 10, af.h + 10, '#451a03');
  px(c, af.x - 3, af.y - 3, af.w + 6, af.h + 6, active ? '#facc15' : '#b45309');

  const tileCanvas = ensureAfkTileCanvas(Math.round(side));
  c.drawImage(tileCanvas, Math.round(af.x), Math.round(af.y), Math.round(af.w), Math.round(af.h));

  // Golden inner border (shimmers brighter gold when active)
  c.save();
  c.strokeStyle = active ? `rgba(254, 240, 138, ${(0.78 + Math.sin(timeSec * 5) * 0.22).toFixed(2)})` : '#eab308';
  c.lineWidth = 2.5;
  c.strokeRect(af.x + 1, af.y + 1, af.w - 2, af.h - 2);
  c.restore();

  // Golden AFK timer progress bar
  if (active) {
    const fillW = Math.round((af.w - 16) * Math.max(0, Math.min(1, state.afkProgress || 0)));
    px(c, af.x + 8, af.y + af.h - 14, af.w - 16, 7, '#1c1008');
    px(c, af.x + 9, af.y + af.h - 13, Math.max(0, fillW - 2), 5, '#eab308');
    if (fillW > 3) px(c, af.x + 9, af.y + af.h - 13, Math.max(0, fillW - 2), 2, '#fef08a');
  }
}

function drawSafeTownPerimeterFence(c, minX, minY, maxX, maxY, state, timeSec = 0) {
  const sz = SAFE_ZONE;
  const roadX = Math.round(sz.x + sz.w / 2);
  const roadY = Math.round(sz.y + sz.h / 2);
  const gateHalf = 66;
  const inCombat = Boolean(state?.inCombat);

  const drawWallH = (x0, x1, y) => {
    if (x1 < minX - 24 || x0 > maxX + 24 || y < minY - 32 || y > maxY + 32) return;
    px(c, x0, y - 5, x1 - x0, 15, 'rgba(0, 0, 0, 0.28)');
    px(c, x0, y - 7, x1 - x0, 14, '#334155');
    px(c, x0, y - 5, x1 - x0, 5, '#94a3b8');
    for (let px0 = Math.floor(x0 / 32) * 32; px0 < x1; px0 += 32) {
      const darkSeg = hash2D(px0 * 0.13, y * 0.17) > 0.55;
      if (darkSeg) px(c, px0 + 4, y - 5, 24, 10, '#475569');
      px(c, px0 - 4, y - 9, 8, 18, '#1e293b');
      px(c, px0 - 3, y - 8, 6, 4, '#cbd5e1');
      // Iron bracket detail
      px(c, px0 - 4, y - 1, 8, 2, '#0f172a');
      // Occasional muted banner on perimeter wall
      if (px0 % 256 === 0 && Math.abs(px0 - roadX) > 120) {
        px(c, px0 - 3, y + 6, 6, 10, (px0 / 256) % 2 === 0 ? '#991b1b' : '#1e40af');
        px(c, px0 - 1, y + 8, 2, 5, '#ca8a04');
      }
    }
  };
  const drawWallV = (x, y0, y1) => {
    if (y1 < minY - 24 || y0 > maxY + 24 || x < minX - 32 || x > maxX + 32) return;
    px(c, x - 5, y0, 15, y1 - y0, 'rgba(0, 0, 0, 0.28)');
    px(c, x - 7, y0, 14, y1 - y0, '#334155');
    px(c, x - 5, y0, 5, y1 - y0, '#94a3b8');
    for (let py0 = Math.floor(y0 / 32) * 32; py0 < y1; py0 += 32) {
      const darkSeg = hash2D(x * 0.17, py0 * 0.13) > 0.55;
      if (darkSeg) px(c, x - 5, py0 + 4, 10, 24, '#475569');
      px(c, x - 9, py0 - 4, 18, 8, '#1e293b');
      px(c, x - 8, py0 - 3, 4, 6, '#cbd5e1');
      px(c, x - 1, py0 - 4, 2, 8, '#0f172a');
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

  // Preserved green (safe) / pulsing red (in combat) gate barrier lines
  const t = Number.isFinite(timeSec) ? timeSec : 0;
  const pulse = 0.65 + 0.35 * Math.sin(t * (inCombat ? 9.5 : 3.2));
  const coreColor = inCombat ? '#ef4444' : '#22c55e';
  const glowColor = inCombat
    ? `rgba(239, 68, 68, ${(pulse * 0.45).toFixed(2)})`
    : `rgba(34, 197, 94, ${(pulse * 0.38).toFixed(2)})`;
  c.save();
  c.lineCap = 'round';
  const gates = [
    [roadX - gateHalf + 4, sz.y, roadX + gateHalf - 4, sz.y],
    [roadX - gateHalf + 4, sz.y + sz.h, roadX + gateHalf - 4, sz.y + sz.h],
    [sz.x, roadY - gateHalf + 4, sz.x, roadY + gateHalf - 4],
    [sz.x + sz.w, roadY - gateHalf + 4, sz.x + sz.w, roadY + gateHalf - 4],
  ];
  for (const [x0, y0, x1, y1] of gates) {
    c.strokeStyle = glowColor; c.lineWidth = 12;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    c.strokeStyle = coreColor; c.lineWidth = 4;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  }
  c.restore();

  // Detailed corner stone blocks
  const drawCorner = (tx, ty) => {
    if (tx + 36 < minX || tx - 36 > maxX || ty + 36 < minY || ty - 36 > maxY) return;
    px(c, tx - 22, ty - 20, 44, 44, 'rgba(0,0,0,0.32)');
    px(c, tx - 20, ty - 22, 40, 40, '#1e293b');
    px(c, tx - 17, ty - 19, 34, 34, '#475569');
    px(c, tx - 13, ty - 15, 26, 26, '#64748b');
    px(c, tx - 10, ty - 12, 20, 20, '#94a3b8');
    px(c, tx - 20, ty - 22, 8, 8, '#cbd5e1');
    px(c, tx + 12, ty - 22, 8, 8, '#cbd5e1');
    px(c, tx - 20, ty + 10, 8, 8, '#cbd5e1');
    px(c, tx + 12, ty + 10, 8, 8, '#cbd5e1');
    px(c, tx - 6, ty - 8, 12, 12, '#334155');
  };
  drawCorner(sz.x, sz.y);
  drawCorner(sz.x + sz.w, sz.y);
  drawCorner(sz.x, sz.y + sz.h);
  drawCorner(sz.x + sz.w, sz.y + sz.h);
}

function drawSafeTownOuterDetails(c, minX, minY, maxX, maxY, timeSec) {
  const sz = SAFE_ZONE;
  const roadX = Math.round(sz.x + sz.w / 2);
  const roadY = Math.round(sz.y + sz.h / 2);
  const acx = ARENA_CIRCLE.cx;
  const acy = ARENA_CIRCLE.cy;
  const gateHalf = 66;

  const isClearOuterLawn = (x, y, pad = 18) => {
    if (x >= PX0 - pad && x <= PX1 + pad && y >= PY0 - pad && y <= PY1 + pad) return false;
    if (Math.hypot(x - acx, y - acy) < ARENA_CIRCLE.outerRadius + pad + 8) return false;
    if (x >= DUEL_BOX.x - pad && x <= DUEL_BOX.x + DUEL_BOX.w + pad && y >= DUEL_BOX.y - pad && y <= DUEL_BOX.y + DUEL_BOX.h + pad) return false;
    if (x >= AFK_ZONE.x - pad && x <= AFK_ZONE.x + AFK_ZONE.w + pad && y >= AFK_ZONE.y - pad && y <= AFK_ZONE.y + AFK_ZONE.h + pad) return false;
    if (Math.abs(x - roadX) < 42 || (Math.abs(y - roadY) < 38 && x >= DUEL_BOX.x && x <= PX0)) return false;
    return true;
  };
  // Subtle worn grass ring around Colosseum perimeter + darker grass & fallen leaves under trees
  if (acx + 335 >= minX && acx - 335 <= maxX && acy + 335 >= minY && acy - 335 <= maxY) {
    c.save();
    c.beginPath(); c.arc(acx, acy, ARENA_CIRCLE.outerRadius + 16, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(115, 92, 62, 0.18)'; c.lineWidth = 18; c.stroke();
    c.restore();
  }
  const leafTreeSpots = [
    [6682, 4644], [6932, 4732], [6682, 4806], [6682, 5370], [6932, 5286], [6682, 5230],
    [7166, 4626], [7366, 4614], [7704, 4622], [7174, 5390], [7430, 5400], [7782, 5386], [6687, 4698],
  ];
  const leafCols = ['#b45309', '#d97706', '#92400e', '#65a30d'];
  for (const [lx, ly] of leafTreeSpots) {
    if (lx + 36 < minX || lx - 36 > maxX || ly + 36 < minY || ly - 36 > maxY) continue;
    px(c, lx - 16, ly - 8, 32, 16, 'rgba(5, 46, 22, 0.24)');
    for (let k = 0; k < 7; k += 1) {
      const a = hash2D(lx + k * 3.1, ly) * Math.PI * 2;
      const r = 8 + hash2D(ly, lx + k * 5.7) * 16;
      px(c, Math.round(lx + Math.cos(a) * r), Math.round(ly + Math.sin(a) * r * 0.7), 2, 2, leafCols[k % leafCols.length]);
    }
  }

  // --- PART E: CENTRAL NORTH-SOUTH ROAD & INTERSECTION MEDALLION ---
  const cobblePalette = ['#8f887b', '#827b6f', '#9c9486', '#787166', '#948b7c', '#706a60'];
  const drawCobbleArea = (x0, y0, w, h) => {
    const vx0 = Math.max(x0, Math.floor(minX) - 16), vy0 = Math.max(y0, Math.floor(minY) - 16);
    const vx1 = Math.min(x0 + w, Math.ceil(maxX) + 16), vy1 = Math.min(y0 + h, Math.ceil(maxY) + 16);
    if (vx1 <= vx0 || vy1 <= vy0) return;
    px(c, vx0, vy0, vx1 - vx0, vy1 - vy0, '#4a463f');
    const rowH = 10, colW = 14;
    for (let sy = Math.floor(vy0 / rowH) * rowH; sy < Math.ceil(vy1 / rowH) * rowH; sy += rowH) {
      const offset = (Math.round(sy / rowH) % 2 === 0) ? 0 : 7;
      for (let sx = Math.floor((vx0 - offset) / colW) * colW + offset; sx < Math.ceil((vx1 - offset) / colW) * colW + offset; sx += colW) {
        const cx0 = Math.max(x0, sx + 1), cy0 = Math.max(y0, sy + 1);
        const cx1 = Math.min(x0 + w, sx + colW - 1), cy1 = Math.min(y0 + h, sy + rowH - 1);
        const sw = cx1 - cx0, sh = cy1 - cy0;
        if (sw <= 1 || sh <= 1) continue;
        const h1 = hash2D(sx * 0.173, sy * 0.291), h2 = hash2D(sy * 0.317, sx * 0.139);
        px(c, cx0, cy0, sw, sh, cobblePalette[Math.floor(h1 * cobblePalette.length) % cobblePalette.length]);
        px(c, cx0, cy0, sw, 1, 'rgba(245, 238, 224, 0.20)');
        px(c, cx0, cy1 - 1, sw, 1, 'rgba(28, 25, 23, 0.25)');
        if (h2 > 0.78 && sw >= 6) px(c, cx0 + 2, cy0 + 2, 3, 1, 'rgba(38, 35, 31, 0.45)');
        if (h1 < 0.11 && sw >= 4) px(c, cx0, cy1 - 2, 4, 2, '#3f6212');
      }
    }
  };

  const drawCobblePathH = (x0, x1, cy, halfW = 24) => {
    const lx = Math.min(x0, x1), rw = Math.abs(x1 - x0);
    if (rw <= 0 || lx + rw < minX - 24 || lx > maxX + 24 || cy + halfW < minY - 24 || cy - halfW > maxY + 24) return;
    px(c, lx, cy - halfW - 1, rw, halfW * 2 + 2, 'rgba(41, 37, 36, 0.42)');
    px(c, lx, cy - halfW, rw, halfW * 2, '#57534e');
    px(c, lx, cy - halfW + 4, rw, 1, '#a1823c');
    px(c, lx, cy + halfW - 5, rw, 1, '#a1823c');
    drawCobbleArea(lx, cy - halfW + 5, rw, halfW * 2 - 10);
  };

  const drawCobblePathV = (cx, y0, y1, halfW = 28) => {
    const ty = Math.min(y0, y1), rh = Math.abs(y1 - y0);
    if (rh <= 0 || cx + halfW < minX - 24 || cx - halfW > maxX + 24 || ty + rh < minY - 24 || ty > maxY + 24) return;
    px(c, cx - halfW - 1, ty, halfW * 2 + 2, rh, 'rgba(41, 37, 36, 0.42)');
    px(c, cx - halfW, ty, halfW * 2, rh, '#57534e');
    px(c, cx - halfW + 4, ty, 1, rh, '#a1823c');
    px(c, cx + halfW - 5, ty, 1, rh, '#a1823c');
    drawCobbleArea(cx - halfW + 5, ty, halfW * 2 - 10, rh);
    // Irregular drainage grates & small stone curb posts
    for (const gy of [4718, 4908, 5092, 5288]) {
      if (gy < minY - 20 || gy > maxY + 20) continue;
      for (const gx of [cx - halfW + 6, cx + halfW - 13]) {
        px(c, gx, gy, 7, 10, '#1e293b');
        px(c, gx + 1, gy + 2, 5, 1, '#475569'); px(c, gx + 1, gy + 5, 5, 1, '#475569'); px(c, gx + 1, gy + 8, 5, 1, '#475569');
      }
    }
  };

  drawCobblePathV(roadX, sz.y + 4, sz.y + sz.h - 4, 28);
  drawCobblePathH(DUEL_BOX.x + DUEL_BOX.w, PX0, roadY, 24);
  drawCobbleArea(roadX - 23, roadY - 19, 46, 38);

  // Detailed embedded stone compass medallion at (roadX, roadY)
if (roadX >= minX - 48 && roadX <= maxX + 48 && roadY >= minY - 48 && roadY <= maxY + 48) {
    c.save();
    c.beginPath(); c.arc(roadX, roadY, 28, 0, Math.PI * 2); c.fillStyle = '#3f3b36'; c.fill();
    c.beginPath(); c.arc(roadX, roadY, 25, 0, Math.PI * 2); c.fillStyle = '#78716c'; c.fill();
    c.strokeStyle = 'rgba(41, 37, 36, 0.45)'; c.lineWidth = 1;
    for (let a = 0; a < 8; a += 1) {
      const ang = (a * Math.PI) / 4;
      c.beginPath();
      c.moveTo(roadX + Math.cos(ang) * 16, roadY + Math.sin(ang) * 16);
      c.lineTo(roadX + Math.cos(ang) * 25, roadY + Math.sin(ang) * 25);
      c.stroke();
    }
    c.beginPath(); c.arc(roadX, roadY, 22, 0, Math.PI * 2); c.strokeStyle = '#a1823c'; c.lineWidth = 1.2; c.stroke();
    c.beginPath(); c.arc(roadX, roadY, 16, 0, Math.PI * 2); c.fillStyle = '#57534e'; c.fill();
    c.strokeStyle = '#3f3b36'; c.lineWidth = 1; c.stroke();
    for (let i = 0; i < 4; i += 1) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      c.beginPath(); c.moveTo(roadX + Math.cos(ang) * 12, roadY + Math.sin(ang) * 12);
      c.lineTo(roadX + Math.cos(ang + 0.36) * 4, roadY + Math.sin(ang + 0.36) * 4);
      c.lineTo(roadX + Math.cos(ang - 0.36) * 4, roadY + Math.sin(ang - 0.36) * 4);
      c.closePath(); c.fillStyle = '#334155'; c.fill();
    }
    for (let i = 0; i < 4; i += 1) {
      const ang = (i * Math.PI) / 2;
      c.beginPath(); c.moveTo(roadX + Math.cos(ang) * 15, roadY + Math.sin(ang) * 15);
      c.lineTo(roadX + Math.cos(ang + 0.32) * 4.5, roadY + Math.sin(ang + 0.32) * 4.5);
      c.lineTo(roadX + Math.cos(ang - 0.32) * 4.5, roadY + Math.sin(ang - 0.32) * 4.5);
      c.closePath(); c.fillStyle = '#b59449'; c.fill();
    }
    c.beginPath(); c.arc(roadX, roadY, 3.4, 0, Math.PI * 2); c.fillStyle = '#334155'; c.fill();
    c.beginPath(); c.arc(roadX, roadY, 2.0, 0, Math.PI * 2); c.fillStyle = '#d4b464'; c.fill();
    c.restore();
  }

  // --- PART C: COLOSSEUM NORTHERN ENTRANCE PAVED APPROACH & EMBLEM ---
  {
    const cx0 = acx - 44, cy0 = 4614, cw = 88, ch = 64;
    if (cx0 + cw >= minX && cx0 <= maxX && cy0 + ch >= minY && cy0 <= maxY) {
      px(c, cx0 - 1, cy0 - 1, cw + 2, ch + 2, '#57534e');
      drawCobbleArea(cx0, cy0, cw, ch);
      // Tournament emblem on the ground (muted red/blue/gold)
      px(c, acx - 14, 4634, 28, 22, '#44403c');
      px(c, acx - 12, 4636, 12, 18, '#991b1b');
      px(c, acx, 4636, 12, 18, '#1e40af');
      px(c, acx - 2, 4638, 4, 14, '#ca8a04');
      px(c, acx - 6, 4642, 12, 3, '#ca8a04');
    }
  }

  // --- PART D: DUEL BOX PAVED STONE PLATFORM ---
  {
    const fx = 6696, fy = 4920, fw = 224, fh = 160;
    if (fx + fw >= minX - 40 && fx <= maxX + 40 && fy + fh >= minY - 40 && fy <= maxY + 40) {
      // 1. Unified platform + curved Colosseum connector (no overlapping left seam)
      c.save();
      c.beginPath();
      c.rect(fx - 28, fy - 4, fw + 34, fh + 12);
      c.arc(acx, acy, ARENA_CIRCLE.outerRadius - 2, 0, Math.PI * 2, true);
      c.clip('evenodd');
      // Ground drop shadow (2.5D lift)
      px(c, fx - 24, fy + 3, fw + 29, fh + 5, 'rgba(0, 0, 0, 0.30)');
      // Outer dark stone curb & beveled coping rim (open on left curve, framed top/bottom/right)
      px(c, fx - 26, fy - 2, fw + 28, fh + 4, '#292524');
      px(c, fx - 24, fy, fw + 24, fh, '#57534e');
      px(c, fx - 24, fy + 1, fw + 23, 2, '#a8a29e');
      px(c, fx - 24, fy + fh - 3, fw + 23, 2, '#3f3b36');
      // Muted-gold inner inlay border (top, bottom, right only ? no overlapping vertical line on left)
      px(c, fx - 24, fy + 4, fw + 20, fh - 8, '#a1823c');
      // Continuous cobblestone interior from Colosseum edge to right curb
      drawCobbleArea(fx - 24, fy + 5, fw + 19, fh - 10);
      // Right-side carved corner coping blocks only
      for (const [cx0, cy0] of [[fx + fw - 10, fy], [fx + fw - 10, fy + fh - 10]]) {
        px(c, cx0, cy0, 10, 10, '#44403c');
        px(c, cx0 + 1, cy0 + 1, 8, 8, '#78716c');
        px(c, cx0 + 1, cy0 + 1, 8, 2, '#a8a29e');
        px(c, cx0 + 3, cy0 + 3, 4, 4, '#a1823c');
      }
      c.restore();

      // 2. 2.5D Stone Steps leading up from the East road onto the platform
      const stX = fx + fw - 3;
      const stY = 4972;
      const stH = 56;
      px(c, stX + 2, stY + 2, 22, stH + 2, 'rgba(0, 0, 0, 0.26)');
      px(c, stX, stY + 3, 7, stH - 6, '#3f3b36');
      px(c, stX + 1, stY + 4, 5, stH - 8, '#9c9486');
      px(c, stX + 1, stY + 4, 2, stH - 8, '#c2bab0');
      px(c, stX + 7, stY + 4, 7, stH - 8, '#3f3b36');
      px(c, stX + 8, stY + 5, 5, stH - 10, '#857e73');
      px(c, stX + 8, stY + 5, 2, stH - 10, '#a8a29e');
      px(c, stX + 14, stY + 5, 6, stH - 10, '#3f3b36');
      px(c, stX + 15, stY + 6, 4, stH - 12, '#706a61');
      px(c, stX + 15, stY + 6, 1, stH - 12, '#94908a');
      for (let my = stY + 14; my < stY + stH - 10; my += 14) {
        px(c, stX + 1, my, 18, 1, 'rgba(41, 37, 36, 0.55)');
      }
      px(c, stX - 1, stY, 21, 5, '#292524');
      px(c, stX, stY + 1, 19, 3, '#78716c');
      px(c, stX, stY + 1, 19, 1, '#a8a29e');
      px(c, stX - 1, stY + stH - 5, 21, 5, '#292524');
      px(c, stX, stY + stH - 4, 19, 3, '#78716c');
      px(c, stX, stY + stH - 4, 19, 1, '#a8a29e');

      // 3. Small swaying Blue (north) & Red (south) tournament flags flanking the 2.5D steps
      const drawSmallSwayFlag = (px0, py0, baseCol, hiCol, shadeCol, phase) => {
        const w1 = Math.round(Math.sin(timeSec * 5.2 + phase) * 1.4);
        const w2 = Math.round(Math.sin(timeSec * 5.2 + phase - 1.1) * 2.1);
        px(c, px0, py0 + 1, 4, 3, 'rgba(0,0,0,0.28)');
        px(c, px0, py0 - 20, 2, 22, '#292524');
        px(c, px0 + 1, py0 - 19, 1, 20, '#78716c');
        px(c, px0, py0 - 22, 3, 2, '#d4b464');
        px(c, px0 + 2, py0 - 19, 4, 7, baseCol);
        px(c, px0 + 2, py0 - 19, 4, 2, hiCol);
        px(c, px0 + 6, py0 - 18 + w1, 4, 6, shadeCol);
        px(c, px0 + 6, py0 - 18 + w1, 4, 2, baseCol);
        px(c, px0 + 10, py0 - 17 + w2, 3, 4, baseCol);
        px(c, px0 + 13, py0 - 16 + w2, 2, 2, hiCol);
      };
      drawSmallSwayFlag(stX + 2, stY + 2, '#2563eb', '#60a5fa', '#1e40af', 0.0);
      drawSmallSwayFlag(stX + 2, stY + stH - 2, '#dc2626', '#f87171', '#991b1b', 1.8);

      // 4. Recessed dark-stone frame seating the Duel Box cleanly into the platform
      const db = DUEL_BOX;
      px(c, db.x - 5, db.y - 5, db.w + 10, db.h + 10, '#3f3b36');
      px(c, db.x - 3, db.y - 3, db.w + 6, db.h + 6, '#292524');
      px(c, db.x - 4, db.y - 4, db.w + 8, 1, '#a8a29e');
    }
  }
  // --- HOUSE-TO-ROAD WEATHERED STONE PATHWAYS ---
  {
    const drawWeatheredStonePath = (rx0, ry0, rw, rh) => {
      if (rx0 + rw < minX - 24 || rx0 > maxX + 24 || ry0 + rh < minY - 24 || ry0 > maxY + 24) return;
      // 1. Warm sandy dirt bed with stepped organic border
      px(c, rx0 - 5, ry0 - 4, rw + 10, rh + 8, '#b58b52');
      px(c, rx0 - 3, ry0 - 2, rw + 6, rh + 4, '#c79e65');
      // Subtle dirt specks along the sandy fringe
      for (let dy = ry0 - 4; dy < ry0 + rh + 4; dy += 8) {
        for (let dx = rx0 - 4; dx < rx0 + rw + 4; dx += 10) {
          const h = hash2D(dx * 0.37, dy * 0.53);
          if (h > 0.78) px(c, dx, dy, 2, 2, '#9a713c');
          else if (h < 0.14) px(c, dx + 2, dy + 1, 2, 1, '#d6b07a');
        }
      }
      // 2. Staggered weathered stone pavers with occasional missing-stone dirt gaps
      const tileW = 12;
      const tileH = 10;
      const cols = ['#8c857b', '#7d766d', '#999287', '#716a61'];
      const rowStart = Math.floor(ry0 / tileH) * tileH;
      for (let sy = rowStart; sy < ry0 + rh; sy += tileH) {
        const rowIdx = Math.round(sy / tileH);
        const stagger = (rowIdx & 1) ? 6 : 0;
        const colStart = Math.floor((rx0 - stagger) / tileW) * tileW + stagger;
        for (let sx = colStart; sx < rx0 + rw; sx += tileW) {
          if (sx + tileW < rx0 + 1 || sx > rx0 + rw - 1) continue;
          const h1 = hash2D(sx * 0.19 + 3.1, sy * 0.23 + 7.7);
          const nearEdge =
            sx <= rx0 + 5 || sx + tileW >= rx0 + rw - 5 ||
            sy <= ry0 + 4 || sy + tileH >= ry0 + rh - 4;
          // Organic stepped outer edges + occasional missing interior stone showing sandy dirt
          if (nearEdge && h1 < 0.24) continue;
          if (!nearEdge && h1 > 0.935) continue;
          const base = cols[Math.floor(h1 * cols.length) % cols.length];
          // Dark mortar & 2.5D bottom shadow
          px(c, sx, sy, tileW, tileH, '#3f3731');
          // Stone body
          px(c, sx + 1, sy + 1, tileW - 2, tileH - 3, base);
          // Top bevel highlight
          px(c, sx + 1, sy + 1, tileW - 2, 2, 'rgba(255, 250, 240, 0.20)');
          // Bottom shade lip
          px(c, sx + 1, sy + tileH - 3, tileW - 2, 1, 'rgba(0, 0, 0, 0.22)');
        }
      }
    };

    const mainRoadLeft = roadX - 28;
    // North houses (house_nw_1: 6712,4596; house_nw_2: 6848,4596) -> doorway spurs + east lane to main road
    drawWeatheredStonePath(6754, 4664, 28, 28);
    drawWeatheredStonePath(6890, 4664, 28, 28);
    drawWeatheredStonePath(6754, 4684, Math.max(40, mainRoadLeft - 6754), 30);

    // South houses (house_sw_1: 6712,5320; house_sw_2: 6848,5320) -> doorway spurs + east lane to main road
    drawWeatheredStonePath(6754, 5388, 28, 26);
    drawWeatheredStonePath(6890, 5388, 28, 26);
    drawWeatheredStonePath(6754, 5402, Math.max(40, mainRoadLeft - 6754), 30);
  }
  // --- END HOUSE-TO-ROAD PATHWAYS ---
  // --- PART B: DISTINCT 2.5D GARDENS, FENCES, VEGETABLE PATCHES & FLAGSTONE PATHS ---
  // NW House 1: partial 2.5D fence, flagstone door walkway, 2 raised flower beds
  drawDetailedFenceH(c, 6704, 6754, 4694, minX, minY, maxX, maxY);
  for (let sy = 4672; sy <= 4698; sy += 12) {
    if (sy >= minY - 16 && sy <= maxY + 16) drawDetailedFlagstone(c, 6762, sy, 15, 9, sy);
  }
  drawDetailedFlowerBed(c, 6712, 4674, 40, '#f43f5e', '#facc15');
  drawDetailedFlowerBed(c, 6782, 4674, 40, '#38bdf8', '#f8fafc');

  // NW House 2: raised flower garden, 2.5D vegetable patch, flagstone walkway to road
  drawDetailedFlowerBed(c, 6852, 4696, 48, '#a855f7', '#facc15');
  drawDetailedVegPatch(c, 6910, 4676, 50, 28);
  for (let sx = 6896; sx < roadX - 28; sx += 20) {
    if (sx >= minX - 16 && sx <= maxX + 16) drawDetailedFlagstone(c, sx, 4708 + (sx % 40 === 0 ? -1 : 1), 14, 9, sx);
  }

  // SW House 1: 2.5D fenced yard with front entrance opening & flagstone doorstep
  drawDetailedFenceH(c, 6704, 6750, 5292, minX, minY, maxX, maxY);
  drawDetailedFenceH(c, 6786, 6828, 5292, minX, minY, maxX, maxY);
  for (let sy = 5296; sy <= 5312; sy += 12) {
    if (sy >= minY - 16 && sy <= maxY + 16) drawDetailedFlagstone(c, 6761, sy, 15, 9, sy);
  }

  // SW House 2: 2.5D vegetable garden, 2 raised flower beds, flagstone path & wooden fence
  drawDetailedFenceH(c, 6846, 6958, 5292, minX, minY, maxX, maxY);
  drawDetailedVegPatch(c, 6850, 5258, 48, 28);
  drawDetailedFlowerBed(c, 6906, 5266, 46, '#f43f5e', '#f8fafc');
  drawDetailedFlowerBed(c, 6850, 5304, 46, '#facc15', '#38bdf8');
  for (let sx = 6904; sx < roadX - 28; sx += 20) {
    if (sx >= minX - 16 && sx <= maxX + 16) drawDetailedFlagstone(c, sx, 5306 + (sx % 40 === 0 ? -1 : 1), 14, 9, sx);
  }
  // --- PART F: WISHING FOUNTAIN PLANTERS, SCATTERED COINS & PLAZA SHOP APRONS ---
  for (const [ax, ay] of [[7300, 4852], [7640, 4852], [7300, 5240], [7640, 5240]]) {
    if (ax + 96 < minX || ax > maxX || ay + 24 < minY || ay > maxY) continue;
    px(c, ax + 18, ay, 60, 14, '#57534e'); px(c, ax + 20, ay + 2, 56, 10, '#8f887b'); px(c, ax + 20, ay + 2, 56, 2, '#b8b0a0');
  }
  // 4 small planters around the Wishing Fountain + glinting coins on nearby stone
  for (const [dx, dy] of [[-74, -56], [62, -56], [-74, 44], [62, 44]]) {
    const fx0 = Math.round(CX + dx), fy0 = Math.round(CY + dy);
    if (fx0 + 16 < minX || fx0 > maxX || fy0 + 16 < minY || fy0 > maxY) continue;
    px(c, fx0, fy0, 14, 14, '#44403c'); px(c, fx0 + 2, fy0 + 2, 10, 10, '#15803d');
    px(c, fx0 + 4, fy0 + 4, 3, 3, '#facc15'); px(c, fx0 + 8, fy0 + 7, 3, 3, '#f8fafc');
  }
  for (const [dx, dy] of [[-52, 22], [48, -18], [38, 34], [-44, -28], [16, 48]]) {
    px(c, Math.round(CX + dx), Math.round(CY + dy), 2, 2, '#facc15');
  }

  // Road intersection planters
  for (const [px0, py0] of [[roadX - 44, roadY - 40], [roadX + 32, roadY - 40], [roadX - 44, roadY + 28], [roadX + 32, roadY + 28]]) {
    if (px0 + 16 < minX || px0 > maxX || py0 + 16 < minY || py0 > maxY) continue;
    px(c, px0, py0, 12, 12, '#44403c'); px(c, px0 + 2, py0 + 2, 8, 8, '#15803d'); px(c, px0 + 4, py0 + 4, 3, 3, '#facc15');
  }

  // Stepping stones from East Plaza toward AFK Zone
  const afkMidY = Math.round(AFK_ZONE.y + AFK_ZONE.h / 2);
  for (let sx = PX1 + 18; sx < AFK_ZONE.x - 16; sx += 26) {
    const sy = afkMidY + ((Math.floor(sx / 26) % 2 === 0) ? -4 : 4);
    if (sx < minX - 20 || sx > maxX + 20 || sy < minY - 20 || sy > maxY + 20) continue;
    px(c, sx - 1, sy + 1, 16, 11, 'rgba(0, 0, 0, 0.24)');
    px(c, sx, sy, 14, 10, '#475569'); px(c, sx + 1, sy + 1, 12, 8, '#94a3b8'); px(c, sx + 2, sy + 1, 10, 2, '#cbd5e1');
  }

  // 8 Carved Stone Gate Braziers flanking all 4 Safe Town entrances
  const gateTorches = [
    [roadX - gateHalf - 8, sz.y], [roadX + gateHalf + 8, sz.y],
    [roadX - gateHalf - 8, sz.y + sz.h], [roadX + gateHalf + 8, sz.y + sz.h],
    [sz.x, roadY - gateHalf - 8], [sz.x, roadY + gateHalf + 8],
    [sz.x + sz.w, roadY - gateHalf - 8], [sz.x + sz.w, roadY + gateHalf + 8],
  ];
  for (const [bx, by] of gateTorches) {
    if (bx < minX - 48 || bx > maxX + 48 || by < minY - 48 || by > maxY + 48) continue;
    px(c, bx - 9, by - 9, 18, 18, '#0f172a'); px(c, bx - 7, by - 7, 14, 14, '#475569');
    px(c, bx - 6, by - 6, 12, 3, '#cbd5e1'); px(c, bx - 4, by - 5, 8, 8, '#ea580c');
    px(c, bx - 2, by - 4, 4, 5, Math.sin(timeSec * 11 + bx + by) > 0 ? '#fef08a' : '#ffffff');
    drawScatteredLight(c, bx, by - 2, 36, '#f97316', { intensity: 0.22, flicker: 0.07, timeSec, motes: 2 });
  }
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

  if (USE_MODULAR_TERRAIN) {
    drawModularSafeTownTerrain(c, minX, minY, maxX, maxY, sz);
  }

  drawDuelArenaGround(c, minX, minY, maxX, maxY, timeSec);
  drawAfkPlatform(c, minX, minY, maxX, maxY, state, timeSec);

  drawSafeTownPerimeterFence(c, minX, minY, maxX, maxY, state, timeSec);
  drawSafeTownOuterDetails(c, minX, minY, maxX, maxY, timeSec);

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

    // Carved beveled granite plaza curbing & corner medallions
    c.save();
    c.strokeStyle = 'rgba(241, 245, 249, 0.28)';
    c.lineWidth = 2;
    c.strokeRect(PLAZA.x + 1, PLAZA.y + 1, PLAZA.w - 2, PLAZA.h - 2);
    c.strokeStyle = 'rgba(15, 23, 42, 0.42)';
    c.lineWidth = 2;
    c.strokeRect(PLAZA.x + 4, PLAZA.y + 4, PLAZA.w - 8, PLAZA.h - 8);
    for (let sx = PLAZA.x + 32; sx < PLAZA.x + PLAZA.w - 24; sx += 32) {
      px(c, sx, PLAZA.y - 4, 2, 6, '#334155');
      px(c, sx, PLAZA.y + PLAZA.h - 2, 2, 6, '#334155');
    }
    for (let sy = PLAZA.y + 32; sy < PLAZA.y + PLAZA.h - 24; sy += 32) {
      px(c, PLAZA.x - 4, sy, 6, 2, '#334155');
      px(c, PLAZA.x + PLAZA.w - 2, sy, 6, 2, '#334155');
    }
    const corners = [
      [PLAZA.x, PLAZA.y],
      [PLAZA.x + PLAZA.w, PLAZA.y],
      [PLAZA.x, PLAZA.y + PLAZA.h],
      [PLAZA.x + PLAZA.w, PLAZA.y + PLAZA.h],
    ];
    for (const [mx, my] of corners) {
      px(c, mx - 8, my - 8, 16, 16, '#1e293b');
      px(c, mx - 6, my - 6, 12, 12, '#94a3b8');
      px(c, mx - 4, my - 4, 8, 8, '#475569');
      px(c, mx - 2, my - 2, 4, 4, '#facc15');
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
  if (db.x + db.w >= minX - 12 && db.x <= maxX + 12 && db.y + db.h >= minY - 12 && db.y <= maxY + 12) {
    drawDuelBox(c, db, Number(state.arenaQueueCount) || 0, Boolean(state.inDuelBox), Boolean(state.arenaBusy), timeSec);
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

    if (prop.kind === 'town_npc') { drawTownNpcPixel(c, prop, timeSec); return; }
    if (prop.kind === 'medieval_house') {
    drawMedievalHouse25D(c, x, y, prop.w || 112, prop.h || 72, prop.roof === '#475569', timeSec);
    return;
  }
  if (prop.kind === 'warrior_statue') {
    px(c, x - 4, y + 32, 36, 12, 'rgba(0,0,0,0.32)');
    px(c, x, y + 24, 28, 18, '#334155');
    px(c, x + 2, y + 26, 24, 12, '#64748b');
    px(c, x + 6, y + 6, 16, 22, '#94a3b8');
    px(c, x + 8, y + 2, 12, 10, '#cbd5e1');
    px(c, x + 22, y + 4, 3, 22, '#e2e8f0');
    px(c, x + 20, y + 18, 7, 3, '#a1823c');
    return;
  }
  if (prop.kind === 'tournament_banner') {
    px(c, x + 4, y + 28, 8, 6, 'rgba(0,0,0,0.28)');
    px(c, x + 6, y, 3, 34, '#451a03');
    px(c, x, y + 4, 15, 3, '#a1823c');
    px(c, x + 2, y + 7, 11, 18, prop.color || '#dc2626');
    px(c, x + 4, y + 9, 7, 12, prop.trim || '#facc15');
    return;
  }
  if (prop.kind === 'reg_desk') {
    px(c, x - 3, y + 24, 64, 12, 'rgba(0,0,0,0.30)');
    px(c, x, y + 10, 58, 22, '#451a03');
    px(c, x + 2, y + 12, 54, 14, '#78350f');
    px(c, x + 12, y + 14, 14, 10, '#fef3c7');
    px(c, x + 34, y + 15, 10, 8, '#dc2626');
    px(c, x - 2, y, 62, 11, '#1e3a8a');
    px(c, x, y + 2, 58, 4, '#60a5fa');
    return;
  }
  if (prop.kind === 'boulevard_pillar') {
    px(c, x - 2, y + 22, 20, 8, 'rgba(0,0,0,0.24)');
    px(c, x + 1, y + 6, 14, 22, '#57534e');
    px(c, x + 3, y + 8, 10, 18, '#8f887b');
    px(c, x, y + 2, 16, 5, '#a8a29e');
    px(c, x + 2, y + 2, 12, 2, '#d6d3d1');
    px(c, x + 4, y + 10, 8, 1, '#a1823c');
    return;
  }
  if (prop.kind === 'practice_dummy') {
    px(c, x + 2, y + 26, 18, 8, 'rgba(0,0,0,0.28)');
    px(c, x + 9, y + 12, 4, 20, '#451a03');
    px(c, x + 2, y + 12, 18, 4, '#78350f');
    px(c, x + 5, y + 8, 12, 14, '#d6b285');
    px(c, x + 7, y + 2, 8, 8, '#e7d3b1');
    px(c, x + 8, y + 14, 6, 2, '#b91c1c');
    return;
  }
  if (prop.kind === 'town_tree') {
    px(c, x - 2, y + 30, 38, 14, 'rgba(0,0,0,0.28)');
    px(c, x + 12, y + 20, 10, 20, '#451a03');
    px(c, x + 14, y + 20, 6, 18, '#78350f');
    px(c, x, y + 4, 34, 22, '#14532d');
    px(c, x + 3, y, 28, 20, '#15803d');
    px(c, x + 7, y + 2, 18, 10, '#22c55e');
    return;
  }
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
    px(c, x - 13, y - 14, 5, 5, '#be123c');
    px(c, x - 12, y - 13, 3, 3, '#fb7185');
    px(c, x - 11, y - 12, 1, 1, '#ffe4e6');
    px(c, x - 2, y - 18, 6, 5, '#ca8a04');
    px(c, x - 1, y - 17, 4, 3, '#facc15');
    px(c, x, y - 16, 2, 1, '#fef9c3');
    px(c, x + 8, y - 14, 5, 5, '#7e22ce');
    px(c, x + 9, y - 13, 3, 3, '#c084fc');
    px(c, x + 10, y - 12, 1, 1, '#f3e8ff');
    px(c, x - 6, y - 10, 4, 3, '#0284c7');
    px(c, x - 5, y - 9, 2, 1, '#bae6fd');
    px(c, x + 3, y - 10, 4, 3, '#e11d48');
    px(c, x + 4, y - 9, 2, 1, '#fecdd3');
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
    px(c, x - 20, y - 8, 3, 3, '#f472b6');
    px(c, x - 19, y - 7, 1, 1, '#fce7f3');
    px(c, x - 3, y - 10, 3, 3, '#fde047');
    px(c, x - 2, y - 9, 1, 1, '#fef9c3');
    px(c, x + 14, y - 8, 3, 3, '#f472b6');
    px(c, x + 15, y - 7, 1, 1, '#fce7f3');
    px(c, x + 4, y - 5, 2, 2, '#fef9c3');
    px(c, x - 13, y - 4, 2, 2, '#fef9c3');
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

// --- Random-Flight Safe Town Butterflies (True Wandering AI) ---
const BUTTERFLY_PALETTES = [
  ['#f97316', '#fed7aa'], // Monarch Orange
  ['#38bdf8', '#e0f2fe'], // Morpho Blue
  ['#facc15', '#fef9c3'], // Lemon Yellow
  ['#c084fc', '#f3e8ff'], // Soft Lavender
  ['#fb7185', '#ffe4e6'], // Rose Pink
];
let safeTownButterflies = null;
let lastButterflyTimeSec = 0;

function pickRandomSafeTownPoint() {
  const sz = SAFE_ZONE;
  for (let tries = 0; tries < 12; tries += 1) {
    const x = sz.x + 50 + Math.random() * (sz.w - 100);
    const y = sz.y + 50 + Math.random() * (sz.h - 100);
    // Keep butterflies out of the Colosseum sand pit
    if (Math.hypot(x - ARENA_CIRCLE.cx, y - ARENA_CIRCLE.cy) > ARENA_CIRCLE.outerRadius + 16) {
      return { x, y };
    }
  }
  return { x: CX + (Math.random() - 0.5) * 480, y: CY + (Math.random() - 0.5) * 380 };
}

function ensureSafeTownButterflies() {
  if (safeTownButterflies) return safeTownButterflies;
  safeTownButterflies = [];
  for (let i = 0; i < 12; i += 1) {
    const start = pickRandomSafeTownPoint();
    const target = pickRandomSafeTownPoint();
    const [colA, colB] = BUTTERFLY_PALETTES[i % BUTTERFLY_PALETTES.length];
    safeTownButterflies.push({
      x: start.x,
      y: start.y,
      vx: (Math.random() - 0.5) * 20,
      vy: (Math.random() - 0.5) * 20,
      targetX: target.x,
      targetY: target.y,
      speed: 22 + Math.random() * 20,
      wingPhase: Math.random() * Math.PI * 2,
      wingSpeed: 13 + Math.random() * 7,
      pauseTimer: 0,
      retargetTimer: 2 + Math.random() * 4,
      colA,
      colB,
    });
  }
  return safeTownButterflies;
}

export function drawSafeTownButterflies(c, minX, minY, maxX, maxY, timeSec) {
  const sz = SAFE_ZONE;
  if (sz.x + sz.w < minX - 40 || sz.x > maxX + 40 || sz.y + sz.h < minY - 40 || sz.y > maxY + 40) return;

  const dt = lastButterflyTimeSec > 0 ? Math.min(0.05, Math.max(0.001, timeSec - lastButterflyTimeSec)) : 0.016;
  lastButterflyTimeSec = timeSec;
  const list = ensureSafeTownButterflies();

  for (const b of list) {
    b.wingPhase += dt * (b.pauseTimer > 0 ? b.wingSpeed * 0.45 : b.wingSpeed);
    b.retargetTimer -= dt;

    if (b.pauseTimer > 0) {
      b.pauseTimer -= dt;
      b.vx *= 0.9;
      b.vy *= 0.9;
    } else {
      const dx = b.targetX - b.x;
      const dy = b.targetY - b.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 16 || b.retargetTimer <= 0) {
        const next = pickRandomSafeTownPoint();
        b.targetX = next.x;
        b.targetY = next.y;
        b.retargetTimer = 2.5 + Math.random() * 4.5;
        if (Math.random() < 0.38) b.pauseTimer = 0.4 + Math.random() * 1.1;
      } else {
        const desiredVx = (dx / dist) * b.speed;
        const desiredVy = (dy / dist) * b.speed;
        // Organic random flutter steering
        b.vx += (desiredVx - b.vx) * Math.min(1, dt * 2.4) + (Math.random() - 0.5) * 42 * dt;
        b.vy += (desiredVy - b.vy) * Math.min(1, dt * 2.4) + (Math.random() - 0.5) * 42 * dt;
        const spd = Math.hypot(b.vx, b.vy);
        if (spd > b.speed * 1.25) {
          b.vx = (b.vx / spd) * b.speed * 1.25;
          b.vy = (b.vy / spd) * b.speed * 1.25;
        }
      }
    }

    b.x += b.vx * dt;
    b.y += b.vy * dt;

    if (b.x < minX - 16 || b.x > maxX + 16 || b.y < minY - 16 || b.y > maxY + 16) continue;

    const bob = Math.sin(b.wingPhase * 0.5) * 2.4;
    const flap = Math.abs(Math.sin(b.wingPhase));
    const wingW = Math.max(1, Math.round(1 + flap * 3));
    const bx = Math.round(b.x);
    const by = Math.round(b.y - 10 + bob);

    // Soft tiny ground shadow directly underneath
    px(c, bx - 1, Math.round(b.y + 4), 3, 2, 'rgba(0, 0, 0, 0.22)');
    // Left & right flapping pixel wings + dark body
    px(c, bx - wingW, by - 2, wingW, 4, b.colA);
    px(c, bx + 1, by - 2, wingW, 4, b.colA);
    if (wingW >= 2) {
      px(c, bx - wingW + 1, by - 1, 1, 2, b.colB);
      px(c, bx + wingW - 1, by - 1, 1, 2, b.colB);
    }
    px(c, bx, by - 1, 1, 3, '#1e293b');
  }

  // Drifting golden sunlight motes across Safe Town
  for (let i = 0; i < 18; i += 1) {
    const mx = sz.x + 80 + hash2D(i * 3.17, 1.9) * (sz.w - 160) + Math.sin(timeSec * (0.45 + (i % 4) * 0.12) + i * 2.1) * 26;
    const my = sz.y + 80 + hash2D(2.7, i * 4.31) * (sz.h - 160) + Math.cos(timeSec * (0.38 + (i % 3) * 0.14) + i * 1.7) * 18;
    if (mx < minX - 8 || mx > maxX + 8 || my < minY - 8 || my > maxY + 8) continue;
    const alpha = 0.22 + 0.24 * Math.sin(timeSec * 2.2 + i * 1.9);
    if (alpha <= 0.08) continue;
    px(c, Math.round(mx), Math.round(my), 2, 2, `rgba(254, 240, 138, ${alpha.toFixed(2)})`);
  }
}
