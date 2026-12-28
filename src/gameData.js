export const ACTIVE_SESSION_KEY = 'pj0_active_session_v2';
export const ACCOUNTS_KEY = 'pj0_accounts_v2';
export const TAKEN_USERNAMES_KEY = 'pj0_taken_usernames_v2';
export const LOCKOUT_KEY = 'pj0_login_lockout_v1';
export const TAB_ID_KEY = 'pj0_tab_id_v1';

export const MAX_LOGIN_ATTEMPTS = 7;
export const LOCKOUT_DURATION_MS = 5 * 60 * 1000;
export const SPAWN_PROTECTION_MS = 3000;
export const BLOCK_DURATION_SEC = 0.75;
export const BLOCK_COOLDOWN_SEC = 1.0;
export const SHIELD_CAP_PCT = 35;
export const COMBAT_TAG_MS = 15000;
export const DEATH_ANIM_SEC = 0.85;
export const REMOTE_DEATH_ANIM_SEC = 1.1;
export const STALE_PLAYER_MS = 45000;
export const HEARTBEAT_INTERVAL_SEC = 2.5;
export const KILL_CREDIT_WINDOW_MS = 30000;
export const MAX_BAG_ITEMS = 24;
export const HOTBAR_SLOTS = 5;
export const POTION_MAX_STACK = 3;
export const SPIDER_WEB_MAX_HP = 10;
export const SPEED_POTION_MULT = 1.35;
export const SPEED_POTION_DURATION_SEC = 12;
export const ARCHER_UNLOCK_LEVEL = 2;
export const ARCHER_UNLOCK_COINS = 25;
export const WIZARD_UNLOCK_LEVEL = 5;
export const WIZARD_UNLOCK_COINS = 100;
export const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export const VIEW_W = 960;
export const VIEW_H = 540;
export const TILE = 32;
export const WORLD_W = 5200;
export const WORLD_H = 3400;
export const WORLD_BORDER = { x: 44, y: 44, w: WORLD_W - 88, h: WORLD_H - 88 };
export const SAFE_ZONE = { x: 2120, y: 1430, w: 960, h: 540 };
export const TOWN_CENTER = { x: 2600, y: 1700 };
export const SPAWN_POS = { x: 2584, y: 1746 };

export const SHOPS = [
  {
    id: 'weapon_shop',
    name: 'Weapon Shop',
    subtitle: 'Upgraded weapons for your current class.',
    x: 2290,
    y: 1545,
    w: 96,
    h: 68,
    doorX: 2338,
    doorY: 1626,
    interactRadius: 72,
    roofColor: '#1d4ed8',
    roofTrim: '#93c5fd',
    signText: 'WEAPONS',
  },
  {
    id: 'potion_shop',
    name: 'Potion Shop',
    subtitle: 'Health & Speed potions (max stack 3) — bind to slots 1-5!',
    x: 2814,
    y: 1545,
    w: 96,
    h: 68,
    doorX: 2862,
    doorY: 1626,
    interactRadius: 72,
    roofColor: '#be123c',
    roofTrim: '#fda4af',
    signText: 'POTIONS',
  },
  {
    id: 'armoury',
    name: 'Armoury',
    subtitle: 'Class armor with unique HP, defense & speed perks.',
    x: 2714,
    y: 1810,
    w: 96,
    h: 64,
    doorX: 2762,
    doorY: 1886,
    interactRadius: 72,
    roofColor: '#475569',
    roofTrim: '#e2e8f0',
    signText: 'ARMOURY',
  },
];

export const QUEST_MASTER = {
  id: 'quest_master',
  name: 'Quest Master',
  x: 2398,
  y: 1810,
  w: 84,
  h: 42,
  standX: 2440,
  standY: 1864,
  interactRadius: 82,
  signText: 'QUESTS',
};

export const QUEST_DEFS = {
  slime_hunt_1: {
    id: 'slime_hunt_1',
    title: 'Slime Patrol',
    targetType: 'slime_E',
    targetLabel: '[E] Slimes',
    targetCount: 3,
    coinReward: 12,
    xpReward: 35,
    desc: 'Defeat 3 E-Tier Slimes outside the town gates.',
  },
  slime_hunt_2: {
    id: 'slime_hunt_2',
    title: 'Slime Sweeper',
    targetType: 'slime_E',
    targetLabel: '[E] Slimes',
    targetCount: 5,
    coinReward: 20,
    xpReward: 60,
    desc: 'Clear out 5 E-Tier Slimes roaming the outskirts.',
  },
  blue_slime_1: {
    id: 'blue_slime_1',
    title: 'Blue Threat',
    targetType: 'slime_D',
    targetLabel: '[D] Slimes',
    targetCount: 3,
    coinReward: 25,
    xpReward: 95,
    desc: 'Hunt down 3 tougher D-Tier Blue Slimes in the mid wilds.',
  },
  spider_hunt_1: {
    id: 'spider_hunt_1',
    title: 'Web Breaker',
    targetType: 'spider_E',
    targetLabel: '[E] Spiders',
    targetCount: 2,
    coinReward: 30,
    xpReward: 120,
    desc: 'Defeat 2 E-Tier Spiders lurking in the deep wilds.',
  },
  spider_hunt_2: {
    id: 'spider_hunt_2',
    title: 'Deep Cleanup',
    targetType: 'spider_E',
    targetLabel: '[E] Spiders',
    targetCount: 4,
    coinReward: 55,
    xpReward: 220,
    desc: 'Eliminate 4 E-Tier Spiders to make the outer roads safe.',
  },
  ruin_golem_1: {
    id: 'ruin_golem_1',
    title: 'Stone Breaker',
    targetType: 'golem_E',
    targetLabel: '[E] Stone Golems',
    targetCount: 2,
    coinReward: 70,
    xpReward: 280,
    desc: 'Defeat 2 E-Tier Stone Golems guarding the outer Stone Ruins.',
  },
};

export function getTodayIST(nowMs = Date.now()) {
  return new Date(nowMs + IST_OFFSET_MS).toISOString().slice(0, 10);
}

export function getMsUntilNextISTMidnight(nowMs = Date.now()) {
  const istNow = nowMs + IST_OFFSET_MS;
  const dayMs = 24 * 60 * 60 * 1000;
  const nextMidnightIst = (Math.floor(istNow / dayMs) + 1) * dayMs;
  return Math.max(0, nextMidnightIst - istNow);
}

export function formatCountdown(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
}

// Matches server SOLID_OBSTACLES pixel-for-pixel
export const TREES = [
  // Town decorative trees
  { x: 2180, y: 1450, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 2944, y: 1450, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 2190, y: 1800, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 2934, y: 1800, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  // Wilderness trees
  { x: 1020, y: 740, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 1620, y: 700, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 2340, y: 660, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 2940, y: 690, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 3740, y: 760, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 4240, y: 820, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 1060, y: 1380, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 1680, y: 1320, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 3520, y: 1300, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 4140, y: 1560, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 980, y: 2080, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 1720, y: 2160, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 3480, y: 2180, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 4200, y: 2220, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
];

// Matches server Stone Ruins pillars pixel-for-pixel
export const RUIN_PILLARS = [
  { x: 460, y: 520, w: 32, h: 24 },
  { x: 920, y: 380, w: 32, h: 24 },
  { x: 4280, y: 420, w: 32, h: 24 },
  { x: 4680, y: 640, w: 32, h: 24 },
  { x: 420, y: 2740, w: 32, h: 24 },
  { x: 960, y: 2920, w: 32, h: 24 },
  { x: 4260, y: 2880, w: 32, h: 24 },
  { x: 4640, y: 2660, w: 32, h: 24 },
];

export const ROCKS = [
  { x: 1860, y: 1530, w: 34, h: 24, hit: { ox: 5, oy: 9, w: 24, h: 12 } },
  { x: 3320, y: 1490, w: 38, h: 26, hit: { ox: 6, oy: 10, w: 26, h: 12 } },
  { x: 2680, y: 1090, w: 34, h: 24, hit: { ox: 5, oy: 9, w: 24, h: 12 } },
  { x: 2480, y: 2310, w: 38, h: 26, hit: { ox: 6, oy: 10, w: 26, h: 12 } },
];

export const DUMMY_INIT = {
  x: 3140,
  y: 1680,
  w: 32,
  h: 42,
  hit: { ox: 8, oy: 24, w: 16, h: 16 },
  hurt: { ox: 5, oy: 2, w: 22, h: 38 },
  hurtTimer: 0,
};

export const EYE_OPEN_SVG =
  '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">' +
  '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/>' +
  '<circle cx="12" cy="12" r="3"/>' +
  '</svg>';

export const EYE_OFF_SVG =
  '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">' +
  '<path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a21.77 21.77 0 0 1 5.06-5.94"/>' +
  '<path d="M9.9 4.24A10.94 10.94 0 0 1 12 5c7 0 11 7 11 7a21.77 21.77 0 0 1-3.17 4.49"/>' +
  '<line x1="1" y1="1" x2="23" y2="23"/>' +
  '</svg>';

export const CLASSES = {
  basic_swordsman: {
    id: 'basic_swordsman',
    name: 'Basic Swordsman',
    shortName: 'Swordsman',
    speed: 235,
    starterWeapon: 'wooden_sword',
    starterArmor: 'swordsman_leather',
    blockColor: 'rgba(96, 165, 250, 0.92)',
  },
  archer: {
    id: 'archer',
    name: 'Archer',
    shortName: 'Archer',
    speed: 205,
    starterWeapon: 'wooden_bow',
    starterArmor: 'archer_leather',
    blockColor: 'rgba(96, 165, 250, 0.92)',
  },
  wizard: {
    id: 'wizard',
    name: 'Wizard',
    shortName: 'Wizard',
    speed: 188,
    starterWeapon: 'oak_staff',
    starterArmor: 'apprentice_robe',
    blockColor: 'rgba(192, 132, 252, 0.92)',
  },
};

export const ITEM_DEFS = {
  wooden_sword: {
    id: 'wooden_sword',
    name: 'Wooden Sword',
    shortName: 'W.Sword',
    type: 'weapon',
    classReq: 'basic_swordsman',
    damage: 3,
    damageType: 'physical',
    cooldown: 1.0,
    range: 46,
    color: '#38bdf8',
    desc: 'Starter blade. 3 physical dmg · 1.0s CD.',
  },
  stone_sword: {
    id: 'stone_sword',
    name: 'Stone Sword',
    shortName: 'S.Sword',
    type: 'weapon',
    classReq: 'basic_swordsman',
    damage: 5,
    damageType: 'physical',
    cooldown: 0.95,
    range: 50,
    price: 20,
    shop: 'weapon_shop',
    color: '#93c5fd',
    desc: 'Upgraded stone blade. 5 physical dmg · 0.95s CD · wider slash.',
  },
  iron_sword: {
    id: 'iron_sword',
    name: 'Iron Sword',
    shortName: 'I.Sword',
    type: 'weapon',
    classReq: 'basic_swordsman',
    damage: 6.5,
    damageType: 'physical',
    cooldown: 0.9,
    range: 54,
    price: 35,
    shop: 'weapon_shop',
    color: '#e2e8f0',
    desc: 'Forged iron blade. 6.5 physical dmg · 0.9s CD · heavy reach.',
  },
  wooden_bow: {
    id: 'wooden_bow',
    name: 'Wooden Bow',
    shortName: 'W.Bow',
    type: 'weapon',
    classReq: 'archer',
    damage: 3.5,
    damageType: 'physical',
    cooldown: 2.2,
    maxChargeSec: 2.5,
    minRange: 130,
    maxRange: 305,
    color: '#4ade80',
    desc: 'Agile starter bow. 3.5 physical dmg (+20% max charge) · 2.2s CD.',
  },
  reinforced_bow: {
    id: 'reinforced_bow',
    name: 'Reinforced Bow',
    shortName: 'R.Bow',
    type: 'weapon',
    classReq: 'archer',
    damage: 5.5,
    damageType: 'physical',
    cooldown: 2.0,
    maxChargeSec: 2.5,
    minRange: 150,
    maxRange: 340,
    price: 20,
    shop: 'weapon_shop',
    color: '#86efac',
    desc: 'Upgraded iron-limb bow. 5.5 physical dmg (6.6 max charge) · 2.0s CD.',
  },
  shredder_bow: {
    id: 'shredder_bow',
    name: 'Shredder Bow',
    shortName: 'ShredBow',
    type: 'weapon',
    classReq: 'archer',
    damage: 5.5,
    damageType: 'physical',
    cooldown: 2.0,
    maxChargeSec: 2.5,
    minRange: 150,
    maxRange: 340,
    pierceCount: 1,
    price: 45,
    shop: 'weapon_shop',
    color: '#facc15',
    desc: 'Same stats as Reinforced Bow (5.5 dmg, 6.6 max charge, 2.0s CD) + pierces 1 mob.',
  },
  oak_staff: {
    id: 'oak_staff',
    name: 'Oak Staff',
    shortName: 'Staff',
    type: 'weapon',
    classReq: 'wizard',
    element: 'arcane',
    projectileKind: 'arcane_bolt',
    damage: 5.0,
    damageType: 'magical',
    cooldown: 1.55,
    range: 285,
    splashRadius: 48,
    color: '#c084fc',
    desc: 'Arcane element. 5.0 magic dmg · 1.55s CD · wide splash burst.',
  },
  ember_staff: {
    id: 'ember_staff',
    name: 'Ember Staff',
    shortName: 'Ember',
    type: 'weapon',
    classReq: 'wizard',
    element: 'fire',
    projectileKind: 'fire_bolt',
    damage: 6.5,
    damageType: 'magical',
    cooldown: 1.45,
    range: 300,
    splashRadius: 54,
    price: 25,
    shop: 'weapon_shop',
    color: '#fb923c',
    desc: 'Fire element. 6.5 magic dmg · 1.45s CD · fiery splash burst.',
  },
  tide_staff: {
    id: 'tide_staff',
    name: 'Tide Staff',
    shortName: 'Tide',
    type: 'weapon',
    classReq: 'wizard',
    element: 'water',
    projectileKind: 'water_bolt',
    damage: 8.0,
    damageType: 'magical',
    cooldown: 1.3,
    range: 325,
    splashRadius: 62,
    price: 45,
    shop: 'weapon_shop',
    color: '#38bdf8',
    desc: 'Water element. 8.0 magic dmg · 1.3s CD · huge tidal splash.',
  },

  // Starter Armors
  swordsman_leather: {
    id: 'swordsman_leather',
    name: 'Leather Armor',
    shortName: 'Leather',
    type: 'armor',
    classReq: 'basic_swordsman',
    physicalReduction: 0.02,
    magicalReduction: 0.0,
    bonusHp: 0,
    speedMult: 1,
    color: '#38bdf8',
    desc: 'Swordsman armor. Reduces physical dmg by 2%.',
  },
  archer_leather: {
    id: 'archer_leather',
    name: 'Ranger Leather',
    shortName: 'R.Leather',
    type: 'armor',
    classReq: 'archer',
    physicalReduction: 0.02,
    magicalReduction: 0.0,
    bonusHp: 0,
    speedMult: 1,
    color: '#4ade80',
    desc: 'Archer armor. Reduces physical dmg by 2%.',
  },
  apprentice_robe: {
    id: 'apprentice_robe',
    name: 'Apprentice Robe',
    shortName: 'Robe',
    type: 'armor',
    classReq: 'wizard',
    physicalReduction: 0.0,
    magicalReduction: 0.05,
    bonusHp: 0,
    speedMult: 1,
    color: '#c084fc',
    desc: 'Wizard robe. Reduces magical dmg by 5%.',
  },

  // Armoury Upgrades (2 per class)
  chainmail_vest: {
    id: 'chainmail_vest',
    name: 'Chainmail Vest',
    shortName: 'Chainmail',
    type: 'armor',
    classReq: 'basic_swordsman',
    physicalReduction: 0.1,
    magicalReduction: 0.04,
    bonusHp: 0,
    speedMult: 1,
    price: 35,
    shop: 'armoury',
    color: '#94a3b8',
    desc: 'Swordsman Armoury. 10% Phys · 4% Magic reduction.',
  },
  knight_plate: {
    id: 'knight_plate',
    name: 'Knight Plate',
    shortName: 'K.Plate',
    type: 'armor',
    classReq: 'basic_swordsman',
    physicalReduction: 0.18,
    magicalReduction: 0.06,
    bonusHp: 20,
    speedMult: 1,
    price: 65,
    shop: 'armoury',
    color: '#e2e8f0',
    desc: 'Swordsman Armoury. 18% Phys · 6% Magic · +20 Max HP.',
  },
  scout_tunic: {
    id: 'scout_tunic',
    name: 'Scout Tunic',
    shortName: 'S.Tunic',
    type: 'armor',
    classReq: 'archer',
    physicalReduction: 0.08,
    magicalReduction: 0.04,
    bonusHp: 0,
    speedMult: 1.12,
    price: 35,
    shop: 'armoury',
    color: '#4ade80',
    desc: 'Archer Armoury. 8% Phys · 4% Magic · +12% Move Speed.',
  },
  windstrider_cloak: {
    id: 'windstrider_cloak',
    name: 'Windstrider Cloak',
    shortName: 'W.Cloak',
    type: 'armor',
    classReq: 'archer',
    physicalReduction: 0.14,
    magicalReduction: 0.08,
    bonusHp: 0,
    speedMult: 1.22,
    price: 65,
    shop: 'armoury',
    color: '#2dd4bf',
    desc: 'Archer Armoury. 14% Phys · 8% Magic · +22% Move Speed.',
  },
  scholar_mantle: {
    id: 'scholar_mantle',
    name: 'Scholar Mantle',
    shortName: 'Mantle',
    type: 'armor',
    classReq: 'wizard',
    physicalReduction: 0.06,
    magicalReduction: 0.14,
    bonusHp: 10,
    speedMult: 1,
    price: 35,
    shop: 'armoury',
    color: '#a855f7',
    desc: 'Wizard Armoury. 6% Phys · 14% Magic · +10 Max HP.',
  },
  archmage_vestment: {
    id: 'archmage_vestment',
    name: 'Archmage Vestment',
    shortName: 'Archmage',
    type: 'armor',
    classReq: 'wizard',
    physicalReduction: 0.1,
    magicalReduction: 0.24,
    bonusHp: 25,
    speedMult: 1,
    price: 65,
    shop: 'armoury',
    color: '#e879f9',
    desc: 'Wizard Armoury. 10% Phys · 24% Magic · +25 Max HP.',
  },

  health_potion: {
    id: 'health_potion',
    name: 'Health Potion',
    shortName: 'Potion',
    type: 'consumable',
    effect: 'heal',
    classReq: null,
    price: 30,
    shop: 'potion_shop',
    maxStack: POTION_MAX_STACK,
    healAmount: 25,
    color: '#fb7185',
    desc: 'Restores 25 HP instantly. Stacks up to 3. Usable via hotbar (1-5).',
  },
  speed_potion: {
    id: 'speed_potion',
    name: 'Speed Potion',
    shortName: 'SpdPot',
    type: 'consumable',
    effect: 'speed',
    classReq: null,
    price: 30,
    shop: 'potion_shop',
    maxStack: POTION_MAX_STACK,
    speedMult: SPEED_POTION_MULT,
    durationSec: SPEED_POTION_DURATION_SEC,
    color: '#38bdf8',
    desc: 'Grants +35% movement speed for 12s. Stacks up to 3. Usable via hotbar (1-5).',
  },
};

export const UNARMED_WEAPON = {
  id: 'unarmed',
  name: 'Fists',
  damage: 1,
  damageType: 'physical',
  cooldown: 1.0,
  range: 38,
  isUnarmed: true,
};

export const NO_ARMOR = {
  id: 'none',
  name: 'No Armor',
  physicalReduction: 0,
  magicalReduction: 0,
  bonusHp: 0,
  speedMult: 1,
};

export const MOB_VISUALS = {
  slime_E: {
    kind: 'slime',
    tier: 'E',
    label: '[E] Slime',
    maxHp: 25,
    xpReward: 10,
    coinDrop: 1,
    radius: 13,
    minSafeZoneDist: 40,
    bodyColor: '#4ade80',
    rimColor: '#166534',
    glossColor: '#dcfce7',
    minimapColor: '#4ade80',
  },
  slime_D: {
    kind: 'slime',
    tier: 'D',
    label: '[D] Slime',
    maxHp: 55,
    xpReward: 26,
    coinDrop: 3,
    radius: 16,
    minSafeZoneDist: 180,
    bodyColor: '#38bdf8',
    rimColor: '#0369a1',
    glossColor: '#e0f2fe',
    minimapColor: '#38bdf8',
  },
  slime_C: {
    kind: 'slime',
    tier: 'C',
    label: '[C] Slime',
    maxHp: 95,
    xpReward: 65,
    coinDrop: 8,
    radius: 18,
    minSafeZoneDist: 720,
    bodyColor: '#a855f7',
    rimColor: '#4c1d95',
    glossColor: '#f3e8ff',
    minimapColor: '#c084fc',
  },
  spider_E: {
    kind: 'spider',
    tier: 'E',
    label: '[E] Spider',
    maxHp: 45,
    xpReward: 40,
    coinDrop: 6,
    radius: 15,
    minSafeZoneDist: 420,
    bodyColor: '#581c87',
    rimColor: '#090d16',
    accentColor: '#ef4444',
    minimapColor: '#f43f5e',
  },
  spider_D: {
    kind: 'spider',
    tier: 'D',
    label: '[D] Spider',
    maxHp: 85,
    xpReward: 80,
    coinDrop: 10,
    radius: 17,
    minSafeZoneDist: 740,
    bodyColor: '#9f1239',
    rimColor: '#0f172a',
    accentColor: '#facc15',
    minimapColor: '#fb7185',
  },
  golem_E: {
    kind: 'golem',
    tier: 'E',
    label: '[E] Stone Golem',
    maxHp: 140,
    xpReward: 110,
    coinDrop: 14,
    radius: 21,
    minSafeZoneDist: 760,
    bodyColor: '#64748b',
    rimColor: '#1e293b',
    glossColor: '#cbd5e1',
    minimapColor: '#e2e8f0',
  },
};

export function isMeleeWeapon(w) {
  return Boolean(w.isUnarmed || w.id === 'wooden_sword' || w.id === 'stone_sword' || w.id === 'iron_sword');
}

export function isBowWeapon(w) {
  return w.id === 'wooden_bow' || w.id === 'reinforced_bow' || w.id === 'shredder_bow';
}

export function isStaffWeapon(w) {
  return w.id === 'oak_staff' || w.id === 'ember_staff' || w.id === 'tide_staff';
}

export function ceilCoins(val) {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.ceil(num);
}

export function isPointInSafeZone(x, y, pad = 0) {
  return (
    x >= SAFE_ZONE.x - pad &&
    x <= SAFE_ZONE.x + SAFE_ZONE.w + pad &&
    y >= SAFE_ZONE.y - pad &&
    y <= SAFE_ZONE.y + SAFE_ZONE.h + pad
  );
}

export function distanceOutsideSafeZone(x, y) {
  const dx = Math.max(SAFE_ZONE.x - x, 0, x - (SAFE_ZONE.x + SAFE_ZONE.w));
  const dy = Math.max(SAFE_ZONE.y - y, 0, y - (SAFE_ZONE.y + SAFE_ZONE.h));
  return Math.hypot(dx, dy);
}

export function getZoneInfo(x, y) {
  if (isPointInSafeZone(x, y, 0)) return { label: 'SAFE TOWN', danger: false };
  const dOut = distanceOutsideSafeZone(x, y);
  if (dOut < 180) return { label: 'OUTSKIRTS (E)', danger: true };
  if (dOut < 420) return { label: 'MID WILDS (D)', danger: true };
  if (dOut < 720) return { label: 'DEEP WILDS (SPIDERS)', danger: true };
  return { label: 'STONE RUINS (C/D/GOLEM)', danger: true };
}

export function getItemSvg(itemId, size = 28) {
  if (itemId === 'coin') {
    return (
      `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">` +
      '<circle cx="16" cy="16" r="11" fill="#b45309"/>' +
      '<circle cx="16" cy="16" r="8.5" fill="#fbbf24"/>' +
      '<circle cx="13" cy="13" r="3" fill="#fef08a"/>' +
      '</svg>'
    );
  }
  if (itemId === 'health_potion') {
    return (
      `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">` +
      '<rect x="13" y="4" width="6" height="4" rx="1" fill="#a16207"/>' +
      '<rect x="12" y="7.5" width="8" height="3" rx="1" fill="#cbd5e1"/>' +
      '<path d="M13 10.5 L19 10.5 L24 18 C25.5 22.5, 22.5 27.5, 16 27.5 C9.5 27.5, 6.5 22.5, 8 18 Z" fill="#991b1b" stroke="#fecaca" stroke-width="1.4"/>' +
      '<path d="M10 19.5 C12 21, 20 21, 22 19.5 C23 23, 20.5 26, 16 26 C11.5 26, 9 23, 10 19.5 Z" fill="#ef4444"/>' +
      '<circle cx="12.5" cy="18" r="2" fill="rgba(255,255,255,0.45)"/>' +
      '</svg>'
    );
  }
  if (itemId === 'speed_potion') {
    return (
      `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">` +
      '<rect x="13" y="4" width="6" height="4" rx="1" fill="#0369a1"/>' +
      '<rect x="12" y="7.5" width="8" height="3" rx="1" fill="#e0f2fe"/>' +
      '<path d="M13 10.5 L19 10.5 L24 18 C25.5 22.5, 22.5 27.5, 16 27.5 C9.5 27.5, 6.5 22.5, 8 18 Z" fill="#075985" stroke="#bae6fd" stroke-width="1.4"/>' +
      '<path d="M10 19.5 C12 21, 20 21, 22 19.5 C23 23, 20.5 26, 16 26 C11.5 26, 9 23, 10 19.5 Z" fill="#38bdf8"/>' +
      '<polygon points="17,13 12,20 16,20 15,25 21,18 17,18" fill="#fef08a"/>' +
      '</svg>'
    );
  }
  if (itemId === 'wooden_sword') {
    return (
      `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">` +
      '<rect x="14" y="4" width="4" height="17" rx="1" fill="#d4a373" transform="rotate(35 16 16)"/>' +
      '<rect x="10" y="19" width="12" height="3.2" rx="1" fill="#5c3a1a" transform="rotate(35 16 16)"/>' +
      '<rect x="14.5" y="22" width="3" height="6" rx="1" fill="#3b2416" transform="rotate(35 16 16)"/>' +
      '</svg>'
    );
  }
  if (itemId === 'stone_sword') {
    return (
      `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">` +
      '<polygon points="16,2 19,7 18.5,20 13.5,20 13,7" fill="#cbd5e1" stroke="#64748b" stroke-width="1" transform="rotate(35 16 16)"/>' +
      '<rect x="9.5" y="19" width="13" height="3.5" rx="1" fill="#334155" transform="rotate(35 16 16)"/>' +
      '<rect x="14.5" y="22.5" width="3" height="6" rx="1" fill="#78350f" transform="rotate(35 16 16)"/>' +
      '</svg>'
    );
  }
  if (itemId === 'iron_sword') {
    return (
      `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">` +
      '<polygon points="16,1 20,7 19,20 13,20 12,7" fill="#f8fafc" stroke="#475569" stroke-width="1.2" transform="rotate(35 16 16)"/>' +
      '<rect x="9" y="19" width="14" height="4" rx="1" fill="#facc15" transform="rotate(35 16 16)"/>' +
      '<rect x="14.5" y="23" width="3" height="6" rx="1" fill="#334155" transform="rotate(35 16 16)"/>' +
      '</svg>'
    );
  }
  if (itemId === 'wooden_bow') {
    return (
      `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">` +
      '<path d="M12 5 C24 10, 24 22, 12 27" fill="none" stroke="#b45309" stroke-width="3.2" stroke-linecap="round"/>' +
      '<line x1="12" y1="6" x2="12" y2="26" stroke="#e2e8f0" stroke-width="1.3"/>' +
      '<line x1="7" y1="16" x2="24" y2="16" stroke="#d4a373" stroke-width="2"/>' +
      '<polygon points="27,16 21,12.5 21,19.5" fill="#e2e8f0"/>' +
      '</svg>'
    );
  }
  if (itemId === 'reinforced_bow') {
    return (
      `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">` +
      '<path d="M11 4 C25 9, 25 23, 11 28" fill="none" stroke="#475569" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M11 4 C24 9, 24 23, 11 28" fill="none" stroke="#86efac" stroke-width="1.6" stroke-linecap="round"/>' +
      '<line x1="11" y1="5" x2="11" y2="27" stroke="#f8fafc" stroke-width="1.4"/>' +
      '<line x1="6" y1="16" x2="25" y2="16" stroke="#cbd5e1" stroke-width="2.2"/>' +
      '<polygon points="28,16 22,12 22,20" fill="#4ade80"/>' +
      '</svg>'
    );
  }
  if (itemId === 'shredder_bow') {
    return (
      `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">` +
      '<path d="M11 4 C26 9, 26 23, 11 28" fill="none" stroke="#78350f" stroke-width="4.2" stroke-linecap="round"/>' +
      '<path d="M11 4 C24 9, 24 23, 11 28" fill="none" stroke="#facc15" stroke-width="1.8" stroke-linecap="round"/>' +
      '<line x1="11" y1="5" x2="11" y2="27" stroke="#fef08a" stroke-width="1.4"/>' +
      '<line x1="6" y1="16" x2="26" y2="16" stroke="#facc15" stroke-width="2.4"/>' +
      '<polygon points="29,16 22,11.5 22,20.5" fill="#facc15"/>' +
      '</svg>'
    );
  }
  if (itemId === 'oak_staff') {
    return (
      `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">` +
      '<rect x="14.5" y="10" width="3.5" height="18" rx="1.5" fill="#713f12"/>' +
      '<circle cx="16.2" cy="8.5" r="5.5" fill="rgba(192,132,252,0.35)"/>' +
      '<circle cx="16.2" cy="8.5" r="3.6" fill="#c084fc"/>' +
      '<circle cx="15.2" cy="7.5" r="1.4" fill="#e0f2fe"/>' +
      '</svg>'
    );
  }
  if (itemId === 'ember_staff') {
    return (
      `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">` +
      '<rect x="14.5" y="10" width="3.5" height="18" rx="1.5" fill="#7c2d12"/>' +
      '<circle cx="16.2" cy="8.5" r="5.8" fill="rgba(251,146,60,0.4)"/>' +
      '<circle cx="16.2" cy="8.5" r="3.8" fill="#f97316"/>' +
      '<circle cx="15.4" cy="7.6" r="1.6" fill="#fef08a"/>' +
      '</svg>'
    );
  }
  if (itemId === 'tide_staff') {
    return (
      `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">` +
      '<rect x="14.5" y="10" width="3.5" height="18" rx="1.5" fill="#1e3a8a"/>' +
      '<circle cx="16.2" cy="8.5" r="6" fill="rgba(56,189,248,0.42)"/>' +
      '<circle cx="16.2" cy="8.5" r="3.8" fill="#0ea5e9"/>' +
      '<circle cx="15.4" cy="7.6" r="1.6" fill="#e0f2fe"/>' +
      '</svg>'
    );
  }
  if (itemId === 'chainmail_vest' || itemId === 'knight_plate') {
    const body = itemId === 'knight_plate' ? '#cbd5e1' : '#64748b';
    const trim = itemId === 'knight_plate' ? '#facc15' : '#e2e8f0';
    return (
      `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">` +
      `<path d="M8 7 L13 5 L16 8 L19 5 L24 7 L26 14 L22 16 L21 26 L11 26 L10 16 L6 14 Z" fill="${body}" stroke="${trim}" stroke-width="1.5"/>` +
      `<rect x="14.5" y="10" width="3" height="14" fill="${trim}"/>` +
      '</svg>'
    );
  }
  if (itemId === 'scout_tunic' || itemId === 'windstrider_cloak') {
    const body = itemId === 'windstrider_cloak' ? '#0f766e' : '#15803d';
    const trim = itemId === 'windstrider_cloak' ? '#5eead4' : '#86efac';
    return (
      `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">` +
      `<path d="M9 7 L13 6 L16 9 L19 6 L23 7 L25 14 L21 15 L23 26 L9 26 L11 15 L7 14 Z" fill="${body}" stroke="${trim}" stroke-width="1.5"/>` +
      `<rect x="11" y="19" width="10" height="3" fill="#422006"/>` +
      '</svg>'
    );
  }
  if (itemId === 'scholar_mantle' || itemId === 'archmage_vestment') {
    const body = itemId === 'archmage_vestment' ? '#6b21a8' : '#4c1d95';
    const trim = itemId === 'archmage_vestment' ? '#f472b6' : '#c084fc';
    return (
      `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">` +
      `<path d="M9 6 L16 8 L23 6 L26 14 L21 15 L23 27 L9 27 L11 15 L6 14 Z" fill="${body}" stroke="${trim}" stroke-width="1.5"/>` +
      `<rect x="14.5" y="8" width="3" height="19" fill="#facc15"/>` +
      '</svg>'
    );
  }
  if (itemId === 'swordsman_leather') {
    return (
      `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">` +
      '<path d="M9 7 L13 6 L16 9 L19 6 L23 7 L25 13 L21 15 L21 26 L11 26 L11 15 L7 13 Z" fill="#8b5a2b" stroke="#38bdf8" stroke-width="1.4"/>' +
      '<rect x="11" y="19" width="10" height="3" fill="#4a2e14"/>' +
      '<rect x="14.5" y="19" width="3" height="3" fill="#facc15"/>' +
      '</svg>'
    );
  }
  if (itemId === 'archer_leather') {
    return (
      `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">` +
      '<path d="M9 7 L13 6 L16 9 L19 6 L23 7 L25 13 L21 15 L21 26 L11 26 L11 15 L7 13 Z" fill="#166534" stroke="#4ade80" stroke-width="1.4"/>' +
      '<rect x="11" y="19" width="10" height="3" fill="#5c3a1a"/>' +
      '<rect x="14.5" y="19" width="3" height="3" fill="#e2e8f0"/>' +
      '</svg>'
    );
  }
  if (itemId === 'apprentice_robe') {
    return (
      `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">` +
      '<path d="M10 6 L16 8 L22 6 L25 14 L21 15 L23 27 L9 27 L11 15 L7 14 Z" fill="#4c1d95" stroke="#c084fc" stroke-width="1.4"/>' +
      '<rect x="14.5" y="8" width="3" height="19" fill="#facc15"/>' +
      '</svg>'
    );
  }
  return (
    `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">` +
    '<rect x="8" y="8" width="16" height="16" rx="4" fill="#475569"/>' +
    '</svg>'
  );
}

export function makeUid(prefix = 'itm') {
  try {
    if (window.crypto?.randomUUID) return `${prefix}_${window.crypto.randomUUID().slice(0, 10)}`;
  } catch {}
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createStarterInventory(classId) {
  const cls = CLASSES[classId] || CLASSES.basic_swordsman;
  const weaponUid = makeUid('itm');
  const armorUid = makeUid('itm');
  return {
    inventory: [
      { uid: weaponUid, itemId: cls.starterWeapon, starter: true, qty: 1 },
      { uid: armorUid, itemId: cls.starterArmor, starter: true, qty: 1 },
    ],
    equipped: { weapon: weaponUid, armor: armorUid },
  };
}

export function stripOldStarterGear(inventory, prevClassId) {
  const prevCls = CLASSES[prevClassId];
  let removedLegacyW = false;
  let removedLegacyA = false;
  const hadExplicit = inventory.some((it) => it.starter);
  return inventory.filter((it) => {
    if (it.starter) return false;
    if (!hadExplicit && prevCls) {
      if (!removedLegacyW && it.itemId === prevCls.starterWeapon) { removedLegacyW = true; return false; }
      if (!removedLegacyA && it.itemId === prevCls.starterArmor) { removedLegacyA = true; return false; }
    }
    return true;
  });
}

export function getXpToNext(level) {
  return Math.round(100 * Math.pow(Math.max(1, Math.floor(Number(level) || 1)), 1.5));
}

export function getTotalXp(level, xp) {
  const safeLevel = Math.max(1, Math.floor(Number(level) || 1));
  let total = 0;
  for (let l = 1; l < safeLevel; l += 1) total += getXpToNext(l);
  return total + Math.max(0, Math.floor(Number(xp) || 0));
}

export function xpToLevelProgress(totalXp) {
  let rem = Math.max(0, Math.floor(Number(totalXp) || 0));
  let level = 1;
  while (level < 999) {
    const req = getXpToNext(level);
    if (rem < req) break;
    rem -= req;
    level += 1;
  }
  return { level, xp: rem, xpToNext: getXpToNext(level) };
}

export function getShieldReductionPct(level) {
  return Math.min(SHIELD_CAP_PCT, 10 + Math.max(0, Math.floor(Number(level) || 1) - 1));
}

export function getHpBarColor(ratio) {
  if (ratio > 0.5) return '#4ade80';
  if (ratio > 0.25) return '#facc15';
  return '#f87171';
}

export function getBowRange(w, chargeSec) {
  const maxC = w.maxChargeSec || 2.5;
  const ratio = Math.min(maxC, Math.max(0, chargeSec)) / maxC;
  return w.minRange + ratio * (w.maxRange - w.minRange);
}

export function getSwordsmanAngle(p) {
  if (p.useAimAngle && Number.isFinite(p.aimAngle)) return p.aimAngle;
  return { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[p.facing || 'right'];
}

export function getHitbox(ent) {
  return { x: ent.x + ent.hit.ox, y: ent.y + ent.hit.oy, w: ent.hit.w, h: ent.hit.h };
}

export function getHurtbox(ent) {
  const box = ent.hurt || ent.hit;
  return { x: ent.x + box.ox, y: ent.y + box.oy, w: box.w, h: box.h };
}

export function expandRect(r, pad) {
  return { x: r.x - pad, y: r.y - pad, w: r.w + pad * 2, h: r.h + pad * 2 };
}

export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function segmentIntersectsRect(x1, y1, x2, y2, r) {
  let t0 = 0;
  let t1 = 1;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const checks = [[-dx, x1 - r.x], [dx, r.x + r.w - x1], [-dy, y1 - r.y], [dy, r.y + r.h - y1]];
  for (const [p, q] of checks) {
    if (p === 0) { if (q < 0) return false; }
    else {
      const t = q / p;
      if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
      else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
  }
  return t0 <= t1;
}

export function readJson(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); } catch { return fallback; }
}

export function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function getOrCreateTabId() {
  try {
    const existing = sessionStorage.getItem(TAB_ID_KEY);
    if (existing) return existing;
    const fresh = window.crypto?.randomUUID
      ? `tab_${window.crypto.randomUUID().slice(0, 12)}`
      : `tab_${Math.random().toString(36).slice(2, 12)}_${Date.now().toString(36)}`;
    sessionStorage.setItem(TAB_ID_KEY, fresh);
    return fresh;
  } catch {
    return `tab_${Math.random().toString(36).slice(2, 12)}_${Date.now().toString(36)}`;
  }
}

export async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function getLockoutState() {
  const state = readJson(LOCKOUT_KEY, { attempts: 0, lockedUntil: 0 });
  if (state.lockedUntil && Date.now() >= state.lockedUntil) {
    const reset = { attempts: 0, lockedUntil: 0 };
    writeJson(LOCKOUT_KEY, reset);
    return reset;
  }
  return state;
}

export function recordFailedAttempt() {
  const state = getLockoutState();
  const attempts = state.attempts + 1;
  const lockedUntil = attempts >= MAX_LOGIN_ATTEMPTS ? Date.now() + LOCKOUT_DURATION_MS : 0;
  const next = { attempts, lockedUntil };
  writeJson(LOCKOUT_KEY, next);
  return next;
}

export function clearLockoutState() {
  writeJson(LOCKOUT_KEY, { attempts: 0, lockedUntil: 0 });
}

export function formatDuration(ms) {
  const totalSec = Math.max(1, Math.ceil(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return min > 0 ? `${min}m ${sec}s` : `${sec}s`;
}

export function normalizeUsername(name) {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function loadAccounts() { return readJson(ACCOUNTS_KEY, {}); }
export function saveAccounts(accounts) { writeJson(ACCOUNTS_KEY, accounts); }
export function loadTakenUsernames() { return readJson(TAKEN_USERNAMES_KEY, {}); }
export function saveTakenUsernames(registry) { writeJson(TAKEN_USERNAMES_KEY, registry); }

export function loadAuthenticatedProfile() {
  const session = readJson(ACTIVE_SESSION_KEY, null);
  const accounts = loadAccounts();
  if (session?.accountId && accounts[session.accountId]?.googleVerified) return accounts[session.accountId];
  return null;
}

export function persistAccount(acct) {
  const accounts = loadAccounts();
  accounts[acct.accountId] = acct;
  saveAccounts(accounts);
  writeJson(ACTIVE_SESSION_KEY, { accountId: acct.accountId });
}
