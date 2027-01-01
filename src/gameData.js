import {
  AFK_ZONE,
  ANCIENT_SEAL_ALTAR,
  ARENA_INNER,
  ARENA_SPAWN_P1,
  ARENA_SPAWN_P2,
  ARENA_CIRCLE,
  ARENA_SPECTATOR_SEATS,
  ARENA_ZONE,
  BRIDGES,
  DUEL_BOX,
  FOUNTAIN_HITBOX,
  GUARDIAN_VISUALS,
  HOLLOW_THRONE,
  MAINLAND_OFFSET_X,
  MAINLAND_OFFSET_Y,
  MAINLAND_RECT,
  PLAZA_FOUNTAIN,
  RARITY_META,
  REGIONS,
  SAFE_ZONE,
  SPAWN_POS,
  TOWN_CENTER,
  TOWN_COURTYARD,
  WORLD_BORDER,
  WORLD_H,
  WORLD_W,
  getRegionAt,
  isPointInMainland,
  isPointInWalkableLand,
  rectContains,
} from './worldRegions.js';

export {
  AFK_ZONE,
  ANCIENT_SEAL_ALTAR,
  ARENA_INNER,
  ARENA_SPAWN_P1,
  ARENA_SPAWN_P2,
  ARENA_CIRCLE,
  ARENA_SPECTATOR_SEATS,
  ARENA_ZONE,
  BRIDGES,
  DUEL_BOX,
  FOUNTAIN_HITBOX,
  GUARDIAN_VISUALS,
  HOLLOW_THRONE,
  MAINLAND_OFFSET_X,
  MAINLAND_OFFSET_Y,
  MAINLAND_RECT,
  PLAZA_FOUNTAIN,
  RARITY_META,
  REGIONS,
  SAFE_ZONE,
  SPAWN_POS,
  TOWN_CENTER,
  TOWN_COURTYARD,
  WORLD_BORDER,
  WORLD_H,
  WORLD_W,
  getRegionAt,
  isPointInMainland,
  isPointInWalkableLand,
  rectContains,
};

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
export const MAX_BAG_ITEMS = 32;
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

const shiftObj = (o) => ({
  ...o,
  x: o.x + MAINLAND_OFFSET_X,
  y: o.y + MAINLAND_OFFSET_Y,
  ...(Number.isFinite(o.doorX) ? { doorX: o.doorX + MAINLAND_OFFSET_X, doorY: o.doorY + MAINLAND_OFFSET_Y } : {}),
  ...(Number.isFinite(o.standX) ? { standX: o.standX + MAINLAND_OFFSET_X, standY: o.standY + MAINLAND_OFFSET_Y } : {}),
});

export const SHOPS = [
  {
    id: 'weapon_shop', name: "Garrick's Forge Stall", keeperName: 'Garrick the Forgemaster', keeperKind: 'smith',
    greeting: "Welcome, traveler! I'm Garrick. Forged steel, staffs, holy blades, and twin daggers on the rack—want to buy something?",
    subtitle: 'Upgraded weapons, staffs, holy arms & daggers in increasing strength.',
    x: 3940, y: 2284, w: 96, h: 68, doorX: 3988, doorY: 2365, interactRadius: 76, roofColor: '#1d4ed8', roofTrim: '#93c5fd', signText: 'WEAPONS',
  },
  {
    id: 'armoury', name: "Thorne's Armoury Stall", keeperName: 'Thorne the Ironclad', keeperKind: 'armourer',
    greeting: "Step right up! I'm Thorne. Plate, cloaks, harnesses, holy armor, and shadow shrouds—want to buy something?",
    subtitle: 'Class armor with unique defense, HP, speed & evasion perks.',
    x: 4280, y: 2284, w: 96, h: 68, doorX: 4328, doorY: 2365, interactRadius: 76, roofColor: '#475569', roofTrim: '#e2e8f0', signText: 'ARMOURY',
  },
  {
    id: 'potion_shop', name: "Mirella's Apothecary", keeperName: 'Mirella the Apothecary', keeperKind: 'alchemist',
    greeting: "Ah, a customer! I'm Mirella. Health, Speed (LVL 3), and Invisibility (LVL 5) brews—want to buy something?",
    subtitle: 'Health, Speed & Invisibility potions (stacks up to 3 in bag).',
    x: 3940, y: 2672, w: 96, h: 68, doorX: 3988, doorY: 2753, interactRadius: 76, roofColor: '#be123c', roofTrim: '#fda4af', signText: 'POTIONS',
  },
  {
    id: 'blacksmith', name: "Vulcan's Anvil", keeperName: 'Vulcan the Master Smith', keeperKind: 'smith',
    greeting: "Heat's up! Upgrade gear, repair durability, temper stats, or imbue special effects.",
    subtitle: 'Unlocks at Level 5 — upgrades, repairs, stat boosts & special effects.',
    x: 4280, y: 2672, w: 96, h: 68, doorX: 4328, doorY: 2753, interactRadius: 76, roofColor: '#c2410c', roofTrim: '#fdba74', signText: 'BLACKSMITH', minLevel: 5,
  },
].map(shiftObj);


export const QUEST_MASTER = shiftObj({
  id: 'quest_master', name: 'Elder Aldric', x: 3810, y: 2645, w: 84, h: 42, standX: 3852, standY: 2699, interactRadius: 84, signText: 'QUESTS',
});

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
  golem_d_titan: { id: 'golem_d_titan', tier: 'late', title: 'Titan Shatterer', targetType: 'golem_D', targetLabel: '[D] Stone Golems', targetCount: 2, coinReward: 185, xpReward: 660, desc: 'Bring down 2 towering D-Tier Stone Golems near the outer borders.' },
  witch_e_coven: { id: 'witch_e_coven', tier: 'late', title: 'Coven Breaker', targetType: 'witch_E', targetLabel: '[E] Witches', targetCount: 2, coinReward: 170, xpReward: 600, desc: 'Eliminate 2 E-Tier Witches brewing poison in the Cursed Marsh.' },
  witch_e_brew: { id: 'witch_e_brew', tier: 'late', title: 'Bitter Brew', targetType: 'witch_E', targetLabel: '[E] Witches', targetCount: 3, coinReward: 245, xpReward: 860, desc: 'Hunt down 3 E-Tier Witches and dodge their poison flasks.' },
};

export function getQuestSlot(nowMs = Date.now()) { return String(Math.floor(nowMs / QUEST_REFRESH_MS)); }
function seededRand(seed) {
  let s = (Number(seed) ^ 0x9e3779b9) >>> 0;
  return () => { s = (Math.imul(s ^ (s >>> 15), 0x85ebca6b) + 0xc2b2ae35) >>> 0; return (s >>> 0) / 4294967296; };
}
function shuffleWithRng(arr, rng) {
  const c = [...arr];
  for (let i = c.length - 1; i > 0; i -= 1) { const j = Math.floor(rng() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; }
  return c;
}
function pickQuestsForSlot(slotStr, avoidIds = []) {
  const rng = seededRand((Number(slotStr) || 0) * 2654435761 + 17), avoid = new Set(avoidIds);
  const pick = (t, n) => {
    const all = Object.values(QUEST_DEFS).filter((q) => q.tier === t).map((q) => q.id);
    return [...shuffleWithRng(all.filter((id) => !avoid.has(id)), rng), ...shuffleWithRng(all.filter((id) => avoid.has(id)), rng)].slice(0, n);
  };
  return [...pick('early', 2), ...pick('mid', 2), ...pick('late', 2)];
}
export function getAvailableQuestIds(nowMs = Date.now()) {
  const cur = Math.floor(nowMs / QUEST_REFRESH_MS);
  return pickQuestsForSlot(String(cur), pickQuestsForSlot(String(cur - 1), []));
}
export function getMsUntilNextQuestRefresh(nowMs = Date.now()) {
  return Math.max(0, (Math.floor(nowMs / QUEST_REFRESH_MS) + 1) * QUEST_REFRESH_MS - nowMs);
}
export function formatCountdown(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}m ${String(s % 60).padStart(2, '0')}s`;
}

export const TREES = [
  { x: 2990, y: 2052 }, { x: 2990, y: 2822 }, { x: 4050, y: 2066 }, { x: 4500, y: 2816 },
  { x: 1820, y: 1240 }, { x: 2520, y: 1200 }, { x: 3400, y: 1160 }, { x: 4240, y: 1190 },
  { x: 5140, y: 1260 }, { x: 5840, y: 1320 }, { x: 1860, y: 2080 }, { x: 2500, y: 2020 },
  { x: 5120, y: 2000 }, { x: 5740, y: 2360 }, { x: 1780, y: 3080 }, { x: 2560, y: 3160 },
  { x: 5080, y: 3180 }, { x: 5800, y: 3220 }, { x: 3400, y: 3580 }, { x: 4300, y: 3620 },
].map((t) => ({ x: t.x + MAINLAND_OFFSET_X, y: t.y + MAINLAND_OFFSET_Y, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } }));

export const RUIN_PILLARS = [
  { x: 1180, y: 980 }, { x: 1740, y: 840 }, { x: 5860, y: 880 }, { x: 6360, y: 1140 },
  { x: 1140, y: 3840 }, { x: 1780, y: 4040 }, { x: 5840, y: 4000 }, { x: 6320, y: 3760 },
].map((p) => ({ x: p.x + MAINLAND_OFFSET_X, y: p.y + MAINLAND_OFFSET_Y, w: 32, h: 24 }));

export const ROCKS = [
  { x: 2660, y: 2290, w: 34, h: 24, hit: { ox: 5, oy: 9, w: 24, h: 12 } },
  { x: 4920, y: 2250, w: 38, h: 26, hit: { ox: 6, oy: 10, w: 26, h: 12 } },
  { x: 3920, y: 1690, w: 34, h: 24, hit: { ox: 5, oy: 9, w: 24, h: 12 } },
  { x: 3680, y: 3310, w: 38, h: 26, hit: { ox: 6, oy: 10, w: 26, h: 12 } },
].map(shiftObj);

export const DUMMY_INIT = shiftObj({ x: 4720, y: 2480, w: 32, h: 42, hit: { ox: 8, oy: 24, w: 16, h: 16 }, hurt: { ox: 5, oy: 2, w: 22, h: 38 }, hurtTimer: 0 });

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
  // Swordsman Weapons
  wooden_sword: { id: 'wooden_sword', name: 'Wooden Sword', shortName: 'W.Sword', type: 'weapon', classReq: 'basic_swordsman', rarity: 'common', tradable: false, damage: 3, damageType: 'physical', cooldown: 1.0, range: 46, color: '#38bdf8', desc: 'Starter blade. 3 physical dmg · 1.0s CD.' },
  stone_sword: { id: 'stone_sword', name: 'Stone Sword', shortName: 'S.Sword', type: 'weapon', classReq: 'basic_swordsman', rarity: 'common', tradable: true, damage: 5, damageType: 'physical', cooldown: 0.95, range: 50, price: 20, shop: 'weapon_shop', unlockLevel: 2, color: '#93c5fd', desc: 'Carved stone blade. 5.0 physical dmg · 0.95s CD.' },
  iron_sword: { id: 'iron_sword', name: 'Iron Sword', shortName: 'I.Sword', type: 'weapon', classReq: 'basic_swordsman', rarity: 'uncommon', tradable: true, damage: 6.5, damageType: 'physical', cooldown: 0.9, range: 54, price: 35, shop: 'weapon_shop', unlockLevel: 3, color: '#e2e8f0', desc: 'Tempered iron broadsword. 6.5 physical dmg · 0.9s CD.' },
  obsidian_blade: { id: 'obsidian_blade', name: 'Obsidian Blade', shortName: 'O.Blade', type: 'weapon', classReq: 'basic_swordsman', rarity: 'rare', tradable: true, damage: 8.5, damageType: 'physical', cooldown: 0.85, range: 58, price: 75, shop: 'weapon_shop', unlockLevel: 4, color: '#c084fc', desc: 'Volcanic edge. 8.5 physical dmg · 0.85s CD · wide reach.' },

  // Archer Weapons
  wooden_bow: { id: 'wooden_bow', name: 'Wooden Bow', shortName: 'W.Bow', type: 'weapon', classReq: 'archer', rarity: 'common', tradable: false, damage: 3.5, damageType: 'physical', cooldown: 2.2, maxChargeSec: 2.5, minRange: 130, maxRange: 305, color: '#4ade80', desc: 'Starter bow. 3.5 dmg (+20% max charge) · 2.2s CD.' },
  reinforced_bow: { id: 'reinforced_bow', name: 'Reinforced Bow', shortName: 'R.Bow', type: 'weapon', classReq: 'archer', rarity: 'common', tradable: true, damage: 5.5, damageType: 'physical', cooldown: 2.0, maxChargeSec: 2.5, minRange: 150, maxRange: 340, price: 20, shop: 'weapon_shop', unlockLevel: 3, color: '#86efac', desc: 'Steel-braced bow. 5.5 dmg · 2.0s CD.' },
  shredder_bow: { id: 'shredder_bow', name: 'Shredder Bow', shortName: 'ShredBow', type: 'weapon', classReq: 'archer', rarity: 'uncommon', tradable: true, damage: 5.5, damageType: 'physical', cooldown: 2.0, maxChargeSec: 2.5, minRange: 150, maxRange: 340, pierceCount: 1, price: 45, shop: 'weapon_shop', unlockLevel: 4, color: '#facc15', desc: '5.5 dmg · arrows pierce 1 target.' },
  viper_longbow: { id: 'viper_longbow', name: 'Viper Longbow', shortName: 'V.Bow', type: 'weapon', classReq: 'archer', rarity: 'rare', tradable: true, damage: 7.5, damageType: 'physical', cooldown: 1.85, maxChargeSec: 2.5, minRange: 165, maxRange: 370, pierceCount: 2, price: 75, shop: 'weapon_shop', unlockLevel: 5, color: '#22d3ee', desc: '7.5 dmg · pierces 2 mobs · 370px range.' },

  // Wizard Weapons
  oak_staff: { id: 'oak_staff', name: 'Oak Staff', shortName: 'Staff', type: 'weapon', classReq: 'wizard', rarity: 'common', tradable: false, element: 'arcane', projectileKind: 'arcane_bolt', damage: 5.0, damageType: 'magical', cooldown: 1.55, range: 285, splashRadius: 48, color: '#c084fc', desc: 'Arcane element. 5.0 magic dmg · splash.' },
  ember_staff: { id: 'ember_staff', name: 'Ember Staff', shortName: 'Ember', type: 'weapon', classReq: 'wizard', rarity: 'uncommon', tradable: true, element: 'fire', projectileKind: 'fire_bolt', damage: 6.5, damageType: 'magical', cooldown: 1.45, range: 300, splashRadius: 54, price: 25, shop: 'weapon_shop', unlockLevel: 6, color: '#fb923c', desc: 'Fire element. 6.5 magic dmg · flame splash.' },
  tide_staff: { id: 'tide_staff', name: 'Tide Staff', shortName: 'Tide', type: 'weapon', classReq: 'wizard', rarity: 'rare', tradable: true, element: 'water', projectileKind: 'water_bolt', damage: 8.0, damageType: 'magical', cooldown: 1.3, range: 325, splashRadius: 62, price: 45, shop: 'weapon_shop', unlockLevel: 7, color: '#38bdf8', desc: 'Water element. 8.0 magic dmg · tidal splash.' },
  storm_staff: { id: 'storm_staff', name: 'Storm Staff', shortName: 'Storm', type: 'weapon', classReq: 'wizard', rarity: 'epic', tradable: true, element: 'lightning', projectileKind: 'storm_bolt', damage: 10.0, damageType: 'magical', cooldown: 1.2, range: 345, splashRadius: 70, price: 75, shop: 'weapon_shop', unlockLevel: 8, color: '#fef08a', desc: 'Lightning element. 10.0 magic dmg · huge shock splash.' },

  // Tamer Weapons
  basic_tamer_staff: { id: 'basic_tamer_staff', name: 'Basic Tamer Staff', shortName: 'T.Staff', type: 'weapon', classReq: 'tamer', rarity: 'common', tradable: false, projectileKind: 'tamer_bolt', damage: 2.0, damageType: 'magical', cooldown: 1.4, range: 270, splashRadius: 0, tameBonus: 0, color: '#34d399', desc: 'Starter Tamer staff. 2.0 dmg · tames mobs & uses pet abilities.' },
  beastmaster_staff: { id: 'beastmaster_staff', name: 'Beastmaster Staff', shortName: 'B.Staff', type: 'weapon', classReq: 'tamer', rarity: 'uncommon', tradable: true, projectileKind: 'tamer_bolt', damage: 3.0, damageType: 'magical', cooldown: 1.3, range: 290, splashRadius: 0, tameBonus: 0.18, price: 180, shop: 'weapon_shop', unlockLevel: 11, color: '#10b981', desc: '3.0 dmg · +18% tame bonus.' },
  mythic_tamer_staff: { id: 'mythic_tamer_staff', name: 'Mythic Tamer Staff', shortName: 'M.Staff', type: 'weapon', classReq: 'tamer', rarity: 'rare', tradable: true, projectileKind: 'tamer_bolt', damage: 4.0, damageType: 'magical', cooldown: 1.2, range: 310, splashRadius: 0, tameBonus: 0.35, price: 400, shop: 'weapon_shop', unlockLevel: 12, color: '#facc15', desc: '4.0 dmg · +35% tame bonus.' },
  sovereign_staff: { id: 'sovereign_staff', name: 'Sovereign Staff', shortName: 'S.Staff', type: 'weapon', classReq: 'tamer', rarity: 'epic', tradable: true, projectileKind: 'tamer_bolt', damage: 5.5, damageType: 'magical', cooldown: 1.15, range: 330, splashRadius: 0, tameBonus: 0.50, price: 650, shop: 'weapon_shop', unlockLevel: 13, color: '#fb7185', desc: '5.5 dmg · +50% tame bonus.' },

  // Paladin Weapons
  initiate_mace: { id: 'initiate_mace', name: 'Initiate Mace', shortName: 'Mace', type: 'weapon', classReq: 'paladin', rarity: 'common', tradable: false, element: 'holy', damage: 6.0, holyWaveDamage: 3.5, holyWaveRange: 175, damageType: 'physical', cooldown: 1.05, range: 52, color: '#fde047', desc: '6.0 melee + 3.5 Holy Wave · 1.05s CD.' },
  consecrated_blade: { id: 'consecrated_blade', name: 'Consecrated Blade', shortName: 'H.Blade', type: 'weapon', classReq: 'paladin', rarity: 'uncommon', tradable: true, element: 'holy', damage: 7.5, holyWaveDamage: 4.5, holyWaveRange: 195, damageType: 'physical', cooldown: 0.98, range: 56, price: 220, shop: 'weapon_shop', unlockLevel: 16, color: '#facc15', desc: '7.5 melee + 4.5 Holy Wave · 0.98s CD.' },
  radiant_hammer: { id: 'radiant_hammer', name: 'Radiant Hammer', shortName: 'Hammer', type: 'weapon', classReq: 'paladin', rarity: 'rare', tradable: true, element: 'holy', damage: 9.0, holyWaveDamage: 5.5, holyWaveRange: 215, damageType: 'physical', cooldown: 0.94, range: 58, price: 460, shop: 'weapon_shop', unlockLevel: 17, color: '#fbbf24', desc: '9.0 melee + 5.5 Holy Wave · 0.94s CD.' },
  seraphim_greatsword: { id: 'seraphim_greatsword', name: 'Seraphim Greatsword', shortName: 'Seraph', type: 'weapon', classReq: 'paladin', rarity: 'epic', tradable: true, element: 'holy', damage: 11.0, holyWaveDamage: 7.0, holyWaveRange: 235, damageType: 'physical', cooldown: 0.88, range: 62, price: 750, shop: 'weapon_shop', unlockLevel: 18, color: '#fef08a', desc: '11.0 melee + 7.0 Holy Wave · 0.88s CD.' },

  // Assassin Weapons
  iron_daggers: { id: 'iron_daggers', name: 'Iron Daggers', shortName: 'Daggers', type: 'weapon', classReq: 'assassin', rarity: 'common', tradable: false, damage: 4.0, critChance: 0.22, damageType: 'physical', cooldown: 0.42, range: 44, color: '#cbd5e1', desc: '4.0 dmg · 0.42s rapid CD · 22% Crit (1.85x).' },
  venom_fangs: { id: 'venom_fangs', name: 'Venom Fangs', shortName: 'V.Fangs', type: 'weapon', classReq: 'assassin', rarity: 'uncommon', tradable: true, damage: 5.0, critChance: 0.27, damageType: 'physical', cooldown: 0.39, range: 46, price: 320, shop: 'weapon_shop', unlockLevel: 21, color: '#4ade80', desc: '5.0 dmg · 0.39s CD · 27% Crit (1.85x).' },
  nightblade_daggers: { id: 'nightblade_daggers', name: 'Nightblade Daggers', shortName: 'N.Blades', type: 'weapon', classReq: 'assassin', rarity: 'rare', tradable: true, damage: 6.2, critChance: 0.32, damageType: 'physical', cooldown: 0.36, range: 48, price: 580, shop: 'weapon_shop', unlockLevel: 22, color: '#a855f7', desc: '6.2 dmg · 0.36s CD · 32% Crit (1.85x).' },
  eclipse_twins: { id: 'eclipse_twins', name: 'Eclipse Twins', shortName: 'Eclipse', type: 'weapon', classReq: 'assassin', rarity: 'epic', tradable: true, damage: 7.5, critChance: 0.38, damageType: 'physical', cooldown: 0.32, range: 50, price: 920, shop: 'weapon_shop', unlockLevel: 23, color: '#f43f5e', desc: '7.5 dmg · 0.32s CD · 38% Crit (1.85x).' },

  // Legendary Primordial King Boss Drops (Usable by ANY class!)
  kings_blade: { id: 'kings_blade', name: "King's Blade", shortName: 'KingBlade', type: 'weapon', classReq: null, rarity: 'legendary', tradable: true, element: 'primordial', damage: 22.0, holyWaveDamage: 12.0, holyWaveRange: 260, critChance: 0.25, damageType: 'physical', cooldown: 0.72, range: 68, color: '#facc15', desc: 'LEGENDARY drop from The Primordial King. 22.0 dmg + 12.0 Primordial Wave · 25% Crit.' },
  primordial_staff: { id: 'primordial_staff', name: 'Primordial Staff', shortName: 'PrimStaff', type: 'weapon', classReq: null, rarity: 'legendary', tradable: true, element: 'primordial', projectileKind: 'primordial_bolt', damage: 20.0, damageType: 'magical', cooldown: 0.95, range: 390, splashRadius: 90, tameBonus: 0.55, color: '#f43f5e', desc: 'LEGENDARY drop from The Primordial King. 20.0 elemental magic dmg · massive splash · +55% Tame.' },
  ancient_kings_armour: { id: 'ancient_kings_armour', name: "Ancient King's Armour", shortName: 'KingArmour', type: 'armor', classReq: null, rarity: 'legendary', tradable: true, physicalReduction: 0.42, magicalReduction: 0.40, bonusHp: 140, speedMult: 1.12, evasionBonus: 0.12, color: '#facc15', desc: 'LEGENDARY obsidian plate. 42% Phys · 40% Mag · +140 HP · +12% SPD.' },
  primordial_crown: { id: 'primordial_crown', name: 'Primordial Crown', shortName: 'PrimCrown', type: 'armor', classReq: null, rarity: 'legendary', tradable: true, physicalReduction: 0.34, magicalReduction: 0.44, bonusHp: 110, speedMult: 1.20, evasionBonus: 0.18, color: '#fb7185', desc: 'LEGENDARY floating stone crown. 34% Phys · 44% Mag · +110 HP · +20% SPD.' },

  // Starter & Shop Armors
  swordsman_leather: { id: 'swordsman_leather', name: 'Leather Armor', shortName: 'Leather', type: 'armor', classReq: 'basic_swordsman', rarity: 'common', tradable: false, physicalReduction: 0.02, magicalReduction: 0.0, bonusHp: 0, speedMult: 1, color: '#38bdf8', desc: 'Starter Swordsman armor. 2% Phys.' },
  archer_leather: { id: 'archer_leather', name: 'Ranger Leather', shortName: 'R.Leather', type: 'armor', classReq: 'archer', rarity: 'common', tradable: false, physicalReduction: 0.02, magicalReduction: 0.0, bonusHp: 0, speedMult: 1, color: '#4ade80', desc: 'Starter Archer armor. 2% Phys.' },
  apprentice_robe: { id: 'apprentice_robe', name: 'Apprentice Robe', shortName: 'Robe', type: 'armor', classReq: 'wizard', rarity: 'common', tradable: false, physicalReduction: 0.0, magicalReduction: 0.05, bonusHp: 0, speedMult: 1, color: '#c084fc', desc: 'Starter Wizard robe. 5% Magic.' },
  beast_hide: { id: 'beast_hide', name: 'Beast Hide', shortName: 'B.Hide', type: 'armor', classReq: 'tamer', rarity: 'common', tradable: false, physicalReduction: 0.06, magicalReduction: 0.05, bonusHp: 10, speedMult: 1, color: '#34d399', desc: 'Starter Tamer armor. 6% Phys · 5% Mag · +10 HP.' },
  paladin_mail: { id: 'paladin_mail', name: 'Paladin Mail', shortName: 'P.Mail', type: 'armor', classReq: 'paladin', rarity: 'common', tradable: false, physicalReduction: 0.14, magicalReduction: 0.14, bonusHp: 30, speedMult: 1, color: '#fde047', desc: 'Starter Paladin armor. 14% Phys/Mag · +30 HP.' },
  shadow_garb: { id: 'shadow_garb', name: 'Shadow Garb', shortName: 'S.Garb', type: 'armor', classReq: 'assassin', rarity: 'common', tradable: false, physicalReduction: 0.08, magicalReduction: 0.08, bonusHp: 0, speedMult: 1.05, evasionBonus: 0, color: '#f43f5e', desc: 'Starter Assassin garb. 8% Phys/Mag · +5% SPD · 15% Eva.' },

  chainmail_vest: { id: 'chainmail_vest', name: 'Chainmail Vest', shortName: 'Chainmail', type: 'armor', classReq: 'basic_swordsman', rarity: 'common', tradable: true, physicalReduction: 0.1, magicalReduction: 0.04, bonusHp: 0, speedMult: 1, price: 35, shop: 'armoury', unlockLevel: 2, color: '#94a3b8', desc: '10% Phys · 4% Magic.' },
  knight_plate: { id: 'knight_plate', name: 'Knight Plate', shortName: 'K.Plate', type: 'armor', classReq: 'basic_swordsman', rarity: 'uncommon', tradable: true, physicalReduction: 0.18, magicalReduction: 0.06, bonusHp: 20, speedMult: 1, price: 65, shop: 'armoury', unlockLevel: 3, color: '#e2e8f0', desc: '18% Phys · 6% Magic · +20 HP.' },
  dragonscale_plate: { id: 'dragonscale_plate', name: 'Dragonscale Plate', shortName: 'D.Plate', type: 'armor', classReq: 'basic_swordsman', rarity: 'rare', tradable: true, physicalReduction: 0.25, magicalReduction: 0.12, bonusHp: 40, speedMult: 1, price: 120, shop: 'armoury', unlockLevel: 4, color: '#ef4444', desc: '25% Phys · 12% Magic · +40 HP.' },
  scout_tunic: { id: 'scout_tunic', name: 'Scout Tunic', shortName: 'S.Tunic', type: 'armor', classReq: 'archer', rarity: 'common', tradable: true, physicalReduction: 0.08, magicalReduction: 0.04, bonusHp: 0, speedMult: 1.12, price: 35, shop: 'armoury', unlockLevel: 3, color: '#4ade80', desc: '8% Phys · 4% Magic · +12% SPD.' },
  windstrider_cloak: { id: 'windstrider_cloak', name: 'Windstrider Cloak', shortName: 'W.Cloak', type: 'armor', classReq: 'archer', rarity: 'uncommon', tradable: true, physicalReduction: 0.14, magicalReduction: 0.08, bonusHp: 0, speedMult: 1.22, price: 65, shop: 'armoury', unlockLevel: 4, color: '#2dd4bf', desc: '14% Phys · 8% Magic · +22% SPD.' },
  shadowleaf_mantle: { id: 'shadowleaf_mantle', name: 'Shadowleaf Mantle', shortName: 'S.Mantle', type: 'armor', classReq: 'archer', rarity: 'rare', tradable: true, physicalReduction: 0.20, magicalReduction: 0.14, bonusHp: 0, speedMult: 1.28, price: 120, shop: 'armoury', unlockLevel: 5, color: '#10b981', desc: '20% Phys · 14% Magic · +28% SPD.' },
  scholar_mantle: { id: 'scholar_mantle', name: 'Scholar Mantle', shortName: 'Mantle', type: 'armor', classReq: 'wizard', rarity: 'uncommon', tradable: true, physicalReduction: 0.06, magicalReduction: 0.14, bonusHp: 10, speedMult: 1, price: 35, shop: 'armoury', unlockLevel: 6, color: '#a855f7', desc: '6% Phys · 14% Magic · +10 HP.' },
  archmage_vestment: { id: 'archmage_vestment', name: 'Archmage Vestment', shortName: 'Archmage', type: 'armor', classReq: 'wizard', rarity: 'rare', tradable: true, physicalReduction: 0.1, magicalReduction: 0.24, bonusHp: 25, speedMult: 1, price: 65, shop: 'armoury', unlockLevel: 7, color: '#e879f9', desc: '10% Phys · 24% Magic · +25 HP.' },
  celestial_robe: { id: 'celestial_robe', name: 'Celestial Robe', shortName: 'C.Robe', type: 'armor', classReq: 'wizard', rarity: 'epic', tradable: true, physicalReduction: 0.15, magicalReduction: 0.32, bonusHp: 40, speedMult: 1, price: 120, shop: 'armoury', unlockLevel: 8, color: '#38bdf8', desc: '15% Phys · 32% Magic · +40 HP.' },
  stalker_hide: { id: 'stalker_hide', name: 'Stalker Hide', shortName: 'Stalker', type: 'armor', classReq: 'tamer', rarity: 'uncommon', tradable: true, physicalReduction: 0.12, magicalReduction: 0.10, bonusHp: 20, speedMult: 1.05, price: 55, shop: 'armoury', unlockLevel: 11, color: '#10b981', desc: '12% Phys · 10% Mag · +20 HP · +5% SPD.' },
  alpha_harness: { id: 'alpha_harness', name: 'Alpha Harness', shortName: 'Alpha', type: 'armor', classReq: 'tamer', rarity: 'rare', tradable: true, physicalReduction: 0.18, magicalReduction: 0.14, bonusHp: 30, speedMult: 1.1, price: 95, shop: 'armoury', unlockLevel: 12, color: '#facc15', desc: '18% Phys · 14% Mag · +30 HP · +10% SPD.' },
  overlord_regalia: { id: 'overlord_regalia', name: 'Overlord Regalia', shortName: 'Overlord', type: 'armor', classReq: 'tamer', rarity: 'epic', tradable: true, physicalReduction: 0.24, magicalReduction: 0.20, bonusHp: 45, speedMult: 1.15, price: 180, shop: 'armoury', unlockLevel: 13, color: '#fb7185', desc: '24% Phys · 20% Mag · +45 HP · +15% SPD.' },
  templar_cuirass: { id: 'templar_cuirass', name: 'Templar Cuirass', shortName: 'Templar', type: 'armor', classReq: 'paladin', rarity: 'uncommon', tradable: true, physicalReduction: 0.22, magicalReduction: 0.20, bonusHp: 45, speedMult: 1, price: 80, shop: 'armoury', unlockLevel: 16, color: '#facc15', desc: '22% Phys · 20% Mag · +45 HP.' },
  crusader_aegis: { id: 'crusader_aegis', name: 'Crusader Aegis', shortName: 'Crusader', type: 'armor', classReq: 'paladin', rarity: 'rare', tradable: true, physicalReduction: 0.29, magicalReduction: 0.27, bonusHp: 60, speedMult: 1, price: 140, shop: 'armoury', unlockLevel: 17, color: '#fbbf24', desc: '29% Phys · 27% Mag · +60 HP.' },
  seraph_plate: { id: 'seraph_plate', name: 'Seraph Plate', shortName: 'S.Plate', type: 'armor', classReq: 'paladin', rarity: 'epic', tradable: true, physicalReduction: 0.36, magicalReduction: 0.34, bonusHp: 80, speedMult: 1, price: 240, shop: 'armoury', unlockLevel: 18, color: '#fef08a', desc: '36% Phys · 34% Mag · +80 HP.' },
  nightstalker_wrap: { id: 'nightstalker_wrap', name: 'Nightstalker Wrap', shortName: 'N.Wrap', type: 'armor', classReq: 'assassin', rarity: 'uncommon', tradable: true, physicalReduction: 0.12, magicalReduction: 0.12, bonusHp: 15, speedMult: 1.10, evasionBonus: 0.05, price: 110, shop: 'armoury', unlockLevel: 21, color: '#a855f7', desc: '12% Phys/Mag · +15 HP · +10% SPD · 20% Eva.' },
  phantom_shroud: { id: 'phantom_shroud', name: 'Phantom Shroud', shortName: 'P.Shroud', type: 'armor', classReq: 'assassin', rarity: 'rare', tradable: true, physicalReduction: 0.16, magicalReduction: 0.16, bonusHp: 25, speedMult: 1.16, evasionBonus: 0.10, price: 190, shop: 'armoury', unlockLevel: 22, color: '#38bdf8', desc: '16% Phys/Mag · +25 HP · +16% SPD · 25% Eva.' },
  void_cloak: { id: 'void_cloak', name: 'Void Cloak', shortName: 'V.Cloak', type: 'armor', classReq: 'assassin', rarity: 'epic', tradable: true, physicalReduction: 0.20, magicalReduction: 0.20, bonusHp: 40, speedMult: 1.22, evasionBonus: 0.15, price: 310, shop: 'armoury', unlockLevel: 23, color: '#f43f5e', desc: '20% Phys/Mag · +40 HP · +22% SPD · 30% Eva.' },

  // Consumables
  health_potion: { id: 'health_potion', name: 'Health Potion', shortName: 'Potion', type: 'consumable', effect: 'heal', classReq: null, rarity: 'common', tradable: true, price: 30, shop: 'potion_shop', maxStack: POTION_MAX_STACK, healAmount: 25, color: '#fb7185', desc: 'Restores 25 HP. Stacks up to 3.' },
  speed_potion: { id: 'speed_potion', name: 'Speed Potion', shortName: 'SpdPot', type: 'consumable', effect: 'speed', classReq: null, rarity: 'uncommon', tradable: true, price: 50, shop: 'potion_shop', unlockLevel: 3, maxStack: POTION_MAX_STACK, speedMult: SPEED_POTION_MULT, durationSec: SPEED_POTION_DURATION_SEC, color: '#38bdf8', desc: '+35% speed for 45s. Stacks up to 3.' },
  invisibility_potion: { id: 'invisibility_potion', name: 'Invisibility Potion', shortName: 'InvisPot', type: 'consumable', effect: 'invisibility', classReq: null, rarity: 'rare', tradable: true, price: 100, shop: 'potion_shop', unlockLevel: 5, maxStack: POTION_MAX_STACK, durationSec: INVIS_POTION_DURATION_SEC, color: '#c4b5fd', desc: '30s invisibility (held weapon stays visible).' },

  // 5 Guardian Gems (Character-Bound / Untradable — place at Forgotten Sanctum Altar!)
  ancient_core: { id: 'ancient_core', name: 'Ancient Core', shortName: 'Stone Gem', type: 'gem', classReq: null, rarity: 'mythic', tradable: false, maxStack: 1, color: '#f97316', desc: 'Stone Golem Guardian Gem (Untradable). Socket at the Ancient Seal Altar beyond Ashen Wastes.' },
  venom_core: { id: 'venom_core', name: 'Venom Core', shortName: 'Venom Gem', type: 'gem', classReq: null, rarity: 'mythic', tradable: false, maxStack: 1, color: '#22c55e', desc: 'Venomfang Spider Guardian Gem (Untradable). Socket at the Ancient Seal Altar.' },
  cursed_essence: { id: 'cursed_essence', name: 'Cursed Essence', shortName: 'Curse Gem', type: 'gem', classReq: null, rarity: 'mythic', tradable: false, maxStack: 1, color: '#a855f7', desc: 'Marsh Witch Guardian Gem (Untradable). Socket at the Ancient Seal Altar.' },
  frost_shard: { id: 'frost_shard', name: 'Frost Shard', shortName: 'Frost Gem', type: 'gem', classReq: null, rarity: 'mythic', tradable: false, maxStack: 1, color: '#38bdf8', desc: 'Forgotten Knight Guardian Gem (Untradable). Socket at the Ancient Seal Altar.' },
  primordial_heart: { id: 'primordial_heart', name: 'Primordial Heart', shortName: 'Prime Gem', type: 'gem', classReq: null, rarity: 'mythic', tradable: false, maxStack: 1, color: '#ef4444', desc: 'Marsh Devourer Guardian Gem (Untradable). Socket at the Ancient Seal Altar.' },
  primordial_core: { id: 'primordial_core', name: 'Primordial Core', shortName: 'Prim.Core', type: 'quest', classReq: null, rarity: 'mythic', tradable: false, maxStack: 1, color: '#f43f5e', desc: 'Guaranteed endgame trophy from defeating The Primordial King. Key to The Forgotten Continent.' },

  // 5 Tradable Guardian Special Drops
  ancient_fragment: { id: 'ancient_fragment', name: 'Ancient Fragment', shortName: 'Anc.Frag', type: 'material', classReq: null, rarity: 'epic', tradable: true, maxStack: 20, color: '#fb923c', desc: 'Special drop from Corrupted Stone Golem. Tradable on Marketplace & Stalls.' },
  venom_gland: { id: 'venom_gland', name: 'Venom Gland', shortName: 'V.Gland', type: 'material', classReq: null, rarity: 'epic', tradable: true, maxStack: 20, color: '#4ade80', desc: 'Special drop from Venomfang Spider. Tradable on Marketplace & Stalls.' },
  cursed_relic: { id: 'cursed_relic', name: 'Cursed Relic', shortName: 'C.Relic', type: 'material', classReq: null, rarity: 'epic', tradable: true, maxStack: 20, color: '#c084fc', desc: 'Special drop from Marsh Witch. Tradable on Marketplace & Stalls.' },
  ancient_armour_shard: { id: 'ancient_armour_shard', name: 'Ancient Armour Shard', shortName: 'Arm.Shard', type: 'material', classReq: null, rarity: 'epic', tradable: true, maxStack: 20, color: '#38bdf8', desc: 'Special drop from Forgotten Knight. Tradable on Marketplace & Stalls.' },
  summoning_fragment: { id: 'summoning_fragment', name: 'Summoning Fragment', shortName: 'Sum.Frag', type: 'material', classReq: null, rarity: 'legendary', tradable: true, maxStack: 20, color: '#ef4444', desc: 'Special drop from Marsh Devourer. Tradable on Marketplace & Stalls.' },
};

export const UNARMED_WEAPON = { id: 'unarmed', name: 'Fists', damage: 1, damageType: 'physical', cooldown: 1.0, range: 38, isUnarmed: true };
export const NO_ARMOR = { id: 'none', name: 'No Armor', physicalReduction: 0, magicalReduction: 0, bonusHp: 0, speedMult: 1, evasionBonus: 0 };

export const MOB_VISUALS = {
  // Mainland
  slime_E: { kind: 'slime', tier: 'E', label: '[E] Slime', maxHp: 25, xpReward: 10, radius: 13, bodyColor: '#4ade80', rimColor: '#166534', glossColor: '#dcfce7' },
  slime_D: { kind: 'slime', tier: 'D', label: '[D] Slime', maxHp: 55, xpReward: 26, radius: 16, bodyColor: '#38bdf8', rimColor: '#0369a1', glossColor: '#e0f2fe' },
  slime_C: { kind: 'slime', tier: 'C', label: '[C] Slime', maxHp: 95, xpReward: 65, radius: 18, bodyColor: '#a855f7', rimColor: '#4c1d95', glossColor: '#f3e8ff' },
  slime_B: { kind: 'slime', tier: 'B', label: '[B] Slime', maxHp: 175, xpReward: 160, radius: 22, bodyColor: '#f59e0b', rimColor: '#78350f', glossColor: '#fef3c7' },
  spider_E: { kind: 'spider', tier: 'E', label: '[E] Spider', maxHp: 45, xpReward: 40, radius: 15, bodyColor: '#581c87', rimColor: '#090d16', accentColor: '#ef4444' },
  spider_D: { kind: 'spider', tier: 'D', label: '[D] Spider', maxHp: 85, xpReward: 80, radius: 17, bodyColor: '#9f1239', rimColor: '#0f172a', accentColor: '#facc15' },
  spider_C: { kind: 'spider', tier: 'C', label: '[C] Spider', maxHp: 150, xpReward: 175, radius: 19, bodyColor: '#1e293b', rimColor: '#020617', accentColor: '#22d3ee' },
  golem_E: { kind: 'golem', tier: 'E', label: '[E] Stone Golem', maxHp: 140, xpReward: 110, radius: 21, bodyColor: '#64748b', rimColor: '#1e293b', glossColor: '#cbd5e1' },
  golem_D: { kind: 'golem', tier: 'D', label: '[D] Stone Golem', maxHp: 240, xpReward: 220, radius: 25, bodyColor: '#475569', rimColor: '#0f172a', glossColor: '#94a3b8' },
  witch_E: { kind: 'witch', tier: 'E', label: '[E] Witch', maxHp: 130, xpReward: 185, radius: 16, bodyColor: '#4c1d95', rimColor: '#1e1b4b', glossColor: '#a3e635' },
  // Shattered Highlands
  rockling: { kind: 'golem', tier: 'R1', label: 'Rockling', maxHp: 100, xpReward: 48, radius: 13, bodyColor: '#78716c', rimColor: '#292524', glossColor: '#fb923c' },
  crystal_beetle: { kind: 'slime', tier: 'R1', label: 'Crystal Beetle', maxHp: 180, xpReward: 85, radius: 16, bodyColor: '#ea580c', rimColor: '#431407', glossColor: '#fed7aa' },
  stone_brute: { kind: 'golem', tier: 'R1', label: 'Stone Brute', maxHp: 450, xpReward: 195, radius: 22, bodyColor: '#57534e', rimColor: '#1c1917', glossColor: '#fdba74' },
  ruin_archer: { kind: 'witch', tier: 'R1', label: 'Ruin Archer', maxHp: 220, xpReward: 115, radius: 15, bodyColor: '#9a3412', rimColor: '#292524', glossColor: '#fb923c' },
  ancient_sentinel: { kind: 'golem', tier: 'ELITE', label: '[ELITE] Ancient Sentinel', maxHp: 900, xpReward: 420, radius: 25, bodyColor: '#6d28d9', rimColor: '#1e1b4b', glossColor: '#f97316' },
  // Venomwood
  venomling: { kind: 'spider', tier: 'R2', label: 'Venomling', maxHp: 90, xpReward: 45, radius: 12, bodyColor: '#15803d', rimColor: '#052e16', accentColor: '#bef264' },
  web_crawler: { kind: 'spider', tier: 'R2', label: 'Web Crawler', maxHp: 160, xpReward: 82, radius: 15, bodyColor: '#166534', rimColor: '#052e16', accentColor: '#e2e8f0' },
  toxic_shroom: { kind: 'slime', tier: 'R2', label: 'Toxic Shroom', maxHp: 250, xpReward: 125, radius: 17, bodyColor: '#65a30d', rimColor: '#1a2e05', glossColor: '#d9f99d' },
  brood_spider: { kind: 'spider', tier: 'R2', label: 'Brood Spider', maxHp: 380, xpReward: 190, radius: 20, bodyColor: '#14532d', rimColor: '#022c22', accentColor: '#a855f7' },
  web_matriarch: { kind: 'spider', tier: 'ELITE', label: '[ELITE] Web Matriarch', maxHp: 850, xpReward: 450, radius: 24, bodyColor: '#4c1d95', rimColor: '#052e16', accentColor: '#4ade80' },
  // Hollow Mire
  mire_slime: { kind: 'slime', tier: 'R3', label: 'Mire Slime', maxHp: 130, xpReward: 65, radius: 16, bodyColor: '#7e22ce', rimColor: '#2e1065', glossColor: '#e9d5ff' },
  cursed_villager: { kind: 'golem', tier: 'R3', label: 'Cursed Villager', maxHp: 200, xpReward: 105, radius: 15, bodyColor: '#4c1d95', rimColor: '#1e1b4b', glossColor: '#c084fc' },
  shadow_hound: { kind: 'spider', tier: 'R3', label: 'Shadow Hound', maxHp: 280, xpReward: 148, radius: 16, bodyColor: '#1e1b4b', rimColor: '#020617', accentColor: '#e879f9' },
  hex_caster: { kind: 'witch', tier: 'R3', label: 'Hex Caster', maxHp: 350, xpReward: 195, radius: 16, bodyColor: '#581c87', rimColor: '#1e1b4b', glossColor: '#e879f9' },
  forgotten_warden: { kind: 'golem', tier: 'ELITE', label: '[ELITE] Forgotten Warden', maxHp: 950, xpReward: 510, radius: 23, bodyColor: '#3b0764', rimColor: '#0f172a', glossColor: '#c084fc' },
  // Frozen Kingdom
  frost_wolf: { kind: 'spider', tier: 'R4', label: 'Frost Wolf', maxHp: 180, xpReward: 100, radius: 16, bodyColor: '#0284c7', rimColor: '#082f49', accentColor: '#e0f2fe' },
  ice_soldier: { kind: 'golem', tier: 'R4', label: 'Ice Soldier', maxHp: 300, xpReward: 165, radius: 17, bodyColor: '#38bdf8', rimColor: '#0c4a6e', glossColor: '#e0f2fe' },
  frost_mage: { kind: 'witch', tier: 'R4', label: 'Frost Mage', maxHp: 270, xpReward: 175, radius: 16, bodyColor: '#0369a1', rimColor: '#082f49', glossColor: '#bae6fd' },
  frozen_knight: { kind: 'golem', tier: 'R4', label: 'Frozen Knight', maxHp: 650, xpReward: 340, radius: 21, bodyColor: '#0ea5e9', rimColor: '#0c4a6e', glossColor: '#f0f9ff' },
  royal_guardian: { kind: 'golem', tier: 'ELITE', label: '[ELITE] Royal Guardian', maxHp: 1200, xpReward: 640, radius: 25, bodyColor: '#e0f2fe', rimColor: '#0369a1', glossColor: '#38bdf8' },
  // Ashen Wastes
  ashling: { kind: 'slime', tier: 'R5', label: 'Ashling', maxHp: 200, xpReward: 125, radius: 14, bodyColor: '#ea580c', rimColor: '#450a0a', glossColor: '#fde047' },
  cinder_wolf: { kind: 'spider', tier: 'R5', label: 'Cinder Wolf', maxHp: 350, xpReward: 210, radius: 17, bodyColor: '#7f1d1d', rimColor: '#1c1917', accentColor: '#fb923c' },
  corrupted_brute: { kind: 'golem', tier: 'R5', label: 'Corrupted Brute', maxHp: 600, xpReward: 360, radius: 23, bodyColor: '#450a0a', rimColor: '#090d16', glossColor: '#ef4444' },
  flame_cultist: { kind: 'witch', tier: 'R5', label: 'Flame Cultist', maxHp: 450, xpReward: 290, radius: 16, bodyColor: '#991b1b', rimColor: '#1c1917', glossColor: '#facc15' },
  abyssal_knight: { kind: 'golem', tier: 'ELITE', label: '[ELITE] Abyssal Knight', maxHp: 1500, xpReward: 820, radius: 26, bodyColor: '#18181b', rimColor: '#7f1d1d', glossColor: '#ef4444' },
};

export function isGearUnlocked(itemId, playerLevel, unlockedGear = []) {
  const def = ITEM_DEFS[itemId];
  if (!def || !def.unlockLevel) return true;
  return Number(playerLevel) >= def.unlockLevel || (Array.isArray(unlockedGear) && unlockedGear.includes(itemId));
}
export const isWeaponUnlocked = isGearUnlocked;

// Owned/traded gear can ALWAYS be equipped by the matching class (no level lock on traded items!)
export function canEquipOwnedItem(classId, entry) {
  if (!entry) return false;
  const def = ITEM_DEFS[entry.itemId];
  if (!def || (def.type !== 'weapon' && def.type !== 'armor')) return false;
  if (def.classReq && def.classReq !== classId) return false;
  return true;
}

export function isItemTradable(entry) {
  if (!entry || entry.starter) return false;
  const def = ITEM_DEFS[entry.itemId];
  return Boolean(def && def.tradable);
}

export function getShopStockSorted(shopId, classId) {
  return Object.values(ITEM_DEFS)
    .filter((def) => def.shop === shopId && (!def.classReq || def.classReq === classId))
    .sort((a, b) => (a.unlockLevel || 0) - (b.unlockLevel || 0) || (a.price || 0) - (b.price || 0));
}

export function isPaladinWeapon(w) {
  return Boolean(w && (w.id === 'initiate_mace' || w.id === 'consecrated_blade' || w.id === 'radiant_hammer' || w.id === 'seraphim_greatsword' || w.id === 'kings_blade'));
}
export function isAssassinWeapon(w) {
  return Boolean(w && (w.id === 'iron_daggers' || w.id === 'venom_fangs' || w.id === 'nightblade_daggers' || w.id === 'eclipse_twins'));
}
export function isMeleeWeapon(w) {
  return Boolean(w && (w.isUnarmed || w.id === 'wooden_sword' || w.id === 'stone_sword' || w.id === 'iron_sword' || w.id === 'obsidian_blade' || isPaladinWeapon(w) || isAssassinWeapon(w)));
}
export function isBowWeapon(w) { return Boolean(w && (w.id === 'wooden_bow' || w.id === 'reinforced_bow' || w.id === 'shredder_bow' || w.id === 'viper_longbow')); }
export function isStaffWeapon(w) { return Boolean(w?.id && w.id.includes('staff')); }
export function ceilCoins(val) { const num = Number(val); return !Number.isFinite(num) || num <= 0 ? 0 : Math.ceil(num); }
export function isPointInSafeZone(x, y, pad = 0) { return rectContains(SAFE_ZONE, x, y, pad); }
export function isPointInAfkZone(x, y) { return rectContains(AFK_ZONE, x, y, 0); }
export function isPointInDuelBox(x, y, pad = 0) { return rectContains(DUEL_BOX, x, y, pad); }
export function isPointInArena(x, y, pad = 0) { return Math.hypot(x - ARENA_CIRCLE.cx, y - ARENA_CIRCLE.cy) <= ARENA_CIRCLE.outerRadius + pad; }
export function distanceOutsideSafeZone(x, y) {
  const dx = Math.max(SAFE_ZONE.x - x, 0, x - (SAFE_ZONE.x + SAFE_ZONE.w));
  const dy = Math.max(SAFE_ZONE.y - y, 0, y - (SAFE_ZONE.y + SAFE_ZONE.h));
  return Math.hypot(dx, dy);
}

export function getZoneInfo(x, y, inActiveDuel = false) {
  if (inActiveDuel) return { label: 'DUEL ARENA (LIVE)', danger: true };
  if (isPointInAfkZone(x, y)) return { label: 'AFK BOX (3c/min)', danger: false };
  if (isPointInDuelBox(x, y, 0)) return { label: 'DUEL QUEUE BOX', danger: false };
  if (isPointInSafeZone(x, y, 0)) return { label: 'SAFE TOWN', danger: false };
  const regId = getRegionAt(x, y);
  if (regId === 'hollow_throne') return { label: 'THE HOLLOW THRONE (BOSS)', danger: true };
  if (regId && REGIONS[regId]) return { label: REGIONS[regId].name.toUpperCase(), danger: true };
  const dOut = distanceOutsideSafeZone(x, y);
  if (dOut < 220) return { label: 'OUTSKIRTS (E)', danger: true };
  if (dOut < 500) return { label: 'MID WILDS (D)', danger: true };
  if (dOut < 820) return { label: 'DEEP WILDS (SPIDERS)', danger: true };
  if (dOut < 1300) return { label: 'STONE RUINS (C/D/GOLEM)', danger: true };
  return { label: 'CURSED MARSH (B/C/D/WITCH)', danger: true };
}

export function getItemSvg(itemId, size = 28) {
  // 5 Visually Distinct Guardian Gems + Primordial Core
  if (itemId === 'ancient_core') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><circle cx="16" cy="16" r="10" fill="#44403c" stroke="#f97316" stroke-width="2"/><circle cx="16" cy="16" r="7" fill="#fb923c"/><path d="M11 13 L16 17 L21 12 M13 21 L16 17 L19 22" stroke="#fef08a" stroke-width="1.5" fill="none"/><rect x="4" y="9" width="3" height="3" fill="#78716c"/><rect x="25" y="20" width="3" height="3" fill="#78716c"/></svg>`;
  if (itemId === 'venom_core') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><polygon points="16,2 24,12 20,28 12,28 8,12" fill="#15803d" stroke="#4ade80" stroke-width="1.6"/><polygon points="16,6 20,14 17,24 14,24 12,14" fill="#22c55e"/><circle cx="15" cy="14" r="2.2" fill="#bef264"/><circle cx="24" cy="7" r="2" fill="rgba(74,222,128,0.6)"/></svg>`;
  if (itemId === 'cursed_essence') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><polygon points="16,3 25,16 16,29 7,16" fill="#581c87" stroke="#c084fc" stroke-width="1.6"/><circle cx="16" cy="16" r="4.5" fill="#090d16"/><circle cx="16" cy="16" r="2" fill="#e879f9"/></svg>`;
  if (itemId === 'frost_shard') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><polygon points="16,2 22,16 16,30 10,16" fill="#38bdf8" stroke="#e0f2fe" stroke-width="1.6"/><polygon points="16,7 19,16 16,25 13,16" fill="#f0f9ff"/><circle cx="7" cy="10" r="1.5" fill="#bae6fd"/><circle cx="25" cy="22" r="1.5" fill="#bae6fd"/></svg>`;
  if (itemId === 'primordial_heart') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><path d="M16 28 C8 22, 5 16, 7 10 C9 6, 14 7, 16 11 C18 7, 23 6, 25 10 C27 16, 24 22, 16 28 Z" fill="#991b1b" stroke="#f87171" stroke-width="1.8"/><path d="M12 13 L16 18 L20 12" stroke="#fecaca" stroke-width="1.6" fill="none"/><rect x="11" y="25" width="10" height="4" rx="1" fill="#18181b"/></svg>`;
  if (itemId === 'primordial_core') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><circle cx="16" cy="16" r="11" fill="#18181b" stroke="#facc15" stroke-width="2"/><circle cx="16" cy="16" r="6" fill="#f43f5e"/><circle cx="16" cy="7" r="2" fill="#f97316"/><circle cx="24" cy="14" r="2" fill="#22c55e"/><circle cx="21" cy="23" r="2" fill="#a855f7"/><circle cx="11" cy="23" r="2" fill="#38bdf8"/><circle cx="8" cy="14" r="2" fill="#ef4444"/></svg>`;

  // Legendary Boss Drops & Special Fragments
  if (itemId === 'kings_blade') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><polygon points="16,0 21,6 19,21 13,21 11,6" fill="#18181b" stroke="#facc15" stroke-width="1.6" transform="rotate(35 16 16)"/><rect x="8" y="19" width="16" height="4" fill="#facc15" transform="rotate(35 16 16)"/><circle cx="16" cy="12" r="2.2" fill="#f43f5e"/></svg>`;
  if (itemId === 'primordial_staff') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><rect x="14.5" y="10" width="3.5" height="19" rx="1" fill="#18181b"/><circle cx="16.2" cy="8.5" r="7" fill="rgba(244,63,94,0.4)"/><circle cx="16.2" cy="8.5" r="4.5" fill="#f43f5e" stroke="#facc15" stroke-width="1.4"/></svg>`;
  if (itemId === 'primordial_crown') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><polygon points="5,23 7,10 13,16 16,6 19,16 25,10 27,23" fill="#27272a" stroke="#facc15" stroke-width="1.8"/><circle cx="16" cy="14" r="2.4" fill="#f43f5e"/></svg>`;
  if (itemId === 'ancient_fragment' || itemId === 'venom_gland' || itemId === 'cursed_relic' || itemId === 'ancient_armour_shard' || itemId === 'summoning_fragment') {
    const col = ITEM_DEFS[itemId]?.color || '#facc15';
    return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><polygon points="16,4 26,13 22,27 10,27 6,13" fill="#1e293b" stroke="${col}" stroke-width="2"/><polygon points="16,9 21,15 18,22 14,22 11,15" fill="${col}"/></svg>`;
  }

  if (itemId === 'coin') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><circle cx="16" cy="16" r="11" fill="#b45309"/><circle cx="16" cy="16" r="8.5" fill="#fbbf24"/><circle cx="13" cy="13" r="3" fill="#fef08a"/></svg>`;
  if (itemId === 'health_potion') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><rect x="13" y="4" width="6" height="4" rx="1" fill="#a16207"/><rect x="12" y="7.5" width="8" height="3" rx="1" fill="#cbd5e1"/><path d="M13 10.5 L19 10.5 L24 18 C25.5 22.5, 22.5 27.5, 16 27.5 C9.5 27.5, 6.5 22.5, 8 18 Z" fill="#991b1b" stroke="#fecaca" stroke-width="1.4"/><path d="M10 19.5 C12 21, 20 21, 22 19.5 C23 23, 20.5 26, 16 26 C11.5 26, 9 23, 10 19.5 Z" fill="#ef4444"/></svg>`;
  if (itemId === 'speed_potion') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><rect x="13" y="4" width="6" height="4" rx="1" fill="#0369a1"/><rect x="12" y="7.5" width="8" height="3" rx="1" fill="#e0f2fe"/><path d="M13 10.5 L19 10.5 L24 18 C25.5 22.5, 22.5 27.5, 16 27.5 C9.5 27.5, 6.5 22.5, 8 18 Z" fill="#075985" stroke="#bae6fd" stroke-width="1.4"/><polygon points="17,13 12,20 16,20 15,25 21,18 17,18" fill="#fef08a"/></svg>`;
  if (itemId === 'invisibility_potion') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><rect x="13" y="4" width="6" height="4" rx="1" fill="#6d28d9"/><rect x="12" y="7.5" width="8" height="3" rx="1" fill="#ede9fe"/><path d="M13 10.5 L19 10.5 L24 18 C25.5 22.5, 22.5 27.5, 16 27.5 C9.5 27.5, 6.5 22.5, 8 18 Z" fill="rgba(76,29,149,0.55)" stroke="#ddd6fe" stroke-width="1.4" stroke-dasharray="3 1.5"/></svg>`;
  if (itemId === 'iron_daggers' || itemId === 'venom_fangs' || itemId === 'nightblade_daggers' || itemId === 'eclipse_twins') {
    const bladeCol = itemId === 'eclipse_twins' ? '#f43f5e' : itemId === 'nightblade_daggers' ? '#a855f7' : itemId === 'venom_fangs' ? '#4ade80' : '#e2e8f0';
    return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><g transform="rotate(-38 16 16)"><polygon points="16,3 19,9 18,19 14,19 13,9" fill="${bladeCol}"/><rect x="11" y="19" width="10" height="3" fill="#1e293b"/></g><g transform="rotate(38 16 16)"><polygon points="16,3 19,9 18,19 14,19 13,9" fill="${bladeCol}"/><rect x="11" y="19" width="10" height="3" fill="#1e293b"/></g></svg>`;
  }
  if (itemId === 'initiate_mace' || itemId === 'radiant_hammer') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><rect x="14.5" y="12" width="3" height="16" rx="1" fill="#78350f" transform="rotate(30 16 16)"/><rect x="8" y="4" width="16" height="9" rx="2" fill="#facc15" stroke="#fef9c3" stroke-width="1.4" transform="rotate(30 16 16)"/></svg>`;
  if (itemId === 'consecrated_blade' || itemId === 'seraphim_greatsword') return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><polygon points="16,1 20,7 19,20 13,20 12,7" fill="#fef08a" stroke="#ca8a04" stroke-width="1.3" transform="rotate(35 16 16)"/><rect x="8.5" y="19" width="15" height="4" rx="1" fill="#facc15" transform="rotate(35 16 16)"/></svg>`;
  if (itemId.includes('sword') || itemId === 'obsidian_blade') {
    const c = itemId === 'obsidian_blade' ? '#581c87' : itemId === 'iron_sword' ? '#f8fafc' : itemId === 'stone_sword' ? '#cbd5e1' : '#d4a373';
    return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><polygon points="16,2 19,7 18.5,20 13.5,20 13,7" fill="${c}" stroke="#475569" stroke-width="1" transform="rotate(35 16 16)"/><rect x="9.5" y="19" width="13" height="3.5" rx="1" fill="#facc15" transform="rotate(35 16 16)"/></svg>`;
  }
  if (itemId.includes('bow')) {
    const c = ITEM_DEFS[itemId]?.color || '#b45309';
    return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><path d="M11 4 C25 9, 25 23, 11 28" fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="round"/><line x1="11" y1="5" x2="11" y2="27" stroke="#e2e8f0" stroke-width="1.4"/><line x1="6" y1="16" x2="26" y2="16" stroke="${c}" stroke-width="2.2"/></svg>`;
  }
  if (itemId.includes('staff')) {
    const c = ITEM_DEFS[itemId]?.color || '#c084fc';
    return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><rect x="14.5" y="10" width="3.5" height="18" rx="1.5" fill="#713f12"/><circle cx="16.2" cy="8.5" r="5.5" fill="${c}" stroke="#fef9c3" stroke-width="1.2"/></svg>`;
  }
  const def = ITEM_DEFS[itemId];
  if (def && def.type === 'armor') {
    const trim = def.color || '#e2e8f0';
    return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><path d="M8 7 L13 5 L16 8 L19 5 L24 7 L26 14 L22 16 L21 26 L11 26 L10 16 L6 14 Z" fill="#1e293b" stroke="${trim}" stroke-width="2"/><rect x="14.5" y="9" width="3" height="15" fill="${trim}"/></svg>`;
  }
  return `<svg viewBox="0 0 32 32" width="${size}" height="${size}"><rect x="8" y="8" width="16" height="16" rx="4" fill="#475569"/></svg>`;
}

export function makeUid(prefix = 'itm') { try { if (window.crypto?.randomUUID) return `${prefix}_${window.crypto.randomUUID().slice(0, 10)}`; } catch {} return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`; }
export function createStarterInventory(classId) { const cls = CLASSES[classId] || CLASSES.basic_swordsman; const w = makeUid('itm'), a = makeUid('itm'); return { inventory: [{ uid: w, itemId: cls.starterWeapon, starter: true, qty: 1, source: 'Starter Gear' }, { uid: a, itemId: cls.starterArmor, starter: true, qty: 1, source: 'Starter Gear' }], equipped: { weapon: w, armor: a } }; }
export function stripOldStarterGear(inventory, prevClassId) {
  const prevCls = CLASSES[prevClassId]; let rW = false, rA = false; const hadExp = inventory.some((it) => it.starter);
  return inventory.filter((it) => { if (it.starter) return false; if (!hadExp && prevCls) { if (!rW && it.itemId === prevCls.starterWeapon) { rW = true; return false; } if (!rA && it.itemId === prevCls.starterArmor) { rA = true; return false; } } return true; });
}

export function getXpToNext(level) {
  const lvl = Math.max(1, Math.min(999, Math.floor(Number(level) || 1)));
  return lvl <= 10 ? Math.round(100 * Math.pow(lvl, 1.5)) : 3162 + (lvl - 10) * 350;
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
