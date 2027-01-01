export const WORLD_W = 14000;
export const WORLD_H = 10000;
export const WORLD_BORDER = { x: 48, y: 48, w: WORLD_W - 96, h: WORLD_H - 96 };

export const MAINLAND_OFFSET_X = 3200;
export const MAINLAND_OFFSET_Y = 2500;
export const MAINLAND_RECT = { x: 3200, y: 2500, w: 7600, h: 5000 };

export const TOWN_CENTER = { x: 3800 + MAINLAND_OFFSET_X, y: 2500 + MAINLAND_OFFSET_Y };
export const SAFE_ZONE = { x: 2800 + MAINLAND_OFFSET_X, y: 2040 + MAINLAND_OFFSET_Y, w: 2000, h: 920 };

// Grey stone courtyard plaza & dead-center fountain + solid basin hitbox
export const TOWN_COURTYARD = {
  x: 3970 + MAINLAND_OFFSET_X,
  y: 2320 + MAINLAND_OFFSET_Y,
  w: 696,
  h: 384,
};
export const PLAZA_FOUNTAIN = {
  x: TOWN_COURTYARD.x + TOWN_COURTYARD.w / 2,
  y: TOWN_COURTYARD.y + TOWN_COURTYARD.h / 2,
};
export const FOUNTAIN_HITBOX = {
  x: PLAZA_FOUNTAIN.x - 42,
  y: PLAZA_FOUNTAIN.y - 26,
  w: 84,
  h: 52,
};

export const ARENA_ZONE = { x: 2880 + MAINLAND_OFFSET_X, y: 2170 + MAINLAND_OFFSET_Y, w: 620, h: 620 };
export const ARENA_INNER = {
  minX: ARENA_ZONE.x + 20,
  maxX: ARENA_ZONE.x + ARENA_ZONE.w - 52,
  minY: ARENA_ZONE.y + 20,
  maxY: ARENA_ZONE.y + ARENA_ZONE.h - 60,
};
export const ARENA_CIRCLE = {
  cx: ARENA_ZONE.x + ARENA_ZONE.w / 2,
  cy: ARENA_ZONE.y + ARENA_ZONE.h / 2,
  pitRadius: 216,
  wallRadius: 236,
  outerRadius: 306,
};
export const ARENA_SPAWN_P1 = { x: Math.round(ARENA_CIRCLE.cx - 190 - 16), y: Math.round(ARENA_CIRCLE.cy - 20) };
export const ARENA_SPAWN_P2 = { x: Math.round(ARENA_CIRCLE.cx + 190 - 16), y: Math.round(ARENA_CIRCLE.cy - 20) };
export const ARENA_SPECTATOR_SEATS = (() => {
  const seats = [];
  const angleGroups = [
    204, 219, 234, // NW Grandstand
    306, 321, 336, // NE Grandstand
    120, 135, 150, // SW Grandstand
    30, 45, 60,    // SE Grandstand
  ];
  const tiers = [
    { tier: 1, r: 256 },
    { tier: 2, r: 284 },
  ];
  let idx = 1;
  for (const { tier, r } of tiers) {
    for (const deg of angleGroups) {
      const rad = (deg * Math.PI) / 180;
      const sx = Math.round(ARENA_CIRCLE.cx + Math.cos(rad) * r);
      const sy = Math.round(ARENA_CIRCLE.cy + Math.sin(rad) * r);
      const dx = ARENA_CIRCLE.cx - sx;
      const dy = ARENA_CIRCLE.cy - sy;
      const facing = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      seats.push({ id: `seat_${idx}`, num: idx, tier, angle: rad, x: sx, y: sy, facing });
      idx += 1;
    }
  }
  return seats;
})();
export const DUEL_BOX = { x: 3518 + MAINLAND_OFFSET_X, y: 2450 + MAINLAND_OFFSET_Y, w: 84, h: 100 };
export const AFK_ZONE = { x: 4672 + MAINLAND_OFFSET_X, y: 2064 + MAINLAND_OFFSET_Y, w: 104, h: 104 };
export const SPAWN_POS = { x: PLAZA_FOUNTAIN.x - 16, y: PLAZA_FOUNTAIN.y + 46 };

export const BRIDGES = [
  { id: 'bridge_highlands', regionId: 'shattered_highlands', name: 'Highland Stone Bridge', x: 2900, y: 4880, w: 340, h: 240, dir: 'horizontal', color: '#f97316', deck: '#7c5338', trim: '#fdba74' },
  { id: 'bridge_venomwood', regionId: 'venomwood', name: 'Venomwood Vine Bridge', x: 8780, y: 2220, w: 240, h: 320, dir: 'vertical', color: '#22c55e', deck: '#3f5a2b', trim: '#86efac' },
  { id: 'bridge_mire', regionId: 'hollow_mire', name: 'Hollow Mire Timber Bridge', x: 5000, y: 7460, w: 240, h: 320, dir: 'vertical', color: '#a855f7', deck: '#4a325c', trim: '#d8b4fe' },
  { id: 'bridge_frozen', regionId: 'frozen_kingdom', name: 'Glacial Ice Bridge', x: 5000, y: 2220, w: 240, h: 320, dir: 'vertical', color: '#38bdf8', deck: '#648da8', trim: '#bae6fd' },
  { id: 'bridge_ashen', regionId: 'ashen_wastes', name: 'Obsidian Lava Bridge', x: 10760, y: 4880, w: 340, h: 240, dir: 'horizontal', color: '#ef4444', deck: '#3f2222', trim: '#fca5a5' },
];

export const REGIONS = {
  shattered_highlands: {
    id: 'shattered_highlands',
    name: 'The Shattered Highlands',
    shortName: 'Shattered Highlands',
    tier: 1,
    hazard: 'falling_rocks',
    hazardLabel: 'Falling Rocks & Unstable Ground',
    themeColor: '#f97316',
    groundBase: '#423127',
    groundPal: ['#4a372c', '#3c2c23', '#543f32', '#35271f'],
    accentColor: '#fb923c',
    bounds: [{ x: 160, y: 2600, w: 2780, h: 4800 }],
    guardianId: 'guardian_stone_golem',
    gemId: 'ancient_core',
    gate: { x: 930, y: 4440, w: 36, h: 1120, axis: 'vertical', blockSide: 'west' },
    arena: { x: 220, y: 4500, w: 700, h: 1000, spawnX: 540, spawnY: 5000 },
    mapLabelPos: { x: 1650, y: 4100 },
    objectives: [
      { id: 'sh_tower_1', kind: 'watchtower', label: 'North Watchtower', x: 2080, y: 3420 },
      { id: 'sh_tower_2', kind: 'watchtower', label: 'Central Watchtower', x: 1620, y: 5000 },
      { id: 'sh_tower_3', kind: 'watchtower', label: 'South Watchtower', x: 2080, y: 6580 },
    ],
  },
  venomwood: {
    id: 'venomwood',
    name: 'The Venomwood',
    shortName: 'Venomwood',
    tier: 2,
    hazard: 'poison_pools',
    hazardLabel: 'Poisonous Pools & Web Paths',
    themeColor: '#22c55e',
    groundBase: '#132a1c',
    groundPal: ['#173422', '#102418', '#1c3e28', '#142f1f'],
    accentColor: '#4ade80',
    bounds: [{ x: 7200, y: 160, w: 6640, h: 2100 }],
    guardianId: 'guardian_venomfang',
    gemId: 'venom_core',
    gate: { x: 12440, y: 180, w: 36, h: 2060, axis: 'vertical', blockSide: 'east' },
    arena: { x: 12520, y: 480, w: 1240, h: 1440, spawnX: 13160, spawnY: 1200 },
    mapLabelPos: { x: 10200, y: 1220 },
    objectives: [
      { id: 'vw_nest_1', kind: 'web_nest', label: 'Western Web Nest', x: 8300, y: 1120 },
      { id: 'vw_nest_2', kind: 'web_nest', label: 'Canopy Web Nest', x: 10050, y: 780 },
      { id: 'vw_nest_3', kind: 'web_nest', label: 'Matriarch Web Core', x: 11650, y: 1360 },
    ],
  },
  hollow_mire: {
    id: 'hollow_mire',
    name: 'The Hollow Mire',
    shortName: 'Hollow Mire',
    tier: 3,
    hazard: 'magical_fog',
    hazardLabel: 'Magical Fog & Reduced Visibility',
    themeColor: '#a855f7',
    groundBase: '#1d142a',
    groundPal: ['#241934', '#181022', '#2b1e3f', '#1f152e'],
    accentColor: '#c084fc',
    bounds: [{ x: 160, y: 7740, w: 6640, h: 2100 }],
    guardianId: 'guardian_marsh_witch',
    gemId: 'cursed_essence',
    gate: { x: 1560, y: 7760, w: 36, h: 2060, axis: 'vertical', blockSide: 'west' },
    arena: { x: 240, y: 8060, w: 1280, h: 1440, spawnX: 840, spawnY: 8800 },
    mapLabelPos: { x: 4050, y: 8780 },
    objectives: [
      { id: 'hm_shrine_1', kind: 'cursed_shrine', label: 'East Village Shrine', x: 5650, y: 8780 },
      { id: 'hm_shrine_2', kind: 'cursed_shrine', label: 'Sunken Shrine', x: 4450, y: 8260 },
      { id: 'hm_shrine_3', kind: 'cursed_shrine', label: 'Mistwatch Shrine', x: 3350, y: 9240 },
      { id: 'hm_shrine_4', kind: 'cursed_shrine', label: 'Outer Coven Shrine', x: 2280, y: 8680 },
    ],
  },
  frozen_kingdom: {
    id: 'frozen_kingdom',
    name: 'The Frozen Kingdom',
    shortName: 'Frozen Kingdom',
    tier: 4,
    hazard: 'slippery_ice',
    hazardLabel: 'Slippery Ice & Freezing Winds',
    themeColor: '#38bdf8',
    groundBase: '#28455c',
    groundPal: ['#2f526e', '#223b50', '#3a6484', '#264359'],
    accentColor: '#bae6fd',
    bounds: [{ x: 160, y: 160, w: 6640, h: 2100 }],
    guardianId: 'guardian_forgotten_knight',
    gemId: 'frost_shard',
    gate: { x: 1560, y: 180, w: 36, h: 2060, axis: 'vertical', blockSide: 'west' },
    arena: { x: 240, y: 480, w: 1280, h: 1440, spawnX: 840, spawnY: 1200 },
    mapLabelPos: { x: 4100, y: 1180 },
    objectives: [
      { id: 'fk_gate_1', kind: 'frozen_gate', label: 'First Ice Gate', x: 5400, y: 1180 },
      { id: 'fk_gate_2', kind: 'frozen_gate', label: 'Second Citadel Gate', x: 3900, y: 1180 },
      { id: 'fk_gate_3', kind: 'frozen_gate', label: 'Royal Castle Gate', x: 2400, y: 1180 },
    ],
  },
  ashen_wastes: {
    id: 'ashen_wastes',
    name: 'The Ashen Wastes',
    shortName: 'Ashen Wastes',
    tier: 5,
    hazard: 'heat_zones',
    hazardLabel: 'Volcanic Heat Zones & Cracked Earth',
    themeColor: '#ef4444',
    groundBase: '#1d1414',
    groundPal: ['#261818', '#171010', '#2e1b18', '#1f1313'],
    accentColor: '#f87171',
    bounds: [
      { x: 11060, y: 2600, w: 2780, h: 5180 },
      { x: 7200, y: 7740, w: 6640, h: 2100 },
    ],
    guardianId: 'guardian_marsh_devourer',
    gemId: 'primordial_heart',
    gate: { x: 11080, y: 7940, w: 2720, h: 36, axis: 'horizontal', blockSide: 'south' },
    arena: { x: 11240, y: 8060, w: 2400, h: 1580, spawnX: 12450, spawnY: 8860 },
    mapLabelPos: { x: 9600, y: 8780 },
    objectives: [
      { id: 'aw_obelisk_1', kind: 'corrupted_obelisk', label: 'North Ash Obelisk', x: 12050, y: 5520 },
      { id: 'aw_obelisk_2', kind: 'corrupted_obelisk', label: 'Caldera Rim Obelisk', x: 12950, y: 6680 },
      { id: 'aw_obelisk_3', kind: 'corrupted_obelisk', label: 'West Lava Obelisk', x: 8650, y: 8780 },
      { id: 'aw_obelisk_4', kind: 'corrupted_obelisk', label: 'Devourer Gate Obelisk', x: 10350, y: 8650 },
    ],
  },
};

export const ANCIENT_SEAL_ALTAR = {
  x: 12440,
  y: 4480,
  interactRadius: 115,
  gemOrder: ['ancient_core', 'venom_core', 'cursed_essence', 'frost_shard', 'primordial_heart'],
  gemColors: {
    ancient_core: '#f97316',
    venom_core: '#22c55e',
    cursed_essence: '#a855f7',
    frost_shard: '#38bdf8',
    primordial_heart: '#ef4444',
  },
};

export const HOLLOW_THRONE = {
  gate: { x: 11080, y: 4220, w: 2740, h: 38 },
  arena: { x: 11220, y: 2700, w: 2440, h: 1480, cx: 12440, cy: 3440, radius: 660 },
  portal: { x: 12440, y: 2820, radius: 68 },
};

export const GUARDIAN_VISUALS = {
  guardian_stone_golem: { name: 'Corrupted Stone Golem', region: 'Shattered Highlands', color: '#a855f7', accent: '#f97316', radius: 40, icon: '⛰' },
  guardian_venomfang: { name: 'Venomfang Spider', region: 'Venomwood', color: '#22c55e', accent: '#a855f7', radius: 36, icon: '🕷' },
  guardian_marsh_witch: { name: 'Marsh Witch', region: 'Hollow Mire', color: '#9333ea', accent: '#e879f9', radius: 32, icon: '🧙' },
  guardian_forgotten_knight: { name: 'Forgotten Knight', region: 'Frozen Kingdom', color: '#38bdf8', accent: '#e0f2fe', radius: 38, icon: '🛡' },
  guardian_marsh_devourer: { name: 'Marsh Devourer', region: 'Ashen Wastes', color: '#ef4444', accent: '#fca5a5', radius: 46, icon: '👹' },
  primordial_king: { name: 'The Primordial King', region: 'The Hollow Throne', color: '#f43f5e', accent: '#facc15', radius: 56, icon: '👑' },
};

export const RARITY_META = {
  common: { label: 'Common', color: '#cbd5e1', bg: 'rgba(148,163,184,0.16)' },
  uncommon: { label: 'Uncommon', color: '#4ade80', bg: 'rgba(74,222,128,0.16)' },
  rare: { label: 'Rare', color: '#38bdf8', bg: 'rgba(56,189,248,0.18)' },
  epic: { label: 'Epic', color: '#c084fc', bg: 'rgba(192,132,252,0.18)' },
  legendary: { label: 'Legendary', color: '#facc15', bg: 'rgba(250,204,21,0.22)' },
  mythic: { label: 'Mythic', color: '#fb7185', bg: 'rgba(244,63,94,0.22)' },
};

export function rectContains(r, x, y, pad = 0) {
  return x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;
}

export function isPointInMainland(x, y, pad = 0) {
  return rectContains(MAINLAND_RECT, x, y, pad);
}

export function getRegionAt(x, y) {
  if (rectContains(HOLLOW_THRONE.arena, x, y, 20)) return 'hollow_throne';
  for (const reg of Object.values(REGIONS)) {
    if (reg.bounds.some((b) => rectContains(b, x, y, 0))) return reg.id;
  }
  for (const br of BRIDGES) {
    if (rectContains(br, x, y, 0)) return br.regionId;
  }
  if (isPointInMainland(x, y, 0)) return 'mainland';
  return null;
}

export function isPointInWalkableLand(x, y) {
  if (isPointInMainland(x, y, 0)) return true;
  if (BRIDGES.some((b) => rectContains(b, x, y, 0))) return true;
  for (const reg of Object.values(REGIONS)) {
    if (reg.bounds.some((b) => rectContains(b, x, y, 0))) return true;
  }
  return false;
}
