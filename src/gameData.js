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
export const PALADIN_SHIELD_CAP_PCT = 40;
export const COMBAT_TAG_MS = 15000;
export const QUEST_REFRESH_MS = 20 * 60 * 1000;
export const AFK_COIN_INTERVAL_SEC = 60;
export const AFK_COIN_REWARD = 3;
export const DEATH_ANIM_SEC = 0.85;
export const REMOTE_DEATH_ANIM_SEC = 1.1;
export const STALE_PLAYER_MS = 45000;
export const HEARTBEAT_INTERVAL_SEC = 2.5;
export const KILL_CREDIT_WINDOW_MS = 30000;
export const MAX_BAG_ITEMS = 24;
export const HOTBAR_SLOTS = 5;
export const MAX_PETS = 5;
export const POTION_MAX_STACK = 3;
export const SPIDER_WEB_MAX_HP = 10;
export const SPEED_POTION_MULT = 1.35;
export const SPEED_POTION_DURATION_SEC = 45;
export const INVIS_POTION_DURATION_SEC = 30;
export const ARCHER_UNLOCK_LEVEL = 2;
export const ARCHER_UNLOCK_COINS = 25;
export const WIZARD_UNLOCK_LEVEL = 5;
export const WIZARD_UNLOCK_COINS = 100;
export const TAMER_UNLOCK_LEVEL = 10;
export const TAMER_UNLOCK_COINS = 1000;
export const PALADIN_UNLOCK_LEVEL = 15;
export const PALADIN_UNLOCK_COINS = 1500;
export const PALADIN_SKILL_COOLDOWN_SEC = 30;
export const PALADIN_BUFF_DURATION_SEC = 6;
export const PALADIN_BUFF_REDUCTION = 0.25;
export const ASSASSIN_UNLOCK_LEVEL = 20;
export const ASSASSIN_UNLOCK_COINS = 2500;
export const ASSASSIN_SKILL_COOLDOWN_SEC = 18;
export const ASSASSIN_STEALTH_DURATION_SEC = 5;
export const ASSASSIN_STEALTH_SPEED_MULT = 1.30;
export const ASSASSIN_BASE_EVASION = 0.15;
export const ASSASSIN_STEALTH_EVASION_BONUS = 0.25;
export const ASSASSIN_CRIT_MULT = 1.85;
export const ASSASSIN_AMBUSH_CRIT_MULT = 2.0;

export const VIEW_W = 960;
export const VIEW_H = 540;
export const TILE = 32;
export const WORLD_W = 7600;
export const WORLD_H = 5000;
export const WORLD_BORDER = { x: 48, y: 48, w: WORLD_W - 96, h: WORLD_H - 96 };
export const TOWN_CENTER = { x: 3800, y: 2500 };
export const PLAZA_FOUNTAIN = { x: 4000, y: 2480 };
export const SAFE_ZONE = { x: 2960, y: 2040, w: 1680, h: 920 };
export const ARENA_ZONE = { x: 3040, y: 2170, w: 620, h: 620 };
export const ARENA_INNER = {
  minX: ARENA_ZONE.x + 20,
  maxX: ARENA_ZONE.x + ARENA_ZONE.w - 52,
  minY: ARENA_ZONE.y + 20,
  maxY: ARENA_ZONE.y + ARENA_ZONE.h - 60,
};
export const ARENA_SPAWN_P1 = { x: ARENA_ZONE.x + 100, y: ARENA_ZONE.y + 290 };
export const ARENA_SPAWN_P2 = { x: ARENA_ZONE.x + ARENA_ZONE.w - 132, y: ARENA_ZONE.y + 290 };
export const DUEL_BOX = { x: 3678, y: 2450, w: 84, h: 100 };
export const AFK_ZONE = { x: 4512, y: 2064, w: 104, h: 82 };
export const SPAWN_POS = { x: 3984, y: 2556 };

export const SHOPS = [
  {
    id: 'weapon_shop',
    name: 'Garrick\'s Forge Stall',
    keeperName: 'Garrick the Forgemaster',
    keeperKind: 'smith',
    greeting: 'Welcome, traveler! I\'m Garrick. Forged steel, staffs, holy blades, and twin daggers on the rack—want to buy something?',
    subtitle: 'Upgraded weapons, staffs, holy arms & daggers in increasing strength.',
    x: 4170,
    y: 2295,
    w: 96,
    h: 68,
    doorX: 4218,
    doorY: 2376,
    interactRadius: 76,
    roofColor: '#1d4ed8',
    roofTrim: '#93c5fd',
    signText: 'WEAPONS',
  },
  {
    id: 'potion_shop',
    name: 'Mirella\'s Apothecary',
    keeperName: 'Mirella the Apothecary',
    keeperKind: 'alchemist',
    greeting: 'Ah, a customer! I\'m Mirella. Health, Speed (LVL 3), and Invisibility (LVL 5) brews—want to buy something?',
    subtitle: 'Health, Speed & Invisibility potions (stacks up to 3 in bag).',
    x: 4370,
    y: 2295,
    w: 96,
    h: 68,
    doorX: 4418,
    doorY: 2376,
    interactRadius: 76,
    roofColor: '#be123c',
    roofTrim: '#fda4af',
    signText: 'POTIONS',
  },
  {
    id: 'armoury',
    name: 'Thorne\'s Armoury Stall',
    keeperName: 'Thorne the Ironclad',
    keeperKind: 'armourer',
    greeting: 'Step right up! I\'m Thorne. Plate, cloaks, harnesses, holy armor, and shadow shrouds—want to buy something?',
    subtitle: 'Class armor with unique defense, HP, speed & evasion perks.',
    x: 4270,
    y: 2645,
    w: 96,
    h: 64,
    doorX: 4318,
    doorY: 2721,
    interactRadius: 76,
    roofColor: '#475569',
    roofTrim: '#e2e8f0',
    signText: 'ARMOURY',
  },
];

export const QUEST_MASTER = {
  id: 'quest_master',
  name: 'Elder Aldric',
  x: 3860,
  y: 2645,
  w: 84,
  h: 42,
  standX: 3902,
  standY: 2699,
  interactRadius: 84,
  signText: 'QUESTS',
};

export const QUEST_DEFS = {
  slime_e_patrol: { id: 'slime_e_patrol', tier: 'early', title: 'Slime Patrol', targetType: 'slime_E', targetLabel: '[E] Slimes', targetCount: 4, coinReward: 15, xpReward: 45, desc: 'Defeat 4 E-Tier Slimes outside the town gates.' },
  slime_e_sweep: { id: 'slime_e_sweep', tier: 'early', title: 'Outskirts Sweep', targetType: 'slime_E', targetLabel: '[E] Slimes', targetCount: 7, coinReward: 25, xpReward: 75, desc: 'Clear out 7 E-Tier Slimes roaming the outskirts.' },
  slime_d_threat: { id: 'slime_d_threat', tier: 'early', title: 'Azure Menace', targetType: 'slime_D', targetLabel: '[D] Slimes', targetCount: 3, coinReward: 30, xpReward: 110, desc: 'Hunt down 3 tougher D-Tier Blue Slimes in the mid wilds.' },
  spider_e_web: { id: 'spider_e_web', tier: 'early', title: 'Web Breaker', targetType: 'spider_E', targetLabel: '[E] Spiders', targetCount: 3, coinReward: 38, xpReward: 145, desc: 'Defeat 3 E-Tier Spiders lurking in the deep wilds.' },
  slime_c_purge: { id: 'slime_c_purge', tier: 'mid', title: 'Amethyst Purge', targetType: 'slime_C', targetLabel: '[C] Slimes', targetCount: 3, coinReward: 60, xpReward: 240, desc: 'Shatter 3 C-Tier Purple Slimes in the Stone Ruins.' },
  spider_d_fang: { id: 'spider_d_fang', tier: 'mid', title: 'Crimson Fangs', targetType: 'spider_D', targetLabel: '[D] Spiders', targetCount: 3, coinReward: 75, xpReward: 290, desc: 'Eliminate 3 D-Tier Spiders stalking the Stone Ruins.' },
  golem_e_stone: { id: 'golem_e_stone', tier: 'mid', title: 'Stone Breaker', targetType: 'golem_E', targetLabel: '[E] Stone Golems', targetCount: 2, coinReward: 85, xpReward: 320, desc: 'Defeat 2 E-Tier Stone Golems guarding the ruins.' },
  golem_e_quake: { id: 'golem_e_quake', tier: 'mid', title: 'Ruin Wardens', targetType: 'golem_E', targetLabel: '[E] Stone Golems', targetCount: 4, coinReward: 140, xpReward: 510, desc: 'Topple 4 E-Tier Stone Golems across the ruined ring.' },
  slime_b_monarch: { id: 'slime_b_monarch', tier: 'late', title: 'Golden Crown Hunt', targetType: 'slime_B', targetLabel: '[B] Slimes', targetCount: 2, coinReward: 135, xpReward: 480, desc: 'Defeat 2 crowned B-Tier Slimes inside the Cursed Marsh.' },
  spider_c_shadow: { id: 'spider_c_shadow', tier: 'late', title: 'Frostweaver Cull', targetType: 'spider_C', targetLabel: '[C] Spiders', targetCount: 2, coinReward: 150, xpReward: 530, desc: 'Slay 2 lethal C-Tier Spiders in the outer marsh.' },
  golem_d_titan: { id: 'golem_d_titan', tier: 'late', title: 'Titan Shatterer', targetType: 'golem_D', targetLabel: '[D] Stone Golems', targetCount: 2, coinReward: 185, xpReward: 660, desc: 'Bring down 2 towering D-Tier Stone Golems near the outer walls.' },
  witch_e_coven: { id: 'witch_e_coven', tier: 'late', title: 'Coven Breaker', targetType: 'witch_E', targetLabel: '[E] Witches', targetCount: 2, coinReward: 170, xpReward: 600, desc: 'Eliminate 2 E-Tier Witches brewing poison in the Cursed Marsh.' },
  witch_e_brew: { id: 'witch_e_brew', tier: 'late', title: 'Bitter Brew', targetType: 'witch_E', targetLabel: '[E] Witches', targetCount: 3, coinReward: 245, xpReward: 860, desc: 'Hunt down 3 E-Tier Witches and dodge their poison flasks.' },
};

export function getQuestSlot(nowMs = Date.now()) {
  return String(Math.floor(nowMs / QUEST_REFRESH_MS));
}

function seededRand(seed) {
  let s = (Number(seed) ^ 0x9e3779b9) >>> 0;
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 0x85ebca6b) + 0xc2b2ae35) >>> 0;
    return (s >>> 0) / 4294967296;
  };
}

function shuffleWithRng(arr, rng) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickQuestsForSlot(slotStr, avoidIds = []) {
  const slotNum = Number(slotStr) || 0;
  const rng = seededRand(slotNum * 2654435761 + 17);
  const avoidSet = new Set(avoidIds);

  const pickFromTier = (tierName, count) => {
    const all = Object.values(QUEST_DEFS).filter((q) => q.tier === tierName).map((q) => q.id);
    const fresh = shuffleWithRng(all.filter((id) => !avoidSet.has(id)), rng);
    const stale = shuffleWithRng(all.filter((id) => avoidSet.has(id)), rng);
    return [...fresh, ...stale].slice(0, count);
  };

  return [
    ...pickFromTier('early', 2),
    ...pickFromTier('mid', 2),
    ...pickFromTier('late', 2),
  ];
}

export function getAvailableQuestIds(nowMs = Date.now()) {
  const curNum = Math.floor(nowMs / QUEST_REFRESH_MS);
  const prevPicked = pickQuestsForSlot(String(curNum - 1), []);
  return pickQuestsForSlot(String(curNum), prevPicked);
}

export function getMsUntilNextQuestRefresh(nowMs = Date.now()) {
  const nextRefresh = (Math.floor(nowMs / QUEST_REFRESH_MS) + 1) * QUEST_REFRESH_MS;
  return Math.max(0, nextRefresh - nowMs);
}

export function formatCountdown(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

export const TREES = [
  { x: 2990, y: 2052, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 2990, y: 2822, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 4050, y: 2066, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 4500, y: 2816, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 1820, y: 1240, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 2520, y: 1200, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 3400, y: 1160, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 4240, y: 1190, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 5140, y: 1260, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 5840, y: 1320, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 1860, y: 2080, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 2500, y: 2020, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 5120, y: 2000, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 5740, y: 2360, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 1780, y: 3080, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 2560, y: 3160, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 5080, y: 3180, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 5800, y: 3220, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 3400, y: 3580, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 4300, y: 3620, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
];

export const RUIN_PILLARS = [
  { x: 1180, y: 980, w: 32, h: 24 },
  { x: 1740, y: 840, w: 32, h: 24 },
  { x: 5860, y: 880, w: 32, h: 24 },
  { x: 6360, y: 1140, w: 32, h: 24 },
  { x: 1140, y: 3840, w: 32, h: 24 },
  { x: 1780, y: 4040, w: 32, h: 24 },
  { x: 5840, y: 4000, w: 32, h: 24 },
  { x: 6320, y: 3760, w: 32, h: 24 },
];

export const ROCKS = [
  { x: 2660, y: 2290, w: 34, h: 24, hit: { ox: 5, oy: 9, w: 24, h: 12 } },
  { x: 4920, y: 2250, w: 38, h: 26, hit: { ox: 6, oy: 10, w: 26, h: 12 } },
  { x: 3920, y: 1690, w: 34, h: 24, hit: { ox: 5, oy: 9, w: 24, h: 12 } },
  { x: 3680, y: 3310, w: 38, h: 26, hit: { ox: 6, oy: 10, w: 26, h: 12 } },
];

export const DUMMY_INIT = { x: 4720, y: 2480, w: 32, h: 42, hit: { ox: 8, oy: 24, w: 16, h: 16 }, hurt: { ox: 5, oy: 2, w: 22, h: 38 }, hurtTimer: 0 };

export const EYE_OPEN_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg>';
export const EYE_OFF_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a21.77 21.77 0 0 1 5.06-5.94"/><path d="M9.9 4.24A10.94 10.94 0 0 1 12 5c7 0 11 7 11 7a21.77 21.77 0 0 1-3.17 4.49"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

export const CLASSES = {
  basic_swordsman: { id: 'basic_swordsman', name: 'Basic Swordsman', shortName: 'Swordsman', baseLevel: 1, speed: 235, starterWeapon: 'wooden_sword', starterArmor: 'swordsman_leather', blockColor: 'rgba(96, 165, 250, 0.92)' },
  archer: { id: 'archer', name: 'Archer', shortName: 'Archer', baseLevel: 2, speed: 205, starterWeapon: 'wooden_bow', starterArmor: 'archer_leather', blockColor: 'rgba(96, 165, 250, 0.92)' },
  wizard: { id: 'wizard', name: 'Wizard', shortName: 'Wizard', baseLevel: 5, speed: 188, starterWeapon: 'oak_staff', starterArmor: 'apprentice_robe', blockColor: 'rgba(192, 132, 252, 0.92)' },
  tamer: { id: 'tamer', name: 'Tamer', shortName: 'Tamer', baseLevel: 10, speed: 198, starterWeapon: 'basic_tamer_staff', starterArmor: 'beast_hide', blockColor: 'rgba(52, 211, 153, 0.92)' },
  paladin: { id: 'paladin', name: 'Paladin', shortName: 'Paladin', baseLevel: 15, speed: 204, starterWeapon: 'initiate_mace', starterArmor: 'paladin_mail', blockColor: 'rgba(250, 204, 21, 0.94)' },
  assassin: { id: 'assassin', name: 'Assassin', shortName: 'Assassin', baseLevel: 20, speed: 252, starterWeapon: 'iron_daggers', starterArmor: 'shadow_garb', blockColor: 'rgba(244, 63, 94, 0.92)' },
};

export const ITEM_DEFS = {
  // Basic Swordsman Weapons (LVL 1 starter, then LVL 2, 3, 4)
  wooden_sword: { id: 'wooden_sword', name: 'Wooden Sword', shortName: 'W.Sword', type: 'weapon', classReq: 'basic_swordsman', damage: 3, damageType: 'physical', cooldown: 1.0, range: 46, color: '#38bdf8', desc: 'Starter blade. 3 physical dmg · 1.0s CD.' },
  stone_sword: { id: 'stone_sword', name: 'Stone Sword', shortName: 'S.Sword', type: 'weapon', classReq: 'basic_swordsman', damage: 5, damageType: 'physical', cooldown: 0.95, range: 50, price: 20, shop: 'weapon_shop', unlockLevel: 2, color: '#93c5fd', desc: 'Carved stone blade. 5.0 physical dmg · 0.95s CD. (Unlocks at LVL 2)' },
  iron_sword: { id: 'iron_sword', name: 'Iron Sword', shortName: 'I.Sword', type: 'weapon', classReq: 'basic_swordsman', damage: 6.5, damageType: 'physical', cooldown: 0.9, range: 54, price: 35, shop: 'weapon_shop', unlockLevel: 3, color: '#e2e8f0', desc: 'Tempered iron broadsword. 6.5 physical dmg · 0.9s CD. (Unlocks at LVL 3)' },
  obsidian_blade: { id: 'obsidian_blade', name: 'Obsidian Blade', shortName: 'O.Blade', type: 'weapon', classReq: 'basic_swordsman', damage: 8.5, damageType: 'physical', cooldown: 0.85, range: 58, price: 75, shop: 'weapon_shop', unlockLevel: 4, color: '#c084fc', desc: 'Volcanic edge. 8.5 physical dmg · 0.85s CD · wide reach. (Unlocks at LVL 4)' },

  // Archer Weapons (LVL 2 starter, then LVL 3, 4, 5)
  wooden_bow: { id: 'wooden_bow', name: 'Wooden Bow', shortName: 'W.Bow', type: 'weapon', classReq: 'archer', damage: 3.5, damageType: 'physical', cooldown: 2.2, maxChargeSec: 2.5, minRange: 130, maxRange: 305, color: '#4ade80', desc: 'Starter bow. 3.5 dmg (+20% max charge) · 2.2s CD.' },
  reinforced_bow: { id: 'reinforced_bow', name: 'Reinforced Bow', shortName: 'R.Bow', type: 'weapon', classReq: 'archer', damage: 5.5, damageType: 'physical', cooldown: 2.0, maxChargeSec: 2.5, minRange: 150, maxRange: 340, price: 20, shop: 'weapon_shop', unlockLevel: 3, color: '#86efac', desc: 'Steel-braced bow. 5.5 dmg (6.6 max charge) · 2.0s CD. (Unlocks at LVL 3)' },
  shredder_bow: { id: 'shredder_bow', name: 'Shredder Bow', shortName: 'ShredBow', type: 'weapon', classReq: 'archer', damage: 5.5, damageType: 'physical', cooldown: 2.0, maxChargeSec: 2.5, minRange: 150, maxRange: 340, pierceCount: 1, price: 45, shop: 'weapon_shop', unlockLevel: 4, color: '#facc15', desc: '5.5 dmg (6.6 max charge) · arrows pierce 1 target. (Unlocks at LVL 4)' },
  viper_longbow: { id: 'viper_longbow', name: 'Viper Longbow', shortName: 'V.Bow', type: 'weapon', classReq: 'archer', damage: 7.5, damageType: 'physical', cooldown: 1.85, maxChargeSec: 2.5, minRange: 165, maxRange: 370, pierceCount: 2, price: 75, shop: 'weapon_shop', unlockLevel: 5, color: '#22d3ee', desc: '7.5 dmg (9.0 max charge) · pierces 2 mobs · 370px range. (Unlocks at LVL 5)' },

  // Wizard Weapons (LVL 5 starter, then LVL 6, 7, 8)
  oak_staff: { id: 'oak_staff', name: 'Oak Staff', shortName: 'Staff', type: 'weapon', classReq: 'wizard', element: 'arcane', projectileKind: 'arcane_bolt', damage: 5.0, damageType: 'magical', cooldown: 1.55, range: 285, splashRadius: 48, color: '#c084fc', desc: 'Arcane element. 5.0 magic dmg · 1.55s CD · splash.' },
  ember_staff: { id: 'ember_staff', name: 'Ember Staff', shortName: 'Ember', type: 'weapon', classReq: 'wizard', element: 'fire', projectileKind: 'fire_bolt', damage: 6.5, damageType: 'magical', cooldown: 1.45, range: 300, splashRadius: 54, price: 25, shop: 'weapon_shop', unlockLevel: 6, color: '#fb923c', desc: 'Fire element. 6.5 magic dmg · 1.45s CD · flame splash. (Unlocks at LVL 6)' },
  tide_staff: { id: 'tide_staff', name: 'Tide Staff', shortName: 'Tide', type: 'weapon', classReq: 'wizard', element: 'water', projectileKind: 'water_bolt', damage: 8.0, damageType: 'magical', cooldown: 1.3, range: 325, splashRadius: 62, price: 45, shop: 'weapon_shop', unlockLevel: 7, color: '#38bdf8', desc: 'Water element. 8.0 magic dmg · 1.3s CD · tidal splash. (Unlocks at LVL 7)' },
  storm_staff: { id: 'storm_staff', name: 'Storm Staff', shortName: 'Storm', type: 'weapon', classReq: 'wizard', element: 'lightning', projectileKind: 'storm_bolt', damage: 10.0, damageType: 'magical', cooldown: 1.2, range: 345, splashRadius: 70, price: 75, shop: 'weapon_shop', unlockLevel: 8, color: '#fef08a', desc: 'Lightning element. 10.0 magic dmg · 1.2s CD · huge shock splash. (Unlocks at LVL 8)' },

  // Tamer Weapons (LVL 10 starter, then LVL 11, 12, 13)
  basic_tamer_staff: { id: 'basic_tamer_staff', name: 'Basic Tamer Staff', shortName: 'T.Staff', type: 'weapon', classReq: 'tamer', projectileKind: 'tamer_bolt', damage: 2.0, damageType: 'magical', cooldown: 1.4, range: 270, splashRadius: 0, tameBonus: 0, color: '#34d399', desc: 'Starter Tamer staff. 2.0 dmg · 50% [E] Slime, 12-34% higher mobs.' },
  beastmaster_staff: { id: 'beastmaster_staff', name: 'Beastmaster Staff', shortName: 'B.Staff', type: 'weapon', classReq: 'tamer', projectileKind: 'tamer_bolt', damage: 3.0, damageType: 'magical', cooldown: 1.3, range: 290, splashRadius: 0, tameBonus: 0.18, price: 180, shop: 'weapon_shop', unlockLevel: 11, color: '#10b981', desc: 'Upgraded Tamer staff. 3.0 dmg · +18% tame bonus (higher mobs <50%). (Unlocks at LVL 11)' },
  mythic_tamer_staff: { id: 'mythic_tamer_staff', name: 'Mythic Tamer Staff', shortName: 'M.Staff', type: 'weapon', classReq: 'tamer', projectileKind: 'tamer_bolt', damage: 4.0, damageType: 'magical', cooldown: 1.2, range: 310, splashRadius: 0, tameBonus: 0.35, price: 400, shop: 'weapon_shop', unlockLevel: 12, color: '#facc15', desc: 'Mythic Tamer staff. 4.0 dmg · +35% tame bonus (higher mobs <50%). (Unlocks at LVL 12)' },
  sovereign_staff: { id: 'sovereign_staff', name: 'Sovereign Staff', shortName: 'S.Staff', type: 'weapon', classReq: 'tamer', projectileKind: 'tamer_bolt', damage: 5.5, damageType: 'magical', cooldown: 1.15, range: 330, splashRadius: 0, tameBonus: 0.50, price: 650, shop: 'weapon_shop', unlockLevel: 13, color: '#fb7185', desc: 'Apex Tamer staff. 5.5 dmg · +50% tame bonus (higher mobs up to 48%). (Unlocks at LVL 13)' },

  // Paladin Weapons — Holy Melee + Piercing Holy Wave (LVL 15 starter, then LVL 16, 17, 18)
  initiate_mace: { id: 'initiate_mace', name: 'Initiate Mace', shortName: 'Mace', type: 'weapon', classReq: 'paladin', element: 'holy', damage: 6.0, holyWaveDamage: 3.5, holyWaveRange: 175, damageType: 'physical', cooldown: 1.05, range: 52, color: '#fde047', desc: 'Starter holy mace. 6.0 melee + 3.5 Holy Wave · 1.05s CD.' },
  consecrated_blade: { id: 'consecrated_blade', name: 'Consecrated Blade', shortName: 'H.Blade', type: 'weapon', classReq: 'paladin', element: 'holy', damage: 7.5, holyWaveDamage: 4.5, holyWaveRange: 195, damageType: 'physical', cooldown: 0.98, range: 56, price: 220, shop: 'weapon_shop', unlockLevel: 16, color: '#facc15', desc: 'Holy steel. 7.5 melee + 4.5 Holy Wave · 0.98s CD. (Unlocks at LVL 16)' },
  radiant_hammer: { id: 'radiant_hammer', name: 'Radiant Hammer', shortName: 'Hammer', type: 'weapon', classReq: 'paladin', element: 'holy', damage: 9.0, holyWaveDamage: 5.5, holyWaveRange: 215, damageType: 'physical', cooldown: 0.94, range: 58, price: 460, shop: 'weapon_shop', unlockLevel: 17, color: '#fbbf24', desc: 'Sunforged warhammer. 9.0 melee + 5.5 Holy Wave · 0.94s CD. (Unlocks at LVL 17)' },
  seraphim_greatsword: { id: 'seraphim_greatsword', name: 'Seraphim Greatsword', shortName: 'Seraph', type: 'weapon', classReq: 'paladin', element: 'holy', damage: 11.0, holyWaveDamage: 7.0, holyWaveRange: 235, damageType: 'physical', cooldown: 0.88, range: 62, price: 750, shop: 'weapon_shop', unlockLevel: 18, color: '#fef08a', desc: 'Apex holy greatsword. 11.0 melee + 7.0 Holy Wave · 0.88s CD. (Unlocks at LVL 18)' },

  // Assassin Weapons — Rapid Dual Daggers + High Crit (LVL 20 starter, then LVL 21, 22, 23)
  iron_daggers: { id: 'iron_daggers', name: 'Iron Daggers', shortName: 'Daggers', type: 'weapon', classReq: 'assassin', damage: 4.0, critChance: 0.22, damageType: 'physical', cooldown: 0.42, range: 44, color: '#cbd5e1', desc: 'Starter twin daggers. 4.0 dmg · 0.42s rapid CD · 22% Crit (1.85x).' },
  venom_fangs: { id: 'venom_fangs', name: 'Venom Fangs', shortName: 'V.Fangs', type: 'weapon', classReq: 'assassin', damage: 5.0, critChance: 0.27, damageType: 'physical', cooldown: 0.39, range: 46, price: 320, shop: 'weapon_shop', unlockLevel: 21, color: '#4ade80', desc: 'Toxic twin blades. 5.0 dmg · 0.39s CD · 27% Crit (1.85x). (Unlocks at LVL 21)' },
  nightblade_daggers: { id: 'nightblade_daggers', name: 'Nightblade Daggers', shortName: 'N.Blades', type: 'weapon', classReq: 'assassin', damage: 6.2, critChance: 0.32, damageType: 'physical', cooldown: 0.36, range: 48, price: 580, shop: 'weapon_shop', unlockLevel: 22, color: '#a855f7', desc: 'Shadow-forged twins. 6.2 dmg · 0.36s CD · 32% Crit (1.85x). (Unlocks at LVL 22)' },
  eclipse_twins: { id: 'eclipse_twins', name: 'Eclipse Twins', shortName: 'Eclipse', type: 'weapon', classReq: 'assassin', damage: 7.5, critChance: 0.38, damageType: 'physical', cooldown: 0.32, range: 50, price: 920, shop: 'weapon_shop', unlockLevel: 23, color: '#f43f5e', desc: 'Apex assassin daggers. 7.5 dmg · 0.32s CD · 38% Crit (1.85x). (Unlocks at LVL 23)' },

  // Starter Armors (Free)
  swordsman_leather: { id: 'swordsman_leather', name: 'Leather Armor', shortName: 'Leather', type: 'armor', classReq: 'basic_swordsman', physicalReduction: 0.02, magicalReduction: 0.0, bonusHp: 0, speedMult: 1, color: '#38bdf8', desc: 'Starter Swordsman armor. 2% Phys reduction.' },
  archer_leather: { id: 'archer_leather', name: 'Ranger Leather', shortName: 'R.Leather', type: 'armor', classReq: 'archer', physicalReduction: 0.02, magicalReduction: 0.0, bonusHp: 0, speedMult: 1, color: '#4ade80', desc: 'Starter Archer armor. 2% Phys reduction.' },
  apprentice_robe: { id: 'apprentice_robe', name: 'Apprentice Robe', shortName: 'Robe', type: 'armor', classReq: 'wizard', physicalReduction: 0.0, magicalReduction: 0.05, bonusHp: 0, speedMult: 1, color: '#c084fc', desc: 'Starter Wizard robe. 5% Magic reduction.' },
  beast_hide: { id: 'beast_hide', name: 'Beast Hide', shortName: 'B.Hide', type: 'armor', classReq: 'tamer', physicalReduction: 0.06, magicalReduction: 0.05, bonusHp: 10, speedMult: 1, color: '#34d399', desc: 'Starter Tamer armor. 6% Phys · 5% Magic · +10 Max HP.' },
  paladin_mail: { id: 'paladin_mail', name: 'Paladin Mail', shortName: 'P.Mail', type: 'armor', classReq: 'paladin', physicalReduction: 0.14, magicalReduction: 0.14, bonusHp: 30, speedMult: 1, color: '#fde047', desc: 'Starter Paladin armor. 14% Phys · 14% Magic · +30 Max HP.' },
  shadow_garb: { id: 'shadow_garb', name: 'Shadow Garb', shortName: 'S.Garb', type: 'armor', classReq: 'assassin', physicalReduction: 0.08, magicalReduction: 0.08, bonusHp: 0, speedMult: 1.05, evasionBonus: 0.0, color: '#f43f5e', desc: 'Starter Assassin garb. 8% Phys/Mag · +5% Speed · 15% total Evasion.' },

  // Swordsman Armors (LVL 2, 3, 4)
  chainmail_vest: { id: 'chainmail_vest', name: 'Chainmail Vest', shortName: 'Chainmail', type: 'armor', classReq: 'basic_swordsman', physicalReduction: 0.1, magicalReduction: 0.04, bonusHp: 0, speedMult: 1, price: 35, shop: 'armoury', unlockLevel: 2, color: '#94a3b8', desc: 'Swordsman Armoury. 10% Phys · 4% Magic. (Unlocks at LVL 2)' },
  knight_plate: { id: 'knight_plate', name: 'Knight Plate', shortName: 'K.Plate', type: 'armor', classReq: 'basic_swordsman', physicalReduction: 0.18, magicalReduction: 0.06, bonusHp: 20, speedMult: 1, price: 65, shop: 'armoury', unlockLevel: 3, color: '#e2e8f0', desc: 'Swordsman Armoury. 18% Phys · 6% Magic · +20 Max HP. (Unlocks at LVL 3)' },
  dragonscale_plate: { id: 'dragonscale_plate', name: 'Dragonscale Plate', shortName: 'D.Plate', type: 'armor', classReq: 'basic_swordsman', physicalReduction: 0.25, magicalReduction: 0.12, bonusHp: 40, speedMult: 1, price: 120, shop: 'armoury', unlockLevel: 4, color: '#ef4444', desc: 'Swordsman Armoury. 25% Phys · 12% Magic · +40 Max HP. (Unlocks at LVL 4)' },

  // Archer Armors (LVL 3, 4, 5)
  scout_tunic: { id: 'scout_tunic', name: 'Scout Tunic', shortName: 'S.Tunic', type: 'armor', classReq: 'archer', physicalReduction: 0.08, magicalReduction: 0.04, bonusHp: 0, speedMult: 1.12, price: 35, shop: 'armoury', unlockLevel: 3, color: '#4ade80', desc: 'Archer Armoury. 8% Phys · 4% Magic · +12% Speed. (Unlocks at LVL 3)' },
  windstrider_cloak: { id: 'windstrider_cloak', name: 'Windstrider Cloak', shortName: 'W.Cloak', type: 'armor', classReq: 'archer', physicalReduction: 0.14, magicalReduction: 0.08, bonusHp: 0, speedMult: 1.22, price: 65, shop: 'armoury', unlockLevel: 4, color: '#2dd4bf', desc: 'Archer Armoury. 14% Phys · 8% Magic · +22% Speed. (Unlocks at LVL 4)' },
  shadowleaf_mantle: { id: 'shadowleaf_mantle', name: 'Shadowleaf Mantle', shortName: 'S.Mantle', type: 'armor', classReq: 'archer', physicalReduction: 0.20, magicalReduction: 0.14, bonusHp: 0, speedMult: 1.28, price: 120, shop: 'armoury', unlockLevel: 5, color: '#10b981', desc: 'Archer Armoury. 20% Phys · 14% Magic · +28% Speed. (Unlocks at LVL 5)' },

  // Wizard Armors (LVL 6, 7, 8)
  scholar_mantle: { id: 'scholar_mantle', name: 'Scholar Mantle', shortName: 'Mantle', type: 'armor', classReq: 'wizard', physicalReduction: 0.06, magicalReduction: 0.14, bonusHp: 10, speedMult: 1, price: 35, shop: 'armoury', unlockLevel: 6, color: '#a855f7', desc: 'Wizard Armoury. 6% Phys · 14% Magic · +10 Max HP. (Unlocks at LVL 6)' },
  archmage_vestment: { id: 'archmage_vestment', name: 'Archmage Vestment', shortName: 'Archmage', type: 'armor', classReq: 'wizard', physicalReduction: 0.1, magicalReduction: 0.24, bonusHp: 25, speedMult: 1, price: 65, shop: 'armoury', unlockLevel: 7, color: '#e879f9', desc: 'Wizard Armoury. 10% Phys · 24% Magic · +25 Max HP. (Unlocks at LVL 7)' },
  celestial_robe: { id: 'celestial_robe', name: 'Celestial Robe', shortName: 'C.Robe', type: 'armor', classReq: 'wizard', physicalReduction: 0.15, magicalReduction: 0.32, bonusHp: 40, speedMult: 1, price: 120, shop: 'armoury', unlockLevel: 8, color: '#38bdf8', desc: 'Wizard Armoury. 15% Phys · 32% Magic · +40 Max HP. (Unlocks at LVL 8)' },

  // Tamer Armors (LVL 11, 12, 13)
  stalker_hide: { id: 'stalker_hide', name: 'Stalker Hide', shortName: 'Stalker', type: 'armor', classReq: 'tamer', physicalReduction: 0.12, magicalReduction: 0.10, bonusHp: 20, speedMult: 1.05, price: 55, shop: 'armoury', unlockLevel: 11, color: '#10b981', desc: 'Tamer Armoury. 12% Phys · 10% Magic · +20 Max HP · +5% Speed. (Unlocks at LVL 11)' },
  alpha_harness: { id: 'alpha_harness', name: 'Alpha Harness', shortName: 'Alpha', type: 'armor', classReq: 'tamer', physicalReduction: 0.18, magicalReduction: 0.14, bonusHp: 30, speedMult: 1.1, price: 95, shop: 'armoury', unlockLevel: 12, color: '#facc15', desc: 'Tamer Armoury. 18% Phys · 14% Magic · +30 Max HP · +10% Speed. (Unlocks at LVL 12)' },
  overlord_regalia: { id: 'overlord_regalia', name: 'Overlord Regalia', shortName: 'Overlord', type: 'armor', classReq: 'tamer', physicalReduction: 0.24, magicalReduction: 0.20, bonusHp: 45, speedMult: 1.15, price: 180, shop: 'armoury', unlockLevel: 13, color: '#fb7185', desc: 'Tamer Armoury. 24% Phys · 20% Magic · +45 Max HP · +15% Speed. (Unlocks at LVL 13)' },

  // Paladin Armors (LVL 16, 17, 18)
  templar_cuirass: { id: 'templar_cuirass', name: 'Templar Cuirass', shortName: 'Templar', type: 'armor', classReq: 'paladin', physicalReduction: 0.22, magicalReduction: 0.20, bonusHp: 45, speedMult: 1, price: 80, shop: 'armoury', unlockLevel: 16, color: '#facc15', desc: 'Paladin Armoury. 22% Phys · 20% Magic · +45 Max HP. (Unlocks at LVL 16)' },
  crusader_aegis: { id: 'crusader_aegis', name: 'Crusader Aegis', shortName: 'Crusader', type: 'armor', classReq: 'paladin', physicalReduction: 0.29, magicalReduction: 0.27, bonusHp: 60, speedMult: 1, price: 140, shop: 'armoury', unlockLevel: 17, color: '#fbbf24', desc: 'Paladin Armoury. 29% Phys · 27% Magic · +60 Max HP. (Unlocks at LVL 17)' },
  seraph_plate: { id: 'seraph_plate', name: 'Seraph Plate', shortName: 'S.Plate', type: 'armor', classReq: 'paladin', physicalReduction: 0.36, magicalReduction: 0.34, bonusHp: 80, speedMult: 1, price: 240, shop: 'armoury', unlockLevel: 18, color: '#fef08a', desc: 'Paladin Armoury. 36% Phys · 34% Magic · +80 Max HP. (Unlocks at LVL 18)' },

  // Assassin Armors (LVL 21, 22, 23)
  nightstalker_wrap: { id: 'nightstalker_wrap', name: 'Nightstalker Wrap', shortName: 'N.Wrap', type: 'armor', classReq: 'assassin', physicalReduction: 0.12, magicalReduction: 0.12, bonusHp: 15, speedMult: 1.10, evasionBonus: 0.05, price: 110, shop: 'armoury', unlockLevel: 21, color: '#a855f7', desc: 'Assassin Armoury. 12% Phys/Mag · +15 HP · +10% SPD · 20% Evasion. (Unlocks at LVL 21)' },
  phantom_shroud: { id: 'phantom_shroud', name: 'Phantom Shroud', shortName: 'P.Shroud', type: 'armor', classReq: 'assassin', physicalReduction: 0.16, magicalReduction: 0.16, bonusHp: 25, speedMult: 1.16, evasionBonus: 0.10, price: 190, shop: 'armoury', unlockLevel: 22, color: '#38bdf8', desc: 'Assassin Armoury. 16% Phys/Mag · +25 HP · +16% SPD · 25% Evasion. (Unlocks at LVL 22)' },
  void_cloak: { id: 'void_cloak', name: 'Void Cloak', shortName: 'V.Cloak', type: 'armor', classReq: 'assassin', physicalReduction: 0.20, magicalReduction: 0.20, bonusHp: 40, speedMult: 1.22, evasionBonus: 0.15, price: 310, shop: 'armoury', unlockLevel: 23, color: '#f43f5e', desc: 'Assassin Armoury. 20% Phys/Mag · +40 HP · +22% SPD · 30% Evasion. (Unlocks at LVL 23)' },

  // Consumables (Gentle level progression: Health LVL 1, Speed LVL 3, Invisibility LVL 5)
  health_potion: { id: 'health_potion', name: 'Health Potion', shortName: 'Potion', type: 'consumable', effect: 'heal', classReq: null, price: 30, shop: 'potion_shop', maxStack: POTION_MAX_STACK, healAmount: 25, color: '#fb7185', desc: 'Restores 25 HP. Stacks up to 3 in inventory. Click to drink!' },
  speed_potion: { id: 'speed_potion', name: 'Speed Potion', shortName: 'SpdPot', type: 'consumable', effect: 'speed', classReq: null, price: 50, shop: 'potion_shop', unlockLevel: 3, maxStack: POTION_MAX_STACK, speedMult: SPEED_POTION_MULT, durationSec: SPEED_POTION_DURATION_SEC, color: '#38bdf8', desc: 'Grants +35% speed for 45s. Stacks up to 3. (Unlocks at LVL 3)' },
  invisibility_potion: { id: 'invisibility_potion', name: 'Invisibility Potion', shortName: 'InvisPot', type: 'consumable', effect: 'invisibility', classReq: null, price: 100, shop: 'potion_shop', unlockLevel: 5, maxStack: POTION_MAX_STACK, durationSec: INVIS_POTION_DURATION_SEC, color: '#c4b5fd', desc: '30s invisibility (held weapon stays visible). Cuts mob sight & detection. (Unlocks at LVL 5)' },
};

export const UNARMED_WEAPON = { id: 'unarmed', name: 'Fists', damage: 1, damageType: 'physical', cooldown: 1.0, range: 38, isUnarmed: true };
export const NO_ARMOR = { id: 'none', name: 'No Armor', physicalReduction: 0, magicalReduction: 0, bonusHp: 0, speedMult: 1, evasionBonus: 0 };

export const MOB_VISUALS = {
  slime_E: { kind: 'slime', tier: 'E', label: '[E] Slime', maxHp: 25, xpReward: 10, coinDrop: 1, radius: 13, minSafeZoneDist: 40, bodyColor: '#4ade80', rimColor: '#166534', glossColor: '#dcfce7', minimapColor: '#4ade80' },
  slime_D: { kind: 'slime', tier: 'D', label: '[D] Slime', maxHp: 55, xpReward: 26, coinDrop: 3, radius: 16, minSafeZoneDist: 220, bodyColor: '#38bdf8', rimColor: '#0369a1', glossColor: '#e0f2fe', minimapColor: '#38bdf8' },
  slime_C: { kind: 'slime', tier: 'C', label: '[C] Slime', maxHp: 95, xpReward: 65, coinDrop: 8, radius: 18, minSafeZoneDist: 820, bodyColor: '#a855f7', rimColor: '#4c1d95', glossColor: '#f3e8ff', minimapColor: '#c084fc' },
  slime_B: { kind: 'slime', tier: 'B', label: '[B] Slime', maxHp: 175, xpReward: 160, coinDrop: 22, radius: 22, minSafeZoneDist: 1300, bodyColor: '#f59e0b', rimColor: '#78350f', glossColor: '#fef3c7', minimapColor: '#fbbf24' },
  spider_E: { kind: 'spider', tier: 'E', label: '[E] Spider', maxHp: 45, xpReward: 40, coinDrop: 6, radius: 15, minSafeZoneDist: 500, bodyColor: '#581c87', rimColor: '#090d16', accentColor: '#ef4444', minimapColor: '#f43f5e' },
  spider_D: { kind: 'spider', tier: 'D', label: '[D] Spider', maxHp: 85, xpReward: 80, coinDrop: 10, radius: 17, minSafeZoneDist: 840, bodyColor: '#9f1239', rimColor: '#0f172a', accentColor: '#facc15', minimapColor: '#fb7185' },
  spider_C: { kind: 'spider', tier: 'C', label: '[C] Spider', maxHp: 150, xpReward: 175, coinDrop: 24, radius: 19, minSafeZoneDist: 1320, bodyColor: '#1e293b', rimColor: '#020617', accentColor: '#22d3ee', minimapColor: '#22d3ee' },
  golem_E: { kind: 'golem', tier: 'E', label: '[E] Stone Golem', maxHp: 140, xpReward: 110, coinDrop: 14, radius: 21, minSafeZoneDist: 820, bodyColor: '#64748b', rimColor: '#1e293b', glossColor: '#cbd5e1', minimapColor: '#e2e8f0' },
  golem_D: { kind: 'golem', tier: 'D', label: '[D] Stone Golem', maxHp: 240, xpReward: 220, coinDrop: 30, radius: 25, minSafeZoneDist: 1300, bodyColor: '#475569', rimColor: '#0f172a', glossColor: '#94a3b8', minimapColor: '#cbd5e1' },
  witch_E: { kind: 'witch', tier: 'E', label: '[E] Witch', maxHp: 130, xpReward: 185, coinDrop: 26, radius: 16, minSafeZoneDist: 1340, bodyColor: '#4c1d95', rimColor: '#1e1b4b', glossColor: '#a3e635', minimapColor: '#a3e635' },
};

export function isGearUnlocked(itemId, playerLevel, unlockedGear = []) {
  const def = ITEM_DEFS[itemId];
  if (!def || !def.unlockLevel) return true;
  return Number(playerLevel) >= def.unlockLevel || (Array.isArray(unlockedGear) && unlockedGear.includes(itemId));
}

export const isWeaponUnlocked = isGearUnlocked;

export function getShopStockSorted(shopId, classId) {
  return Object.values(ITEM_DEFS)
    .filter((def) => def.shop === shopId && (!def.classReq || def.classReq === classId))
    .sort((a, b) => (a.unlockLevel || 0) - (b.unlockLevel || 0) || (a.price || 0) - (b.price || 0));
}

export function isPaladinWeapon(w) {
  return Boolean(
    w && (w.id === 'initiate_mace' || w.id === 'consecrated_blade' || w.id === 'radiant_hammer' || w.id === 'seraphim_greatsword')
  );
}
export function isAssassinWeapon(w) {
  return Boolean(
    w && (w.id === 'iron_daggers' || w.id === 'venom_fangs' || w.id === 'nightblade_daggers' || w.id === 'eclipse_twins')
  );
}
export function isMeleeWeapon(w) {
  return Boolean(
    w &&
      (w.isUnarmed ||
        w.id === 'wooden_sword' ||
        w.id === 'stone_sword' ||
        w.id === 'iron_sword' ||
        w.id === 'obsidian_blade' ||
        isPaladinWeapon(w) ||
        isAssassinWeapon(w))
  );
}
export function isBowWeapon(w) { return Boolean(w && (w.id === 'wooden_bow' || w.id === 'reinforced_bow' || w.id === 'shredder_bow' || w.id === 'viper_longbow')); }
export function isStaffWeapon(w) { return Boolean(w?.id && w.id.includes('staff')); }
export function ceilCoins(val) { const num = Number(val); return !Number.isFinite(num) || num <= 0 ? 0 : Math.ceil(num); }
export function isPointInSafeZone(x, y, pad = 0) { return x >= SAFE_ZONE.x - pad && x <= SAFE_ZONE.x + SAFE_ZONE.w + pad && y >= SAFE_ZONE.y - pad && y <= SAFE_ZONE.y + SAFE_ZONE.h + pad; }
export function isPointInAfkZone(x, y) { return x >= AFK_ZONE.x && x <= AFK_ZONE.x + AFK_ZONE.w && y >= AFK_ZONE.y && y <= AFK_ZONE.y + AFK_ZONE.h; }
export function isPointInDuelBox(x, y, pad = 0) { return x >= DUEL_BOX.x - pad && x <= DUEL_BOX.x + DUEL_BOX.w + pad && y >= DUEL_BOX.y - pad && y <= DUEL_BOX.y + DUEL_BOX.h + pad; }
export function isPointInArena(x, y, pad = 0) { return x >= ARENA_ZONE.x - pad && x <= ARENA_ZONE.x + ARENA_ZONE.w + pad && y >= ARENA_ZONE.y - pad && y <= ARENA_ZONE.y + ARENA_ZONE.h + pad; }
export function distanceOutsideSafeZone(x, y) { const dx = Math.max(SAFE_ZONE.x - x, 0, x - (SAFE_ZONE.x + SAFE_ZONE.w)), dy = Math.max(SAFE_ZONE.y - y, 0, y - (SAFE_ZONE.y + SAFE_ZONE.h)); return Math.hypot(dx, dy); }

export function getZoneInfo(x, y, inActiveDuel = false) {
  if (inActiveDuel) return { label: 'DUEL ARENA (LIVE)', danger: true };
  if (isPointInAfkZone(x, y)) return { label: 'AFK BOX (3c/min)', danger: false };
  if (isPointInDuelBox(x, y, 0)) return { label: 'DUEL QUEUE BOX', danger: false };
  if (isPointInSafeZone(x, y, 0)) return { label: 'SAFE TOWN', danger: false };
  const dOut = distanceOutsideSafeZone(x, y);
  if (dOut < 220) return { label: 'OUTSKIRTS (E)', danger: true };
  if (dOut < 500) return { label: 'MID WILDS (D)', danger: true };
  if (dOut < 820) return { label: 'DEEP WILDS (SPIDERS)', danger: true };
  if (dOut < 1300) return { label: 'STONE RUINS (C/D/GOLEM)', danger: true };
  return { label: 'CURSED MARSH (B/C/D/WITCH)', danger: true };
}

export function getItemSvg(itemId, size = 28) {
  if (itemId === 'coin') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><circle cx="16" cy="16" r="11" fill="#b45309"/><circle cx="16" cy="16" r="8.5" fill="#fbbf24"/><circle cx="13" cy="13" r="3" fill="#fef08a"/></svg>`;
  if (itemId === 'health_potion') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><rect x="13" y="4" width="6" height="4" rx="1" fill="#a16207"/><rect x="12" y="7.5" width="8" height="3" rx="1" fill="#cbd5e1"/><path d="M13 10.5 L19 10.5 L24 18 C25.5 22.5, 22.5 27.5, 16 27.5 C9.5 27.5, 6.5 22.5, 8 18 Z" fill="#991b1b" stroke="#fecaca" stroke-width="1.4"/><path d="M10 19.5 C12 21, 20 21, 22 19.5 C23 23, 20.5 26, 16 26 C11.5 26, 9 23, 10 19.5 Z" fill="#ef4444"/><circle cx="12.5" cy="18" r="2" fill="rgba(255,255,255,0.45)"/></svg>`;
  if (itemId === 'speed_potion') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><rect x="13" y="4" width="6" height="4" rx="1" fill="#0369a1"/><rect x="12" y="7.5" width="8" height="3" rx="1" fill="#e0f2fe"/><path d="M13 10.5 L19 10.5 L24 18 C25.5 22.5, 22.5 27.5, 16 27.5 C9.5 27.5, 6.5 22.5, 8 18 Z" fill="#075985" stroke="#bae6fd" stroke-width="1.4"/><path d="M10 19.5 C12 21, 20 21, 22 19.5 C23 23, 20.5 26, 16 26 C11.5 26, 9 23, 10 19.5 Z" fill="#38bdf8"/><polygon points="17,13 12,20 16,20 15,25 21,18 17,18" fill="#fef08a"/></svg>`;
  if (itemId === 'invisibility_potion') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><rect x="13" y="4" width="6" height="4" rx="1" fill="#6d28d9"/><rect x="12" y="7.5" width="8" height="3" rx="1" fill="#ede9fe"/><path d="M13 10.5 L19 10.5 L24 18 C25.5 22.5, 22.5 27.5, 16 27.5 C9.5 27.5, 6.5 22.5, 8 18 Z" fill="rgba(76,29,149,0.55)" stroke="#ddd6fe" stroke-width="1.4" stroke-dasharray="3 1.5"/><path d="M10 19.5 C12 21, 20 21, 22 19.5 C23 23, 20.5 26, 16 26 C11.5 26, 9 23, 10 19.5 Z" fill="rgba(196,181,253,0.75)"/><circle cx="13" cy="18" r="1.8" fill="#f5f3ff"/><circle cx="19" cy="21" r="1.4" fill="#a5f3fc"/></svg>`;
  if (itemId === 'iron_daggers' || itemId === 'venom_fangs' || itemId === 'nightblade_daggers' || itemId === 'eclipse_twins') {
    const bladeCol =
      itemId === 'eclipse_twins' ? '#f43f5e'
        : itemId === 'nightblade_daggers' ? '#a855f7'
          : itemId === 'venom_fangs' ? '#4ade80'
            : '#e2e8f0';
    const edgeCol =
      itemId === 'eclipse_twins' ? '#fecdd3'
        : itemId === 'nightblade_daggers' ? '#e9d5ff'
          : itemId === 'venom_fangs' ? '#dcfce7'
            : '#ffffff';
    return `<svg viewBox="0 0 32 32" width="${size}" height="${size}">` +
      `<g transform="rotate(-38 16 16)"><polygon points="16,3 19,9 18,19 14,19 13,9" fill="${bladeCol}" stroke="${edgeCol}" stroke-width="1"/><rect x="11" y="19" width="10" height="3" rx="1" fill="#1e293b"/><rect x="14.5" y="22" width="3" height="6" rx="1" fill="#475569"/></g>` +
      `<g transform="rotate(38 16 16)"><polygon points="16,3 19,9 18,19 14,19 13,9" fill="${bladeCol}" stroke="${edgeCol}" stroke-width="1"/><rect x="11" y="19" width="10" height="3" rx="1" fill="#1e293b"/><rect x="14.5" y="22" width="3" height="6" rx="1" fill="#475569"/></g>` +
      `</svg>`;
  }
  if (itemId === 'initiate_mace') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><rect x="14.5" y="12" width="3" height="16" rx="1" fill="#78350f" transform="rotate(30 16 16)"/><circle cx="16" cy="9" r="6" fill="#facc15" stroke="#fef9c3" stroke-width="1.4" transform="rotate(30 16 16)"/><circle cx="16" cy="9" r="2.5" fill="#ffffff" transform="rotate(30 16 16)"/></svg>`;
  if (itemId === 'consecrated_blade') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><polygon points="16,1 20,7 19,20 13,20 12,7" fill="#fef08a" stroke="#ca8a04" stroke-width="1.3" transform="rotate(35 16 16)"/><rect x="8.5" y="19" width="15" height="4" rx="1" fill="#facc15" transform="rotate(35 16 16)"/><rect x="14.5" y="23" width="3" height="6" rx="1" fill="#f8fafc" transform="rotate(35 16 16)"/></svg>`;
  if (itemId === 'radiant_hammer') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><rect x="14.5" y="11" width="3" height="18" rx="1" fill="#78350f" transform="rotate(30 16 16)"/><rect x="7" y="4" width="18" height="9" rx="2" fill="#f59e0b" stroke="#fef08a" stroke-width="1.4" transform="rotate(30 16 16)"/><rect x="13" y="5" width="6" height="7" fill="#fef9c3" transform="rotate(30 16 16)"/></svg>`;
  if (itemId === 'seraphim_greatsword') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><polygon points="16,0 21,6 19.5,20 12.5,20 11,6" fill="#fef9c3" stroke="#f59e0b" stroke-width="1.4" transform="rotate(35 16 16)"/><path d="M7 18 L16 21 L25 18 L22 23 L10 23 Z" fill="#facc15" transform="rotate(35 16 16)"/><rect x="14.5" y="22.5" width="3" height="7" rx="1" fill="#7c2d12" transform="rotate(35 16 16)"/></svg>`;
  if (itemId === 'obsidian_blade') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><polygon points="16,1 20,7 19,20 13,20 12,7" fill="#3b0764" stroke="#c084fc" stroke-width="1.2" transform="rotate(35 16 16)"/><rect x="9" y="19" width="14" height="4" rx="1" fill="#facc15" transform="rotate(35 16 16)"/><rect x="14.5" y="23" width="3" height="6" rx="1" fill="#1e1b4b" transform="rotate(35 16 16)"/></svg>`;
  if (itemId === 'iron_sword') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><polygon points="16,1 20,7 19,20 13,20 12,7" fill="#f8fafc" stroke="#475569" stroke-width="1.2" transform="rotate(35 16 16)"/><rect x="9" y="19" width="14" height="4" rx="1" fill="#facc15" transform="rotate(35 16 16)"/><rect x="14.5" y="23" width="3" height="6" rx="1" fill="#334155" transform="rotate(35 16 16)"/></svg>`;
  if (itemId === 'stone_sword') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><polygon points="16,2 19,7 18.5,20 13.5,20 13,7" fill="#cbd5e1" stroke="#64748b" stroke-width="1" transform="rotate(35 16 16)"/><rect x="9.5" y="19" width="13" height="3.5" rx="1" fill="#334155" transform="rotate(35 16 16)"/><rect x="14.5" y="22.5" width="3" height="6" rx="1" fill="#78350f" transform="rotate(35 16 16)"/></svg>`;
  if (itemId === 'wooden_sword') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><rect x="14" y="4" width="4" height="17" rx="1" fill="#d4a373" transform="rotate(35 16 16)"/><rect x="10" y="19" width="12" height="3.2" rx="1" fill="#5c3a1a" transform="rotate(35 16 16)"/><rect x="14.5" y="22" width="3" height="6" rx="1" fill="#3b2416" transform="rotate(35 16 16)"/></svg>`;
  if (itemId === 'viper_longbow') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><path d="M10 3 C26 9, 26 23, 10 29" fill="none" stroke="#083344" stroke-width="4.4" stroke-linecap="round"/><path d="M10 3 C24 9, 24 23, 10 29" fill="none" stroke="#22d3ee" stroke-width="1.8" stroke-linecap="round"/><line x1="10" y1="4" x2="10" y2="28" stroke="#e0f2fe" stroke-width="1.4"/><line x1="5" y1="16" x2="26" y2="16" stroke="#22d3ee" stroke-width="2.4"/><polygon points="29,16 22,11.5 22,20.5" fill="#67e8f9"/></svg>`;
  if (itemId === 'shredder_bow') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><path d="M11 4 C26 9, 26 23, 11 28" fill="none" stroke="#78350f" stroke-width="4.2" stroke-linecap="round"/><path d="M11 4 C24 9, 24 23, 11 28" fill="none" stroke="#facc15" stroke-width="1.8" stroke-linecap="round"/><line x1="11" y1="5" x2="11" y2="27" stroke="#fef08a" stroke-width="1.4"/><line x1="6" y1="16" x2="26" y2="16" stroke="#facc15" stroke-width="2.4"/><polygon points="29,16 22,11.5 22,20.5" fill="#facc15"/></svg>`;
  if (itemId === 'reinforced_bow') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><path d="M11 4 C25 9, 25 23, 11 28" fill="none" stroke="#475569" stroke-width="4" stroke-linecap="round"/><path d="M11 4 C24 9, 24 23, 11 28" fill="none" stroke="#86efac" stroke-width="1.6" stroke-linecap="round"/><line x1="11" y1="5" x2="11" y2="27" stroke="#f8fafc" stroke-width="1.4"/><line x1="6" y1="16" x2="25" y2="16" stroke="#cbd5e1" stroke-width="2.2"/><polygon points="28,16 22,12 22,20" fill="#4ade80"/></svg>`;
  if (itemId === 'wooden_bow') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><path d="M12 5 C24 10, 24 22, 12 27" fill="none" stroke="#b45309" stroke-width="3.2" stroke-linecap="round"/><line x1="12" y1="6" x2="12" y2="26" stroke="#e2e8f0" stroke-width="1.3"/><line x1="7" y1="16" x2="24" y2="16" stroke="#d4a373" stroke-width="2"/><polygon points="27,16 21,12.5 21,19.5" fill="#e2e8f0"/></svg>`;
  if (itemId === 'storm_staff') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><rect x="14.5" y="10" width="3.5" height="18" rx="1.5" fill="#1e293b"/><circle cx="16.2" cy="8.5" r="6.2" fill="rgba(250,204,21,0.38)"/><circle cx="16.2" cy="8.5" r="4" fill="#facc15"/><polygon points="16.5,5 13.5,9.5 16,9.5 15,12.5 19,8 16.5,8" fill="#fef9c3"/></svg>`;
  if (itemId === 'tide_staff') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><rect x="14.5" y="10" width="3.5" height="18" rx="1.5" fill="#1e3a8a"/><circle cx="16.2" cy="8.5" r="6" fill="rgba(56,189,248,0.42)"/><circle cx="16.2" cy="8.5" r="3.8" fill="#0ea5e9"/><circle cx="15.4" cy="7.6" r="1.6" fill="#e0f2fe"/></svg>`;
  if (itemId === 'ember_staff') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><rect x="14.5" y="10" width="3.5" height="18" rx="1.5" fill="#7c2d12"/><circle cx="16.2" cy="8.5" r="5.8" fill="rgba(251,146,60,0.4)"/><circle cx="16.2" cy="8.5" r="3.8" fill="#f97316"/><circle cx="15.4" cy="7.6" r="1.6" fill="#fef08a"/></svg>`;
  if (itemId === 'oak_staff') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><rect x="14.5" y="10" width="3.5" height="18" rx="1.5" fill="#713f12"/><circle cx="16.2" cy="8.5" r="5.5" fill="rgba(192,132,252,0.35)"/><circle cx="16.2" cy="8.5" r="3.6" fill="#c084fc"/><circle cx="15.2" cy="7.5" r="1.4" fill="#e0f2fe"/></svg>`;
  if (itemId === 'sovereign_staff') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><rect x="14.5" y="10" width="3.5" height="18" rx="1.5" fill="#4c0519"/><circle cx="16.2" cy="8.5" r="6.2" fill="rgba(251,113,133,0.42)"/><circle cx="16.2" cy="8.5" r="4" fill="#fb7185"/><circle cx="15.4" cy="7.6" r="1.6" fill="#fef08a"/></svg>`;
  if (itemId === 'basic_tamer_staff' || itemId === 'beastmaster_staff' || itemId === 'mythic_tamer_staff') {
    const col = itemId === 'mythic_tamer_staff' ? '#facc15' : itemId === 'beastmaster_staff' ? '#10b981' : '#34d399';
    return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><rect x="14.5" y="10" width="3.5" height="18" rx="1.5" fill="#78350f"/><circle cx="16.2" cy="8.5" r="5.8" fill="rgba(52,211,153,0.35)"/><circle cx="16.2" cy="8.5" r="3.8" fill="${col}"/><circle cx="15.4" cy="7.6" r="1.5" fill="#f0fdf4"/></svg>`;
  }
  const def = ITEM_DEFS[itemId];
  if (def && def.type === 'armor') {
    const trim = def.color || '#e2e8f0';
    return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><path d="M8 7 L13 5 L16 8 L19 5 L24 7 L26 14 L22 16 L21 26 L11 26 L10 16 L6 14 Z" fill="#1e293b" stroke="${trim}" stroke-width="2"/><rect x="14.5" y="9" width="3" height="15" fill="${trim}"/></svg>`;
  }
  return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><rect x="8" y="8" width="16" height="16" rx="4" fill="#475569"/></svg>`;
}

export function makeUid(prefix = 'itm') { try { if (window.crypto?.randomUUID) return `${prefix}_${window.crypto.randomUUID().slice(0, 10)}`; } catch {} return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`; }
export function createStarterInventory(classId) { const cls = CLASSES[classId] || CLASSES.basic_swordsman; const w = makeUid('itm'), a = makeUid('itm'); return { inventory: [{ uid: w, itemId: cls.starterWeapon, starter: true, qty: 1 }, { uid: a, itemId: cls.starterArmor, starter: true, qty: 1 }], equipped: { weapon: w, armor: a } }; }
export function stripOldStarterGear(inventory, prevClassId) {
  const prevCls = CLASSES[prevClassId]; let rW = false, rA = false; const hadExp = inventory.some((it) => it.starter);
  return inventory.filter((it) => { if (it.starter) return false; if (!hadExp && prevCls) { if (!rW && it.itemId === prevCls.starterWeapon) { rW = true; return false; } if (!rA && it.itemId === prevCls.starterArmor) { rA = true; return false; } } return true; });
}

export function getXpToNext(level) {
  const lvl = Math.max(1, Math.min(999, Math.floor(Number(level) || 1)));
  if (lvl <= 10) return Math.round(100 * Math.pow(lvl, 1.5));
  return 3162 + (lvl - 10) * 350;
}
export function getTotalXp(level, xp) { const s = Math.max(1, Math.floor(Number(level) || 1)); let t = 0; for (let l = 1; l < s; l += 1) t += getXpToNext(l); return t + Math.max(0, Math.floor(Number(xp) || 0)); }
export function xpToLevelProgress(totalXp) { let rem = Math.max(0, Math.floor(Number(totalXp) || 0)), level = 1; while (level < 999) { const req = getXpToNext(level); if (rem < req) break; rem -= req; level += 1; } return { level, xp: rem, xpToNext: getXpToNext(level) }; }
export function getShieldReductionPct(level, classId = '') {
  const cap = classId === 'paladin' ? PALADIN_SHIELD_CAP_PCT : SHIELD_CAP_PCT;
  return Math.min(cap, 10 + Math.max(0, Math.floor(Number(level) || 1) - 1));
}
export function getHpBarColor(ratio) { return ratio > 0.5 ? '#4ade80' : ratio > 0.25 ? '#facc15' : '#f87171'; }
export function getBowRange(w, chargeSec) { const maxC = w.maxChargeSec || 2.5; return w.minRange + (Math.min(maxC, Math.max(0, chargeSec)) / maxC) * (w.maxRange - w.minRange); }
export function getSwordsmanAngle(p) { return p.useAimAngle && Number.isFinite(p.aimAngle) ? p.aimAngle : { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[p.facing || 'right']; }
export function getHitbox(ent) { return { x: ent.x + ent.hit.ox, y: ent.y + ent.hit.oy, w: ent.hit.w, h: ent.hit.h }; }
export function getHurtbox(ent) { const box = ent.hurt || ent.hit; return { x: ent.x + box.ox, y: ent.y + box.oy, w: box.w, h: box.h }; }
export function expandRect(r, pad) { return { x: r.x - pad, y: r.y - pad, w: r.w + pad * 2, h: r.h + pad * 2 }; }
export function rectsOverlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
export function segmentIntersectsRect(x1, y1, x2, y2, r) {
  let t0 = 0, t1 = 1; const dx = x2 - x1, dy = y2 - y1;
  for (const [p, q] of [[-dx, x1 - r.x], [dx, r.x + r.w - x1], [-dy, y1 - r.y], [dy, r.y + r.h - y1]]) {
    if (p === 0) { if (q < 0) return false; } else { const t = q / p; if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; } }
  }
  return t0 <= t1;
}
export function readJson(key, fallback) { try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); } catch { return fallback; } }
export function writeJson(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
export function getOrCreateTabId() { try { const e = sessionStorage.getItem(TAB_ID_KEY); if (e) return e; const f = window.crypto?.randomUUID ? `tab_${window.crypto.randomUUID().slice(0, 12)}` : `tab_${Math.random().toString(36).slice(2, 12)}`; sessionStorage.setItem(TAB_ID_KEY, f); return f; } catch { return `tab_${Date.now().toString(36)}`; } }
export async function hashPassword(password, salt) { const data = new TextEncoder().encode(`${salt}:${password}`); const digest = await crypto.subtle.digest('SHA-256', data); return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join(''); }
export function getLockoutState() { const s = readJson(LOCKOUT_KEY, { attempts: 0, lockedUntil: 0 }); if (s.lockedUntil && Date.now() >= s.lockedUntil) { const r = { attempts: 0, lockedUntil: 0 }; writeJson(LOCKOUT_KEY, r); return r; } return s; }
export function recordFailedAttempt() { const s = getLockoutState(), a = s.attempts + 1, next = { attempts: a, lockedUntil: a >= MAX_LOGIN_ATTEMPTS ? Date.now() + LOCKOUT_DURATION_MS : 0 }; writeJson(LOCKOUT_KEY, next); return next; }
export function clearLockoutState() { writeJson(LOCKOUT_KEY, { attempts: 0, lockedUntil: 0 }); }
export function formatDuration(ms) { const s = Math.max(1, Math.ceil(ms / 1000)), m = Math.floor(s / 60); return m > 0 ? `${m}m ${s % 60}s` : `${s}s`; }
export function normalizeUsername(name) { return name.trim().replace(/\s+/g, ' ').toLowerCase(); }
export function loadAccounts() { return readJson(ACCOUNTS_KEY, {}); }
export function saveAccounts(accounts) { writeJson(ACCOUNTS_KEY, accounts); }
export function loadTakenUsernames() { return readJson(TAKEN_USERNAMES_KEY, {}); }
export function saveTakenUsernames(registry) { writeJson(TAKEN_USERNAMES_KEY, registry); }
export function loadAuthenticatedProfile() { const s = readJson(ACTIVE_SESSION_KEY, null), a = loadAccounts(); return s?.accountId && a[s.accountId]?.googleVerified ? a[s.accountId] : null; }
export function persistAccount(acct) { const a = loadAccounts(); a[acct.accountId] = acct; saveAccounts(a); writeJson(ACTIVE_SESSION_KEY, { accountId: acct.accountId }); }
