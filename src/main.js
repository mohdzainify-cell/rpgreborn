import { BLACKSMITH_SHOP } from './worldRender/safeTown.js';
import { createBlacksmithController } from './blacksmithUI.js';
import './style.css';
import {
  ACTIVE_SESSION_KEY,
  AFK_COIN_INTERVAL_SEC,
  AFK_COIN_REWARD,
  ANCIENT_SEAL_ALTAR,
  ARCHER_UNLOCK_COINS,
  ARCHER_UNLOCK_LEVEL,
  ARENA_INNER,
  ARENA_CIRCLE,
  ARENA_SPAWN_P1,
  ARENA_SPAWN_P2,
  ARENA_SPECTATOR_SEATS,
  ARENA_ZONE,
  ASSASSIN_AMBUSH_CRIT_MULT,
  ASSASSIN_BASE_EVASION,
  ASSASSIN_CRIT_MULT,
  ASSASSIN_SKILL_COOLDOWN_SEC,
  ASSASSIN_STEALTH_DURATION_SEC,
  ASSASSIN_STEALTH_EVASION_BONUS,
  ASSASSIN_STEALTH_SPEED_MULT,
  ASSASSIN_UNLOCK_COINS,
  ASSASSIN_UNLOCK_LEVEL,
  BLOCK_COOLDOWN_SEC,
  BLOCK_DURATION_SEC,
  CLASSES,
  COMBAT_TAG_MS,
  DEATH_ANIM_SEC,
  DUEL_BOX,
  DUMMY_INIT,
  GUARDIAN_VISUALS,
  HEARTBEAT_INTERVAL_SEC,
  HOLLOW_THRONE,
  HOTBAR_SLOTS,
  INVIS_POTION_DURATION_SEC,
  ITEM_DEFS,
  KILL_CREDIT_WINDOW_MS,
  MAX_BAG_ITEMS,
  MAX_PETS,
  MOB_VISUALS,
  NO_ARMOR,
  PALADIN_BUFF_DURATION_SEC,
  PALADIN_BUFF_REDUCTION,
  PALADIN_SHIELD_CAP_PCT,
  PALADIN_SKILL_COOLDOWN_SEC,
  PALADIN_UNLOCK_COINS,
  PALADIN_UNLOCK_LEVEL,
  QUEST_DEFS,
  QUEST_MASTER,
  RARITY_META,
  REGIONS,
  REMOTE_DEATH_ANIM_SEC,
  ROCKS,
  RUIN_PILLARS,
  SHIELD_CAP_PCT,
  SHOPS,
  SPAWN_POS,
  SPAWN_PROTECTION_MS,
  SPEED_POTION_DURATION_SEC,
  SPEED_POTION_MULT,
  STALE_PLAYER_MS,
  TAMER_UNLOCK_COINS,
  TAMER_UNLOCK_LEVEL,
  TREES,
  UNARMED_WEAPON,
  WIZARD_UNLOCK_COINS,
  WIZARD_UNLOCK_LEVEL,
  WORLD_BORDER,
  canEquipOwnedItem,
  ceilCoins,
  clearLockoutState,
  createStarterInventory,
  expandRect,
  formatCountdown,
  getBowRange,
  getHitbox,
  getHurtbox,
  getItemSvg,
  getMsUntilNextQuestRefresh,
  getOrCreateTabId,
  getQuestSlot,
  getRegionAt,
  getShieldReductionPct,
  getSwordsmanAngle,
  getTotalXp,
  getXpToNext,
  getZoneInfo,
  isAssassinWeapon,
  isBowWeapon,
  isItemTradable,
  isMeleeWeapon,
  isPaladinWeapon,
  isPointInAfkZone,
  isPointInDuelBox,
  isPointInSafeZone,
  isPointInWalkableLand,
  isStaffWeapon,
  loadAuthenticatedProfile,
  persistAccount,
  rectContains,
  rectsOverlap,
  segmentIntersectsRect,
  stripOldStarterGear,
  xpToLevelProgress,
} from './gameData.js';
import { createAccountUIController } from './accountUI.js';
import { createAdminPanelController } from './adminPanel.js';
import { createDuelModalController } from './duelModal.js';
import { V13_QUEST_DEFS, V13_QUEST_IDS } from './questsData.js';
import { renderFullscreenWorldMap, renderMinimap, renderWorld } from './renderer.js';
import { buildShopBuyPayload, createSafeTownController } from './safeTownController.js';
import { createShopSceneController } from './shopScene.js';
import { createSocialUIController } from './socialUI.js';
import { createTradeUIController } from './tradeUI.js';
import { getSafeTownColliders } from './worldRender/safeTown.js';

const ALL_QUEST_DEFS = { ...QUEST_DEFS, ...V13_QUEST_DEFS };

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
const ARENA_WS_URL = (
  import.meta.env.VITE_ARENA_WS_URL ||
  'wss://rpgreborn-arena.rpgreborn-arena.workers.dev/ws'
).trim();

const SERVER_SWITCH_COOLDOWN_MS = 10000;
const SERVER_SWITCH_CD_KEY = 'pj0_server_switch_cd_v1';

// Linear biome progression requirements (Tier 1 -> Tier 5)
const BIOME_REQ_GUARDIAN = {
  shattered_highlands: null,
  venomwood: { id: 'guardian_stone_golem', label: 'Corrupted Stone Golem (Shattered Highlands)' },
  hollow_mire: { id: 'guardian_venomfang', label: 'Venomfang Spider (Venomwood)' },
  frozen_kingdom: { id: 'guardian_marsh_witch', label: 'Marsh Witch (Hollow Mire)' },
  ashen_wastes: { id: 'guardian_forgotten_knight', label: 'Forgotten Knight (Frozen Kingdom)' },
};

// --- Session & UI State ---
let profile = loadAuthenticatedProfile();
let archerUnlocked = Boolean(profile?.archerUnlocked);
let wizardUnlocked = Boolean(profile?.wizardUnlocked);
let tamerUnlocked = Boolean(profile?.tamerUnlocked);
let paladinUnlocked = Boolean(profile?.paladinUnlocked);
let assassinUnlocked = Boolean(profile?.assassinUnlocked);
let unlockedWeapons = Array.isArray(profile?.unlockedWeapons) ? [...profile.unlockedWeapons] : [];
let defeatedGuardians = new Set(Array.isArray(profile?.defeatedGuardians) ? profile.defeatedGuardians : []);
let adminAutoBypass = false;

let activeClass = CLASSES[profile?.classId] || CLASSES.basic_swordsman;
if (activeClass.id === 'assassin' && !assassinUnlocked) activeClass = CLASSES.basic_swordsman;
if (activeClass.id === 'paladin' && !paladinUnlocked) activeClass = CLASSES.basic_swordsman;
if (activeClass.id === 'tamer' && !tamerUnlocked) activeClass = CLASSES.basic_swordsman;
if (activeClass.id === 'wizard' && !wizardUnlocked) activeClass = CLASSES.basic_swordsman;
if (activeClass.id === 'archer' && !archerUnlocked) activeClass = CLASSES.basic_swordsman;
let hasChosenClass = Boolean(profile?.credentialsReady && profile?.hasChosenClass);

let completedDayUTC = profile?.completedDayUTC || getQuestSlot();
let availableQuests = [...V13_QUEST_IDS];
let activeQuest = null;
let completedQuests = [];
let pets = Array.isArray(profile?.pets) ? profile.pets.slice(0, MAX_PETS) : [];

// Cached friends & incoming friend requests synced from server/social messages
const friendsCache = {
  friends: Array.isArray(profile?.friends) ? [...profile.friends] : [],
  requests: [],
};

// World Bosses, Lost Regions, Ancient Seal, Hazards & Telegraphs State
let worldBosses = {
  regions: {},
  guardians: [],
  altar: { socketedGems: [], throneOpen: false, portalOpen: false },
  hazards: [],
  telegraphs: [],
};

// Multi-server state
let selectedServerId = 'auto';
let currentServerName = 'Server 1';
let serverMenuOpen = false;
let worldMapOpen = false;
let serverSwitchCooldownUntil = 0;
try {
  serverSwitchCooldownUntil = Number(sessionStorage.getItem(SERVER_SWITCH_CD_KEY) || 0) || 0;
} catch {
  serverSwitchCooldownUntil = 0;
}

let afkElapsedSec = 0;
let arenaQueueCount = 0;
let wasInDuelBox = false;
let arenaBusy = false;
let arenaBorder = null;
let inActiveDuel = false;
let duelDefeatSent = false;
let duelOpponentId = '';
let duelOpponentName = '';
let duelBetAmount = 0;
let isSpectating = false; spectatorSeat = null;
let spectatorCooldownUntil = 0;
let spectatorSeat = null;

let isLoggedIn = Boolean(profile?.googleVerified && profile?.credentialsReady);
let authOpen = !isLoggedIn;
let classMenuOpen = false;
let classMenuFromLogin = false;
let invMenuOpen = false;
let storeMenuOpen = false;
let questMenuOpen = false;
let nearShop = null;
let nearQuestMaster = false;
let nearAltar = false;
let safeHealAccum = 0;
let lastServerSafeHealAt = 0;
let nearStall = null;
let nearBench = null;
let inFountainCircle = false;
let selectedInvKey = null;

let isDying = false;
let isDead = false;
let deathAnimElapsed = 0;
let pendingDeathSummary = null;

let spawnProtectedUntil = 0;
let wasSpawnProtected = false;
let combatUntil = 0;
let speedBoostUntil = 0;
let invisibleUntil = 0;
let divineBuffUntil = 0;
let paladinSkillReadyAt = 0;
let shadowStepUntil = 0;
let assassinSkillReadyAt = 0;
let lastSafeBlockWarnAt = 0;
let lastGateWarnAt = 0;

let localEmote = '';
let localEmoteUntil = 0;
let iceVx = 0;
let iceVy = 0;

let poisonUntil = 0;
let poisonDps = 0;
let poisonTickAccum = 0;
const drinkAnim = { timer: 0, kind: 'heal' };

let lastAttackerId = '';
let lastAttackerName = '';
let lastAttackerAt = 0;

export const input = { up: false, down: false, left: false, right: false, attack: false, block: false };

let showHitboxes = false;
let mouseWorldX = SPAWN_POS.x;
let mouseWorldY = SPAWN_POS.y;
let viewTransform = { scale: 1, offsetX: 0, offsetY: 0 };
let touchAimAngle = 0;
let hasTouchAimed = false;
let touchAimActive = false;
let aimStickPulled = false;

// --- Mount HUD & Canvas ---
const app = document.querySelector('#app');
app.innerHTML = `
  <div style="position:relative; width:100%; height:100%;">
    <div class="hud-top-right">
      <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:5px;">
        <span id="class-label" style="color:#38bdf8; font-weight:700;">${activeClass.name}</span>
        <span id="hp-text" style="white-space:nowrap;">100 / 100</span>
      </div>
      <div style="width:100%; height:10px; background:#1e293b; border:1px solid #64748b; border-radius:2px; overflow:hidden; margin-bottom:6px;">
        <div id="hp-fill" style="width:100%; height:100%; background:linear-gradient(90deg,#16a34a,#4ade80);"></div>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:10.5px; color:#facc15; margin-bottom:3px;">
        <span id="level-text">LVL 1</span>
        <span id="xp-text" style="white-space:nowrap;">XP 0 / 100</span>
      </div>
      <div style="width:100%; height:7px; background:#1e293b; border:1px solid #64748b; border-radius:2px; overflow:hidden; margin-bottom:6px;">
        <div id="xp-fill" style="width:0%; height:100%; background:linear-gradient(90deg,#eab308,#fde047);"></div>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:10.5px; color:#fbbf24; margin-bottom:4px; font-weight:700;">
        <span id="coins-label">Coins: 0</span>
        <span id="ping-label" style="color:#38bdf8; font-weight:700; white-space:nowrap;">PING --ms</span>
      </div>
      <div style="font-size:10px; color:#cbd5e1; line-height:1.35;">
        <span id="weapon-label"></span>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:10px; line-height:1.4; margin-top:2px;">
        <span id="cd-label" style="color:#4ade80;">Ready</span>
        <span id="shield-label" style="color:#60a5fa; white-space:nowrap;">Shield: 10%</span>
      </div>
      <button type="button" id="hud-paladin-skill-btn" class="hud-btn hud-paladin-btn cd-fill-btn hidden" data-state="ready" style="--cd-fill:100%;">
        <span class="cd-btn-label">Divine Aegis (R)</span>
      </button>
      <button type="button" id="hud-assassin-skill-btn" class="hud-btn hud-assassin-btn cd-fill-btn hidden" data-state="ready" style="--cd-fill:100%;">
        <span class="cd-btn-label">Shadow Step (R)</span>
      </button>
      <div class="hud-row">
        <button type="button" id="open-class-btn" class="hud-btn">Class (C)</button>
        <button type="button" id="open-auth-btn" class="hud-btn">Account</button>
      </div>
    </div>
    <canvas id="game-canvas" style="display:block; width:100%; height:100%;"></canvas>
  </div>
`;

const minimapFrameEl = document.getElementById('minimap-frame');
const minimapCanvas = document.getElementById('minimap-canvas');
const minimapCtx = minimapCanvas.getContext('2d');
const worldmapMenuEl = document.getElementById('worldmap-menu');
const worldmapCanvas = document.getElementById('worldmap-canvas');
const worldmapCtx = worldmapCanvas.getContext('2d');
const closeWorldmapBtn = document.getElementById('close-worldmap-btn');
const zoneLabelEl = document.getElementById('zone-label');
const mpStatusEl = document.getElementById('mp-status');
const openInvBtn = document.getElementById('open-inv-btn');
const openSocialBtn = document.getElementById('open-social-btn');
const openMarketBtn = document.getElementById('open-market-btn');
const openServerBtn = document.getElementById('open-server-btn');
const biomeTrackerEl = document.getElementById('biome-tracker');
const questTrackerEl = document.getElementById('quest-tracker');
const combatBadgeEl = document.getElementById('combat-badge');
const poisonBadgeEl = document.getElementById('poison-badge');
const invisBadgeEl = document.getElementById('invis-badge');
const divineBadgeEl = document.getElementById('divine-badge');
const shadowBadgeEl = document.getElementById('shadow-badge');
const duelLiveBannerEl = document.getElementById('duel-live-banner');
const duelLiveTextEl = document.getElementById('duel-live-text');
const duelForfeitBtn = document.getElementById('duel-forfeit-btn');
const spectatorBannerEl = document.getElementById('spectator-banner');
const spectatorTextEl = document.getElementById('spectator-text');
const leaveSpectatorBtn = document.getElementById('leave-spectator-btn');
const interactPromptEl = document.getElementById('interact-prompt');
const hotbarEl = document.getElementById('hotbar');

const classLabelEl = document.getElementById('class-label');
const weaponLabelEl = document.getElementById('weapon-label');
const coinsLabelEl = document.getElementById('coins-label');
const pingLabelEl = document.getElementById('ping-label');
const cdLabelEl = document.getElementById('cd-label');
const shieldLabelEl = document.getElementById('shield-label');
const hpTextEl = document.getElementById('hp-text');
const hpFillEl = document.getElementById('hp-fill');
const levelTextEl = document.getElementById('level-text');
const xpTextEl = document.getElementById('xp-text');
const xpFillEl = document.getElementById('xp-fill');
const hudPaladinSkillBtn = document.getElementById('hud-paladin-skill-btn');
const hudAssassinSkillBtn = document.getElementById('hud-assassin-skill-btn');

const deathMenuEl = document.getElementById('death-menu');
const deathKillerEl = document.getElementById('death-killer');
const deathLossEl = document.getElementById('death-loss');
const respawnBtn = document.getElementById('respawn-btn');

const invMenuEl = document.getElementById('inv-menu');
const closeInvBtn = document.getElementById('close-inv-btn');
const invBagCountEl = document.getElementById('inv-bag-count');
const invEquippedWeaponEl = document.getElementById('inv-equipped-weapon');
const invEquippedArmorEl = document.getElementById('inv-equipped-armor');
const petPanelEl = document.getElementById('pet-panel');
const petCountLabelEl = document.getElementById('pet-count-label');
const petListEl = document.getElementById('pet-list');
const invBagGridEl = document.getElementById('inv-bag-grid');
const invDetailEmptyEl = document.getElementById('inv-detail-empty');
const invDetailContentEl = document.getElementById('inv-detail-content');
const invDetailIconEl = document.getElementById('inv-detail-icon');
const invDetailNameEl = document.getElementById('inv-detail-name');
const invDetailMetaEl = document.getElementById('inv-detail-meta');
const invDetailDescEl = document.getElementById('inv-detail-desc');
const invDetailActionsEl = document.getElementById('inv-detail-actions');
const invMsgEl = document.getElementById('inv-msg');

const questMenuEl = document.getElementById('quest-menu');
const questStatusPillEl = document.getElementById('quest-status-pill');
const questActiveBoxEl = document.getElementById('quest-active-box');
const questListEl = document.getElementById('quest-list');
const questMsgEl = document.getElementById('quest-msg');
const closeQuestBtn = document.getElementById('close-quest-btn');

const serverMenuEl = document.getElementById('server-menu');
const serverListEl = document.getElementById('server-list');
const serverMsgEl = document.getElementById('server-msg');
const refreshServersBtn = document.getElementById('refresh-servers-btn');
const closeServerBtn = document.getElementById('close-server-btn');

const classMenuEl = document.getElementById('class-menu');
const classModalDescEl = document.getElementById('class-modal-desc');
const archerLockOverlayEl = document.getElementById('archer-lock-overlay');
const archerReqTextEl = document.getElementById('archer-req-text');
const wizardLockOverlayEl = document.getElementById('wizard-lock-overlay');
const wizardReqTextEl = document.getElementById('wizard-req-text');
const tamerLockOverlayEl = document.getElementById('tamer-lock-overlay');
const tamerReqTextEl = document.getElementById('tamer-req-text');
const paladinLockOverlayEl = document.getElementById('paladin-lock-overlay');
const paladinReqTextEl = document.getElementById('paladin-req-text');
const assassinLockOverlayEl = document.getElementById('assassin-lock-overlay');
const assassinReqTextEl = document.getElementById('assassin-req-text');
const classMsgEl = document.getElementById('class-msg');
const closeMenuBtn = document.getElementById('close-menu-btn');
const openClassBtn = document.getElementById('open-class-btn');
const openAuthBtn = document.getElementById('open-auth-btn');

const tabletControls = document.getElementById('tablet-controls');
const btnBlock = document.getElementById('btn-block');
const btnPaladinSkill = document.getElementById('btn-paladin-skill');
const btnAssassinSkill = document.getElementById('btn-assassin-skill');

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// --- Runtime Entities ---
const dummy = { ...DUMMY_INIT };
const player = {
  x: SPAWN_POS.x, y: SPAWN_POS.y, vx: 0, vy: 0, w: 32, h: 40,
  hit: { ox: 8, oy: 26, w: 16, h: 11 }, hurt: { ox: 6, oy: 4, w: 20, h: 34 },
  facing: 'right', aimAngle: 0, hp: 100, maxHp: 100, level: 1, xp: 0, xpToNext: getXpToNext(1),
  coins: 0, inventory: [], equipped: { weapon: null, armor: null }, hotbar: Array(HOTBAR_SLOTS).fill(null),
  webHp: 0, walkPhase: 0, swingTimer: 0, cooldownTimer: 0, chargeSec: 0,
  blockTimer: 0, blockCooldownTimer: 0, hurtFlashTimer: 0, wasAttackHeld: false, hitAppliedThisSwing: false,
};

const projectiles = [];
const spellBursts = [];
const damagePopups = [];
const mobs = new Map();
const droppedCoins = new Map();
const droppedItems = new Map();
const remotePlayers = new Map();

const clientId = getOrCreateTabId();
let ws = null;
let wsReconnectTimer = null;
let wsPingTimer = null;
let wsConnected = false;
let wsKicked = false;
let serverOutdated = false;
let mpLastError = '';
let mpPingMs = null;
let mpSendTimer = 0;
let mpHeartbeatTimer = 0;
let questCountdownTimer = 0;
let partyHudTimer = 0;
let lastPublishedSig = '';
let lastPingSentAt = 0;

let invMsgTimer = null;
let questMsgTimer = null;
let classMsgTimer = null;
let serverMsgTimer = null;

const touchMode =
  window.matchMedia('(pointer: coarse)').matches &&
  (navigator.maxTouchPoints > 0 || 'ontouchstart' in window);

// --- Controllers (Shop, Duel, Social Hub, Trade/Marketplace, Safe Town, Admin Panel, Account UI) ---
const shopScene = createShopSceneController({
  modalEl: document.getElementById('store-menu'),
  canvas: document.getElementById('shop-scene-canvas'),
  titleEl: document.getElementById('shop-scene-title'),
  coinsEl: document.getElementById('shop-scene-coins'),
  greetingPanelEl: document.getElementById('shop-greeting-panel'),
  keeperNameEl: document.getElementById('shop-keeper-name'),
  keeperTextEl: document.getElementById('shop-keeper-text'),
  yesBtnEl: document.getElementById('shop-yes-btn'),
  noBtnEl: document.getElementById('shop-no-btn'),
  browsePanelEl: document.getElementById('shop-browse-panel'),
  itemCardEl: document.getElementById('shop-item-card'),
  prevBtnEl: document.getElementById('shop-prev-btn'),
  nextBtnEl: document.getElementById('shop-next-btn'),
  counterEl: document.getElementById('shop-item-counter'),
  itemNameEl: document.getElementById('shop-item-name'),
  itemPriceEl: document.getElementById('shop-item-price'),
  itemDescEl: document.getElementById('shop-item-desc'),
  buyBtnEl: document.getElementById('shop-buy-btn'),
  backBtnEl: document.getElementById('shop-back-btn'),
  msgEl: document.getElementById('shop-scene-msg'),
  closeXEl: document.getElementById('shop-close-x'),
  onBuy: (itemId) => sendActionOrWarn(buildShopBuyPayload(itemId), (t, err) => shopScene.setMessage(t, err)),
  onClose: () => { storeMenuOpen = false; refreshCursorState(); },
  getPlayerCoins: () => player.coins,
  getInventory: () => player.inventory,
  getActiveClassId: () => activeClass.id,
  getPlayerLevel: () => player.level,
  getUnlockedGear: () => unlockedWeapons,
});

const duelModal = createDuelModalController({
  modalEl: document.getElementById('duel-menu'),
  bannerEl: document.getElementById('duel-banner'),
  p1CardEl: document.getElementById('duel-p1-card'),
  p1CanvasEl: document.getElementById('duel-p1-canvas'),
  p1NameEl: document.getElementById('duel-p1-name'),
  p1TagEl: document.getElementById('duel-p1-tag'),
  p1MetaEl: document.getElementById('duel-p1-meta'),
  p1GearEl: document.getElementById('duel-p1-gear'),
  p1CoinsEl: document.getElementById('duel-p1-coins'),
  p1StatusEl: document.getElementById('duel-p1-status'),
  p2CardEl: document.getElementById('duel-p2-card'),
  p2CanvasEl: document.getElementById('duel-p2-canvas'),
  p2NameEl: document.getElementById('duel-p2-name'),
  p2TagEl: document.getElementById('duel-p2-tag'),
  p2MetaEl: document.getElementById('duel-p2-meta'),
  p2GearEl: document.getElementById('duel-p2-gear'),
  p2CoinsEl: document.getElementById('duel-p2-coins'),
  p2StatusEl: document.getElementById('duel-p2-status'),
  betToggleBtn: document.getElementById('duel-bet-toggle'),
  betControlsEl: document.getElementById('duel-bet-controls'),
  betInputEl: document.getElementById('duel-bet-input'),
  betApplyBtn: document.getElementById('duel-bet-apply'),
  betPresetWrapEl: document.getElementById('duel-bet-presets'),
  betSummaryEl: document.getElementById('duel-bet-summary'),
  readyBtnEl: document.getElementById('duel-ready-btn'),
  leaveBtnEl: document.getElementById('duel-leave-btn'),
  msgEl: document.getElementById('duel-msg'),
  onToggleBet: (enabled) => sendWs({ type: 'duel_toggle_bet', enabled }),
  onSetBet: (amount) => sendWs({ type: 'duel_set_bet', amount }),
  onToggleReady: (ready) => sendWs({ type: 'duel_ready', ready }),
  onLeave: () => sendWs({ type: 'duel_leave' }),
  onClose: () => refreshCursorState(),
});

const socialUI = createSocialUIController({
  sendWs: (payload) => {
    if (payload?.type === 'emote') {
      localEmote = payload.emote || '';
      localEmoteUntil = Date.now() + 3500;
    }
    return sendWs(payload);
  },
  getMyProfile: () => profile,
  getRemotePlayers: () => remotePlayers,
  getCurrentServerId: () => selectedServerId,
  onJoinServer: (sId, sName) => switchToServer(sId, sName || sId),
  onTradeRequest: (targetId) => tradeUI.sendTradeRequest(targetId),
  onModalChange: () => refreshCursorState(),
  onToast: (text, color) => spawnPopup(player.x + player.w / 2, player.y - 48, text, color || '#facc15'),
});

const tradeUI = createTradeUIController({
  sendWs: (payload) => sendWs(payload),
  getClientId: () => clientId,
  getMyProfile: () => profile,
  getInventory: () => player.inventory,
  getPlayerCoins: () => player.coins,
  isInSafeZone: () => isPlayerInSafeZone(),
  pushToast: (html, col, ms) => socialUI.pushToast(html, col, ms),
  onModalChange: () => refreshCursorState(),
});

const safeTown = createSafeTownController({
  sendWs: (payload) => sendWs(payload),
  getMyProfile: () => profile,
  getPlayerCoins: () => player.coins,
  onOpenChange: () => refreshCursorState(),
  onPopup: (x, y, text, color) => spawnPopup(x, y, text, color),
  onStateChanged: () => publishPlayerState(true),
});
const blacksmith = createBlacksmithController({
  getState: () => ({ player, inventory: player?.inventory || [], coins: player?.coins || 0 }),
  sendWs,
  onOpenChange: () => refreshCursorState(),
  onPopup: (x, y, text, color) => {
    if (typeof damagePopups !== 'undefined') damagePopups.push({ x, y, text, color, life: 1.4, maxLife: 1.4 });
  },
  onStateChanged: () => {},
});


function isAdminBypassActive() {
  return adminPanel.isAdmin() && (adminPanel.isBypassGates() || adminAutoBypass);
}

function applyAdminGateBypass(wb) {
  if (!isAdminBypassActive() || !wb) return;
  for (const r of Object.values(wb.regions || {})) {
    r.gateOpen = true;
    for (const o of r.objectives || []) o.completed = true;
  }
  if (wb.altar) wb.altar.throneOpen = true;
}

function sendAdminCmd(cmd, payload = {}) {
  if (!adminPanel.isAdmin()) return false;
  if (!wsConnected || !ws || ws.readyState !== WebSocket.OPEN) {
    spawnPopup(player.x + 16, player.y - 44, 'ADMIN: NOT CONNECTED', '#f87171');
    return false;
  }
  return sendWs({ type: 'admin_cmd', cmd, ...payload });
}

const adminPanel = createAdminPanelController({
  onGodModeChange: (enabled) => {
    if (enabled) {
      poisonUntil = 0;
      player.webHp = 0;
      player.hp = player.maxHp;
      updateHpUI();
      updateStatusBadgesUI();
    }
    sendAdminCmd('god_mode', { enabled });
    spawnPopup(
      player.x + 16,
      player.y - 44,
      enabled ? 'ADMIN: NO DAMAGE ON' : 'ADMIN: DAMAGE ON',
      enabled ? '#4ade80' : '#f87171'
    );
  },
  onBypassGatesChange: (enabled) => {
    adminAutoBypass = enabled;
    if (enabled) applyAdminGateBypass(worldBosses);
    sendAdminCmd('bypass_gates', { enabled });
    updateBiomeTrackerUI();
    spawnPopup(
      player.x + 16,
      player.y - 44,
      enabled ? 'ADMIN: ALL GATES & ORDER BYPASSED' : 'ADMIN: GATES RESTORED',
      enabled ? '#38bdf8' : '#fbbf24'
    );
  },
  onAddCoins: (amount) => {
    sendAdminCmd('add_coins', { amount });
  },
  onSetLevel: (level) => {
    const nextLvl = Math.max(1, Math.min(999, Math.floor(Number(level) || 1)));
    sendAdminCmd('set_level', { level: nextLvl });
  },
  onSummonGuardian: (guardianId) => {
    if (sendAdminCmd('summon_guardian', { guardianId })) {
      spawnPopup(player.x + 16, player.y - 44, 'SUMMONING GUARDIAN (10s)...', '#fda4af');
    }
  },
  onUnlockAllBiomes: () => {
    adminAutoBypass = true;
    if (sendAdminCmd('unlock_all_biomes')) {
      applyAdminGateBypass(worldBosses);
      updateBiomeTrackerUI();
    }
  },
  onTeleport: (targetId) => {
    safeTown.unsit(true);
    if (targetId !== 'safe_town') {
      adminAutoBypass = true;
      sendAdminCmd('bypass_gates', { enabled: true });
    }
    sendAdminCmd('teleport', { targetId });
  },
});

function captureFriendsFromMessage(msg) {
  let changed = false;
  const rawFriends = msg.friends || msg.profile?.friends;
  if (Array.isArray(rawFriends)) {
    friendsCache.friends = rawFriends.map((f) =>
      typeof f === 'string'
        ? { accountId: f, username: f, online: false }
        : {
            accountId: f.accountId || f.id || f.username || '',
            username: f.username || f.name || f.accountId || 'Player',
            online: Boolean(f.online),
            serverName: f.serverName || '',
            level: f.level || 0,
          }
    );
    changed = true;
  }
  const rawReqs = msg.friendRequests || msg.requests || msg.profile?.friendRequests;
  if (Array.isArray(rawReqs)) {
    friendsCache.requests = rawReqs.map((r) =>
      typeof r === 'string'
        ? { accountId: r, username: r }
        : {
            accountId: r.accountId || r.fromAccountId || r.id || r.username || '',
            username: r.username || r.fromUsername || r.name || 'Player',
          }
    );
    changed = true;
  }
  if (msg.type === 'friend_request_received' && (msg.fromUsername || msg.username)) {
    const id = msg.fromAccountId || msg.accountId || msg.fromUsername || msg.username;
    if (!friendsCache.requests.some((r) => r.accountId === id)) {
      friendsCache.requests.push({ accountId: id, username: msg.fromUsername || msg.username });
      changed = true;
    }
  }
  if (changed && accountUI.isOpen()) {
    accountUI.refresh();
  }
}

function getEnrichedFriendsData() {
  const socialFriends = typeof socialUI.getFriends === 'function' ? socialUI.getFriends() : null;
  const socialReqs = typeof socialUI.getFriendRequests === 'function' ? socialUI.getFriendRequests() : null;
  const baseFriends = Array.isArray(socialFriends) && socialFriends.length >= friendsCache.friends.length
    ? socialFriends
    : friendsCache.friends;
  const baseReqs = Array.isArray(socialReqs) && socialReqs.length >= friendsCache.requests.length
    ? socialReqs
    : friendsCache.requests;

  const onlineByAcc = new Map();
  const onlineByName = new Map();
  const onlinePlayers = [];
  for (const rp of remotePlayers.values()) {
    if (!rp?.username) continue;
    onlinePlayers.push({ accountId: rp.accountId || '', username: rp.username, level: rp.level || 1 });
    if (rp.accountId) onlineByAcc.set(rp.accountId, rp);
    onlineByName.set(rp.username.toLowerCase(), rp);
  }

  const enrichedFriends = baseFriends.map((f) => {
    const nameKey = String(f.username || '').toLowerCase();
    const live = (f.accountId && onlineByAcc.get(f.accountId)) || onlineByName.get(nameKey);
    return {
      ...f,
      online: Boolean(f.online || live),
      serverName: live ? currentServerName : (f.serverName || ''),
      level: live?.level || f.level || 0,
    };
  });

  return {
    friends: enrichedFriends,
    requests: baseReqs,
    onlinePlayers,
  };
}

const accountUI = createAccountUIController({
  googleClientId: GOOGLE_CLIENT_ID,
  getProfile: () => profile,
  isLoggedIn: () => isLoggedIn,
  isBlockedFromOpening: () => inActiveDuel || isSpectating,
  getAccountStats: () => {
    const eqW = getEquippedItem('weapon');
    const eqA = getEquippedItem('armor');
    return {
      username: profile?.username || 'Player',
      email: profile?.email || '',
      classId: activeClass.id,
      className: activeClass.name,
      level: player.level,
      xp: player.xp,
      xpToNext: player.xpToNext,
      hp: Number.isInteger(player.hp) ? player.hp : Number(player.hp.toFixed(1)),
      maxHp: player.maxHp,
      coins: ceilCoins(player.coins),
      weaponId: eqW ? eqW.itemId : null,
      weaponName: getActiveWeapon().name,
      armorId: eqA ? eqA.itemId : null,
      armorName: getActiveArmor().name || 'None',
      shieldPct: getShieldReductionPct(player.level, activeClass.id),
      serverName: currentServerName,
      petsCount: pets.length,
      maxPets: MAX_PETS,
      guardiansDefeated: defeatedGuardians.size,
      totalGuardians: 6,
      divineBuffed: isDivineBuffed(),
      shadowStepped: isShadowStepped(),
      invisible: isInvisible(),
      shielded: !isDying && !isDead && !inActiveDuel && isSpawnProtected(),
      speedBoosted: isSpeedBoosted() || isShadowStepped(),
      poisoned: isPoisoned(),
    };
  },
  getFriendsData: getEnrichedFriendsData,
  sanitizeAccount: ensureInventoryShape,
  sanitizeQuests: sanitizeLocalQuests,
  onLoginSuccess: (acct, popupMsg) => enterArenaAfterAuth(acct, popupMsg),
  onPasswordChanged: (updated) => {
    profile = updated;
    persistAccount(updated);
    spawnPopup(player.x + 16, player.y - 38, 'PASSWORD UPDATED', '#4ade80');
  },
  onSignOut: () => {
    disconnectArenaSocket();
    clearTransientCombatState();
    safeTown.unsit(true);
    wsKicked = false;
    serverOutdated = false;
    isLoggedIn = false;
    isDying = false;
    isDead = false;
    isSpectating = false; spectatorSeat = null;
    adminAutoBypass = false;
    activeQuest = null;
    completedQuests = [];
    pets = [];
    unlockedWeapons = [];
    defeatedGuardians = new Set();
    friendsCache.friends = [];
    friendsCache.requests = [];
    closeSubMenus();
    combatUntil = 0;
    deathMenuEl.classList.add('hidden');
    profile = null;
    adminPanel.syncProfile(null, false);
    remotePlayers.clear();
    mobs.clear();
    droppedCoins.clear();
    droppedItems.clear();
    localStorage.removeItem(ACTIVE_SESSION_KEY);
    updateStatusBadgesUI();
    updateLobbyStatus();
    renderHotbarUI();
    renderQuestTrackerUI();
  },
  onOpenChange: (open) => {
    authOpen = open;
    if (open) {
      closeSubMenus();
    } else if (isLoggedIn) {
      wsKicked = false;
      if (!hasChosenClass && !isDead && !isDying) setClassMenuOpen(true, true);
    }
    refreshCursorState();
  },
  onBlockedPopup: (msg) => spawnPopup(player.x + 16, player.y - 38, msg, '#f87171'),
  onSendFriendRequest: (targetUsername) => {
    if (!wsConnected) return false;
    return sendWs({ type: 'friend_request', username: targetUsername, targetUsername });
  },
  onAcceptFriendRequest: (idOrName) => {
    const idx = friendsCache.requests.findIndex((r) => r.accountId === idOrName || r.username === idOrName);
    if (idx !== -1) {
      const [accepted] = friendsCache.requests.splice(idx, 1);
      if (!friendsCache.friends.some((f) => f.accountId === accepted.accountId)) {
        friendsCache.friends.push({ accountId: accepted.accountId, username: accepted.username, online: false });
      }
      accountUI.refresh();
    }
    sendWs({ type: 'friend_accept', accountId: idOrName, fromAccountId: idOrName, username: idOrName });
  },
  onDeclineFriendRequest: (idOrName) => {
    friendsCache.requests = friendsCache.requests.filter((r) => r.accountId !== idOrName && r.username !== idOrName);
    accountUI.refresh();
    sendWs({ type: 'friend_decline', accountId: idOrName, fromAccountId: idOrName, username: idOrName });
  },
  onRemoveFriend: (idOrName) => {
    friendsCache.friends = friendsCache.friends.filter((f) => f.accountId !== idOrName && f.username !== idOrName);
    accountUI.refresh();
    sendWs({ type: 'friend_remove', accountId: idOrName, targetAccountId: idOrName, username: idOrName });
  },
});

function setAuthOpen(open) { accountUI.setOpen(open); }
function setAuthError(msg) { accountUI.setError(msg); }
function syncAuthStageUI() { accountUI.syncUI(); }

// --- Spectator Mode Controllers (Random Colosseum Seat + Full-Stands Blocking) ---
function getOccupiedSpectatorSeatIds() {
  const occupied = new Set();
  if (isSpectating && spectatorSeat?.id) occupied.add(spectatorSeat.id);
  for (const rp of remotePlayers.values()) {
    if (rp.dead || rp.inDuel) continue;
    const rx = (rp.renderX ?? rp.x ?? 0) + 16;
    const ry = (rp.renderY ?? rp.y ?? 0) + 20;
    for (const s of ARENA_SPECTATOR_SEATS) {
      if (Math.hypot(rx - s.x, ry - s.y) <= 22) {
        occupied.add(s.id);
        break;
      }
    }
  }
  return occupied;
}

function updateSpectatorUI() {
  if (!spectatorBannerEl || !spectatorTextEl) return;
  if (isSpectating && isLoggedIn && !isDead && !isDying) {
    const duelists = [];
    for (const rp of remotePlayers.values()) if (rp.inDuel && !rp.dead) duelists.push(rp.username || 'Fighter');
    const seatTag = spectatorSeat ? ` · SEAT #${spectatorSeat.num}` : '';
    const text = (duelists.length >= 2 ? `SPECTATING: ${duelists[0]} vs ${duelists[1]}` : 'SPECTATING COLOSSEUM MATCH') + seatTag;
    spectatorTextEl.textContent = text;
    spectatorBannerEl.classList.remove('hidden');
  } else {
    spectatorBannerEl.classList.add('hidden');
  }
}

function enterSpectatorMode() {
  if (isSpectating || inActiveDuel || isDead || isDying || !isLoggedIn) return;
  const occupied = getOccupiedSpectatorSeatIds();
  const freeSeats = ARENA_SPECTATOR_SEATS.filter((s) => !occupied.has(s.id));
  if (freeSeats.length === 0) {
    spectatorCooldownUntil = Date.now() + 2400;
    player.x = DUEL_BOX.x + DUEL_BOX.w + 18;
    player.y = DUEL_BOX.y + 30;
    player.vx = 0; player.vy = 0;
    spawnPopup(player.x + player.w / 2, player.y - 42, 'ARENA STANDS FULL!', '#f87171');
    publishPlayerState(true);
    return;
  }
  const chosen = freeSeats[Math.floor(Math.random() * freeSeats.length)];
  safeTown.unsit(true);
  closeSubMenus();
  spectatorSeat = chosen;
  isSpectating = true;
  player.x = Math.round(chosen.x - 16);
  player.y = Math.round(chosen.y - 20);
  player.facing = chosen.facing;
  player.vx = 0; player.vy = 0; player.walkPhase = 0; player.chargeSec = 0; player.swingTimer = 0;
  input.up = false; input.down = false; input.left = false; input.right = false; input.attack = false; input.block = false;
  aimStickPulled = false; touchAimActive = false;
  updateSpectatorUI(); refreshCursorState(); publishPlayerState(true);
  spawnPopup(player.x + player.w / 2, player.y - 36, `SEATED IN STANDS (#${chosen.num})`, '#38bdf8');
}

function exitSpectatorMode(stepOut = true, popupText = '') {
  if (!isSpectating) return;
  isSpectating = false; spectatorSeat = null;
  spectatorSeat = null;
  spectatorCooldownUntil = Date.now() + 2500;
  if (stepOut && !inActiveDuel && !isDead && !isDying) {
    player.x = DUEL_BOX.x + DUEL_BOX.w + 18;
    player.y = DUEL_BOX.y + 30;
    player.vx = 0; player.vy = 0;
  }
  updateSpectatorUI(); refreshCursorState(); publishPlayerState(true);
  if (popupText) spawnPopup(player.x + player.w / 2, player.y - 42, popupText, '#38bdf8');
}

function syncLocalUnlockedGear() {
  const set = new Set(unlockedWeapons.filter((id) => Boolean(ITEM_DEFS[id])));
  for (const [id, def] of Object.entries(ITEM_DEFS)) if (def.unlockLevel && player.level >= def.unlockLevel) set.add(id);
  unlockedWeapons = [...set];
}

function mergePetsList(prevList, nextRawList) {
  const prevMap = new Map();
  for (const p of Array.isArray(prevList) ? prevList : []) if (p?.id) prevMap.set(p.id, p);
  const out = [];
  for (const np of Array.isArray(nextRawList) ? nextRawList : []) {
    if (!np?.id || out.length >= MAX_PETS) continue;
    const old = prevMap.get(np.id);
    const cfg = MOB_VISUALS[np.typeKey] || MOB_VISUALS.slime_E;
    out.push({
      ...old, ...np,
      summoned: np.summoned !== false,
      recalling: Boolean(np.recalling),
      xpValue: np.xpValue ?? old?.xpValue ?? cfg.xpReward ?? 10,
      hp: Number.isFinite(Number(np.hp)) ? Number(np.hp) : (old?.hp ?? cfg.maxHp),
      maxHp: Number.isFinite(Number(np.maxHp)) ? Number(np.maxHp) : (old?.maxHp ?? cfg.maxHp),
      x: Number.isFinite(Number(np.x)) ? Number(np.x) : (old?.x ?? player.x),
      y: Number.isFinite(Number(np.y)) ? Number(np.y) : (old?.y ?? player.y),
      vx: Number(np.vx) || 0, vy: Number(np.vy) || 0,
      renderX: old?.renderX ?? (Number.isFinite(Number(np.x)) ? Number(np.x) : player.x),
      renderY: old?.renderY ?? (Number.isFinite(Number(np.y)) ? Number(np.y) : player.y),
      hopPhase: old?.hopPhase ?? Math.random() * Math.PI * 2,
      hurtTimer: old?.hurtTimer ?? 0,
    });
  }
  return out;
}

// --- Equipment, Party, Quests, Hotbar & Zone Helpers ---
function getEquippedItem(slot) {
  const uid = player.equipped?.[slot];
  if (!uid) return null;
  const entry = player.inventory.find((item) => item.uid === uid);
  if (!entry) return null;
  const def = ITEM_DEFS[entry.itemId];
  if (!def || def.type !== slot || (def.classReq && def.classReq !== activeClass.id)) return null;
  return { ...entry, def };
}

function getActiveWeapon() { return getEquippedItem('weapon')?.def || UNARMED_WEAPON; }
function getActiveArmor() { return getEquippedItem('armor')?.def || NO_ARMOR; }

function isPartyMember(accountId) {
  if (!accountId) return false;
  const party = socialUI.getParty();
  return Boolean(party?.members?.some((m) => m.accountId === accountId));
}

function syncMaxHpFromArmor(healDelta = false) {
  const nextMax = 100 + (Number(getActiveArmor().bonusHp) || 0);
  const diff = nextMax - player.maxHp;
  player.maxHp = nextMax;
  if (healDelta && diff > 0) player.hp = Math.min(player.maxHp, player.hp + diff);
  else player.hp = Math.min(player.maxHp, player.hp);
  updateHpUI();
}

function isPlayerInSafeZone() { return !inActiveDuel && isPointInSafeZone(player.x + player.w / 2, player.y + player.h / 2, 0); }
function isPlayerInAfkZone() { return isLoggedIn && !isDead && !isDying && !inActiveDuel && !isSpectating && isPointInAfkZone(player.x + player.w / 2, player.y + player.h / 2); }
function isPlayerInDuelBox() { return isLoggedIn && !isDead && !isDying && !inActiveDuel && isPointInDuelBox(player.x + player.w / 2, player.y + player.h / 2, 0); }
function isSpeedBoosted() { return Date.now() < speedBoostUntil; }
function isInvisible() { return isLoggedIn && !isDead && !isDying && Date.now() < invisibleUntil; }
function getInvisRemainingSec() { return Math.max(0, Math.ceil((invisibleUntil - Date.now()) / 1000)); }
function isDivineBuffed() { return isLoggedIn && !isDead && !isDying && activeClass.id === 'paladin' && Date.now() < divineBuffUntil; }
function getDivineRemainingSec() { return Math.max(0, Math.ceil((divineBuffUntil - Date.now()) / 1000)); }
function isShadowStepped() { return isLoggedIn && !isDead && !isDying && activeClass.id === 'assassin' && Date.now() < shadowStepUntil; }
function getShadowRemainingSec() { return Math.max(0, Math.ceil((shadowStepUntil - Date.now()) / 1000)); }
function isPoisoned() { return Date.now() < poisonUntil; }
function getPoisonRemainingSec() { return Math.max(0, Math.ceil((poisonUntil - Date.now()) / 1000)); }
function isInCombat() { return isLoggedIn && !isDead && !isDying && !inActiveDuel && Date.now() < combatUntil; }
function getCombatRemainingSec() { return Math.max(0, Math.ceil((combatUntil - Date.now()) / 1000)); }
function getServerSwitchRemainingSec() { return Math.max(0, Math.ceil((serverSwitchCooldownUntil - Date.now()) / 1000)); }
function isSpawnProtected() { return inActiveDuel ? false : (!isLoggedIn || Date.now() < spawnProtectedUntil); }
function isBlockingNow() { return player.blockTimer > 0; }

function getAssassinEvasionChance() {
  if (activeClass.id !== 'assassin') return Number(getActiveArmor().evasionBonus) || 0;
  const base = ASSASSIN_BASE_EVASION + (Number(getActiveArmor().evasionBonus) || 0);
  return Math.min(0.65, base + (isShadowStepped() ? ASSASSIN_STEALTH_EVASION_BONUS : 0));
}

function rollMeleeDamage(w, forceAmbush = false) {
  let dmg = w.damage, isCrit = false, isAmbush = false;
  if ((activeClass.id === 'assassin' && isAssassinWeapon(w)) || w.critChance) {
    if (forceAmbush && activeClass.id === 'assassin') {
      dmg = Math.round(w.damage * ASSASSIN_AMBUSH_CRIT_MULT * 10) / 10;
      isCrit = true; isAmbush = true;
    } else if (Math.random() < (w.critChance || 0.22)) {
      dmg = Math.round(w.damage * ASSASSIN_CRIT_MULT * 10) / 10;
      isCrit = true;
    }
  }
  return { damage: dmg, isCrit, isAmbush };
}

function isAnyMenuOpen() {
  return (
    !isLoggedIn || authOpen || classMenuOpen || invMenuOpen || storeMenuOpen || blacksmith.isOpen() ||
    questMenuOpen || serverMenuOpen || worldMapOpen || safeTown.isFountainOpen() ||
    duelModal.isOpen() || socialUI.isModalOpen() || tradeUI.isModalOpen() || isDead || isDying
  );
}

function updateServerButtonUI() {
  if (!openServerBtn) return;
  const cd = getServerSwitchRemainingSec();
  openServerBtn.textContent = cd > 0 ? `${currentServerName} (${cd}s)` : currentServerName;
}

function updateDuelBannerUI() {
  if (!duelLiveBannerEl || !duelLiveTextEl) return;
  if (inActiveDuel && isLoggedIn) {
    duelLiveBannerEl.classList.remove('hidden');
    duelLiveTextEl.textContent = duelBetAmount > 0 ? `DUEL vs ${duelOpponentName} · POT: ${duelBetAmount * 2}c` : `DUEL vs ${duelOpponentName} · FRIENDLY`;
  } else duelLiveBannerEl.classList.add('hidden');
}

function updateBiomeTrackerUI() {
  if (!biomeTrackerEl) return;
  if (!isLoggedIn || isDead || isDying || inActiveDuel || isSpectating) {
    biomeTrackerEl.classList.add('hidden');
    return;
  }
  const regId = getRegionAt(player.x + 16, player.y + 20);
  if (regId === 'hollow_throne') {
    const king = (worldBosses.guardians || []).find((g) => g.id === 'primordial_king');
    biomeTrackerEl.classList.remove('hidden');
    biomeTrackerEl.style.borderColor = '#f43f5e';
    const statusLine = !king?.alive
      ? 'Portal to The Forgotten Continent is OPEN!'
      : king.state === 'entering'
        ? `AWAKENING — ARENA LOCKS IN ${king.lockCountdown || 0}s!`
        : `The Primordial King · Phase ${king.phase} (${king.hp}/${king.maxHp} HP)${king.arenaLocked ? ' · LOCKED' : ''}`;
    biomeTrackerEl.innerHTML = `<strong style="color:#fda4af;">THE HOLLOW THRONE</strong><br/>${statusLine}`;
    return;
  }
  if (!regId || !REGIONS[regId]) {
    biomeTrackerEl.classList.add('hidden');
    return;
  }
  const reg = REGIONS[regId];
  const rs = worldBosses.regions?.[regId];
  const objs = rs?.objectives || reg.objectives;
  const done = objs.filter((o) => o.completed).length;
  const gateIsOpen = Boolean(rs?.gateOpen || isAdminBypassActive());
  const guardian = (worldBosses.guardians || []).find((g) => g.regionId === regId);
  const bossNote = guardian?.state === 'entering'
    ? `<br/><span style="color:#facc15; font-weight:800;">⚔ ${guardian.name} Awakening (${guardian.lockCountdown}s to join!)</span>`
    : guardian?.arenaLocked
      ? `<br/><span style="color:#f87171; font-weight:800;">🔒 ${guardian.name} Arena Sealed (${guardian.hp}/${guardian.maxHp} HP)</span>`
      : '';
  biomeTrackerEl.classList.remove('hidden');
  biomeTrackerEl.style.borderColor = reg.themeColor;
  biomeTrackerEl.innerHTML =
    `<strong style="color:${reg.accentColor};">${reg.name}</strong> · Threat ${rs?.threatLevel || 1}/5<br/>` +
    `Objectives: <strong>${done}/${objs.length}</strong> · ${gateIsOpen ? '<span style="color:#4ade80;">GUARDIAN GATE OPEN!</span>' : 'Gate Locked'}<br/>` +
    `<span style="color:#94a3b8;">Hazard: ${reg.hazardLabel}</span>${bossNote}`;
}

function tagCombat() {
  if (!isLoggedIn || isDead || isDying || inActiveDuel) return;
  combatUntil = Math.max(combatUntil, Date.now() + COMBAT_TAG_MS);
  if (serverMenuOpen) {
    setServerMenuOpen(false);
    spawnPopup(player.x + player.w / 2, player.y - 42, 'COMBAT: SERVER MENU CLOSED', '#f87171');
  }
  updateStatusBadgesUI();
}

function isActiveQuestReady() {
  if (!activeQuest) return false;
  const def = ALL_QUEST_DEFS[activeQuest.id];
  return Boolean(def && activeQuest.progress >= def.targetCount);
}

function getSpellColor(kind) {
  if (kind === 'primordial_bolt') return '#f43f5e';
  if (kind === 'holy_wave') return '#facc15';
  if (kind === 'fire_bolt') return '#fb923c';
  if (kind === 'water_bolt' || kind === 'ice_bolt') return '#38bdf8';
  if (kind === 'storm_bolt') return '#facc15';
  if (kind === 'tamer_bolt') return '#34d399';
  if (kind === 'witch_bolt' || kind === 'witch_poison') return '#a3e635';
  return '#c084fc';
}

function triggerSpellSplash(proj, primaryMobId = '', primaryPlayerId = '', primaryPetId = '', primaryGuardId = '') {
  if (!proj.splashRadius) return;
  const radius = proj.splashRadius;
  const splashDmg = Math.max(1, Math.round(proj.damage * 0.65 * 10) / 10);
  spawnBurst(proj.x, proj.y, radius, getSpellColor(proj.kind));
  if (!inActiveDuel) {
    for (const m of mobs.values()) {
      if (!m.alive || m.id === primaryMobId) continue;
      if (Math.hypot((m.renderX ?? m.x) - proj.x, (m.renderY ?? m.y) - proj.y) <= radius) publishMobHit(m, splashDmg, 'magical', 'projectile');
    }
    for (const g of worldBosses.guardians || []) {
      if (!g.alive || g.sealed || g.id === primaryGuardId) continue;
      if (Math.hypot(g.x - proj.x, g.y - proj.y) <= radius + 30) publishGuardianHit(g, splashDmg, 'magical');
    }
  }
  for (const [rpId, rp] of remotePlayers.entries()) {
    if (inActiveDuel && rpId !== duelOpponentId) continue;
    if (!inActiveDuel && (rp.inDuel || isPartyMember(rp.accountId))) continue;
    if (!rp.dead && (inActiveDuel || !rp.spawnProtected) && rpId !== primaryPlayerId) {
      if (Math.hypot((rp.renderX ?? rp.x) + 16 - proj.x, (rp.renderY ?? rp.y) + 20 - proj.y) <= radius) publishHitToPlayer(rpId, rp, splashDmg, 'magical', 'projectile');
    }
    if (rp.classId === 'tamer') {
      for (const rpet of rp.pets || []) {
        if (rpet.id === primaryPetId || rpet.summoned === false) continue;
        if (Math.hypot((rpet.renderX ?? rpet.x) - proj.x, (rpet.renderY ?? rpet.y) - proj.y) <= radius) publishPetHit(rpId, rpet, splashDmg, 'magical', 'projectile');
      }
    }
  }
}

function sanitizeLocalQuests(rawQuest, rawCompleted, rawSlot) {
  const slot = getQuestSlot(), completed = [];
  if (rawSlot === slot && Array.isArray(rawCompleted)) {
    for (const qId of rawCompleted) if (ALL_QUEST_DEFS[qId] && !completed.includes(qId)) completed.push(qId);
  }
  let active = null;
  if (rawQuest && typeof rawQuest.id === 'string' && ALL_QUEST_DEFS[rawQuest.id]) {
    const def = ALL_QUEST_DEFS[rawQuest.id];
    const progress = Math.max(0, Math.min(def.targetCount, Math.floor(Number(rawQuest.progress) || 0)));
    if (!completed.includes(def.id)) active = { id: def.id, progress };
  }
  return { activeQuest: active, completedQuests: completed, completedDayUTC: slot };
}

function syncLocalQuestSlot() {
  const slot = getQuestSlot();
  if (completedDayUTC !== slot) {
    completedDayUTC = slot; completedQuests = []; availableQuests = [...V13_QUEST_IDS];
    saveProgressToProfile(); renderQuestTrackerUI(); if (questMenuOpen) renderQuestUI();
  }
}

function clearTransientCombatState() {
  projectiles.length = 0; spellBursts.length = 0; damagePopups.length = 0;
  selectedInvKey = null; hasTouchAimed = false; touchAimActive = false; aimStickPulled = false;
  lastAttackerId = ''; lastAttackerName = ''; lastAttackerAt = 0;
  speedBoostUntil = 0; invisibleUntil = 0; divineBuffUntil = 0; paladinSkillReadyAt = 0;
  shadowStepUntil = 0; assassinSkillReadyAt = 0; poisonUntil = 0; poisonDps = 0;
  afkElapsedSec = 0; drinkAnim.timer = 0; player.webHp = 0; iceVx = 0; iceVy = 0;
}

function showTimedMsg(el, text, isError, currentTimer, setTimer) {
  if (!el) return;
  el.textContent = text; el.classList.toggle('error', isError);
  if (currentTimer) clearTimeout(currentTimer);
  setTimer(text ? setTimeout(() => { el.textContent = ''; el.classList.remove('error'); }, 3000) : null);
}

function setInvMsg(t, e = false) { showTimedMsg(invMsgEl, t, e, invMsgTimer, (x) => { invMsgTimer = x; }); }
function setQuestMsg(t, e = false) { showTimedMsg(questMsgEl, t, e, questMsgTimer, (x) => { questMsgTimer = x; }); }
function setClassMsg(t, e = false) { showTimedMsg(classMsgEl, t, e, classMsgTimer, (x) => { classMsgTimer = x; }); }
function setServerMsg(t, e = false) { showTimedMsg(serverMsgEl, t, e, serverMsgTimer, (x) => { serverMsgTimer = x; }); }

function sendActionOrWarn(payload, warnFn) {
  if (!wsConnected || !ws || ws.readyState !== WebSocket.OPEN) { warnFn('Not connected to server.', true); return false; }
  if (!sendWs(payload)) { warnFn('Could not send action right now.', true); return false; }
  return true;
}
function sendInventoryAction(payload) { return sendActionOrWarn(payload, setInvMsg); }

function setPingDisplay(ms) {
  mpPingMs = ms;
  if (ms == null) { pingLabelEl.textContent = 'PING --ms'; pingLabelEl.style.color = '#94a3b8'; return; }
  pingLabelEl.textContent = `PING ${Math.round(ms)}ms`;
  pingLabelEl.style.color = ms < 120 ? '#4ade80' : ms < 300 ? '#facc15' : '#f87171';
}

function ensureInventoryShape(acct) {
  const assOk = Boolean(acct.assassinUnlocked), palOk = Boolean(acct.paladinUnlocked), tamOk = Boolean(acct.tamerUnlocked), wizOk = Boolean(acct.wizardUnlocked), archOk = Boolean(acct.archerUnlocked);
  let clsId = CLASSES[acct.classId] ? acct.classId : 'basic_swordsman';
  if ((clsId === 'assassin' && !assOk) || (clsId === 'paladin' && !palOk) || (clsId === 'tamer' && !tamOk) || (clsId === 'wizard' && !wizOk) || (clsId === 'archer' && !archOk)) clsId = 'basic_swordsman';
  const qClean = sanitizeLocalQuests(acct.activeQuest, acct.completedQuests, acct.completedDayUTC);
  const cleanPets = Array.isArray(acct.pets) ? acct.pets.slice(0, MAX_PETS) : [];
  const lvl = Math.max(1, Math.floor(Number(acct.level) || 1));
  const unlockSet = new Set((Array.isArray(acct.unlockedWeapons) ? acct.unlockedWeapons : []).filter((id) => Boolean(ITEM_DEFS[id])));
  for (const [id, def] of Object.entries(ITEM_DEFS)) if (def.unlockLevel && lvl >= def.unlockLevel) unlockSet.add(id);
  const defGuards = Array.isArray(acct.defeatedGuardians) ? [...new Set(acct.defeatedGuardians)] : [];

  if (!Array.isArray(acct.inventory)) {
    const starter = createStarterInventory(clsId);
    return { ...acct, classId: clsId, archerUnlocked: archOk, wizardUnlocked: wizOk, tamerUnlocked: tamOk, paladinUnlocked: palOk, assassinUnlocked: assOk, unlockedWeapons: [...unlockSet], defeatedGuardians: defGuards, pets: cleanPets, inventory: starter.inventory, equipped: starter.equipped, hotbar: Array(HOTBAR_SLOTS).fill(null), coins: ceilCoins(acct.coins), ...qClean };
  }
  const cleanInv = acct.inventory
    .filter((it) => it && typeof it.uid === 'string' && ITEM_DEFS[it.itemId])
    .slice(0, MAX_BAG_ITEMS)
    .map((it) => ({ uid: it.uid, itemId: it.itemId, starter: Boolean(it.starter), source: it.source || '', qty: Math.max(1, Math.min(ITEM_DEFS[it.itemId].maxStack || 1, Math.floor(Number(it.qty) || 1))) }));
  const invIds = new Set(cleanInv.map((i) => i.uid));
  const rawEq = acct.equipped || {};
  const validEq = (uid, slot) => {
    if (!uid || !invIds.has(uid)) return null;
    const def = ITEM_DEFS[cleanInv.find((i) => i.uid === uid)?.itemId];
    return def && def.type === slot && (!def.classReq || def.classReq === clsId) ? uid : null;
  };
  const hotbar = Array(HOTBAR_SLOTS).fill(null);
  if (Array.isArray(acct.hotbar)) for (let i = 0; i < HOTBAR_SLOTS; i += 1) if (typeof acct.hotbar[i] === 'string' && invIds.has(acct.hotbar[i])) hotbar[i] = acct.hotbar[i];
  return { ...acct, classId: clsId, archerUnlocked: archOk, wizardUnlocked: wizOk, tamerUnlocked: tamOk, paladinUnlocked: palOk, assassinUnlocked: assOk, unlockedWeapons: [...unlockSet], defeatedGuardians: defGuards, pets: cleanPets, inventory: cleanInv, equipped: { weapon: validEq(rawEq.weapon, 'weapon'), armor: validEq(rawEq.armor, 'armor') }, hotbar, coins: ceilCoins(acct.coins), ...qClean };
}

function swapStarterGearLocally(prevClassId, nextClassId) {
  const kept = stripOldStarterGear(player.inventory, prevClassId);
  const fresh = createStarterInventory(nextClassId);
  for (const item of fresh.inventory) if (kept.length < MAX_BAG_ITEMS) kept.push(item);
  const hasW = kept.find((i) => i.uid === fresh.equipped.weapon), hasA = kept.find((i) => i.uid === fresh.equipped.armor);
  player.inventory = kept;
  player.equipped = { weapon: hasW ? hasW.uid : null, armor: hasA ? hasA.uid : null };
  const validIds = new Set(player.inventory.map((i) => i.uid));
  player.hotbar = player.hotbar.map((uid) => (uid && validIds.has(uid) ? uid : null));
}

function ensureOwnedGearEquippedLocally() {
  let hasW = false, hasA = false;
  for (const item of player.inventory) {
    if (!canEquipOwnedItem(activeClass.id, item)) continue;
    const def = ITEM_DEFS[item.itemId];
    if (def.type === 'weapon') { hasW = true; if (!player.equipped.weapon) player.equipped.weapon = item.uid; }
    if (def.type === 'armor') { hasA = true; if (!player.equipped.armor) player.equipped.armor = item.uid; }
  }
  if (!hasW && !hasA && player.inventory.length === 0) swapStarterGearLocally(activeClass.id, activeClass.id);
}

let hasRestoredPosition = false;
let lastPosPersistAt = 0;
function getLastPosKey(username) {
  const u = String(username || profile?.username || '').trim().toLowerCase();
  return u ? `rpgreborn_last_pos_${u}` : 'rpgreborn_last_pos_default';
}
function persistLastPosition(overridePos = null) {
  if (!overridePos && (!hasRestoredPosition || isDead || isDying || inActiveDuel)) return;
  const px = overridePos ? Number(overridePos.x) : Number(player.x);
  const py = overridePos ? Number(overridePos.y) : Number(player.y);
  if (!Number.isFinite(px) || !Number.isFinite(py)) return;
  const payload = JSON.stringify({ x: Math.round(px), y: Math.round(py), savedAt: Date.now() });
  try {
    localStorage.setItem(getLastPosKey(), payload);
    localStorage.setItem('rpgreborn_last_pos_default', payload);
  } catch {}
}
function clearLastPosition(username) {
  try {
    localStorage.removeItem(getLastPosKey(username));
    localStorage.removeItem('rpgreborn_last_pos_default');
  } catch {}
}
function loadLastPosition(username) {
  try {
    const raw = localStorage.getItem(getLastPosKey(username)) || localStorage.getItem('rpgreborn_last_pos_default');
    if (!raw) { console.log('[POS] No saved position found for key:', getLastPosKey(username)); return null; }
    const parsed = JSON.parse(raw);
    const px = Number(parsed?.x);
    const py = Number(parsed?.y);
    if (!Number.isFinite(px) || !Number.isFinite(py)) return null;
    if (typeof isPointInArena === 'function' && isPointInArena(px + 16, py + 20, 8)) {
      return { x: DUEL_BOX.x + DUEL_BOX.w + 18, y: DUEL_BOX.y + 30 };
    }
    console.log('[POS] Restored saved position:', px, py);
    return { x: px, y: py };
  } catch {
    return null;
  }
}
function findSafeRestoredPos(rawX, rawY) {
  const x = Math.round(Number(rawX));
  const y = Math.round(Number(rawY));
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  if (x < 0 || y < 0 || x > 14000 || y > 14000) return null;
  if (typeof isPointInArena === 'function' && isPointInArena(x + 16, y + 20, 8)) {
    return { x: DUEL_BOX.x + DUEL_BOX.w + 18, y: DUEL_BOX.y + 30 };
  }
  if (typeof canOccupy !== 'function' || canOccupy(x, y)) return { x, y };
  // Search nearby ring if saved spot is now inside a wall/prop
  for (let r = 16; r <= 128; r += 16) {
    for (let a = 0; a < 12; a += 1) {
      const ang = (a / 12) * Math.PI * 2;
      const tx = Math.round(x + Math.cos(ang) * r);
      const ty = Math.round(y + Math.sin(ang) * r);
      if (canOccupy(tx, ty)) return { x: tx, y: ty };
    }
  }
  return null;
}
window.addEventListener('beforeunload', () => persistLastPosition());
window.addEventListener('pagehide', () => persistLastPosition());
document.addEventListener('visibilitychange', () => { if (document.hidden) persistLastPosition(); });
setInterval(() => persistLastPosition(), 1000);
function saveProgressToProfile() {
  if (!profile) return;
  syncLocalUnlockedGear();
  profile = {
    ...profile, classId: activeClass.id, hasChosenClass,
    archerUnlocked, wizardUnlocked, tamerUnlocked, paladinUnlocked, assassinUnlocked, unlockedWeapons,
    defeatedGuardians: [...defeatedGuardians],
    friends: friendsCache.friends,
    pets: pets.map((p) => ({ id: p.id, typeKey: p.typeKey, label: p.label, xpValue: p.xpValue, hp: p.hp, maxHp: p.maxHp, summoned: p.summoned !== false })),
    level: player.level, xp: player.xp, xpToNext: player.xpToNext, coins: ceilCoins(player.coins),
    inventory: player.inventory, equipped: player.equipped, hotbar: player.hotbar,
    activeQuest, completedQuests, completedDayUTC,
  };
  persistAccount(profile);
}

function syncProfileToServer() {
  sendWs({
    type: 'sync_profile',
    email: profile?.email || '',
    defeatedGuardians: [...defeatedGuardians],
    classId: activeClass.id,
    archerUnlocked,
    wizardUnlocked,
    tamerUnlocked,
    paladinUnlocked,
    assassinUnlocked,
    unlockedWeapons,
    pets,
    level: player.level,
    xp: player.xp,
    coins: ceilCoins(player.coins),
    inventory: player.inventory,
    equipped: player.equipped,
    hotbar: player.hotbar,
    activeQuest,
    completedQuests,
    completedDayUTC,
  });
}

// --- HUD, Pet Panel, Inventory, Quests & Server UI ---
function updateHpUI() {
  const displayHp = Number.isInteger(player.hp) ? player.hp : player.hp.toFixed(1);
  hpTextEl.textContent = `${displayHp} / ${player.maxHp}`;
  hpFillEl.style.width = `${Math.max(0, (player.hp / player.maxHp) * 100)}%`;
  hpFillEl.style.background = isPoisoned()
    ? 'linear-gradient(90deg,#65a30d,#bef264)'
    : isDivineBuffed()
      ? 'linear-gradient(90deg,#ca8a04,#fef08a)'
      : isShadowStepped()
        ? 'linear-gradient(90deg,#be123c,#fda4af)'
        : 'linear-gradient(90deg,#16a34a,#4ade80)';
}
function updateXpUI() {
  levelTextEl.textContent = `LVL ${player.level}`;
  xpTextEl.textContent = `XP ${player.xp} / ${player.xpToNext}`;
  xpFillEl.style.width = `${Math.min(100, (player.xp / player.xpToNext) * 100)}%`;
}
function updateCoinsUI() {
  player.coins = ceilCoins(player.coins);
  coinsLabelEl.textContent = `Coins: ${player.coins}`;
  if (storeMenuOpen) shopScene.syncState();
  if (classMenuOpen) syncClassModalUI();
  tradeUI.syncInventory();
  safeTown.refreshFountainWallet();
}

function updateStatusBadgesUI() {
  const rem = getCombatRemainingSec();
  if (rem > 0 && isLoggedIn && !isDead && !isDying && !inActiveDuel && !isSpectating) { combatBadgeEl.classList.remove('hidden'); combatBadgeEl.textContent = `Combat: ${rem}s (No Safe Zone)`; }
  else combatBadgeEl.classList.add('hidden');
  const pRem = getPoisonRemainingSec();
  if (pRem > 0 && isLoggedIn && !isDead && !isDying) { poisonBadgeEl.classList.remove('hidden'); poisonBadgeEl.textContent = `POISONED: ${pRem}s (-${poisonDps}/s)`; }
  else poisonBadgeEl.classList.add('hidden');
  const iRem = getInvisRemainingSec();
  if (iRem > 0 && isLoggedIn && !isDead && !isDying) { invisBadgeEl?.classList.remove('hidden'); if (invisBadgeEl) invisBadgeEl.textContent = `INVISIBLE: ${iRem}s`; }
  else invisBadgeEl?.classList.add('hidden');
  const dRem = getDivineRemainingSec();
  if (dRem > 0 && isLoggedIn && !isDead && !isDying && activeClass.id === 'paladin') { divineBadgeEl?.classList.remove('hidden'); if (divineBadgeEl) divineBadgeEl.textContent = `AEGIS +25% DEF: ${dRem}s`; }
  else divineBadgeEl?.classList.add('hidden');
  const sRem = getShadowRemainingSec();
  if (sRem > 0 && isLoggedIn && !isDead && !isDying && activeClass.id === 'assassin') { shadowBadgeEl?.classList.remove('hidden'); if (shadowBadgeEl) shadowBadgeEl.textContent = `SHADOW STEP (2x CRIT): ${sRem}s`; }
  else shadowBadgeEl?.classList.add('hidden');
  updateServerButtonUI(); updateDuelBannerUI(); updateSpectatorUI(); updateBiomeTrackerUI();
}

function setCdButtonState(btnEl, state, fillPct, labelText) {
  if (!btnEl) return;
  btnEl.dataset.state = state;
  btnEl.style.setProperty('--cd-fill', `${Math.max(0, Math.min(100, fillPct)).toFixed(1)}%`);
  const span = btnEl.querySelector('.cd-btn-label');
  if (span) span.textContent = labelText; else btnEl.textContent = labelText;
}

function syncBlockButtonUI() {
  const pct = getShieldReductionPct(player.level, activeClass.id);
  const cap = activeClass.id === 'paladin' ? PALADIN_SHIELD_CAP_PCT : SHIELD_CAP_PCT;
  if (player.blockTimer > 0) { shieldLabelEl.textContent = `Shield ON (${pct}%): ${player.blockTimer.toFixed(1)}s`; shieldLabelEl.style.color = '#38bdf8'; setCdButtonState(btnBlock, 'active', 100, `SHD ${player.blockTimer.toFixed(1)}s`); }
  else if (player.blockCooldownTimer > 0) { const fillPct = (1 - player.blockCooldownTimer / BLOCK_COOLDOWN_SEC) * 100; shieldLabelEl.textContent = `Shield CD: ${player.blockCooldownTimer.toFixed(1)}s`; shieldLabelEl.style.color = '#94a3b8'; setCdButtonState(btnBlock, 'cooldown', fillPct, `CD ${player.blockCooldownTimer.toFixed(1)}s`); }
  else { const evaTag = activeClass.id === 'assassin' ? ` · ${Math.round(getAssassinEvasionChance() * 100)}% Eva` : ''; shieldLabelEl.textContent = `Shield: ${pct}%${pct >= cap ? ' MAX' : ''}${evaTag}`; shieldLabelEl.style.color = activeClass.id === 'paladin' ? '#facc15' : activeClass.id === 'assassin' ? '#fb7185' : '#60a5fa'; setCdButtonState(btnBlock, 'ready', 100, 'BLOCK'); }
}

function syncPaladinSkillUI() {
  const isPal = activeClass.id === 'paladin';
  btnPaladinSkill?.classList.toggle('hidden', !(isPal && touchMode && !isAnyMenuOpen() && !isSpectating));
  hudPaladinSkillBtn?.classList.toggle('hidden', !isPal || touchMode);
  if (!isPal) return;
  const now = Date.now(), buffRem = Math.max(0, (divineBuffUntil - now) / 1000), cdRem = Math.max(0, (paladinSkillReadyAt - now) / 1000);
  if (buffRem > 0) { setCdButtonState(btnPaladinSkill, 'active', 100, `AEG ${Math.ceil(buffRem)}s`); setCdButtonState(hudPaladinSkillBtn, 'active', 100, `Aegis Active (${Math.ceil(buffRem)}s)`); }
  else if (cdRem > 0) { const f = (1 - cdRem / PALADIN_SKILL_COOLDOWN_SEC) * 100; setCdButtonState(btnPaladinSkill, 'cooldown', f, `CD ${Math.ceil(cdRem)}s`); setCdButtonState(hudPaladinSkillBtn, 'cooldown', f, `Divine Aegis (${Math.ceil(cdRem)}s)`); }
  else { setCdButtonState(btnPaladinSkill, 'ready', 100, 'AEGIS'); setCdButtonState(hudPaladinSkillBtn, 'ready', 100, 'Divine Aegis (R)'); }
}

function syncAssassinSkillUI() {
  const isAss = activeClass.id === 'assassin';
  btnAssassinSkill?.classList.toggle('hidden', !(isAss && touchMode && !isAnyMenuOpen() && !isSpectating));
  hudAssassinSkillBtn?.classList.toggle('hidden', !isAss || touchMode);
  if (!isAss) return;
  const now = Date.now(), sRem = Math.max(0, (shadowStepUntil - now) / 1000), cdRem = Math.max(0, (assassinSkillReadyAt - now) / 1000);
  if (sRem > 0) { setCdButtonState(btnAssassinSkill, 'active', 100, `STL ${Math.ceil(sRem)}s`); setCdButtonState(hudAssassinSkillBtn, 'active', 100, `Shadow Step (${Math.ceil(sRem)}s)`); }
  else if (cdRem > 0) { const f = (1 - cdRem / ASSASSIN_SKILL_COOLDOWN_SEC) * 100; setCdButtonState(btnAssassinSkill, 'cooldown', f, `CD ${Math.ceil(cdRem)}s`); setCdButtonState(hudAssassinSkillBtn, 'cooldown', f, `Shadow Step (${Math.ceil(cdRem)}s)`); }
  else { setCdButtonState(btnAssassinSkill, 'ready', 100, 'STEALTH'); setCdButtonState(hudAssassinSkillBtn, 'ready', 100, 'Shadow Step (R)'); }
}

function renderQuestTrackerUI() {
  const show = Boolean(isLoggedIn && hasChosenClass && !authOpen && !isDead && !isDying && !inActiveDuel && !isSpectating && activeQuest);
  if (!show || !ALL_QUEST_DEFS[activeQuest.id]) { questTrackerEl.classList.add('hidden'); return; }
  const def = ALL_QUEST_DEFS[activeQuest.id], ready = activeQuest.progress >= def.targetCount, pct = Math.min(100, (activeQuest.progress / def.targetCount) * 100);
  questTrackerEl.classList.remove('hidden'); questTrackerEl.classList.toggle('ready', ready);
  questTrackerEl.innerHTML = `<span class="quest-tracker-title">${ready ? 'RETURN TO ELDER ALDRIC' : def.title}</span><span class="quest-tracker-sub">${activeQuest.progress} / ${def.targetCount} ${def.targetLabel}</span><span class="quest-tracker-sub" style="color:#fde68a;">Reward: ${def.coinReward} Coins · ${def.xpReward} XP</span><div class="quest-progress-track"><div class="quest-progress-fill${ready ? ' ready' : ''}" style="width:${pct}%;"></div></div>`;
}

function renderQuestUI() {
  const resetInStr = formatCountdown(getMsUntilNextQuestRefresh()), ready = isActiveQuestReady();
  questStatusPillEl.classList.toggle('ready', ready);
  if (activeQuest && ALL_QUEST_DEFS[activeQuest.id]) {
    const def = ALL_QUEST_DEFS[activeQuest.id], pct = Math.min(100, (activeQuest.progress / def.targetCount) * 100);
    questStatusPillEl.textContent = ready ? 'Ready to Claim!' : 'In Progress';
    questActiveBoxEl.classList.remove('hidden'); questActiveBoxEl.classList.toggle('ready', ready); questActiveBoxEl.innerHTML = '';
    const pin = document.createElement('span'); pin.className = 'quest-poster-pin'; pin.style.setProperty('--pin-col', ready ? '#22c55e' : '#f59e0b');
    const topRow = document.createElement('div'); topRow.className = 'quest-active-row';
    const info = document.createElement('div'); info.className = 'quest-card-info';
    info.innerHTML = `<span class="quest-active-tag">${ready ? 'Bounty Complete' : 'Active Bounty'}</span><div class="quest-card-header"><span class="quest-card-title">${def.title}</span></div><p class="quest-card-desc" style="margin:3px 0 4px;">${activeQuest.progress} / ${def.targetCount} ${def.targetLabel}</p><span class="quest-card-reward">Reward: ${def.coinReward} Coins · ${def.xpReward} XP</span><div class="quest-progress-track"><div class="quest-progress-fill${ready ? ' ready' : ''}" style="width:${pct}%;"></div></div>`;
    const actions = document.createElement('div'); actions.className = 'quest-card-actions'; actions.style.flexDirection = 'column';
    if (ready) { const b = document.createElement('button'); b.type = 'button'; b.className = 'quest-btn claim'; b.textContent = 'Claim Reward'; b.onclick = () => sendActionOrWarn({ type: 'claim_quest' }, setQuestMsg); actions.appendChild(b); }
    const ab = document.createElement('button'); ab.type = 'button'; ab.className = 'quest-btn abandon'; ab.textContent = 'Abandon'; ab.onclick = () => sendActionOrWarn({ type: 'abandon_quest' }, setQuestMsg); actions.appendChild(ab);
    topRow.append(info, actions); questActiveBoxEl.append(pin, topRow);
  } else { questStatusPillEl.textContent = `Refresh ${resetInStr}`; questActiveBoxEl.classList.add('hidden'); questActiveBoxEl.innerHTML = ''; }
  questListEl.innerHTML = '';
  const listIds = availableQuests.filter((id) => Boolean(ALL_QUEST_DEFS[id]));
  const defs = (listIds.length > 0 ? listIds : V13_QUEST_IDS).map((id) => ALL_QUEST_DEFS[id]).filter(Boolean);
  const pinColors = ['#ef4444', '#3b82f6', '#f59e0b', '#a855f7', '#22c55e'];
  const paperTones = ['#fef3c7', '#fde68a', '#fef9c3', '#fdf1c8', '#fde68a'];
  const tilts = ['-1.4deg', '1.1deg', '-0.9deg', '1.3deg', '-1.1deg', '0.8deg'];
  defs.forEach((def, idx) => {
    const isCur = activeQuest?.id === def.id, isDone = completedQuests.includes(def.id);
    const card = document.createElement('div');
    card.className = `quest-poster${isCur ? ' active' : ''}${isDone ? ' completed' : ''}`;
    card.style.setProperty('--pin-col', isDone ? '#22c55e' : pinColors[idx % pinColors.length]);
    card.style.setProperty('--paper-bg', paperTones[idx % paperTones.length]);
    card.style.setProperty('--tilt', tilts[idx % tilts.length]);
    const regTag = def.region ? `<div class="quest-poster-region">${def.region}</div>` : '';
    card.innerHTML = `<span class="quest-poster-pin"></span>${regTag}<div class="quest-card-header"><span class="quest-card-title">${def.title}</span>${isDone ? '<span class="quest-done-tag">DONE</span>' : ''}</div><div class="quest-poster-rule"></div><p class="quest-card-desc">${def.desc}</p>`;
    const foot = document.createElement('div'); foot.className = 'quest-poster-foot';
    const rew = document.createElement('span'); rew.className = 'quest-card-reward'; rew.textContent = `${def.coinReward} Coins · ${def.xpReward} XP`;
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'quest-btn';
    if (isCur && ready) { btn.className = 'quest-btn claim'; btn.textContent = 'Claim Reward'; btn.onclick = () => sendActionOrWarn({ type: 'claim_quest' }, setQuestMsg); }
    else if (isCur) { btn.disabled = true; btn.textContent = 'Pinned · Active'; }
    else if (isDone) { btn.disabled = true; btn.textContent = 'Completed (20m)'; }
    else if (activeQuest) { btn.disabled = true; btn.textContent = 'Finish Active'; }
    else { btn.className = 'quest-btn accept'; btn.textContent = 'Take Bounty'; btn.onclick = () => sendActionOrWarn({ type: 'accept_quest', questId: def.id }, setQuestMsg); }
    foot.append(rew, btn); card.appendChild(foot); questListEl.appendChild(card);
  });
}

function renderPetPanel() {
  if (!petPanelEl || !petListEl || !petCountLabelEl) return;
  const isTamer = activeClass.id === 'tamer';
  const show = pets.length > 0 || isTamer;
  petPanelEl.classList.toggle('hidden', !show);
  if (!show) return;

  petCountLabelEl.textContent = isTamer ? `${pets.length} / ${MAX_PETS}` : `${pets.length} / ${MAX_PETS} · STORED (Equip Tamer)`;
  const sig = `${isTamer ? 1 : 0}|${inActiveDuel ? 1 : 0}|${pets.map((p) => `${p.id}:${p.summoned ? 1 : 0}:${p.recalling ? 1 : 0}`).join(',')}`;

  if (petListEl.dataset.sig === sig) {
    for (const pet of pets) {
      const row = petListEl.querySelector(`[data-pet-row="${pet.id}"]`);
      if (!row) continue;
      const hpText = row.querySelector('.pet-hp-text'), hpBar = row.querySelector('.pet-hp-bar');
      const pct = Math.max(0, Math.min(100, (pet.hp / Math.max(1, pet.maxHp)) * 100));
      if (hpText) hpText.textContent = `${Math.round(pet.hp)} / ${pet.maxHp} HP`;
      if (hpBar) hpBar.style.width = `${pct}%`;
    }
    return;
  }

  petListEl.dataset.sig = sig;
  petListEl.innerHTML = '';
  if (pets.length === 0) {
    const empty = document.createElement('p'); empty.className = 'inv-detail-empty'; empty.style.margin = '0';
    empty.textContent = 'No tamed pets yet. Defeat mobs with a Tamer Staff — pets keep their real mob abilities!';
    petListEl.appendChild(empty); return;
  }

  for (const pet of pets) {
    const isOut = isTamer && pet.summoned !== false;
    const row = document.createElement('div');
    row.dataset.petRow = pet.id;
    row.style.cssText = `display:flex; align-items:center; justify-content:space-between; gap:6px; padding:6px 8px; background:rgba(15,23,42,0.78); border:1px solid ${isOut ? '#34d399' : '#334155'}; border-radius:6px;`;
    const pct = Math.max(0, Math.min(100, (pet.hp / Math.max(1, pet.maxHp)) * 100));

    const info = document.createElement('div');
    info.style.flex = '1';
    const tag = !isTamer ? '[STORED]' : pet.recalling ? '[RETURNING...]' : isOut ? '[ACTIVE]' : '[STORED]';
    info.innerHTML =
      `<div style="display:flex; justify-content:space-between; font-size:11px; color:${isOut ? '#6ee7b7' : '#94a3b8'}; font-weight:700; margin-bottom:3px;">` +
      `<span>${pet.label} <span style="color:#38bdf8; font-size:10px;">${tag}</span></span>` +
      `<span class="pet-hp-text" style="color:#e2e8f0;">${Math.round(pet.hp)} / ${pet.maxHp} HP</span>` +
      `</div>` +
      `<div style="width:100%; height:5px; background:#1e293b; border-radius:2px; overflow:hidden;">` +
      `<div class="pet-hp-bar" style="width:${pct}%; height:100%; background:${isOut ? '#34d399' : '#64748b'};"></div>` +
      `</div>`;

    const btnWrap = document.createElement('div');
    btnWrap.style.cssText = 'display:flex; gap:4px; flex-shrink:0;';

    if (isTamer) {
      if (pet.summoned === false) {
        const sumBtn = document.createElement('button');
        sumBtn.type = 'button'; sumBtn.className = 'inv-action-btn use'; sumBtn.style.padding = '4px 7px';
        sumBtn.textContent = 'Summon';
        sumBtn.onclick = (e) => { e.stopPropagation(); sendInventoryAction({ type: 'summon_pet', petId: pet.id }); };
        btnWrap.appendChild(sumBtn);
      } else {
        const recBtn = document.createElement('button');
        recBtn.type = 'button'; recBtn.className = 'inv-action-btn equip'; recBtn.style.padding = '4px 7px';
        recBtn.disabled = Boolean(pet.recalling);
        recBtn.textContent = pet.recalling ? 'Returning' : 'Call Back';
        recBtn.onclick = (e) => { e.stopPropagation(); sendInventoryAction({ type: 'recall_pet', petId: pet.id }); };
        btnWrap.appendChild(recBtn);
      }
    }

    const untameBtn = document.createElement('button');
    untameBtn.type = 'button'; untameBtn.className = 'inv-action-btn drop'; untameBtn.style.padding = '4px 7px';
    untameBtn.disabled = inActiveDuel; untameBtn.textContent = 'Untame';
    untameBtn.onclick = (e) => { e.stopPropagation(); sendInventoryAction({ type: 'untame_pet', petId: pet.id }); };
    btnWrap.appendChild(untameBtn);

    row.append(info, btnWrap);
    petListEl.appendChild(row);
  }
}

function activateHotbarSlot(slotIdx) {
  if (!isLoggedIn || isDead || isDying || authOpen || duelModal.isOpen() || isSpectating || !hasChosenClass) return;
  const uid = player.hotbar?.[slotIdx]; if (!uid) return;
  const entry = player.inventory.find((i) => i.uid === uid), def = entry ? ITEM_DEFS[entry.itemId] : null;
  if (!entry || !def) return;
  if (def.type === 'consumable') {
    if (def.effect === 'heal' && player.hp >= player.maxHp) { spawnPopup(player.x + player.w / 2, player.y - 38, 'HP FULL', '#94a3b8'); return; }
    sendWs({ type: 'use_item', uid });
  } else if (canEquipOwnedItem(activeClass.id, entry)) {
    sendWs({ type: 'use_item', uid });
  } else {
    spawnPopup(player.x + player.w / 2, player.y - 38, 'WRONG CLASS', '#fca5a5');
  }
}

function renderHotbarUI() {
  const show = isLoggedIn && hasChosenClass && !authOpen && !isDead && !isDying && !storeMenuOpen && !duelModal.isOpen() && !isSpectating && !worldMapOpen && !safeTown.isFountainOpen();
  hotbarEl.classList.toggle('hidden', !show);
  if (!show) return;
  hotbarEl.innerHTML = '';
  for (let i = 0; i < HOTBAR_SLOTS; i += 1) {
    const uid = player.hotbar?.[i] || null, entry = uid ? player.inventory.find((it) => it.uid === uid) : null, def = entry ? ITEM_DEFS[entry.itemId] : null;
    const isEq = Boolean(uid && (player.equipped.weapon === uid || player.equipped.armor === uid));
    const potClass = def?.type === 'consumable' ? (def.effect === 'speed' ? ' speed-potion' : def.effect === 'invisibility' ? ' invis-potion' : ' potion') : '';
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = `hotbar-slot${isEq ? ' equipped' : ''}${potClass}`;
    btn.title = def ? `${def.name} (${i + 1})` : `Empty Slot ${i + 1}`;
    btn.innerHTML = def ? `<span class="hotbar-key">${i + 1}</span>${getItemSvg(entry.itemId, 28)}${(entry.qty || 1) > 1 ? `<span class="hotbar-qty">x${entry.qty}</span>` : ''}` : `<span class="hotbar-key">${i + 1}</span><span class="hotbar-empty">-</span>`;
    btn.onclick = () => activateHotbarSlot(i);
    hotbarEl.appendChild(btn);
  }
}

function syncLockOverlay(overlayEl, reqEl, unlocked, reqLvl, reqCoins, className) {
  if (!overlayEl || !reqEl) return;
  const canUnlock = player.level >= reqLvl && player.coins >= reqCoins;
  overlayEl.classList.toggle('hidden', unlocked);
  overlayEl.classList.toggle('can-unlock', !unlocked && canUnlock);
  if (!unlocked) {
    const titleEl = overlayEl.querySelector('.wizard-lock-title');
    if (titleEl) titleEl.textContent = canUnlock ? 'CLICK TO UNLOCK' : 'LOCKED';
    reqEl.textContent = canUnlock ? `Spend ${reqCoins} Coins to unlock ${className}` : `Requires LVL ${reqLvl} (${player.level}/${reqLvl}) & ${reqCoins} Coins (${player.coins}/${reqCoins})`;
  }
}

function syncClassModalUI() {
  const isStarterPick = !hasChosenClass;
  closeMenuBtn.classList.toggle('hidden', isStarterPick);
  if (!isStarterPick) closeMenuBtn.textContent = classMenuFromLogin ? `Keep ${activeClass.name} (Play)` : 'Close';
  classModalDescEl.textContent = isStarterPick
    ? 'Start as Basic Swordsman, or unlock Archer, Wizard, Tamer, Paladin & Assassin forever!'
    : 'Unlocked classes stay forever and keep your level & XP. Archer (2) · Wizard (5) · Tamer (10) · Paladin (15) · Assassin (20).';
  syncLockOverlay(archerLockOverlayEl, archerReqTextEl, archerUnlocked, ARCHER_UNLOCK_LEVEL, ARCHER_UNLOCK_COINS, 'Archer');
  syncLockOverlay(wizardLockOverlayEl, wizardReqTextEl, wizardUnlocked, WIZARD_UNLOCK_LEVEL, WIZARD_UNLOCK_COINS, 'Wizard');
  syncLockOverlay(tamerLockOverlayEl, tamerReqTextEl, tamerUnlocked, TAMER_UNLOCK_LEVEL, TAMER_UNLOCK_COINS, 'Tamer');
  syncLockOverlay(paladinLockOverlayEl, paladinReqTextEl, paladinUnlocked, PALADIN_UNLOCK_LEVEL, PALADIN_UNLOCK_COINS, 'Paladin');
  syncLockOverlay(assassinLockOverlayEl, assassinReqTextEl, assassinUnlocked, ASSASSIN_UNLOCK_LEVEL, ASSASSIN_UNLOCK_COINS, 'Assassin');
  document.querySelectorAll('.class-card').forEach((card) => card.classList.toggle('selected', hasChosenClass && card.dataset.class === activeClass.id));
}

function renderInventoryUI() {
  const eqW = getEquippedItem('weapon'), eqA = getEquippedItem('armor');
  const unequippedItems = player.inventory.filter((item) => item.uid !== player.equipped.weapon && item.uid !== player.equipped.armor);
  invBagCountEl.textContent = `${player.inventory.length} / ${MAX_BAG_ITEMS}`;

  invEquippedWeaponEl.classList.toggle('selected', Boolean(eqW && selectedInvKey === eqW.uid));
  invEquippedWeaponEl.innerHTML = eqW ? `<div class="slot-icon">${getItemSvg(eqW.itemId, 28)}</div><div class="slot-text"><span class="slot-kind">Weapon</span><span class="slot-name">${eqW.def.name}</span></div>` : `<div class="slot-icon">${getItemSvg('', 24)}</div><div class="slot-text"><span class="slot-kind">Weapon</span><span class="slot-name empty">Empty (Fists)</span></div>`;
  invEquippedWeaponEl.onclick = () => { selectedInvKey = eqW ? eqW.uid : null; renderInventoryUI(); };

  invEquippedArmorEl.classList.toggle('selected', Boolean(eqA && selectedInvKey === eqA.uid));
  invEquippedArmorEl.innerHTML = eqA ? `<div class="slot-icon">${getItemSvg(eqA.itemId, 28)}</div><div class="slot-text"><span class="slot-kind">Armor</span><span class="slot-name">${eqA.def.name}</span></div>` : `<div class="slot-icon">${getItemSvg('', 24)}</div><div class="slot-text"><span class="slot-kind">Armor</span><span class="slot-name empty">None (0%)</span></div>`;
  invEquippedArmorEl.onclick = () => { selectedInvKey = eqA ? eqA.uid : null; renderInventoryUI(); };

  renderPetPanel();
  invBagGridEl.innerHTML = '';
  const hasCoins = player.coins > 0;
  if (!hasCoins && unequippedItems.length === 0) {
    invBagGridEl.innerHTML = '<div class="inv-empty-bag">Bag is empty. Equipped gear is shown above.</div>';
  } else {
    if (hasCoins) {
      const cb = document.createElement('button'); cb.type = 'button'; cb.className = `inv-item-card coin-card${selectedInvKey === 'coin' ? ' selected' : ''}`;
      cb.innerHTML = `<span class="inv-item-badge coin">x${player.coins}</span>${getItemSvg('coin', 28)}<span class="inv-item-name">Coins</span><span class="inv-item-class">Currency</span>`;
      cb.onclick = () => { selectedInvKey = 'coin'; renderInventoryUI(); };
      invBagGridEl.appendChild(cb);
    }
    for (const item of unequippedItems) {
      const def = ITEM_DEFS[item.itemId]; if (!def) continue;
      const rar = RARITY_META[def.rarity || 'common'] || RARITY_META.common;
      const wrongClass = Boolean(def.classReq && def.classReq !== activeClass.id);
      const reqName = def.classReq ? CLASSES[def.classReq]?.shortName || def.classReq : rar.label;
      const hbIdx = player.hotbar.indexOf(item.uid);
      const badgeHtml = wrongClass ? '<span class="inv-item-badge locked">CLASS</span>' : (item.qty || 1) > 1 ? `<span class="inv-item-badge coin">x${item.qty}</span>` : hbIdx !== -1 ? `<span class="inv-item-badge">#${hbIdx + 1}</span>` : '';
      const btn = document.createElement('button'); btn.type = 'button';
      btn.className = `inv-item-card${selectedInvKey === item.uid ? ' selected' : ''}${wrongClass ? ' locked' : ''}`;
      btn.style.borderColor = selectedInvKey === item.uid ? '#38bdf8' : rar.color;
      btn.innerHTML = `${badgeHtml}${getItemSvg(item.itemId, 28)}<span class="inv-item-name" style="color:${rar.color};">${def.name}</span><span class="inv-item-class">${reqName}</span>`;
      btn.onclick = () => { selectedInvKey = item.uid; renderInventoryUI(); };
      invBagGridEl.appendChild(btn);
    }
  }
  renderInventoryDetail();
}

function renderInventoryDetail() {
  invDetailActionsEl.innerHTML = '';
  if (selectedInvKey === 'coin' && player.coins > 0) {
    invDetailEmptyEl.classList.add('hidden'); invDetailContentEl.classList.remove('hidden');
    invDetailIconEl.innerHTML = getItemSvg('coin', 34);
    invDetailNameEl.textContent = `Gold Coins (x${player.coins})`;
    invDetailMetaEl.textContent = 'CURRENCY'; invDetailMetaEl.className = 'inv-detail-meta';
    invDetailDescEl.textContent = inFountainCircle
      ? 'Standing on the Grand Fountain mosaic — dropping coins tosses them into the Wishing Fountain!'
      : 'Used for shops, class unlocks, player trades, marketplace & duel wagers.';
    if (!inActiveDuel) {
      const d1 = document.createElement('button'); d1.className = 'inv-action-btn drop'; d1.textContent = inFountainCircle ? 'Toss 1c' : 'Drop 1'; d1.onclick = () => sendInventoryAction({ type: 'drop_coin', amount: 1 }); invDetailActionsEl.appendChild(d1);
      if (player.coins > 1) { const da = document.createElement('button'); da.className = 'inv-action-btn drop'; da.textContent = inFountainCircle ? `Toss All (${player.coins}c)` : `Drop All (${player.coins})`; da.onclick = () => sendInventoryAction({ type: 'drop_coin', amount: player.coins }); invDetailActionsEl.appendChild(da); }
    }
    return;
  }
  const entry = selectedInvKey ? player.inventory.find((i) => i.uid === selectedInvKey) : null;
  const def = entry ? ITEM_DEFS[entry.itemId] : null;
  if (!entry || !def) { selectedInvKey = null; invDetailEmptyEl.classList.remove('hidden'); invDetailContentEl.classList.add('hidden'); return; }
  const rar = RARITY_META[def.rarity || 'common'] || RARITY_META.common;
  const wrongClass = Boolean(def.classReq && def.classReq !== activeClass.id);
  const reqFull = def.classReq ? CLASSES[def.classReq]?.name || def.classReq : 'All Classes';
  const isEq = player.equipped.weapon === entry.uid || player.equipped.armor === entry.uid;

  invDetailEmptyEl.classList.add('hidden'); invDetailContentEl.classList.remove('hidden');
  invDetailIconEl.innerHTML = getItemSvg(entry.itemId, 34);
  invDetailNameEl.textContent = (entry.qty || 1) > 1 ? `${def.name} (x${entry.qty})` : def.name;
  invDetailNameEl.style.color = rar.color;
  invDetailMetaEl.textContent = `${rar.label.toUpperCase()} · ${wrongClass ? `${reqFull} Only` : isEq ? 'EQUIPPED' : isItemTradable(entry) ? 'TRADABLE' : 'BOUND'}`;
  invDetailMetaEl.className = `inv-detail-meta${wrongClass ? ' locked' : ''}`;
  invDetailDescEl.textContent = `${def.desc}${entry.source ? ` [Origin: ${entry.source}]` : ''}`;

  if (def.type === 'consumable') {
    const b = document.createElement('button'); b.className = 'inv-action-btn use';
    b.textContent = def.effect === 'speed' ? `Drink (+35% SPD · ${def.durationSec || SPEED_POTION_DURATION_SEC}s)` : def.effect === 'invisibility' ? `Drink (${def.durationSec || INVIS_POTION_DURATION_SEC}s Invis)` : `Use (+${def.healAmount || 25} HP)`;
    b.onclick = () => sendInventoryAction({ type: 'use_item', uid: entry.uid });
    invDetailActionsEl.appendChild(b);
  } else if (def.type === 'weapon' || def.type === 'armor') {
    if (wrongClass) {
      const b = document.createElement('button'); b.className = 'inv-action-btn'; b.disabled = true; b.textContent = `Requires ${CLASSES[def.classReq]?.shortName || reqFull}`; invDetailActionsEl.appendChild(b);
    } else if (isEq) {
      const b = document.createElement('button'); b.className = 'inv-action-btn'; b.textContent = 'Unequip'; b.onclick = () => sendInventoryAction({ type: 'unequip_slot', slot: def.type }); invDetailActionsEl.appendChild(b);
    } else {
      const b = document.createElement('button'); b.className = 'inv-action-btn equip'; b.textContent = def.type === 'armor' ? 'Wear' : 'Equip'; b.onclick = () => sendInventoryAction({ type: 'equip_item', uid: entry.uid, itemId: entry.itemId, slot: def.type }); invDetailActionsEl.appendChild(b);
    }
  }
  if (!wrongClass && (def.type === 'weapon' || def.type === 'armor' || def.type === 'consumable')) {
    for (let slot = 0; slot < HOTBAR_SLOTS; slot += 1) {
      const bound = player.hotbar[slot] === entry.uid;
      const b = document.createElement('button'); b.className = `inv-action-btn${bound ? ' equip' : ''}`; b.textContent = bound ? `Unbind #${slot + 1}` : `Slot ${slot + 1}`;
      b.onclick = () => sendInventoryAction({ type: 'set_hotbar', slot, uid: bound ? null : entry.uid });
      invDetailActionsEl.appendChild(b);
    }
  }
  if (!inActiveDuel && isItemTradable(entry)) {
    const dropBtn = document.createElement('button'); dropBtn.className = 'inv-action-btn drop'; dropBtn.textContent = 'Drop';
    dropBtn.onclick = () => sendInventoryAction({ type: 'drop_item', uid: entry.uid });
    invDetailActionsEl.appendChild(dropBtn);
  }
}

// --- Multi-Server Switching ---
function switchToServer(sId, sName) {
  if (inActiveDuel || duelModal.isOpen() || isSpectating) { setServerMsg('Leave duel / spectator first.', true); return; }
  if (isInCombat()) { setServerMsg(`Cannot switch in combat (${getCombatRemainingSec()}s).`, true); return; }
  const cdRem = getServerSwitchRemainingSec();
  if (cdRem > 0) { setServerMsg(`Server cooldown (${cdRem}s left).`, true); return; }

  safeTown.unsit(true);
  serverSwitchCooldownUntil = Date.now() + SERVER_SWITCH_COOLDOWN_MS;
  try { sessionStorage.setItem(SERVER_SWITCH_CD_KEY, String(serverSwitchCooldownUntil)); } catch {}
  selectedServerId = sId; currentServerName = sName;
  setServerMenuOpen(false); clearTransientCombatState();
  const savedPos = loadLastPosition();
  player.x = savedPos ? savedPos.x : SPAWN_POS.x;
  player.y = savedPos ? savedPos.y : SPAWN_POS.y;
  hasRestoredPosition = true; player.vx = 0; player.vy = 0; player.walkPhase = 0;
  input.up = false; input.down = false; input.left = false; input.right = false; input.attack = false; input.block = false;
  spawnProtectedUntil = Date.now() + SPAWN_PROTECTION_MS; wasSpawnProtected = true;
  remotePlayers.clear(); mobs.clear(); droppedCoins.clear(); droppedItems.clear(); arenaBorder = null;
  updateServerButtonUI(); connectArenaSocket();
  spawnPopup(player.x + player.w / 2, player.y - 42, `JOINED ${sName.toUpperCase()} · SAFE TOWN`, '#38bdf8');
}

async function fetchAndRenderServers() {
  if (!serverListEl) return;
  serverListEl.innerHTML = '<p class="inv-detail-empty" style="margin:0;">Loading servers...</p>';
  setServerMsg('');
  try {
    const httpBase = ARENA_WS_URL.replace(/^wss:/, 'https:').replace(/^ws:/, 'http:').replace(/\/ws$/, '');
    const res = await fetch(`${httpBase}/servers`, { cache: 'no-store' });
    const data = await res.json();
    serverListEl.innerHTML = '';
    for (const s of Array.isArray(data.servers) ? data.servers : []) {
      const isCurrent = s.id === selectedServerId || s.name === currentServerName;
      const btn = document.createElement('button'); btn.type = 'button';
      btn.className = `server-row-btn${isCurrent ? ' current' : ''}`; btn.disabled = Boolean(s.full && !isCurrent);
      const capClass = s.full ? 'full' : s.players >= (s.balanceThreshold || 25) ? 'busy' : '';
      btn.innerHTML = `<span>${s.name}</span><span class="server-cap-tag ${capClass}">${isCurrent ? 'CURRENT' : s.full ? 'FULL' : `${s.players} / ${s.maxPlayers}`}</span>`;
      btn.onclick = () => { if (isCurrent) setServerMenuOpen(false); else switchToServer(s.id, s.name); };
      serverListEl.appendChild(btn);
    }
  } catch {
    serverListEl.innerHTML = '<p class="inv-detail-empty" style="margin:0;">Could not load server list. Try Refresh.</p>';
  }
}

function setServerMenuOpen(open) {
  if (open && (inActiveDuel || duelModal.isOpen() || isSpectating)) { spawnPopup(player.x + player.w / 2, player.y - 42, 'LEAVE DUEL / SPECTATOR FIRST', '#f87171'); return; }
  if (open && isInCombat()) { spawnPopup(player.x + player.w / 2, player.y - 42, `NO SERVER SWITCH IN COMBAT (${getCombatRemainingSec()}s)`, '#f87171'); return; }
  if (open && getServerSwitchRemainingSec() > 0) { spawnPopup(player.x + player.w / 2, player.y - 42, `SERVER COOLDOWN: ${getServerSwitchRemainingSec()}s`, '#fbbf24'); return; }
  if (!isLoggedIn || authOpen || wsKicked || isDead || isDying || !hasChosenClass) { closeSubMenus(); refreshCursorState(); return; }
  const next = Boolean(open); closeSubMenus(); serverMenuOpen = next;
  if (serverMenuOpen) { serverMenuEl?.classList.remove('hidden'); fetchAndRenderServers(); }
  refreshCursorState();
}

function setWorldMapOpen(open) {
  if (!isLoggedIn || authOpen || isDead || isDying || !hasChosenClass) { worldMapOpen = false; worldmapMenuEl?.classList.add('hidden'); return; }
  const next = Boolean(open);
  if (next) closeSubMenus();
  worldMapOpen = next;
  worldmapMenuEl?.classList.toggle('hidden', !worldMapOpen);
  refreshCursorState();
}

// --- Network & Entity Sync ---
function pruneStaleRemotePlayers() {
  const now = Date.now();
  for (const [id, rp] of remotePlayers.entries()) if (id === clientId || !rp || now - (rp.updatedAt || 0) > STALE_PLAYER_MS) remotePlayers.delete(id);
}

function updateLobbyStatus() {
  if (!mpStatusEl) return;
  if (!isLoggedIn || !profile?.username) { mpStatusEl.textContent = 'Sign in required'; mpStatusEl.style.color = '#e2e8f0'; return; }
  if (!ARENA_WS_URL) { mpStatusEl.textContent = 'Missing WS URL'; mpStatusEl.style.color = '#fca5a5'; return; }
  if (wsKicked) { mpStatusEl.textContent = 'Signed in elsewhere'; mpStatusEl.style.color = '#fca5a5'; return; }
  if (!wsConnected) { mpStatusEl.textContent = mpLastError ? `World · ${mpLastError}` : 'Connecting...'; mpStatusEl.style.color = '#fde68a'; return; }
  if (serverOutdated) { mpStatusEl.textContent = 'OLD SERVER · Deploy v13.0'; mpStatusEl.style.color = '#fca5a5'; return; }
  pruneStaleRemotePlayers();
  mpStatusEl.textContent = `${currentServerName} · ${remotePlayers.size + 1}/40 online`;
  mpStatusEl.style.color = '#e2e8f0';
}

function upsertRemotePlayer(id, rp) {
  if (!id || id === clientId || !rp) return;
  const prev = remotePlayers.get(id);
  const becameDead = Boolean(rp.dead) && !prev?.dead;
  const nextClassId = rp.classId ?? prev?.classId ?? 'basic_swordsman';
  remotePlayers.set(id, {
    ...prev, ...rp, classId: nextClassId,
    renderX: prev?.renderX ?? rp.x, renderY: prev?.renderY ?? rp.y,
    renderAim: prev?.renderAim ?? rp.aimAngle ?? 0, renderWalk: prev?.renderWalk ?? rp.walkPhase ?? 0,
    useAimAngle: Boolean(rp.useAimAngle ?? prev?.useAimAngle ?? false),
    dead: Boolean(rp.dead), inDuel: Boolean(rp.inDuel), sitting: Boolean(rp.sitting), webHp: Number(rp.webHp) || 0,
    speedBoosted: Boolean(rp.speedBoosted), invisible: Boolean(rp.invisible), shadowStepped: Boolean(rp.shadowStepped),
    divineBuffed: Boolean(rp.divineBuffed), poisoned: Boolean(rp.poisoned),
    pets: nextClassId === 'tamer' && Array.isArray(rp.pets) ? mergePetsList(prev?.pets, rp.pets) : nextClassId === 'tamer' ? (prev?.pets || []) : [],
    deathAnim: becameDead ? 0 : rp.dead ? (prev?.deathAnim ?? REMOTE_DEATH_ANIM_SEC) : 0,
    updatedAt: Date.now(),
  });
}

function upsertMob(m) {
  if (!m || !m.id) return;
  const prev = mobs.get(m.id);
  mobs.set(m.id, { ...prev, ...m, renderX: prev?.renderX ?? m.x, renderY: prev?.renderY ?? m.y, hopPhase: prev?.hopPhase ?? Math.random() * Math.PI * 2, hurtTimer: prev?.hurtTimer ?? 0, deathFade: m.alive ? 0 : (prev?.deathFade ?? 0.5) });
}
function upsertCoin(c) { if (!c?.id) return; const prev = droppedCoins.get(c.id); droppedCoins.set(c.id, { ...prev, ...c, value: ceilCoins(c.value), bobPhase: prev?.bobPhase ?? Math.random() * Math.PI * 2 }); }
function upsertDroppedItem(d) { if (!d?.id || !ITEM_DEFS[d.itemId]) return; const prev = droppedItems.get(d.id); droppedItems.set(d.id, { ...prev, ...d, qty: Math.max(1, Math.floor(Number(d.qty) || 1)), bobPhase: prev?.bobPhase ?? Math.random() * Math.PI * 2 }); }

function sendWs(obj) {
  if (!isLoggedIn || !ws || ws.readyState !== WebSocket.OPEN || wsKicked) return false;
  try { ws.send(JSON.stringify(obj)); return true; } catch { return false; }
}

function publishPlayerState(force = false) {
  if (!isLoggedIn || !profile?.username || wsKicked) return;
  const eqW = getEquippedItem('weapon'), eqA = getEquippedItem('armor');
  const payload = {
    type: 'state', id: clientId, accountId: profile.accountId, username: profile.username,
    x: Math.round(player.x), y: Math.round(player.y), vx: Number(player.vx.toFixed(1)), vy: Number(player.vy.toFixed(1)),
    hp: Number(player.hp.toFixed(1)), maxHp: player.maxHp, level: player.level, xp: player.xp, coins: ceilCoins(player.coins),
    dead: isDead || isDying, sitting: safeTown.isSitting() || isSpectating, facing: player.facing, classId: activeClass.id,
    weaponId: eqW ? eqW.itemId : null, armorId: eqA ? eqA.itemId : null,
    walkPhase: Number(player.walkPhase.toFixed(2)), aimAngle: Number(player.aimAngle.toFixed(3)),
    useAimAngle: Boolean(touchMode && hasTouchAimed), swingTimer: Number(player.swingTimer.toFixed(2)),
    block: isBlockingNow(), spawnProtected: isSpawnProtected(),
  };
  const sig = Object.values(payload).join(',');
  if (!force && sig === lastPublishedSig) return;
  if (sendWs(payload)) lastPublishedSig = sig;
}

function publishProjectile(proj) {
  if (isDead || isDying || isBlockingNow() || isSpectating || (!inActiveDuel && (isSpawnProtected() || isPlayerInSafeZone()))) return;
  sendWs({ type: 'projectile', kind: proj.kind, x: proj.x, y: proj.y, vx: proj.vx, vy: proj.vy, angle: proj.angle, damage: proj.damage, damageType: proj.damageType, radius: proj.radius, splashRadius: proj.splashRadius || 0, pierceLeft: proj.pierceLeft || 0, maxDist: proj.maxDist });
}

function publishHitToPlayer(rpId, rp, rawAmount, damageType, hitKind = 'projectile', isCrit = false, isAmbush = false) {
  if (isDead || isDying || isSpectating || !rpId || rpId === clientId || (hitKind === 'melee' && isBlockingNow())) return;
  if (inActiveDuel) { if (rpId !== duelOpponentId) return; }
  else {
    if (rp?.inDuel || isPartyMember(rp?.accountId) || isSpawnProtected() || isPlayerInSafeZone()) return;
    if (isPointInSafeZone((rp?.renderX ?? rp?.x ?? 0) + 16, (rp?.renderY ?? rp?.y ?? 0) + 20, 0)) return;
    tagCombat();
  }
  const hitId = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const tArmor = rp?.armorId ? (ITEM_DEFS[rp.armorId] || NO_ARMOR) : NO_ARMOR;
  let estDmg = rawAmount * (1 - (damageType === 'magical' ? tArmor.magicalReduction || 0 : tArmor.physicalReduction || 0));
  if (rp?.divineBuffed) estDmg *= 1 - PALADIN_BUFF_REDUCTION;
  const estBlocked = rp?.block ? getShieldReductionPct(rp.level || 1, rp.classId || '') : 0;
  if (estBlocked > 0) estDmg *= 1 - estBlocked / 100;
  spawnHitPopups((rp?.renderX ?? rp?.x ?? player.x) + 16, (rp?.renderY ?? rp?.y ?? player.y) - 8, Math.max(0, Math.round(estDmg * 10) / 10), estBlocked, damageType, hitId, isCrit, isAmbush);
  sendWs({ type: 'hit', hitId, targetId: rpId, amount: rawAmount, damageType, hitKind, isCrit: Boolean(isCrit) });
}

function publishPetHit(ownerId, pet, rawAmount, damageType, hitKind = 'projectile', isCrit = false, isAmbush = false) {
  if (!ownerId || ownerId === clientId || !pet || isDead || isDying || isSpectating || (hitKind === 'melee' && isBlockingNow())) return;
  if (inActiveDuel) { if (ownerId !== duelOpponentId) return; }
  else {
    const ownerRp = remotePlayers.get(ownerId);
    if (isPartyMember(ownerRp?.accountId) || isSpawnProtected() || isPlayerInSafeZone() || isPointInSafeZone(pet.renderX ?? pet.x, pet.renderY ?? pet.y, 0)) return;
    tagCombat();
  }
  const dmg = Math.max(0.5, Math.round(rawAmount * 10) / 10);
  pet.hurtTimer = 0.16;
  spawnPopup(pet.renderX ?? pet.x, (pet.renderY ?? pet.y) - 22, isAmbush ? `AMBUSH -${dmg}!` : isCrit ? `CRIT -${dmg}!` : `-${dmg}`, isCrit ? '#fb7185' : damageType === 'magical' ? '#c084fc' : '#facc15');
  sendWs({ type: 'pet_hit', ownerId, petId: pet.id, amount: dmg, damageType, hitKind, isCrit: Boolean(isCrit) });
}

function publishMobHit(mob, rawAmount, damageType, hitKind = 'projectile', isCrit = false, isAmbush = false) {
  if (inActiveDuel || isSpectating || !mob || !mob.alive || isDead || isDying || isSpawnProtected() || isPlayerInSafeZone() || (hitKind === 'melee' && isBlockingNow())) return;
  tagCombat();
  const dmg = Math.max(0, Math.round(rawAmount * 10) / 10);
  mob.hurtTimer = 0.16;
  spawnPopup(mob.renderX ?? mob.x, (mob.renderY ?? mob.y) - 22, isAmbush ? `AMBUSH -${dmg}!` : isCrit ? `CRIT -${dmg}!` : `-${dmg}`, isCrit ? '#fb7185' : damageType === 'magical' ? '#c084fc' : '#facc15');
  sendWs({ type: 'mob_hit', hitId: `mh_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`, mobId: mob.id, amount: dmg, damageType, hitKind, isCrit: Boolean(isCrit) });
}

function publishGuardianHit(g, rawAmount, damageType, isCrit = false, isAmbush = false) {
  if (inActiveDuel || isSpectating || !g || !g.alive || g.sealed || isDead || isDying || isBlockingNow()) return;
  tagCombat();
  const dmg = Math.max(1, Math.round(rawAmount * 10) / 10);
  if (g.state !== 'entering') {
    spawnPopup(g.x, g.y - 46, isAmbush ? `AMBUSH -${dmg}!` : isCrit ? `CRIT -${dmg}!` : `-${dmg}`, isCrit ? '#fb7185' : '#facc15');
  }
  sendWs({ type: 'guardian_hit', guardianId: g.id, amount: dmg, damageType, isCrit: Boolean(isCrit) });
}

function damageOwnWeb(rawAmount) {
  if (player.webHp <= 0) return;
  const dmg = Math.max(0.5, Math.round(rawAmount * 10) / 10);
  player.webHp = Math.max(0, Math.round((player.webHp - dmg) * 10) / 10);
  spawnPopup(player.x + 16, player.y - 36, `-${dmg} WEB`, '#fef08a');
  sendWs({ type: 'web_hit', amount: dmg });
  if (player.webHp <= 0) { spawnPopup(player.x + 16, player.y - 54, 'WEB BROKEN!', '#4ade80'); publishPlayerState(true); }
}

function disconnectArenaSocket() {
  if (wsReconnectTimer) { clearTimeout(wsReconnectTimer); wsReconnectTimer = null; }
  if (wsPingTimer) { clearInterval(wsPingTimer); wsPingTimer = null; }
  if (ws) { ws.onclose = null; ws.onerror = null; ws.onmessage = null; ws.onopen = null; try { ws.close(1000, 'Client disconnect'); } catch {} ws = null; }
  wsConnected = false; inActiveDuel = false; wasInDuelBox = false; duelDefeatSent = false; duelOpponentId = ''; arenaBorder = null; isSpectating = false; spectatorSeat = null;
  duelModal.close(true); updateDuelBannerUI(); updateSpectatorUI();
}

function connectArenaSocket() {
  if (!ARENA_WS_URL || !isLoggedIn || !profile?.username) { updateLobbyStatus(); return; }
  disconnectArenaSocket();
  wsKicked = false; serverOutdated = false; mpLastError = ''; mpHeartbeatTimer = 0; updateLobbyStatus();
  const params = new URLSearchParams({ room: selectedServerId, clientId, accountId: profile.accountId, username: profile.username });
  const socket = new WebSocket(`${ARENA_WS_URL}?${params.toString()}`);
  ws = socket;

  socket.onopen = () => {
    if (ws !== socket) return;
    wsConnected = true; mpLastError = ''; lastPublishedSig = ''; syncLocalQuestSlot();
    syncProfileToServer();
    if (adminPanel.isGodMode()) sendAdminCmd('god_mode', { enabled: true });
    if (isAdminBypassActive()) sendAdminCmd('bypass_gates', { enabled: true });
    publishPlayerState(true); updateLobbyStatus();
    wsPingTimer = setInterval(() => { lastPingSentAt = performance.now(); sendWs({ type: 'ping', t: Date.now() }); }, 2000);
  };

  socket.onmessage = (event) => {
    if (ws !== socket) return;
    let msg; try { msg = JSON.parse(String(event.data || '')); } catch { return; }
    if (!msg?.type) return;

    captureFriendsFromMessage(msg);
    if (safeTown.handleServerMessage(msg, performance.now())) return;
    if (tradeUI.handleServerMessage(msg)) return;
    if (socialUI.handleServerMessage(msg)) return;

    if (msg.type === 'pong') { if (lastPingSentAt > 0) setPingDisplay(performance.now() - lastPingSentAt); updateLobbyStatus(); return; }
    if (msg.type === 'snapshot') {
      /* SERVER_POS_RESTORE */
      if (msg.selfPos && msg.selfPos.restored && !isDead && !isDying && !inActiveDuel) {
        const srvPos = findSafeRestoredPos(msg.selfPos.x, msg.selfPos.y);
        if (srvPos) {
          player.x = srvPos.x;
          player.y = srvPos.y;
          if (msg.selfPos.facing) player.facing = msg.selfPos.facing;
          hasRestoredPosition = true;
          persistLastPosition(srvPos);
          publishPlayerState(true);
        }
      }
      remotePlayers.clear(); for (const rp of Array.isArray(msg.players) ? msg.players : []) upsertRemotePlayer(rp.id, rp);
      if (msg.serverName) { currentServerName = msg.serverName; updateServerButtonUI(); }
      if (msg.roomId) selectedServerId = msg.roomId;
      if (Array.isArray(msg.availableQuests) && msg.availableQuests.length > 0) availableQuests = msg.availableQuests;
      arenaBorder = null;
      if (msg.worldBosses) {
        worldBosses = {
          regions: msg.worldBosses.regions || {},
          guardians: msg.worldBosses.guardians || [],
          altar: msg.worldBosses.altar || worldBosses.altar,
          hazards: msg.worldBosses.hazards || [],
          telegraphs: msg.worldBosses.telegraphs || [],
        };
        applyAdminGateBypass(worldBosses);
      }
      if (Array.isArray(msg.stalls)) tradeUI.updateStalls(msg.stalls);
      mobs.clear();
      if (msg.serverVersion !== 'v13.0' || !Array.isArray(msg.mobs)) {
        serverOutdated = true;
        spawnPopup(player.x + 16, player.y - 52, 'DEPLOY SERVER v13.0!', '#f87171');
      } else {
        serverOutdated = false;
        for (const m of msg.mobs) upsertMob(m);
      }
      droppedCoins.clear(); for (const c of Array.isArray(msg.coins) ? msg.coins : []) upsertCoin(c);
      droppedItems.clear(); for (const it of Array.isArray(msg.items) ? msg.items : []) upsertDroppedItem(it);
      if (questMenuOpen) renderQuestUI();
      updateLobbyStatus(); return;
    }

    if (msg.type === 'world_boss_tick') {
      worldBosses = {
        regions: msg.regions || {},
        guardians: msg.guardians || [],
        altar: msg.altar || worldBosses.altar,
        hazards: msg.hazards || [],
        telegraphs: msg.telegraphs || [],
      };
      applyAdminGateBypass(worldBosses);
      return;
    }
    if (msg.type === 'guardian_damaged') {
      const g = (worldBosses.guardians || []).find((x) => x.id === msg.guardianId);
      if (g) { g.hp = msg.hp; g.maxHp = msg.maxHp; }
      if (msg.attackerId !== clientId && g) {
        spawnPopup(g.x, g.y - 44, msg.exposed ? `EXPOSED -${msg.amount}!` : msg.isCrit ? `CRIT -${msg.amount}!` : `-${msg.amount}`, msg.exposed ? '#4ade80' : '#facc15');
      }
      return;
    }
    if (msg.type === 'guardian_reward') {
      if (msg.guardianId) {
        defeatedGuardians.add(msg.guardianId);
        saveProgressToProfile();
      }
      const lootList = (msg.items || []).map((id) => ITEM_DEFS[id]?.name || id).join(', ');
      socialUI.pushToast(`<strong>🏆 ${msg.guardianName} Defeated!</strong><br/>+${msg.coins}c · +${msg.xp} XP · Loot: ${lootList}${msg.title ? `<br/>Title Unlocked: «${msg.title}»` : ''}`, '#facc15', 10000);
      return;
    }
    if (msg.type === 'spell_fx') {
      spawnBurst(Number(msg.x) || player.x, Number(msg.y) || player.y, Number(msg.radius) || 48, msg.color || '#facc15');
      if (msg.label) spawnPopup(Number(msg.x) || player.x, (Number(msg.y) || player.y) - 34, msg.label, msg.color || '#facc15');
      return;
    }
    if (msg.type === 'gate_blocked') {
      if (isAdminBypassActive()) return;
      if (Number.isFinite(Number(msg.x))) { player.x = Number(msg.x); player.y = Number(msg.y); player.vx = 0; player.vy = 0; iceVx = 0; iceVy = 0; }
      console.warn('[POS] Server gate_blocked teleported player to:', msg.x, msg.y, msg.reason);
      spawnPopup(player.x + 16, player.y - 44, msg.reason || 'GATE LOCKED!', '#f87171');
      return;
    }
    if (msg.type === 'altar_result') {
      spawnPopup(player.x + 16, player.y - 46, msg.message || 'Altar activated!', msg.ok ? '#4ade80' : '#fbbf24');
      return;
    }
    if (msg.type === 'teleport_to') {
      console.warn('[POS] Server teleport_to:', msg.x, msg.y, msg.message);
      safeTown.unsit(true);
      player.x = Number(msg.x) || SPAWN_POS.x;
      player.y = Number(msg.y) || SPAWN_POS.y;
      player.vx = 0;
      player.vy = 0;
      iceVx = 0;
      iceVy = 0;
      player.webHp = 0;
      spawnPopup(player.x + 16, player.y - 44, msg.message || 'TELEPORTED!', '#38bdf8');
      publishPlayerState(true);
      return;
    }
    if (msg.type === 'pet_status') {
      setInvMsg(msg.message || '');
      spawnPopup(player.x + 16, player.y - 42, msg.message || 'Pet updated', '#34d399');
      return;
    }

    if (msg.type === 'arena_meta') {
      arenaQueueCount = Number(msg.queueCount) || 0; arenaBusy = Boolean(msg.busy); arenaBorder = null;
      if (!arenaBusy && isSpectating) exitSpectatorMode(true, 'ARENA MATCH ENDED');
      return;
    }
    if (msg.type === 'arena_border_hit') {
      return;
    }
    if (msg.type === 'duel_state') { if (isSpectating) exitSpectatorMode(false); closeSubMenus(); duelModal.updateState(msg, clientId); refreshCursorState(); return; }
    if (msg.type === 'duel_closed') {
      duelModal.close(true);
      if (msg.teleportedToSpawn && !isDead && !isDying) { player.x = Number(msg.spawnPos?.x) || SPAWN_POS.x; player.y = Number(msg.spawnPos?.y) || SPAWN_POS.y; player.vx = 0; player.vy = 0; publishPlayerState(true); }
      refreshCursorState();
      if (msg.reason) spawnPopup(player.x + 16, player.y - 44, msg.reason, msg.teleportedToSpawn ? '#f87171' : '#fbbf24');
      return;
    }
    if (msg.type === 'duel_start') {
      safeTown.unsit(true);
      if (isSpectating) exitSpectatorMode(false); closeSubMenus(); duelModal.close(true); clearTransientCombatState();
      inActiveDuel = true; duelDefeatSent = false; wasInDuelBox = false; duelOpponentId = String(msg.opponentId || ''); duelOpponentName = String(msg.opponentName || 'Opponent');
      duelBetAmount = Math.max(0, Math.floor(Number(msg.betAmount) || 0)); arenaBorder = null;
      const rawSpawnX = Number(msg.spawn?.x);
      const isWestGate = Number.isFinite(rawSpawnX) && Math.abs(rawSpawnX - ARENA_CIRCLE.cx) < 400
        ? rawSpawnX < ARENA_CIRCLE.cx
        : String(msg.facing || 'right') !== 'left';
      const gateSpawn = isWestGate ? ARENA_SPAWN_P1 : ARENA_SPAWN_P2;
      player.x = gateSpawn.x; player.y = gateSpawn.y;
      player.vx = 0; player.vy = 0; player.facing = isWestGate ? 'right' : 'left'; player.hp = player.maxHp;
      player.cooldownTimer = 0; player.chargeSec = 0; player.swingTimer = 0; player.blockTimer = 0; player.blockCooldownTimer = 0;
      combatUntil = 0; spawnProtectedUntil = 0; wasSpawnProtected = false;
      updateHpUI(); updateStatusBadgesUI(); syncPaladinSkillUI(); syncAssassinSkillUI(); refreshCursorState(); publishPlayerState(true);
      spawnPopup(player.x + 16, player.y - 46, duelBetAmount > 0 ? `FIGHT! (${duelBetAmount * 2}c POT)` : 'DUEL START! FIGHT!', '#facc15'); return;
    }
    if (msg.type === 'duel_result') {
      inActiveDuel = false; duelDefeatSent = false; duelOpponentId = ''; duelOpponentName = ''; duelBetAmount = 0; arenaBorder = null;
      duelModal.close(true); clearTransientCombatState();
      player.x = Number(msg.exitPos?.x) || SPAWN_POS.x; player.y = Number(msg.exitPos?.y) || SPAWN_POS.y;
      player.vx = 0; player.vy = 0; player.hp = player.maxHp; combatUntil = 0;
      updateHpUI(); updateStatusBadgesUI(); syncPaladinSkillUI(); syncAssassinSkillUI(); refreshCursorState(); publishPlayerState(true);
      const bet = Math.max(0, Math.floor(Number(msg.betAmount) || 0));
      spawnPopup(player.x + 16, player.y - 48, msg.won ? (bet > 0 ? `DUEL VICTORY! +${bet} COINS` : `DUEL VICTORY vs ${msg.loserName}!`) : (bet > 0 ? `DEFEATED (-${bet}c)` : `DEFEATED by ${msg.winnerName}`), msg.won ? '#4ade80' : '#fca5a5');
      return;
    }
    if (msg.type === 'paladin_skill_used') {
      if (!isDead && !isDying) {
        player.hp = Math.min(player.maxHp, Number(msg.hp) || player.hp);
        divineBuffUntil = Number(msg.buffUntil) || Date.now() + PALADIN_BUFF_DURATION_SEC * 1000;
        paladinSkillReadyAt = Number(msg.cooldownUntil) || Date.now() + PALADIN_SKILL_COOLDOWN_SEC * 1000;
        poisonUntil = 0; updateHpUI(); updateStatusBadgesUI(); syncPaladinSkillUI();
        spawnBurst(player.x + 16, player.y + 20, 48, '#fde047');
        spawnPopup(player.x + 16, player.y - 48, (Number(msg.healAmount) || 0) > 0 ? `DIVINE AEGIS! +${msg.healAmount} HP` : 'DIVINE AEGIS! +25% DEF', '#fef08a');
      }
      return;
    }
    if (msg.type === 'assassin_skill_used') {
      if (!isDead && !isDying) {
        shadowStepUntil = Number(msg.stealthUntil) || Date.now() + ASSASSIN_STEALTH_DURATION_SEC * 1000;
        assassinSkillReadyAt = Number(msg.cooldownUntil) || Date.now() + ASSASSIN_SKILL_COOLDOWN_SEC * 1000;
        updateHpUI(); updateStatusBadgesUI(); syncAssassinSkillUI();
        spawnBurst(player.x + 16, player.y + 20, 44, '#f43f5e');
        spawnPopup(player.x + 16, player.y - 48, `SHADOW STEP! (${msg.durationSec || ASSASSIN_STEALTH_DURATION_SEC}s STEALTH)`, '#fda4af');
      }
      return;
    }
    if (msg.type === 'weapon_unlocked') {
      const names = (Array.isArray(msg.itemIds) ? msg.itemIds : []).map((id) => ITEM_DEFS[id]?.name).filter(Boolean);
      if (names.length > 0) spawnPopup(player.x + 16, player.y - 64, `UNLOCKED: ${names.join(', ')}!`, '#facc15');
      return;
    }
    if (msg.type === 'state') { upsertRemotePlayer(msg.id, msg); updateLobbyStatus(); return; }
    if (msg.type === 'leave') { remotePlayers.delete(msg.id); updateLobbyStatus(); return; }
    if (msg.type === 'inventory_sync') {
      const prevLevel = player.level;
      if (msg.classId && CLASSES[msg.classId]) activeClass = CLASSES[msg.classId];
      if (typeof msg.archerUnlocked === 'boolean') archerUnlocked = msg.archerUnlocked;
      if (typeof msg.wizardUnlocked === 'boolean') wizardUnlocked = msg.wizardUnlocked;
      if (typeof msg.tamerUnlocked === 'boolean') tamerUnlocked = msg.tamerUnlocked;
      if (typeof msg.paladinUnlocked === 'boolean') paladinUnlocked = msg.paladinUnlocked;
      if (typeof msg.assassinUnlocked === 'boolean') assassinUnlocked = msg.assassinUnlocked;
      if (Array.isArray(msg.unlockedWeapons)) unlockedWeapons = [...new Set([...unlockedWeapons, ...msg.unlockedWeapons])].filter((id) => Boolean(ITEM_DEFS[id]));
      if (Array.isArray(msg.defeatedGuardians)) {
        for (const gid of msg.defeatedGuardians) defeatedGuardians.add(gid);
      }
      if (Array.isArray(msg.pets)) pets = mergePetsList(pets, msg.pets);
      if (Number.isFinite(Number(msg.level))) {
        player.level = Math.max(1, Math.floor(Number(msg.level))); player.xpToNext = getXpToNext(player.level);
        if (player.level > prevLevel && !isDead && !isDying) spawnPopup(player.x + 16, player.y - 46, `LEVEL ${player.level}!`, '#4ade80');
      }
      if (Number.isFinite(Number(msg.xp))) player.xp = Math.max(0, Math.floor(Number(msg.xp)));
      if (Number.isFinite(Number(msg.coins))) player.coins = ceilCoins(msg.coins);
      player.inventory = Array.isArray(msg.inventory) ? msg.inventory : [];
      player.equipped = msg.equipped || { weapon: null, armor: null };
      player.hotbar = Array.isArray(msg.hotbar) ? msg.hotbar : Array(HOTBAR_SLOTS).fill(null);
      if (Number.isFinite(Number(msg.maxHp))) player.maxHp = Number(msg.maxHp);
      if (Number.isFinite(Number(msg.hp))) player.hp = Math.min(player.maxHp, Number(msg.hp));
      syncLocalUnlockedGear(); saveProgressToProfile(); updateHpUI(); updateXpUI(); updateCoinsUI(); syncHudClassInfo(); renderHotbarUI();
      if (invMenuOpen) renderInventoryUI(); if (storeMenuOpen) shopScene.syncState(); if (classMenuOpen) syncClassModalUI();
      tradeUI.syncInventory(); publishPlayerState(true); return;
    }
    if (msg.type === 'pets_tick') {
      const seenOwners = new Set();
      for (const entry of Array.isArray(msg.owners) ? msg.owners : []) {
        seenOwners.add(entry.ownerId);
        if (entry.ownerId === clientId) {
          const activeById = new Map(entry.pets.map((p) => [p.id, p]));
          pets = pets.map((p) => (activeById.has(p.id) ? { ...p, ...activeById.get(p.id), renderX: p.renderX ?? activeById.get(p.id).x, renderY: p.renderY ?? activeById.get(p.id).y } : p));
          if (invMenuOpen) renderPetPanel();
        } else {
          const rp = remotePlayers.get(entry.ownerId);
          if (rp) rp.pets = rp.classId === 'tamer' ? mergePetsList(rp.pets, entry.pets) : [];
        }
      }
      for (const [rpId, rp] of remotePlayers.entries()) if (!seenOwners.has(rpId) && rp.pets?.length) rp.pets = [];
      return;
    }
    if (msg.type === 'pet_damaged') {
      const list = msg.ownerId === clientId ? pets : (remotePlayers.get(msg.ownerId)?.pets || []);
      const p = list.find((item) => item.id === msg.petId);
      if (p) { p.hp = Number(msg.hp) || 0; p.hurtTimer = 0.16; }
      if (msg.attackerId !== clientId) spawnPopup(p ? (p.renderX ?? p.x) : (Number(msg.x) || player.x), (p ? (p.renderY ?? p.y) : (Number(msg.y) || player.y)) - 22, msg.isCrit ? `CRIT -${msg.amount}!` : `-${msg.amount}`, msg.isCrit ? '#fb7185' : '#facc15');
      if (msg.ownerId === clientId && invMenuOpen) renderPetPanel();
      return;
    }
    if (msg.type === 'pet_kill_reward') { const xp = Math.max(0, Math.floor(Number(msg.xpGained) || 0)); if (xp > 0 && !isDead && !isDying) spawnPopup(player.x + 16, player.y - 42, `+${xp} XP (${msg.label || 'PET'})`, '#4ade80'); return; }
    if (msg.type === 'afk_coin') { afkElapsedSec = 0; const amt = ceilCoins(msg.amount) || AFK_COIN_REWARD; if (Number.isFinite(Number(msg.coins))) { player.coins = ceilCoins(msg.coins); saveProgressToProfile(); updateCoinsUI(); } spawnPopup(player.x + 16, player.y - 46, `+${amt} AFK COINS!`, '#fbbf24'); return; }
    if (msg.type === 'tame_success') { spawnPopup(player.x + 16, player.y - 54, `TAMED ${msg.pet?.label || 'MOB'}! (${msg.chancePct}%)`, '#34d399'); return; }
    if (msg.type === 'tame_fail') { spawnPopup(player.x + 16, player.y - 46, `Tame failed (${msg.chancePct}%)`, '#94a3b8'); return; }
    if (msg.type === 'tame_full') { spawnPopup(player.x + 16, player.y - 46, `PARTY FULL (${msg.maxPets}/${msg.maxPets})`, '#fbbf24'); return; }
    if (msg.type === 'pet_died') { spawnPopup(player.x + 16, player.y - 56, `PET LOST: ${msg.label || 'Pet'}`, '#f87171'); if (invMenuOpen) renderPetPanel(); return; }
    if (msg.type === 'pet_untamed') { setInvMsg(`Released ${msg.label || 'pet'}.`); return; }
    if (msg.type === 'poisoned') {
      if (adminPanel.isGodMode()) return;
      poisonDps = Number(msg.dps) || 3; const dur = Number(msg.durationSec) || 6;
      poisonUntil = Date.now() + dur * 1000; poisonTickAccum = 0; tagCombat(); updateHpUI(); updateStatusBadgesUI();
      spawnBurst(player.x + 16, player.y + 20, 32, '#a3e635');
      spawnPopup(player.x + 16, player.y - 54, `POISONED! (${poisonDps}/s · ${dur}s)`, '#bef264'); return;
    }
    if (msg.type === 'quest_sync') {
      const prevReady = isActiveQuestReady();
      if (Array.isArray(msg.availableQuests) && msg.availableQuests.length > 0) availableQuests = msg.availableQuests;
      const qClean = sanitizeLocalQuests(msg.activeQuest, msg.completedQuests, msg.completedDayUTC);
      activeQuest = qClean.activeQuest; completedQuests = qClean.completedQuests; completedDayUTC = qClean.completedDayUTC;
      saveProgressToProfile(); renderQuestTrackerUI(); if (questMenuOpen) renderQuestUI();
      if (!prevReady && isActiveQuestReady()) spawnPopup(player.x + 16, player.y - 54, 'QUEST COMPLETE! Visit Elder Aldric', '#4ade80');
      return;
    }
    if (msg.type === 'quest_result') {
      setQuestMsg(msg.message || (msg.ok ? 'Quest updated.' : 'Quest action failed.'), !msg.ok);
      if (msg.claimed) { if (ceilCoins(msg.coinReward) > 0) spawnPopup(player.x + 16, player.y - 42, `+${ceilCoins(msg.coinReward)} COINS`, '#fbbf24'); if (Math.floor(Number(msg.xpReward) || 0) > 0) spawnPopup(player.x + 16, player.y - 60, `+${Math.floor(Number(msg.xpReward) || 0)} XP`, '#4ade80'); }
      if (questMenuOpen) renderQuestUI(); renderQuestTrackerUI(); return;
    }
    if (msg.type === 'inv_error') { setInvMsg(msg.message || 'Inventory action failed.', true); return; }
    if (msg.type === 'class_error') { setClassMsg(msg.message || 'Cannot switch class.', true); return; }
    if (msg.type === 'store_result') { shopScene.setMessage(msg.message || (msg.ok ? 'Purchased!' : 'Purchase failed.'), !msg.ok); if (msg.ok && storeMenuOpen) shopScene.syncState(); return; }
    if (msg.type === 'safe_heal') { lastServerSafeHealAt = Date.now(); if (!isDead && !isDying && !inActiveDuel) { player.hp = Math.min(player.maxHp, Number(msg.hp) || player.hp); updateHpUI(); spawnPopup(player.x + 16, player.y - 36, `+${msg.amount || 10} HP`, '#4ade80'); } return; }
    if (msg.type === 'potion_used') { if (!isDead && !isDying) { player.hp = Math.min(player.maxHp, Number(msg.hp) || player.hp); updateHpUI(); drinkAnim.timer = 0.8; drinkAnim.kind = 'heal'; spawnPopup(player.x + 16, player.y - 38, `POTION +${msg.amount || 25} HP`, '#fb7185'); } return; }
    if (msg.type === 'speed_boost') { if (!isDead && !isDying) { speedBoostUntil = Number(msg.until) || Date.now() + SPEED_POTION_DURATION_SEC * 1000; drinkAnim.timer = 0.8; drinkAnim.kind = 'speed'; spawnPopup(player.x + 16, player.y - 42, `SPEED +35% (${msg.durationSec || SPEED_POTION_DURATION_SEC}s)`, '#38bdf8'); } return; }
    if (msg.type === 'invis_boost') { if (!isDead && !isDying) { invisibleUntil = Number(msg.until) || Date.now() + INVIS_POTION_DURATION_SEC * 1000; drinkAnim.timer = 0.8; drinkAnim.kind = 'invisibility'; updateStatusBadgesUI(); spawnPopup(player.x + 16, player.y - 44, `INVISIBLE (${msg.durationSec || INVIS_POTION_DURATION_SEC}s)`, '#c4b5fd'); } return; }
    if (msg.type === 'webbed') { if (!isDead && !isDying && !adminPanel.isGodMode()) { player.webHp = Number(msg.webHp) || 10; tagCombat(); spawnPopup(player.x + 16, player.y - 46, `WEBBED! DEAL ${player.webHp} DMG`, '#fef08a'); } return; }
    if (msg.type === 'web_update') { player.webHp = Math.max(0, Number(msg.webHp) || 0); if (player.webHp <= 0) publishPlayerState(true); return; }
    if (msg.type === 'death_resolved') {
      const keptLvl = Math.max(1, Math.floor(Number(msg.keptLevel) || 1)), keptXp = Math.max(0, Math.floor(Number(msg.keptXp) || 0)), keptCoins = ceilCoins(msg.keptCoins), droppedCoinsCount = ceilCoins(msg.droppedCoins);
      player.level = keptLvl; player.xp = keptXp; player.xpToNext = getXpToNext(keptLvl); player.coins = keptCoins;
      saveProgressToProfile(); updateXpUI(); updateCoinsUI(); syncHudClassInfo();
      const lossLine = `Kept 75% XP (LVL ${keptLvl}), ${keptCoins} coins & gear · Dropped ${droppedCoinsCount} coins & potions`;
      if (pendingDeathSummary) pendingDeathSummary.lossText = lossLine;
      if (isDead) deathLossEl.textContent = lossLine;
      return;
    }
    if (msg.type === 'projectile') { projectiles.push({ ...msg, ownerId: msg.ownerId, inDuel: Boolean(msg.inDuel), pierceLeft: Number(msg.pierceLeft) || 0, hitMobIds: [], hitPetIds: [], traveled: Number(msg.traveled) || 0 }); return; }
    if (msg.type === 'hit') {
      const duelHitOk = Boolean(inActiveDuel && msg.inDuel), openHitOk = Boolean(!inActiveDuel && !isSpectating && !isSpawnProtected() && !isPlayerInSafeZone());
      if (msg.targetId === clientId && !isDead && !isDying && (duelHitOk || openHitOk)) {
        if (!duelHitOk && !adminPanel.isGodMode()) tagCombat();
        const result = applyDamageToPlayer(Number(msg.amount) || 1, msg.damageType === 'magical' ? 'magical' : 'physical', String(msg.attackerId || ''), String(msg.attackerName || 'Opponent'), true, Boolean(msg.isCrit));
        sendWs({ type: 'hit_result', hitId: msg.hitId || '', attackerId: msg.attackerId, targetId: clientId, hp: Number(player.hp.toFixed(1)), maxHp: player.maxHp, finalDamage: result.finalDamage, blockedPct: result.blockedPct, dodged: Boolean(result.dodged), isCrit: Boolean(msg.isCrit), damageType: msg.damageType === 'magical' ? 'magical' : 'physical', x: Math.round(player.x + 16), y: Math.round(player.y - 8) });
        publishPlayerState(true);
      }
      return;
    }
    if (msg.type === 'hit_result') {
      const rp = remotePlayers.get(msg.targetId), pxPos = rp ? (rp.renderX ?? rp.x) + 16 : Number(msg.x) || player.x, pyPos = rp ? (rp.renderY ?? rp.y) - 8 : Number(msg.y) || player.y;
      if (rp && !msg.dodged) {
        if (Number.isFinite(Number(msg.hp))) {
          rp.hp = Math.max(0, Number(msg.hp));
          if (Number.isFinite(Number(msg.maxHp)) && Number(msg.maxHp) > 0) rp.maxHp = Number(msg.maxHp);
        } else if (Number(msg.finalDamage) > 0) {
          rp.hp = Math.max(0, Math.round(((rp.hp ?? rp.maxHp ?? 100) - Number(msg.finalDamage)) * 10) / 10);
        }
      }
      if (msg.dodged) { if (msg.hitId) { const bi = damagePopups.findIndex((p) => p.id === `blk:${msg.hitId}`); if (bi !== -1) damagePopups.splice(bi, 1); } spawnPopup(pxPos, pyPos, 'DODGED!', '#fda4af', msg.hitId ? `dmg:${msg.hitId}` : ''); }
      else spawnHitPopups(pxPos, pyPos, Number(msg.finalDamage) || 0, Number(msg.blockedPct) || 0, msg.damageType, msg.hitId || '', Boolean(msg.isCrit), false);
      return;
    }
    if (msg.type === 'mobs_tick') {
      serverOutdated = false; const seen = new Set();
      for (const m of Array.isArray(msg.mobs) ? msg.mobs : []) { seen.add(m.id); upsertMob(m); }
      for (const id of mobs.keys()) if (!seen.has(id)) mobs.delete(id);
      updateLobbyStatus(); return;
    }
    if (msg.type === 'mob_damaged') { const m = mobs.get(msg.mobId); if (m) { m.hp = Number(msg.hp) || 0; m.hurtTimer = 0.16; if (msg.attackerId !== clientId) spawnPopup(m.renderX ?? m.x, (m.renderY ?? m.y) - 22, msg.isCrit ? `CRIT -${msg.amount}!` : `-${msg.amount}`, msg.isCrit ? '#fb7185' : msg.damageType === 'magical' ? '#c084fc' : '#facc15'); } return; }
    if (msg.type === 'mob_regen') { const m = mobs.get(msg.mobId); if (m && m.alive) { m.hp = Number(msg.hp) || m.hp; spawnPopup(m.renderX ?? m.x, (m.renderY ?? m.y) - 24, `+${msg.amount || 1}`, '#4ade80'); } return; }
    if (msg.type === 'mob_killed') { const m = mobs.get(msg.mobId); if (m) { m.alive = false; m.hp = 0; m.deathFade = 0.55; } updateLobbyStatus(); return; }
    if (msg.type === 'mob_kill_reward') {
      const xp = Math.max(0, Math.floor(Number(msg.xpGained) || 0));
      if (xp > 0 && !isDead && !isDying) spawnPopup(player.x + 16, player.y - 38, `+${xp} XP`, '#4ade80');
      updateHpUI();
      return;
    }
    if (msg.type === 'mob_hit') {
      if (!isDead && !isDying && !inActiveDuel && !isSpectating && !isSpawnProtected() && !isPlayerInSafeZone()) {
        if (!adminPanel.isGodMode()) tagCombat();
        applyDamageToPlayer(Number(msg.amount) || 3, msg.damageType === 'magical' ? 'magical' : 'physical', `mob:${msg.mobId}`, String(msg.label || 'Mob'), true, false);
        publishPlayerState(true);
      }
      return;
    }
    if (msg.type === 'coin_spawn') { upsertCoin(msg.coin); return; }
    if (msg.type === 'coin_remove') { droppedCoins.delete(msg.coinId); return; }
    if (msg.type === 'coin_picked') {
      const c = droppedCoins.get(msg.coinId); droppedCoins.delete(msg.coinId); const val = ceilCoins(msg.value);
      if (msg.pickerId === clientId) spawnPopup(player.x + 16, player.y - 44, `+${val} COIN${val > 1 ? 'S' : ''}`, '#fbbf24');
      else { const rp = remotePlayers.get(msg.pickerId); spawnPopup(rp ? (rp.renderX ?? rp.x) + 16 : (c?.x ?? player.x), rp ? (rp.renderY ?? rp.y) - 24 : (c?.y ?? player.y) - 10, `+${val} COIN${val > 1 ? 'S' : ''}`, '#fbbf24'); }
      return;
    }
    if (msg.type === 'item_spawn') { upsertDroppedItem(msg.item); return; }
    if (msg.type === 'item_remove') { droppedItems.delete(msg.dropId); return; }
    if (msg.type === 'item_picked') {
      const d = droppedItems.get(msg.dropId); droppedItems.delete(msg.dropId); const def = ITEM_DEFS[msg.itemId]; const label = def ? `+${def.shortName}` : '+Item';
      if (msg.pickerId === clientId) spawnPopup(player.x + 16, player.y - 54, label, '#38bdf8');
      else if (d) spawnPopup(d.x, d.y - 12, label, '#38bdf8');
      return;
    }
    if (msg.type === 'kicked') { wsKicked = true; disconnectArenaSocket(); setAuthError(msg.reason || 'Signed in on another device.'); setAuthOpen(true); updateLobbyStatus(); }
  };

  socket.onerror = () => { if (ws === socket) { mpLastError = 'WS error'; setPingDisplay(null); updateLobbyStatus(); } };
  socket.onclose = (event) => {
    if (ws !== socket) return;
    wsConnected = false; setPingDisplay(null); inActiveDuel = false; duelDefeatSent = false; duelOpponentId = ''; arenaBorder = null; isSpectating = false; spectatorSeat = null; duelModal.close(true);
    updateDuelBannerUI(); updateSpectatorUI();
    if (event.code === 4001) { wsKicked = true; setAuthError('Signed in on another device.'); setAuthOpen(true); updateLobbyStatus(); return; }
    if (document.visibilityState === 'visible' && isLoggedIn && profile?.username) wsReconnectTimer = setTimeout(connectArenaSocket, 1200);
    updateLobbyStatus();
  };
}

window.addEventListener('pagehide', disconnectArenaSocket);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    projectiles.length = 0; lastTime = performance.now(); syncLocalQuestSlot();
    if (isLoggedIn && profile?.username) { if (!wsConnected) connectArenaSocket(); else publishPlayerState(true); }
  }
});

// --- Modal & HUD Controllers ---
function syncHudClassInfo() {
  const w = getActiveWeapon();
  classLabelEl.textContent = activeClass.name;
  classLabelEl.style.color = activeClass.id === 'paladin' ? '#fde047' : activeClass.id === 'assassin' ? '#fb7185' : '#38bdf8';
  weaponLabelEl.textContent = w.isUnarmed
    ? 'Fists (1 dmg · Equip a weapon!)'
    : isPaladinWeapon(w)
      ? `${w.name} (${w.damage}+${w.holyWaveDamage} wave · ${w.cooldown}s CD)`
      : isAssassinWeapon(w)
        ? `${w.name} (${w.damage} dmg · ${Math.round((w.critChance || 0.22) * 100)}% crit · ${w.cooldown}s CD)`
        : `${w.name} (${w.damage} ${w.damageType === 'magical' ? 'magic' : 'dmg'} · ${w.cooldown}s CD)`;
  syncClassModalUI(); syncBlockButtonUI(); syncPaladinSkillUI(); syncAssassinSkillUI(); refreshCursorState();
}

function refreshCursorState() {
  const w = getActiveWeapon(), lockedUI = isAnyMenuOpen() || isSpectating;
  document.body.classList.toggle('playing-ranged', !lockedUI && !touchMode && !isMeleeWeapon(w));
  tabletControls.classList.toggle('hidden', !touchMode || lockedUI);
  socialUI.setHudVisible(isLoggedIn && hasChosenClass && !authOpen && !isDead && !isDying);
  syncPaladinSkillUI(); syncAssassinSkillUI(); renderHotbarUI(); renderQuestTrackerUI();
  if (lockedUI) { input.up = false; input.down = false; input.left = false; input.right = false; input.attack = false; player.chargeSec = 0; aimStickPulled = false; touchAimActive = false; }
}

function closeSubMenus() {
  classMenuOpen = false; classMenuFromLogin = false; classMenuEl.classList.add('hidden');
  invMenuOpen = false; invMenuEl.classList.add('hidden');
  storeMenuOpen = false; shopScene.close(true);
  blacksmith.close();
  questMenuOpen = false; questMenuEl.classList.add('hidden');
  serverMenuOpen = false; serverMenuEl?.classList.add('hidden');
  worldMapOpen = false; worldmapMenuEl?.classList.add('hidden');
  safeTown.closeFountain();
  socialUI.closeSocialMenu(); socialUI.closeProfileModal();
  tradeUI.closeMarketplace(); tradeUI.closeStallViewer();
}

function setInventoryOpen(open) {
  if (!isLoggedIn || authOpen || wsKicked || isDead || isDying || duelModal.isOpen() || isSpectating || !hasChosenClass) { closeSubMenus(); refreshCursorState(); return; }
  const next = Boolean(open); closeSubMenus(); invMenuOpen = next;
  if (invMenuOpen) { setInvMsg(''); renderInventoryUI(); invMenuEl.classList.remove('hidden'); }
  refreshCursorState();
}

function setStoreOpen(open, shopId = 'weapon_shop') {
  if (open && (inActiveDuel || duelModal.isOpen() || isSpectating)) return;
  if (!isLoggedIn || authOpen || wsKicked || isDead || isDying || !hasChosenClass) { closeSubMenus(); refreshCursorState(); return; }
   const next = Boolean(open);
  closeSubMenus();
  if (next && shopId === 'blacksmith') {
    storeMenuOpen = false;
    blacksmith.open();
    refreshCursorState();
    return;
  }
  storeMenuOpen = next;
  if (storeMenuOpen) shopScene.open(SHOPS.find((s) => s.id === shopId) || SHOPS[0]);
  refreshCursorState();
}


function setQuestOpen(open) {
  if (open && (inActiveDuel || duelModal.isOpen() || isSpectating)) return;
  if (!isLoggedIn || authOpen || wsKicked || isDead || isDying || !hasChosenClass) { closeSubMenus(); refreshCursorState(); return; }
  syncLocalQuestSlot(); const next = Boolean(open); closeSubMenus(); questMenuOpen = next;
  if (questMenuOpen) { setQuestMsg(''); renderQuestUI(); questMenuEl.classList.remove('hidden'); }
  refreshCursorState();
}

function setClassMenuOpen(open, fromLogin = false) {
  if (open && (inActiveDuel || duelModal.isOpen() || isSpectating)) { spawnPopup(player.x + 16, player.y - 38, 'LEAVE DUEL / SPECTATOR FIRST', '#f87171'); return; }
  if (open && !fromLogin && hasChosenClass && isInCombat()) { spawnPopup(player.x + 16, player.y - 38, `LOCKED (${getCombatRemainingSec()}s)`, '#f87171'); return; }
  if (!isLoggedIn || authOpen || wsKicked || isDead || isDying) { closeSubMenus(); refreshCursorState(); return; }
  const next = Boolean(open); closeSubMenus(); classMenuOpen = next; classMenuFromLogin = next && Boolean(fromLogin);
  if (classMenuOpen) { setClassMsg(''); syncClassModalUI(); classMenuEl.classList.remove('hidden'); }
  refreshCursorState();
}

function enterArenaAfterAuth(rawAcct, popupMsg = 'WELCOME TO TOWN') {
  clearTransientCombatState();
  safeTown.unsit(true);
  const acct = ensureInventoryShape(rawAcct);
  profile = acct; archerUnlocked = Boolean(acct.archerUnlocked); wizardUnlocked = Boolean(acct.wizardUnlocked); tamerUnlocked = Boolean(acct.tamerUnlocked); paladinUnlocked = Boolean(acct.paladinUnlocked); assassinUnlocked = Boolean(acct.assassinUnlocked);
  unlockedWeapons = Array.isArray(acct.unlockedWeapons) ? [...acct.unlockedWeapons] : [];
  defeatedGuardians = new Set(Array.isArray(acct.defeatedGuardians) ? acct.defeatedGuardians : []);
  friendsCache.friends = Array.isArray(acct.friends) ? [...acct.friends] : [];
  friendsCache.requests = [];
  adminAutoBypass = false;
  pets = mergePetsList([], acct.pets);
  activeClass = CLASSES[acct.classId] || CLASSES.basic_swordsman; hasChosenClass = Boolean(acct.hasChosenClass);
  activeQuest = acct.activeQuest; completedQuests = acct.completedQuests; completedDayUTC = acct.completedDayUTC;
  const savedPos = loadLastPosition(acct.username);
  player.x = savedPos ? savedPos.x : SPAWN_POS.x;
  player.y = savedPos ? savedPos.y : SPAWN_POS.y;
  hasRestoredPosition = true;
  player.level = Math.max(1, Math.floor(Number(acct.level) || 1)); player.xp = Math.max(0, Math.floor(Number(acct.xp) || 0));
  player.xpToNext = getXpToNext(player.level); player.coins = ceilCoins(acct.coins);
  player.inventory = acct.inventory; player.equipped = acct.equipped; player.hotbar = acct.hotbar;
  syncLocalUnlockedGear(); syncMaxHpFromArmor(false); player.hp = player.maxHp;
  player.blockTimer = 0; player.blockCooldownTimer = 0; player.chargeSec = 0; player.swingTimer = 0; input.block = false; input.attack = false;
  isDying = false; isDead = false; deathAnimElapsed = 0; pendingDeathSummary = null; combatUntil = 0;
  inActiveDuel = false; duelDefeatSent = false; duelOpponentId = ''; arenaBorder = null; isSpectating = false; spectatorSeat = null;
  deathMenuEl.classList.add('hidden'); isLoggedIn = true;
  spawnProtectedUntil = Date.now() + SPAWN_PROTECTION_MS; wasSpawnProtected = true; clearLockoutState(); persistAccount(acct);
  adminPanel.syncProfile(profile, isLoggedIn);
  accountUI.clearPendingAfterAuth(acct);
  updateXpUI(); updateCoinsUI(); updateStatusBadgesUI(); syncHudClassInfo(); renderHotbarUI(); renderQuestTrackerUI();
  setAuthOpen(false); setClassMenuOpen(true, true); connectArenaSocket();
  spawnPopup(player.x + 16, player.y - 38, popupMsg, '#38bdf8');
}

document.querySelectorAll('.class-card').forEach((card) => {
  card.addEventListener('click', () => {
    if (!isLoggedIn || authOpen || isDead || isDying || inActiveDuel || duelModal.isOpen() || isSpectating || !profile) return;
    if (hasChosenClass && !classMenuFromLogin && isInCombat()) { setClassMenuOpen(false); spawnPopup(player.x + 16, player.y - 38, `LOCKED (${getCombatRemainingSec()}s)`, '#f87171'); return; }
    const id = card.dataset.class; if (!CLASSES[id]) return;
    const isInitialPick = !hasChosenClass, isSameReturningClass = hasChosenClass && id === activeClass.id && player.inventory.length > 0;
    if (isSameReturningClass) { setClassMenuOpen(false); return; }
    if (id === 'archer' && !archerUnlocked) { if (player.level < ARCHER_UNLOCK_LEVEL || player.coins < ARCHER_UNLOCK_COINS) { setClassMsg(`Archer requires LVL ${ARCHER_UNLOCK_LEVEL} and ${ARCHER_UNLOCK_COINS} coins.`, true); return; } player.coins = ceilCoins(player.coins - ARCHER_UNLOCK_COINS); archerUnlocked = true; }
    if (id === 'wizard' && !wizardUnlocked) { if (player.level < WIZARD_UNLOCK_LEVEL || player.coins < WIZARD_UNLOCK_COINS) { setClassMsg(`Wizard requires LVL ${WIZARD_UNLOCK_LEVEL} and ${WIZARD_UNLOCK_COINS} coins.`, true); return; } player.coins = ceilCoins(player.coins - WIZARD_UNLOCK_COINS); wizardUnlocked = true; }
    if (id === 'tamer' && !tamerUnlocked) { if (player.level < TAMER_UNLOCK_LEVEL || player.coins < TAMER_UNLOCK_COINS) { setClassMsg(`Tamer requires LVL ${TAMER_UNLOCK_LEVEL} and ${TAMER_UNLOCK_COINS} coins.`, true); return; } player.coins = ceilCoins(player.coins - TAMER_UNLOCK_COINS); tamerUnlocked = true; }
    if (id === 'paladin' && !paladinUnlocked) { if (player.level < PALADIN_UNLOCK_LEVEL || player.coins < PALADIN_UNLOCK_COINS) { setClassMsg(`Paladin requires LVL ${PALADIN_UNLOCK_LEVEL} and ${PALADIN_UNLOCK_COINS} coins.`, true); return; } player.coins = ceilCoins(player.coins - PALADIN_UNLOCK_COINS); paladinUnlocked = true; }
    if (id === 'assassin' && !assassinUnlocked) { if (player.level < ASSASSIN_UNLOCK_LEVEL || player.coins < ASSASSIN_UNLOCK_COINS) { setClassMsg(`Assassin requires LVL ${ASSASSIN_UNLOCK_LEVEL} and ${ASSASSIN_UNLOCK_COINS} coins.`, true); return; } player.coins = ceilCoins(player.coins - ASSASSIN_UNLOCK_COINS); assassinUnlocked = true; }
    const prevClassId = activeClass.id, isClassChange = id !== prevClassId;
    activeClass = CLASSES[id]; hasChosenClass = true; player.cooldownTimer = 0; player.chargeSec = 0; player.swingTimer = 0;
    if (prevClassId === 'paladin' && id !== 'paladin') divineBuffUntil = 0;
    if (prevClassId === 'assassin' && id !== 'assassin') shadowStepUntil = 0;
    if (isClassChange || isInitialPick || player.inventory.length === 0) swapStarterGearLocally(prevClassId, id);
    syncMaxHpFromArmor(false); player.hp = player.maxHp;
    sendWs({ type: 'change_class', classId: id, initialPick: isInitialPick });
    saveProgressToProfile(); updateHpUI(); updateXpUI(); updateCoinsUI(); syncHudClassInfo(); renderHotbarUI(); renderQuestTrackerUI(); publishPlayerState(true); setClassMenuOpen(false);
  });
});

// --- Button Listeners ---
minimapFrameEl?.addEventListener('click', () => setWorldMapOpen(!worldMapOpen));
closeWorldmapBtn?.addEventListener('click', () => setWorldMapOpen(false));
openInvBtn.addEventListener('click', () => setInventoryOpen(!invMenuOpen));
openSocialBtn?.addEventListener('click', () => { if (!isLoggedIn || !hasChosenClass) return; closeSubMenus(); socialUI.openSocialMenu('friends'); });
openMarketBtn?.addEventListener('click', () => { if (!isLoggedIn || !hasChosenClass) return; closeSubMenus(); tradeUI.openMarketplace('browse'); });
openServerBtn?.addEventListener('click', () => setServerMenuOpen(!serverMenuOpen));
refreshServersBtn?.addEventListener('click', fetchAndRenderServers);
closeServerBtn?.addEventListener('click', () => setServerMenuOpen(false));
closeInvBtn.addEventListener('click', () => setInventoryOpen(false));
closeQuestBtn.addEventListener('click', () => setQuestOpen(false));
closeMenuBtn.addEventListener('click', () => { if (hasChosenClass) setClassMenuOpen(false); });
openClassBtn.addEventListener('click', () => setClassMenuOpen(true, false));
openAuthBtn.addEventListener('click', () => setAuthOpen(true));
duelForfeitBtn?.addEventListener('click', () => { if (inActiveDuel) sendWs({ type: 'duel_leave' }); });
leaveSpectatorBtn?.addEventListener('click', () => exitSpectatorMode(true, 'EXITED SPECTATOR MODE'));

function triggerNearbyInteraction() {
  if (isAnyMenuOpen() || inActiveDuel || isSpectating) return false;
  if (nearShop) { setStoreOpen(true, nearShop.id); return true; }
  if (nearQuestMaster) { setQuestOpen(true); return true; }
  if (nearAltar) { sendWs({ type: 'altar_socket_gem' }); return true; }
  if (nearStall) { closeSubMenus(); tradeUI.openStallViewer(nearStall); return true; }
  if (inFountainCircle) { closeSubMenus(); safeTown.openFountainLedger(); return true; }
  return false;
}
interactPromptEl.addEventListener('click', triggerNearbyInteraction);

respawnBtn.addEventListener('click', () => {
  if (!isLoggedIn || !isDead) return;
  safeTown.unsit(true);
  isDead = false; isDying = false; deathAnimElapsed = 0; pendingDeathSummary = null; combatUntil = 0; speedBoostUntil = 0; invisibleUntil = 0; divineBuffUntil = 0; paladinSkillReadyAt = 0; shadowStepUntil = 0; assassinSkillReadyAt = 0; poisonUntil = 0; afkElapsedSec = 0; isSpectating = false; spectatorSeat = null; player.webHp = 0; iceVx = 0; iceVy = 0; deathMenuEl.classList.add('hidden');
  player.x = SPAWN_POS.x; player.y = SPAWN_POS.y; player.vx = 0; player.vy = 0; player.cooldownTimer = 0; player.chargeSec = 0; player.swingTimer = 0; player.blockTimer = 0; player.blockCooldownTimer = 0;
  input.block = false; input.attack = false; aimStickPulled = false; lastAttackerId = ''; lastAttackerName = ''; lastAttackerAt = 0;
  spawnProtectedUntil = Date.now() + SPAWN_PROTECTION_MS; wasSpawnProtected = true;
  sendWs({ type: 'respawn' }); ensureOwnedGearEquippedLocally(); sendWs({ type: 'change_class', classId: activeClass.id, initialPick: true });
  saveProgressToProfile(); syncMaxHpFromArmor(false); player.hp = player.maxHp;
  updateHpUI(); updateXpUI(); updateCoinsUI(); updateStatusBadgesUI(); syncHudClassInfo(); renderHotbarUI(); renderQuestTrackerUI(); refreshCursorState(); publishPlayerState(true); updateLobbyStatus();
  persistLastPosition(SPAWN_POS);
  spawnPopup(player.x + 16, player.y - 38, 'RESPAWNED IN TOWN', '#38bdf8');
});

function triggerBlock() {
  if (isAnyMenuOpen() || isSpectating || wsKicked || isDead || isDying || player.blockTimer > 0 || player.blockCooldownTimer > 0) return;
  player.blockTimer = BLOCK_DURATION_SEC; input.block = true; input.attack = false; player.chargeSec = 0; aimStickPulled = false;
  syncBlockButtonUI(); publishPlayerState(true);
}
function triggerPaladinSkill() {
  if (isAnyMenuOpen() || isSpectating || wsKicked || isDead || isDying || activeClass.id !== 'paladin') return;
  if (!wsConnected) { spawnPopup(player.x + 16, player.y - 40, 'OFFLINE — RECONNECTING', '#f87171'); return; }
  if (Date.now() < paladinSkillReadyAt) { spawnPopup(player.x + 16, player.y - 40, `AEGIS CD: ${Math.max(1, Math.ceil((paladinSkillReadyAt - Date.now()) / 1000))}s`, '#94a3b8'); return; }
  sendWs({ type: 'paladin_skill' });
}
function triggerAssassinSkill() {
  if (isAnyMenuOpen() || isSpectating || wsKicked || isDead || isDying || activeClass.id !== 'assassin') return;
  if (!wsConnected) { spawnPopup(player.x + 16, player.y - 40, 'OFFLINE — RECONNECTING', '#f87171'); return; }
  if (Date.now() < assassinSkillReadyAt) { spawnPopup(player.x + 16, player.y - 40, `STEALTH CD: ${Math.max(1, Math.ceil((assassinSkillReadyAt - Date.now()) / 1000))}s`, '#94a3b8'); return; }
  sendWs({ type: 'assassin_skill' });
}
hudPaladinSkillBtn?.addEventListener('click', triggerPaladinSkill);
hudAssassinSkillBtn?.addEventListener('click', triggerAssassinSkill);

// --- Dual-Stick Touch Controls ---
function setupTouchJoystick(el, knobEl, onMove, onEnd) {
  if (!el || !knobEl) return; let activeId = null; const maxR = 34;
  const updateStick = (touch) => {
    const rect = el.getBoundingClientRect();
    const dx = touch.clientX - (rect.left + rect.width / 2), dy = touch.clientY - (rect.top + rect.height / 2);
    const dist = Math.hypot(dx, dy), clamped = Math.min(dist, maxR), angle = Math.atan2(dy, dx);
    const kx = dist > 0 ? Math.cos(angle) * clamped : 0, ky = dist > 0 ? Math.sin(angle) * clamped : 0;
    knobEl.style.transform = `translate(calc(-50% + ${kx}px), calc(-50% + ${ky}px))`;
    onMove(kx / maxR, ky / maxR, dist, angle);
  };
  el.addEventListener('touchstart', (e) => { e.preventDefault(); if (activeId !== null) return; activeId = e.changedTouches[0].identifier; updateStick(e.changedTouches[0]); }, { passive: false });
  el.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === activeId) updateStick(t); }, { passive: false });
  const endStick = (e) => { for (const t of e.changedTouches) if (t.identifier === activeId) { activeId = null; knobEl.style.transform = 'translate(-50%, -50%)'; onEnd(); } };
  el.addEventListener('touchend', endStick); el.addEventListener('touchcancel', endStick);
}

setupTouchJoystick(document.getElementById('move-joystick'), document.getElementById('move-joystick-knob'), (nx, ny) => { if (isSpectating) return; input.left = nx < -0.25; input.right = nx > 0.25; input.up = ny < -0.25; input.down = ny > 0.25; }, () => { input.left = false; input.right = false; input.up = false; input.down = false; });
setupTouchJoystick(document.getElementById('aim-joystick'), document.getElementById('aim-joystick-knob'), (_nx, _ny, dist, angle) => {
  if (dist <= 6 || isSpectating) return; touchAimAngle = angle; player.aimAngle = angle; hasTouchAimed = true; touchAimActive = true;
  player.facing = Math.abs(Math.cos(angle)) >= Math.abs(Math.sin(angle)) ? (Math.cos(angle) < 0 ? 'left' : 'right') : (Math.sin(angle) < 0 ? 'up' : 'down');
  if (isDead || isDying || isBlockingNow() || (!inActiveDuel && (isSpawnProtected() || isPlayerInSafeZone()))) { input.attack = false; aimStickPulled = false; return; }
  if (dist > 10) { aimStickPulled = true; const w = getActiveWeapon(); input.attack = isMeleeWeapon(w) || isBowWeapon(w); }
}, () => {
  if (aimStickPulled && !isAnyMenuOpen() && !isSpectating && !isDead && !isDying && !isBlockingNow() && (inActiveDuel || (!isSpawnProtected() && !isPlayerInSafeZone()))) {
    const w = getActiveWeapon();
    if (isBowWeapon(w) && player.cooldownTimer <= 0 && player.chargeSec > 0) fireArrow(player.chargeSec);
    else if (isStaffWeapon(w) && player.cooldownTimer <= 0) castStaffSpell();
  }
  aimStickPulled = false; touchAimActive = false; input.attack = false; player.chargeSec = 0; player.wasAttackHeld = false;
});
if (btnBlock) { btnBlock.addEventListener('touchstart', (e) => { e.preventDefault(); triggerBlock(); }, { passive: false }); btnBlock.addEventListener('mousedown', (e) => { e.preventDefault(); triggerBlock(); }); }
if (btnPaladinSkill) { btnPaladinSkill.addEventListener('touchstart', (e) => { e.preventDefault(); triggerPaladinSkill(); }, { passive: false }); btnPaladinSkill.addEventListener('mousedown', (e) => { e.preventDefault(); triggerPaladinSkill(); }); }
if (btnAssassinSkill) { btnAssassinSkill.addEventListener('touchstart', (e) => { e.preventDefault(); triggerAssassinSkill(); }, { passive: false }); btnAssassinSkill.addEventListener('mousedown', (e) => { e.preventDefault(); triggerAssassinSkill(); }); }

// --- Popups & Damage ---
function spawnPopup(x, y, text, color, id = '') {
  if (id) { const e = damagePopups.find((p) => p.id === id); if (e) { e.text = text; e.color = color; e.life = e.maxLife; return e; } }
  let ay = y; for (let p = 0; p < 8; p += 1) { if (!damagePopups.some((d) => Math.abs(d.x - x) < 68 && Math.abs(d.y - ay) < 18)) break; ay -= 18; }
  const pop = { id, x, y: ay, text, color, life: 1.0, maxLife: 1.0 }; damagePopups.push(pop); return pop;
}
function spawnHitPopups(x, y, finalDamage, blockedPct, damageType, hitId = '', isCrit = false, isAmbush = false) {
  const txt = isAmbush ? `AMBUSH -${finalDamage}!` : isCrit ? `CRIT -${finalDamage}!` : `-${finalDamage}`;
  const col = isCrit ? '#fb7185' : damageType === 'magical' ? '#c084fc' : blockedPct > 0 ? '#fb7185' : '#facc15';
  const dp = spawnPopup(x, y, txt, col, hitId ? `dmg:${hitId}` : '');
  const bi = hitId ? `blk:${hitId}` : '';
  if (blockedPct > 0) spawnPopup(x, dp.y - 19, `BLOCKED ${blockedPct}%`, '#60a5fa', bi);
  else if (bi) { const i = damagePopups.findIndex((p) => p.id === bi); if (i !== -1) damagePopups.splice(i, 1); }
}
function spawnBurst(x, y, radius, color) { spellBursts.push({ x, y, radius, color, life: 0.28, maxLife: 0.28 }); }

function startPlayerDeath(killerId, killerName) {
  if (isDead || isDying || inActiveDuel) return;
  safeTown.unsit(true);
  const keptProg = xpToLevelProgress(Math.floor(getTotalXp(player.level, player.xp) * 0.75));
  const prevCoins = ceilCoins(player.coins), keptCoins = ceilCoins(prevCoins * 0.75), droppedCoinsCount = Math.max(0, prevCoins - keptCoins);
  const isPlayerKill = Boolean(killerId && !killerId.startsWith('mob:') && killerId !== clientId && Date.now() - lastAttackerAt < KILL_CREDIT_WINDOW_MS);
  const displayKiller = killerName || lastAttackerName || 'Wilderness Hazard';
  const keptInventory = player.inventory.filter((e) => ITEM_DEFS[e.itemId] && ITEM_DEFS[e.itemId].type !== 'consumable');
  const keptIds = new Set(keptInventory.map((i) => i.uid));
  isDying = true; deathAnimElapsed = 0; combatUntil = 0; speedBoostUntil = 0; invisibleUntil = 0; divineBuffUntil = 0; shadowStepUntil = 0; poisonUntil = 0; afkElapsedSec = 0; isSpectating = false; spectatorSeat = null; player.webHp = 0; iceVx = 0; iceVy = 0; closeSubMenus(); selectedInvKey = null;
  player.hp = 0; player.vx = 0; player.vy = 0; player.blockTimer = 0; player.blockCooldownTimer = 0; player.chargeSec = 0; player.swingTimer = 0; input.block = false; input.attack = false; aimStickPulled = false;
  player.level = keptProg.level; player.xp = keptProg.xp; player.xpToNext = keptProg.xpToNext; player.coins = keptCoins;
  player.inventory = keptInventory; player.equipped = { weapon: keptIds.has(player.equipped.weapon) ? player.equipped.weapon : null, armor: keptIds.has(player.equipped.armor) ? player.equipped.armor : null }; player.hotbar = player.hotbar.map((uid) => (uid && keptIds.has(uid) ? uid : null));
  saveProgressToProfile(); updateHpUI(); updateXpUI(); updateCoinsUI(); updateStatusBadgesUI(); syncHudClassInfo(); renderHotbarUI(); renderQuestTrackerUI();
  pendingDeathSummary = { killerText: isPlayerKill ? `Slain by ${displayKiller}` : `Defeated by ${displayKiller}`, lossText: `Kept 75% XP (LVL ${keptProg.level}), ${keptCoins} coins & gear · Dropped ${droppedCoinsCount} coins & potions` };
  clearLastPosition();
  sendWs({ type: 'died', killerId: isPlayerKill ? killerId : '', victimName: profile?.username || 'Player' }); publishPlayerState(true); refreshCursorState(); updateLobbyStatus();
}

function applyDamageToPlayer(rawAmount, damageType = 'physical', attackerId = '', attackerName = '', canDodge = true, isCrit = false) {
  if (adminPanel.isGodMode()) {
    spawnPopup(player.x + 16, player.y - 34, 'NO DAMAGE', '#4ade80');
    return { finalDamage: 0, blockedPct: 0, dodged: false, died: false };
  }
  if (isDead || isDying || isSpectating) return { finalDamage: 0, blockedPct: 0, dodged: false, died: false };
  if (!inActiveDuel && isPlayerInSafeZone()) return { finalDamage: 0, blockedPct: 0, dodged: false, died: false };
  if (!inActiveDuel && isSpawnProtected()) { spawnPopup(player.x + 16, player.y - 34, 'SHIELDED', '#38bdf8'); return { finalDamage: 0, blockedPct: 0, dodged: false, died: false }; }
  if (canDodge && getAssassinEvasionChance() > 0 && Math.random() < getAssassinEvasionChance()) {
    spawnPopup(player.x + 16, player.y - 36, 'DODGED!', '#fda4af');
    return { finalDamage: 0, blockedPct: 0, dodged: true, died: false };
  }
  const armor = getActiveArmor();
  let finalDamage = rawAmount * (1 - (damageType === 'magical' ? armor.magicalReduction || 0 : armor.physicalReduction || 0));
  if (isDivineBuffed()) finalDamage *= 1 - PALADIN_BUFF_REDUCTION;
  let blockedPct = 0;
  if (isBlockingNow()) { blockedPct = getShieldReductionPct(player.level, activeClass.id); finalDamage *= 1 - blockedPct / 100; }
  finalDamage = Math.max(0, Math.round(finalDamage * 10) / 10);
  player.hp = Math.max(0, Math.round((player.hp - finalDamage) * 10) / 10);
  player.hurtFlashTimer = 0.16;
  if (attackerId) { lastAttackerId = attackerId; lastAttackerName = attackerName || 'Opponent'; lastAttackerAt = Date.now(); }
  updateHpUI(); spawnHitPopups(player.x + 16, player.y - 36, finalDamage, blockedPct, damageType, '', isCrit, false);
  if (player.hp <= 0) {
    if (inActiveDuel) { if (!duelDefeatSent) { duelDefeatSent = true; sendWs({ type: 'duel_defeat' }); } return { finalDamage, blockedPct, dodged: false, died: true }; }
    startPlayerDeath(attackerId || lastAttackerId, attackerName || lastAttackerName);
    return { finalDamage, blockedPct, dodged: false, died: true };
  }
  return { finalDamage, blockedPct, dodged: false, died: false };
}

// --- Keyboard, Mouse (Click-to-Inspect Players & Stalls) & Viewport ---
const keyMap = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };

function isTypingInField() {
  const tag = document.activeElement?.tagName;
  return socialUI.isChatFocused() || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape') {
    if (isTypingInField()) { document.activeElement?.blur?.(); return; }
    if (accountUI.isOpen()) { accountUI.tryClose(); return; }
    if (adminPanel.isOpen()) { adminPanel.close(); return; }
    if (isSpectating) exitSpectatorMode(true, 'EXITED SPECTATOR MODE');
    else if (duelModal.isOpen()) sendWs({ type: 'duel_leave' });
    else if (safeTown.isFountainOpen()) safeTown.closeFountain();
    else if (tradeUI.isModalOpen()) tradeUI.closeAll();
    else if (socialUI.isModalOpen()) { socialUI.closeProfileModal(); socialUI.closeSocialMenu(); }
    else if (worldMapOpen) setWorldMapOpen(false);
    else if (invMenuOpen) setInventoryOpen(false);
    else if (storeMenuOpen) setStoreOpen(false);
    else if (questMenuOpen) setQuestOpen(false);
    else if (serverMenuOpen) setServerMenuOpen(false);
    else if (classMenuOpen && hasChosenClass) setClassMenuOpen(false);
    return;
  }
  if (isTypingInField()) return;
  if (e.code === 'Enter' && isLoggedIn && hasChosenClass && !isAnyMenuOpen()) { e.preventDefault(); socialUI.focusChatInput(); return; }
  if (isSpectating) return;

  if (e.code === 'KeyM' && isLoggedIn && !authOpen && !wsKicked && !isDead && !isDying && !duelModal.isOpen() && hasChosenClass) { setWorldMapOpen(!worldMapOpen); return; }
  if (e.code === 'KeyO' && isLoggedIn && !authOpen && !wsKicked && !isDead && !isDying && !duelModal.isOpen() && hasChosenClass) { if (socialUI.isModalOpen()) socialUI.closeSocialMenu(); else { closeSubMenus(); socialUI.openSocialMenu('friends'); } return; }
  if (e.code === 'KeyB' && isLoggedIn && !authOpen && !wsKicked && !isDead && !isDying && !duelModal.isOpen() && hasChosenClass) { if (tradeUI.isModalOpen()) tradeUI.closeMarketplace(); else { closeSubMenus(); tradeUI.openMarketplace('browse'); } return; }
  if (e.code === 'KeyE') {
    if (accountUI.isOpen()) { accountUI.tryClose(); return; }
    if (adminPanel.isOpen()) { adminPanel.close(); return; }
    if (blacksmith.isOpen()) { blacksmith.close(); refreshCursorState(); return; }
    if (safeTown.isFountainOpen()) { safeTown.closeFountain(); return; }
    if (tradeUI.isModalOpen()) { tradeUI.closeAll(); return; }
    if (socialUI.isModalOpen()) { socialUI.closeProfileModal(); socialUI.closeSocialMenu(); return; }
    if (storeMenuOpen) { setStoreOpen(false); return; }
    if (questMenuOpen) { setQuestOpen(false); return; }
    if (invMenuOpen) { setInventoryOpen(false); return; }
    if (serverMenuOpen) { setServerMenuOpen(false); return; }
    if (worldMapOpen) { setWorldMapOpen(false); return; }
    if (classMenuOpen && hasChosenClass) { setClassMenuOpen(false); return; }
    if (isLoggedIn && !authOpen && !wsKicked && !isDead && !isDying && !duelModal.isOpen() && hasChosenClass) {
      if (!triggerNearbyInteraction()) setInventoryOpen(true);
    }
    return;
  }
  if (e.code === 'KeyI' && isLoggedIn && !authOpen && !wsKicked && !isDead && !isDying && !duelModal.isOpen() && hasChosenClass) { setInventoryOpen(!invMenuOpen); return; }
  if (e.code === 'KeyC' && isLoggedIn && !authOpen && !wsKicked && !isDead && !isDying && !duelModal.isOpen() && hasChosenClass) { setClassMenuOpen(!classMenuOpen, false); return; }
  if (!isAnyMenuOpen() && /^Digit[1-5]$/.test(e.code)) { activateHotbarSlot(Number(e.code.slice(5)) - 1); return; }
  if (isAnyMenuOpen()) return;
  if (e.code === 'KeyR') {
    if (activeClass.id === 'paladin') { triggerPaladinSkill(); return; }
    if (activeClass.id === 'assassin') { triggerAssassinSkill(); return; }
  }
  if (keyMap[e.code]) input[keyMap[e.code]] = true;
  if (e.code === 'Space') { e.preventDefault(); input.attack = true; }
  if (e.code === 'KeyH') showHitboxes = !showHitboxes;
});
window.addEventListener('keyup', (e) => { if (keyMap[e.code]) input[keyMap[e.code]] = false; if (e.code === 'Space') input.attack = false; });
window.addEventListener('mousemove', (e) => { const r = canvas.getBoundingClientRect(); mouseWorldX = (e.clientX - r.left - viewTransform.offsetX) / viewTransform.scale; mouseWorldY = (e.clientY - r.top - viewTransform.offsetY) / viewTransform.scale; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

canvas.addEventListener('mousedown', (e) => {
  if (isAnyMenuOpen() || isSpectating || wsKicked) return;
  const r = canvas.getBoundingClientRect();
  const wx = (e.clientX - r.left - viewTransform.offsetX) / viewTransform.scale;
  const wy = (e.clientY - r.top - viewTransform.offsetY) / viewTransform.scale;

  if (e.button === 0) {
    for (const stall of tradeUI.getStalls()) {
      if (Math.hypot(wx - stall.x, wy - stall.y) <= 40) {
        closeSubMenus();
        tradeUI.openStallViewer(stall);
        return;
      }
    }
    if (isPlayerInSafeZone() || e.shiftKey) {
      for (const rp of remotePlayers.values()) {
        if (rp.dead || rp.invisible) continue;
        if (Math.hypot(wx - ((rp.renderX ?? rp.x) + 16), wy - ((rp.renderY ?? rp.y) + 20)) <= 28) {
          socialUI.openProfileByQuery({ targetAccountId: rp.accountId, username: rp.username });
          return;
        }
      }
    }
    if (!isBlockingNow()) input.attack = true;
  }
  if (e.button === 2) triggerBlock();
});
window.addEventListener('mouseup', (e) => { if (e.button === 0) input.attack = false; });

function resizeCanvas() {
  canvas.width = Math.max(1, Math.round(canvas.clientWidth || window.innerWidth));
  canvas.height = Math.max(1, Math.round(canvas.clientHeight || window.innerHeight));
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);
window.addEventListener('orientationchange', () => setTimeout(resizeCanvas, 120));
window.visualViewport?.addEventListener('resize', resizeCanvas);

// --- Obstacles (All Safe Town Prop Hitboxes + Grand Fountain), Biome Order, Arena Lockdown & Projectiles ---
function getObstacleBoxes() {
  const list = [
    ...getSafeTownColliders(),
    ...SHOPS.map((s) => ({ x: s.x, y: s.y, w: s.w, h: s.h })),
    { x: QUEST_MASTER.x, y: QUEST_MASTER.y, w: QUEST_MASTER.w, h: QUEST_MASTER.h },
    ...TREES.map((t) => getHitbox(t)),
    ...RUIN_PILLARS,
    ...ROCKS.map((r) => getHitbox(r)),
  ];
  // Circular Colosseum outer wall collision is enforced in canOccupy()
  return list;
}
function getSolidBoxes() { return [...getObstacleBoxes(), getHitbox(dummy)]; }
function getAttackBox() { const cx = player.x + 16, cy = player.y + 20, r = getActiveWeapon().range, angle = getSwordsmanAngle({ facing: player.facing, aimAngle: player.aimAngle, useAimAngle: touchMode && hasTouchAimed }); return { x: cx + Math.cos(angle) * (r * 0.52) - 24, y: cy + Math.sin(angle) * (r * 0.52) - 24, w: 48, h: 48 }; }
function getShotAngle() { return touchMode && hasTouchAimed ? touchAimAngle : player.aimAngle; }

function isBlockedByClientGate(cx, cy, prevCx, prevCy) {
  if (isAdminBypassActive()) return '';

  // 1. Linear Biome Progression Check (Highlands -> Venomwood -> Hollow Mire -> Frozen Kingdom -> Ashen Wastes)
  for (const reg of Object.values(REGIONS)) {
    if (reg.bounds.some((b) => rectContains(b, cx, cy, 0))) {
      const req = BIOME_REQ_GUARDIAN[reg.id];
      if (req && !defeatedGuardians.has(req.id)) {
        return `Locked! Defeat ${req.label} first!`;
      }
    }
  }

  // 2. Active Boss Arena Lockdown Walls (after 10s grace countdown finishes)
  for (const g of worldBosses.guardians || []) {
    if (!g.alive || !g.arenaLocked) continue;
    const ar = g.id === 'primordial_king' ? HOLLOW_THRONE.arena : REGIONS[g.regionId]?.arena;
    if (!ar) continue;
    const wasInside = rectContains(ar, prevCx, prevCy, -6);
    const nowInside = rectContains(ar, cx, cy, -6);
    if (wasInside && !nowInside) return `LOCKED IN BATTLE with ${g.name}! Defeat the Guardian to break the seal!`;
    if (!wasInside && nowInside) return `${g.name}'s Arena is SEALED IN COMBAT!`;
  }

  // 3. Regional Objective Gates
  const rStates = worldBosses.regions || {};
  for (const reg of Object.values(REGIONS)) {
    const rs = rStates[reg.id];
    if (!rs?.gateOpen) {
      if (rectContains(reg.gate, cx, cy, 12) || rectContains(reg.arena, cx, cy, 10)) return `${reg.name} Gate Locked — Clear all objectives!`;
      if (reg.id === 'frozen_kingdom' && rectContains(reg.bounds[0], cx, cy, 0)) {
        const objs = rs?.objectives || reg.objectives;
        if (!objs[0]?.completed && cx < objs[0].x - 24) return 'Defeat First Ice Gate Royal Guardian first!';
        if (!objs[1]?.completed && cx < objs[1].x - 24) return 'Unlock Second Citadel Gate first!';
      }
    }
  }

  // 4. Hollow Throne Ancient Seal Gate
  if (!worldBosses.altar?.throneOpen) {
    if (rectContains(HOLLOW_THRONE.gate, cx, cy, 12) || rectContains(HOLLOW_THRONE.arena, cx, cy, 14)) return 'Socket all 5 Guardian Gems at the Ancient Seal Altar!';
  }
  return '';
}

function fireHolyWave(w) {
  if (!isPaladinWeapon(w) || isDead || isDying || isBlockingNow() || isSpectating || (!inActiveDuel && (isSpawnProtected() || isPlayerInSafeZone()))) return;
  const ang = getSwordsmanAngle({ facing: player.facing, aimAngle: player.aimAngle, useAimAngle: touchMode && hasTouchAimed });
  const proj = { kind: 'holy_wave', inDuel: inActiveDuel, x: player.x + 16 + Math.cos(ang) * 18, y: player.y + 20 + Math.sin(ang) * 18, vx: Math.cos(ang) * 345, vy: Math.sin(ang) * 345, angle: ang, damage: w.holyWaveDamage || 3.5, damageType: 'magical', radius: 11, splashRadius: 0, pierceLeft: 2, hitMobIds: [], hitPetIds: [], traveled: 0, maxDist: w.holyWaveRange || 180 };
  projectiles.push(proj); publishProjectile(proj);
}

function fireArrow(chargeSec) {
  const w = getActiveWeapon(); if (!isBowWeapon(w) || isDead || isDying || isBlockingNow() || isSpectating || (!inActiveDuel && (isSpawnProtected() || isPlayerInSafeZone()))) return;
  const maxC = w.maxChargeSec || 2.5, clamped = Math.min(maxC, Math.max(0, chargeSec)), dmg = Math.round(w.damage * (1 + clamped * 0.08) * 100) / 100;
  if (player.webHp > 0) { damageOwnWeb(dmg); player.cooldownTimer = w.cooldown; return; }
  const ang = getShotAngle(), speed = 360 + (clamped / maxC) * 260;
  const proj = { kind: 'arrow', inDuel: inActiveDuel, x: player.x + 16, y: player.y + 20, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, angle: ang, damage: dmg, damageType: 'physical', radius: 5, pierceLeft: w.pierceCount || 0, hitMobIds: [], hitPetIds: [], traveled: 0, maxDist: getBowRange(w, clamped) };
  projectiles.push(proj); publishProjectile(proj); player.cooldownTimer = w.cooldown;
}

function castStaffSpell() {
  const w = getActiveWeapon(); if (!isStaffWeapon(w) || isDead || isDying || isBlockingNow() || isSpectating || (!inActiveDuel && (isSpawnProtected() || isPlayerInSafeZone()))) return;
  if (player.webHp > 0) { damageOwnWeb(w.damage); player.cooldownTimer = w.cooldown; return; }
  const ang = getShotAngle(), kind = w.projectileKind || 'arcane_bolt';
  const proj = { kind, inDuel: inActiveDuel, x: player.x + 16 + Math.cos(ang) * 14, y: player.y + 20 + Math.sin(ang) * 14, vx: Math.cos(ang) * 335, vy: Math.sin(ang) * 335, angle: ang, damage: w.damage, damageType: 'magical', radius: 7, splashRadius: w.splashRadius || 0, pierceLeft: 0, hitMobIds: [], hitPetIds: [], traveled: 0, maxDist: w.range };
  projectiles.push(proj); publishProjectile(proj); player.cooldownTimer = w.cooldown;
}

function updateProjectiles(dt, shieldedNow) {
  const dummyHurt = getHurtbox(dummy), obstacles = getObstacleBoxes(), playerHurt = getHurtbox(player);
  for (let i = projectiles.length - 1; i >= 0; i -= 1) {
    const pr = projectiles[i], prevX = pr.x, prevY = pr.y;
    pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.traveled += Math.hypot(pr.vx * dt, pr.vy * dt);
    const own = !pr.ownerId || pr.ownerId === clientId;
    const isMobProj = typeof pr.ownerId === 'string' && pr.ownerId.startsWith('mob:');
    const isSpell = pr.kind !== 'arrow';

    if (pr.inDuel) {
      if (Math.hypot(pr.x - ARENA_CIRCLE.cx, pr.y - ARENA_CIRCLE.cy) > ARENA_CIRCLE.pitRadius - 4 || pr.traveled >= pr.maxDist) {
        if (isSpell && pr.splashRadius) spawnBurst(pr.x, pr.y, pr.splashRadius * (own ? 1 : 0.7), getSpellColor(pr.kind));
        if (isSpell && own) triggerSpellSplash(pr);
        projectiles.splice(i, 1); continue;
      }
      if (!own) {
        let hitRemote = false;
        for (const [rpId, rp] of remotePlayers.entries()) {
          if (!rp.inDuel || rp.dead || rpId === pr.ownerId) continue;
          if (segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect({ x: (rp.renderX ?? rp.x) + 4, y: (rp.renderY ?? rp.y) + 2, w: 24, h: 36 }, pr.radius))) {
            if (isSpell && pr.splashRadius) spawnBurst(pr.x, pr.y, pr.splashRadius, getSpellColor(pr.kind));
            hitRemote = true; break;
          }
        }
        if (hitRemote) { projectiles.splice(i, 1); continue; }
      }
    } else if (isPointInSafeZone(pr.x, pr.y, 0)) {
      if (isSpell && pr.splashRadius) spawnBurst(pr.x, pr.y, pr.splashRadius * 0.6, getSpellColor(pr.kind));
      projectiles.splice(i, 1); continue;
    }

    if (isMobProj && !inActiveDuel && !isSpectating && !isDead && !isDying && segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect(playerHurt, pr.radius + 4))) {
      spawnBurst(pr.x, pr.y, pr.kind === 'witch_poison' ? 28 : 18, getSpellColor(pr.kind));
      projectiles.splice(i, 1); continue;
    }
    if (own && !inActiveDuel && !isSpectating && !shieldedNow && segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect(dummyHurt, pr.radius))) {
      dummy.hurtTimer = 0.14; spawnPopup(dummy.x + 16, dummy.y - 6, `-${pr.damage}`, pr.damageType === 'magical' ? getSpellColor(pr.kind) : '#facc15');
      if (isSpell) triggerSpellSplash(pr); projectiles.splice(i, 1); continue;
    }

    if (own && !isSpectating && (inActiveDuel || !shieldedNow)) {
      let removeProj = false;
      for (const [rpId, rp] of remotePlayers.entries()) {
        if (inActiveDuel && rpId !== duelOpponentId) continue;
        if (!inActiveDuel && (rp.inDuel || isPartyMember(rp.accountId))) continue;
        if ((inActiveDuel || !rp.spawnProtected) && !rp.dead && segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect({ x: (rp.renderX ?? rp.x) + 4, y: (rp.renderY ?? rp.y) + 2, w: 24, h: 36 }, pr.radius))) {
          publishHitToPlayer(rpId, rp, pr.damage, pr.damageType, 'projectile'); if (isSpell) triggerSpellSplash(pr, '', rpId); removeProj = true; break;
        }
        if (rp.classId === 'tamer') {
          for (const rpet of rp.pets || []) {
            if (rpet.summoned === false || pr.hitPetIds?.includes(rpet.id)) continue;
            const r = (MOB_VISUALS[rpet.typeKey] || MOB_VISUALS.slime_E).radius;
            if (segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect({ x: (rpet.renderX ?? rpet.x) - r, y: (rpet.renderY ?? rpet.y) - r, w: r * 2, h: r * 2 }, pr.radius))) {
              publishPetHit(rpId, rpet, pr.damage, pr.damageType, 'projectile');
              if (isSpell && pr.splashRadius) { triggerSpellSplash(pr, '', '', rpet.id); removeProj = true; break; }
              if ((pr.pierceLeft || 0) > 0) { pr.pierceLeft -= 1; pr.hitPetIds.push(rpet.id); } else { removeProj = true; break; }
            }
          }
        }
        if (removeProj) break;
      }
      if (removeProj) { projectiles.splice(i, 1); continue; }

      if (!inActiveDuel) {
        for (const g of worldBosses.guardians || []) {
          if (!g.alive || g.sealed) continue;
          const r = (GUARDIAN_VISUALS[g.id]?.radius || 38);
          if (segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect({ x: g.x - r, y: g.y - r, w: r * 2, h: r * 2 }, pr.radius))) {
            publishGuardianHit(g, pr.damage, pr.damageType);
            if (isSpell) triggerSpellSplash(pr, '', '', '', g.id);
            removeProj = true; break;
          }
        }
        if (removeProj) { projectiles.splice(i, 1); continue; }

        for (const m of mobs.values()) {
          if (!m.alive || pr.hitMobIds?.includes(m.id)) continue;
          const r = (MOB_VISUALS[m.typeKey] || MOB_VISUALS.slime_E).radius;
          if (segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect({ x: (m.renderX ?? m.x) - r, y: (m.renderY ?? m.y) - r, w: r * 2, h: r * 2 }, pr.radius))) {
            publishMobHit(m, pr.damage, pr.damageType, 'projectile');
            if (isSpell && pr.splashRadius) { triggerSpellSplash(pr, m.id); removeProj = true; break; }
            if ((pr.pierceLeft || 0) > 0) { pr.pierceLeft -= 1; pr.hitMobIds.push(m.id); spawnPopup(m.renderX ?? m.x, (m.renderY ?? m.y) - 38, pr.kind === 'holy_wave' ? 'HOLY!' : 'PIERCE!', '#facc15'); }
            else { removeProj = true; break; }
          }
        }
        if (removeProj) { projectiles.splice(i, 1); continue; }
      }
    }
    if (!pr.inDuel) {
      const hitObs = obstacles.some((o) => segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect(o, pr.radius * 0.5)));
      const outBounds = pr.traveled >= pr.maxDist || pr.x < WORLD_BORDER.x || pr.x > WORLD_BORDER.x + WORLD_BORDER.w || pr.y < WORLD_BORDER.y || pr.y > WORLD_BORDER.y + WORLD_BORDER.h;
      if (hitObs || outBounds) { if (isSpell && own) triggerSpellSplash(pr); projectiles.splice(i, 1); }
    }
  }
}

function interpolatePets(petList, dt, petA) {
  for (const pet of petList) {
    if (pet.summoned === false) continue;
    const tx = (pet.x ?? 0) + (pet.vx || 0) * Math.min(dt, 0.05), ty = (pet.y ?? 0) + (pet.vy || 0) * Math.min(dt, 0.05);
    pet.renderX = (pet.renderX ?? tx) + (tx - (pet.renderX ?? tx)) * petA;
    pet.renderY = (pet.renderY ?? ty) + (ty - (pet.renderY ?? ty)) * petA;
    pet.hopPhase = (pet.hopPhase || 0) + (Math.hypot(pet.vx || 0, pet.vy || 0) > 6 ? 8.0 : 3.2) * dt;
    if (pet.hurtTimer > 0) pet.hurtTimer = Math.max(0, pet.hurtTimer - dt);
  }
}

// --- Main Update & Render Loop ---
function update(dt) {
  for (let i = spellBursts.length - 1; i >= 0; i -= 1) { spellBursts[i].life -= dt; if (spellBursts[i].life <= 0) spellBursts.splice(i, 1); }
  for (let i = damagePopups.length - 1; i >= 0; i -= 1) { damagePopups[i].y -= 30 * dt; damagePopups[i].life -= dt; if (damagePopups[i].life <= 0) damagePopups.splice(i, 1); }
  if (player.hurtFlashTimer > 0) player.hurtFlashTimer = Math.max(0, player.hurtFlashTimer - dt);
  if (drinkAnim.timer > 0) drinkAnim.timer = Math.max(0, drinkAnim.timer - dt);
  if (localEmote && Date.now() >= localEmoteUntil) localEmote = '';

  const inAfkNow = isPlayerInAfkZone();
  afkElapsedSec = inAfkNow ? Math.min(AFK_COIN_INTERVAL_SEC, afkElapsedSec + dt) : 0;

  if (isPoisoned() && !isDead && !isDying && !isPlayerInSafeZone()) {
    poisonTickAccum += dt;
    if (poisonTickAccum >= 1) { poisonTickAccum -= 1; applyDamageToPlayer(poisonDps, 'magical', 'mob:witch', 'Poison', false, false); publishPlayerState(true); }
  } else if (poisonUntil > 0 && Date.now() >= poisonUntil) { poisonUntil = 0; updateHpUI(); }

  if (invisibleUntil > 0 && Date.now() >= invisibleUntil) { invisibleUntil = 0; spawnPopup(player.x + 16, player.y - 44, 'INVISIBILITY ENDED', '#cbd5e1'); }
  if (divineBuffUntil > 0 && Date.now() >= divineBuffUntil) { divineBuffUntil = 0; updateHpUI(); }
  if (shadowStepUntil > 0 && Date.now() >= shadowStepUntil) { shadowStepUntil = 0; updateHpUI(); }

  const nowInDuelBox = isPlayerInDuelBox();
  if (wasInDuelBox && !nowInDuelBox && !inActiveDuel && !isSpectating) {
    sendWs({ type: 'duel_leave' });
    publishPlayerState(true);
  }
  wasInDuelBox = nowInDuelBox;
  if (arenaBusy && !inActiveDuel && !isSpectating && !isDead && !isDying && !isAnyMenuOpen() && Date.now() >= spectatorCooldownUntil && isPlayerInDuelBox()) enterSpectatorMode();
  else if (isSpectating && !arenaBusy) exitSpectatorMode(true, 'ARENA MATCH ENDED');

  updateStatusBadgesUI(); syncPaladinSkillUI(); syncAssassinSkillUI();
  questCountdownTimer += dt;
  if (questCountdownTimer >= 1) { questCountdownTimer = 0; syncLocalQuestSlot(); if (questMenuOpen && !activeQuest) questStatusPillEl.textContent = `Refresh ${formatCountdown(getMsUntilNextQuestRefresh())}`; }
  partyHudTimer += dt;
  if (partyHudTimer >= 0.4) { partyHudTimer = 0; socialUI.renderPartyHUD(); }

  const zInfo = isSpectating ? { label: 'SPECTATING ARENA', danger: false } : getZoneInfo(player.x + 16, player.y + 20, inActiveDuel);
  zoneLabelEl.textContent = zInfo.label; zoneLabelEl.classList.toggle('danger', zInfo.danger);

  if (isDying) { deathAnimElapsed += dt; if (deathAnimElapsed >= DEATH_ANIM_SEC) { isDying = false; isDead = true; deathKillerEl.textContent = pendingDeathSummary?.killerText || 'Defeated.'; deathLossEl.textContent = pendingDeathSummary?.lossText || 'Kept 75% XP & gear'; deathMenuEl.classList.remove('hidden'); refreshCursorState(); updateLobbyStatus(); } }

  const posA = Math.min(1, dt * 16), aimA = Math.min(1, dt * 20), mobA = Math.min(1, dt * 12), petA = Math.min(1, dt * 14);
  for (const rp of remotePlayers.values()) {
    if (rp.classId === 'tamer' && rp.pets?.length) interpolatePets(rp.pets, dt, petA);
    if (rp.dead) { rp.deathAnim = Math.min(REMOTE_DEATH_ANIM_SEC, (rp.deathAnim || 0) + dt); continue; }
    const tx = (rp.x ?? 0) + (rp.vx || 0) * Math.min(dt, 0.05), ty = (rp.y ?? 0) + (rp.vy || 0) * Math.min(dt, 0.05);
    rp.renderX = (rp.renderX ?? tx) + (tx - (rp.renderX ?? tx)) * posA;
    rp.renderY = (rp.renderY ?? ty) + (ty - (rp.renderY ?? ty)) * posA;
    rp.renderAim = (rp.renderAim ?? rp.aimAngle ?? 0) + ((rp.aimAngle ?? 0) - (rp.renderAim ?? rp.aimAngle ?? 0)) * aimA;
    rp.renderWalk = !rp.sitting && Math.hypot(rp.vx || 0, rp.vy || 0) > 8 ? (rp.renderWalk ?? 0) + 12 * dt : 0;
    if (rp.swingTimer > 0) rp.swingTimer = Math.max(0, rp.swingTimer - dt);
  }
  for (const m of mobs.values()) { if (!m.alive) { m.deathFade = Math.max(0, (m.deathFade || 0) - dt); continue; } const tx = (m.x ?? 0) + (m.vx || 0) * Math.min(dt, 0.05), ty = (m.y ?? 0) + (m.vy || 0) * Math.min(dt, 0.05); m.renderX = (m.renderX ?? tx) + (tx - (m.renderX ?? tx)) * mobA; m.renderY = (m.renderY ?? ty) + (ty - (m.renderY ?? ty)) * mobA; m.hopPhase = (m.hopPhase || 0) + (Math.hypot(m.vx || 0, m.vy || 0) > 4 ? 7.5 : 3.2) * dt; if (m.hurtTimer > 0) m.hurtTimer = Math.max(0, m.hurtTimer - dt); }
  if (activeClass.id === 'tamer') interpolatePets(pets, dt, petA);

  safeTown.pruneTosses(performance.now());
  nearShop = null; nearQuestMaster = false; nearAltar = false; nearStall = null; nearBench = null; inFountainCircle = false;
  if (isLoggedIn && !isDead && !isDying && !inActiveDuel && !isSpectating) {
    const px = player.x + 16, py = player.y + 20;
    inFountainCircle = safeTown.isPointInFountainCircle(px, py);
    for (const shop of SHOPS) if (Math.hypot(px - shop.doorX, py - shop.doorY) <= shop.interactRadius) { nearShop = shop; break; }
    if (!nearShop && Math.hypot(px - QUEST_MASTER.standX, py - QUEST_MASTER.standY) <= QUEST_MASTER.interactRadius) nearQuestMaster = true;
    if (!nearShop && !nearQuestMaster && Math.hypot(px - ANCIENT_SEAL_ALTAR.x, py - ANCIENT_SEAL_ALTAR.y) <= ANCIENT_SEAL_ALTAR.interactRadius) nearAltar = true;
    if (!nearShop && !nearQuestMaster && !nearAltar) {
      for (const st of tradeUI.getStalls()) if (st.sellerId !== clientId && Math.hypot(px - st.x, py - st.y) <= 72) { nearStall = st; break; }
    }
    nearBench = safeTown.findNearBench(player);
    if (nearBench && !isAnyMenuOpen() && safeTown.canAutoSit()) {
      const wDx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      const wDy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
      if (wDx !== 0 || wDy !== 0 || Math.hypot(player.vx || 0, player.vy || 0) > 5) {
        safeTown.sitOnBench(nearBench, player, remotePlayers, { dx: wDx, dy: wDy });
      }
    }
    if (safeTown.isSitting()) {
      nearShop = null;
      nearQuestMaster = false;
      nearAltar = false;
      nearStall = null;
    }
  }
  if (nearShop && !isAnyMenuOpen()) { interactPromptEl.classList.remove('hidden', 'quest-prompt'); interactPromptEl.innerHTML = touchMode ? `Tap to visit <strong>${nearShop.name}</strong>` : `Press <strong>E</strong> to visit ${nearShop.name}`; }
  else if (nearQuestMaster && !isAnyMenuOpen()) { interactPromptEl.classList.remove('hidden'); interactPromptEl.classList.add('quest-prompt'); const act = isActiveQuestReady() ? 'claim reward from' : 'talk to'; interactPromptEl.innerHTML = touchMode ? `Tap to ${act} <strong>${QUEST_MASTER.name}</strong>` : `Press <strong>E</strong> to ${act} ${QUEST_MASTER.name}`; }
  else if (nearAltar && !isAnyMenuOpen()) { interactPromptEl.classList.remove('hidden'); interactPromptEl.classList.add('quest-prompt'); const cnt = worldBosses.altar?.socketedGems?.length || 0; interactPromptEl.innerHTML = touchMode ? `Tap to socket Guardian Gems (${cnt}/5)` : `Press <strong>E</strong> to socket Guardian Gems (${cnt}/5)`; }
  else if (nearStall && !isAnyMenuOpen()) { interactPromptEl.classList.remove('hidden', 'quest-prompt'); interactPromptEl.innerHTML = touchMode ? `Tap to browse <strong>${nearStall.title}</strong>` : `Press <strong>E</strong> to browse ${nearStall.title}`; }
  else if (inFountainCircle && !isAnyMenuOpen()) { interactPromptEl.classList.remove('hidden'); interactPromptEl.classList.add('quest-prompt'); interactPromptEl.innerHTML = touchMode ? `Tap for <strong>Wishing Fountain</strong>` : `Press <strong>E</strong> for Wishing Fountain · Drop coins to wish!`; }
  else { interactPromptEl.classList.add('hidden'); interactPromptEl.classList.remove('quest-prompt'); }

  if (isAnyMenuOpen() || wsKicked) return;

  if (isSpectating) {
    player.vx = 0; player.vy = 0; player.walkPhase = 0; cdLabelEl.textContent = 'Spectator Mode'; cdLabelEl.style.color = '#38bdf8';
    updateProjectiles(dt, true); mpHeartbeatTimer += dt; if (mpHeartbeatTimer >= HEARTBEAT_INTERVAL_SEC) { mpHeartbeatTimer = 0; publishPlayerState(true); }
    return;
  }

  if (player.cooldownTimer > 0) player.cooldownTimer = Math.max(0, player.cooldownTimer - dt);
  if (dummy.hurtTimer > 0) dummy.hurtTimer = Math.max(0, dummy.hurtTimer - dt);
  if (player.blockTimer > 0) { player.blockTimer -= dt; if (player.blockTimer <= 0) { player.blockTimer = 0; input.block = false; player.blockCooldownTimer = BLOCK_COOLDOWN_SEC; publishPlayerState(true); } }
  else if (player.blockCooldownTimer > 0) player.blockCooldownTimer = Math.max(0, player.blockCooldownTimer - dt);
  syncBlockButtonUI();

  const shieldedNow = isSpawnProtected(), inSafeZone = isPlayerInSafeZone();
    if (isLoggedIn && !isDead && !isDying && !inActiveDuel && inSafeZone && player.hp < player.maxHp) {
    safeHealAccum += dt;
    if (safeHealAccum >= 1.5 && Date.now() - lastServerSafeHealAt > 2500) {
      safeHealAccum = 0;
      const healAmt = Math.min(10, player.maxHp - player.hp);
      player.hp = Math.min(player.maxHp, player.hp + healAmt);
      updateHpUI();
      spawnPopup(player.x + 16, player.y - 36, `+${Math.ceil(healAmt)} HP`, '#4ade80');
      publishPlayerState(true);
    }
  } else {
    safeHealAccum = 0;
  }

  if (wasSpawnProtected && !shieldedNow) { wasSpawnProtected = false; publishPlayerState(true); updateLobbyStatus(); }
  player.aimAngle = touchMode && (touchAimActive || hasTouchAimed) ? touchAimAngle : Math.atan2(mouseWorldY - (player.y + 20), mouseWorldX - (player.x + 16));

  const w = getActiveWeapon();
  if (inAfkNow) { cdLabelEl.textContent = `AFK +${AFK_COIN_REWARD}c in ${Math.max(1, Math.ceil(AFK_COIN_INTERVAL_SEC - afkElapsedSec))}s`; cdLabelEl.style.color = '#fde047'; }
  else if (safeTown.isSitting()) { cdLabelEl.textContent = 'Resting on Bench'; cdLabelEl.style.color = '#fde68a'; }
  else if (inSafeZone) { cdLabelEl.textContent = 'Safe Town (No PvP)'; cdLabelEl.style.color = '#4ade80'; }
  else if (isPoisoned()) { cdLabelEl.textContent = `POISONED: ${getPoisonRemainingSec()}s`; cdLabelEl.style.color = '#bef264'; }
  else if (player.webHp > 0) { cdLabelEl.textContent = `Webbed! (${player.webHp} dmg left)`; cdLabelEl.style.color = '#facc15'; }
  else if (shieldedNow) { cdLabelEl.textContent = `Spawn Shield: ${((spawnProtectedUntil - Date.now()) / 1000).toFixed(1)}s`; cdLabelEl.style.color = '#38bdf8'; }
  else if (isBlockingNow()) { cdLabelEl.textContent = 'Attack Locked (Shield)'; cdLabelEl.style.color = '#60a5fa'; }
  else if (player.cooldownTimer > 0) { cdLabelEl.textContent = `Cooldown: ${player.cooldownTimer.toFixed(1)}s`; cdLabelEl.style.color = '#fb7185'; }
  else if (isBowWeapon(w) && player.chargeSec > 0) { const maxC = w.maxChargeSec || 2.5; cdLabelEl.textContent = player.chargeSec >= maxC ? 'MAX CHARGE (+20%)' : `Charging: ${player.chargeSec.toFixed(1)}s`; cdLabelEl.style.color = '#facc15'; }
  else if (isShadowStepped()) { cdLabelEl.textContent = `SHADOW STEP: ${getShadowRemainingSec()}s`; cdLabelEl.style.color = '#fda4af'; }
  else if (isDivineBuffed()) { cdLabelEl.textContent = `AEGIS +25%: ${getDivineRemainingSec()}s`; cdLabelEl.style.color = '#fef08a'; }
  else if (isInvisible()) { cdLabelEl.textContent = `INVISIBLE: ${getInvisRemainingSec()}s`; cdLabelEl.style.color = '#c4b5fd'; }
  else if (isSpeedBoosted()) { cdLabelEl.textContent = `SPEED +35%: ${Math.ceil((speedBoostUntil - Date.now()) / 1000)}s`; cdLabelEl.style.color = '#38bdf8'; }
  else { cdLabelEl.textContent = inActiveDuel ? 'DUEL READY' : 'Ready'; cdLabelEl.style.color = inActiveDuel ? '#fde047' : '#4ade80'; }

  const canAttack = (inActiveDuel || (!inSafeZone && !shieldedNow)) && !isBlockingNow() && !isDead && !isDying && !safeTown.isSitting();
  if (canAttack) {
    if (isMeleeWeapon(w)) {
      if (input.attack && player.swingTimer <= 0 && player.cooldownTimer <= 0) {
        player.swingTimer = isAssassinWeapon(w) ? 0.14 : 0.2;
        player.cooldownTimer = w.cooldown; player.hitAppliedThisSwing = false;
        if (isPaladinWeapon(w) && player.webHp <= 0) fireHolyWave(w);
        publishPlayerState(true);
      }
      if (player.swingTimer > 0) {
        if (!player.hitAppliedThisSwing) {
          if (player.webHp > 0) { damageOwnWeb(w.damage); player.hitAppliedThisSwing = true; }
          else {
            const atkBox = getAttackBox(); let didHit = false;
            const wasAmbush = isShadowStepped();
            const strike = rollMeleeDamage(w, wasAmbush);
            if (!inActiveDuel && rectsOverlap(atkBox, getHurtbox(dummy))) { didHit = true; dummy.hurtTimer = 0.14; spawnPopup(dummy.x + 16, dummy.y - 6, strike.isCrit ? `CRIT -${strike.damage}!` : `-${strike.damage}`, strike.isCrit ? '#fb7185' : '#facc15'); }
            for (const [rpId, rp] of remotePlayers.entries()) {
              if (inActiveDuel && rpId !== duelOpponentId) continue;
              if (!inActiveDuel && (rp.inDuel || isPartyMember(rp.accountId))) continue;
              if ((inActiveDuel || !rp.spawnProtected) && !rp.dead && rectsOverlap(atkBox, { x: (rp.renderX ?? rp.x) + 4, y: (rp.renderY ?? rp.y) + 2, w: 24, h: 36 })) {
                didHit = true; publishHitToPlayer(rpId, rp, strike.damage, w.damageType, 'melee', strike.isCrit, strike.isAmbush);
              }
              if (rp.classId === 'tamer') {
                for (const rpet of rp.pets || []) {
                  if (rpet.summoned === false) continue;
                  const pr = (MOB_VISUALS[rpet.typeKey] || MOB_VISUALS.slime_E).radius;
                  if (rectsOverlap(atkBox, { x: (rpet.renderX ?? rpet.x) - pr, y: (rpet.renderY ?? rpet.y) - pr, w: pr * 2, h: pr * 2 })) { didHit = true; publishPetHit(rpId, rpet, strike.damage, w.damageType, 'melee', strike.isCrit, strike.isAmbush); }
                }
              }
            }
            if (!inActiveDuel) {
              for (const g of worldBosses.guardians || []) {
                if (!g.alive || g.sealed) continue;
                const gr = GUARDIAN_VISUALS[g.id]?.radius || 38;
                if (rectsOverlap(atkBox, { x: g.x - gr, y: g.y - gr, w: gr * 2, h: gr * 2 })) { didHit = true; publishGuardianHit(g, strike.damage, w.damageType, strike.isCrit, strike.isAmbush); }
              }
              for (const m of mobs.values()) {
                if (!m.alive) continue;
                const r = (MOB_VISUALS[m.typeKey] || MOB_VISUALS.slime_E).radius;
                if (rectsOverlap(atkBox, { x: (m.renderX ?? m.x) - r, y: (m.renderY ?? m.y) - r, w: r * 2, h: r * 2 })) { didHit = true; publishMobHit(m, strike.damage, w.damageType, 'melee', strike.isCrit, strike.isAmbush); }
              }
            }
            if (didHit) {
              player.hitAppliedThisSwing = true;
              if (wasAmbush) { shadowStepUntil = 0; updateHpUI(); updateStatusBadgesUI(); syncAssassinSkillUI(); }
            }
          }
        }
        player.swingTimer = Math.max(0, player.swingTimer - dt);
      }
    } else if (isBowWeapon(w)) {
      const maxC = w.maxChargeSec || 2.5;
      if (input.attack && player.cooldownTimer <= 0) player.chargeSec = Math.min(maxC, player.chargeSec + dt);
      else if (!touchMode && player.wasAttackHeld && !input.attack && player.chargeSec > 0 && player.cooldownTimer <= 0) { fireArrow(player.chargeSec); player.chargeSec = 0; }
      else if (!input.attack) player.chargeSec = 0;
    } else if (isStaffWeapon(w) && !touchMode && input.attack && player.cooldownTimer <= 0) castStaffSpell();
  } else { player.chargeSec = 0; if (player.swingTimer > 0 && (isBlockingNow() || inSafeZone)) player.swingTimer = 0; }
  player.wasAttackHeld = input.attack;

  updateProjectiles(dt, shieldedNow);

  const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0), dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (safeTown.isSitting()) {
    if (safeTown.shouldUnsitOnMove(dx, dy)) {
      safeTown.unsit(false, player);
    } else {
      player.vx = 0;
      player.vy = 0;
      player.walkPhase = 0;
    }
  }

  const armorSpeedMult = Number(getActiveArmor().speedMult) || 1;
  const speedMult = (isSpeedBoosted() ? SPEED_POTION_MULT : 1) * (isShadowStepped() ? ASSASSIN_STEALTH_SPEED_MULT : 1);
  const moveSpeed = (isBlockingNow() ? activeClass.speed * 0.55 : activeClass.speed) * armorSpeedMult * speedMult;
  const solids = getSolidBoxes();
  const onIce = !inActiveDuel && getRegionAt(player.x + 16, player.y + 20) === 'frozen_kingdom';

  let desiredVx = 0, desiredVy = 0;
  if (!safeTown.isSitting() && player.webHp <= 0 && (dx !== 0 || dy !== 0)) {
    if (!(touchMode && touchAimActive)) player.facing = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    const len = Math.hypot(dx, dy);
    desiredVx = (dx / len) * moveSpeed;
    desiredVy = (dy / len) * moveSpeed;
  }

  if (onIce && player.webHp <= 0 && !safeTown.isSitting()) {
    const iceGrip = Math.min(1, dt * 3.6);
    iceVx += (desiredVx - iceVx) * iceGrip;
    iceVy += (desiredVy - iceVy) * iceGrip;
    if (Math.hypot(iceVx, iceVy) < 4) { iceVx = 0; iceVy = 0; }
  } else {
    iceVx = desiredVx; iceVy = desiredVy;
  }

  player.vx = 0; player.vy = 0;
  if (!safeTown.isSitting() && player.webHp <= 0 && (iceVx !== 0 || iceVy !== 0)) {
    const combatLocked = isInCombat();
    const prevCx = player.x + 16;
    const prevCy = player.y + 20;
    const canOccupy = (nx, ny) => {
      if (inActiveDuel) return Math.hypot(nx + 16 - ARENA_CIRCLE.cx, ny + 20 - ARENA_CIRCLE.cy) <= ARENA_CIRCLE.pitRadius - 14;
      if (Math.hypot(nx + 16 - ARENA_CIRCLE.cx, ny + 20 - ARENA_CIRCLE.cy) < ARENA_CIRCLE.outerRadius + 10) return false;
      const box = getHitbox({ ...player, x: nx, y: ny });
      if (box.x < WORLD_BORDER.x + 2 || box.x + box.w > WORLD_BORDER.x + WORLD_BORDER.w - 2 || box.y < WORLD_BORDER.y + 2 || box.y + box.h > WORLD_BORDER.y + WORLD_BORDER.h - 2) return false;
      if (!isPointInWalkableLand(nx + 16, ny + 20)) return false;
      const gateMsg = isBlockedByClientGate(nx + 16, ny + 20, prevCx, prevCy);
      if (gateMsg) {
        if (Date.now() - lastGateWarnAt > 1500) { lastGateWarnAt = Date.now(); spawnPopup(player.x + 16, player.y - 42, gateMsg, '#f87171'); }
        return false;
      }
      if (combatLocked && isPointInSafeZone(nx + 16, ny + 20, 4)) {
        if (Date.now() - lastSafeBlockWarnAt > 1200) { lastSafeBlockWarnAt = Date.now(); spawnPopup(player.x + 16, player.y - 38, 'COMBAT: NO SAFE ZONE', '#f87171'); }
        return false;
      }
      return !solids.some((s) => rectsOverlap(box, s));
    };
    const nextX = player.x + iceVx * dt; if (canOccupy(nextX, player.y)) { player.x = nextX; player.vx = iceVx; } else iceVx = 0;
    const nextY = player.y + iceVy * dt; if (canOccupy(player.x, nextY)) { player.y = nextY; player.vy = iceVy; } else iceVy = 0;
    /* POS_MOVE_SAVE */ if (Date.now() - lastPosPersistAt > 300) { lastPosPersistAt = Date.now(); persistLastPosition(); }
    player.walkPhase += (speedMult > 1 ? 16 : 12) * dt;
  } else player.walkPhase = 0;

  mpSendTimer += dt; mpHeartbeatTimer += dt;
  if (mpHeartbeatTimer >= HEARTBEAT_INTERVAL_SEC) { mpHeartbeatTimer = 0; mpSendTimer = 0; publishPlayerState(true); }
  else if (mpSendTimer >= 0.05) { mpSendTimer = 0; publishPlayerState(false); }
}

function render(nowMs, dt) {
  const eqW = getEquippedItem('weapon'), eqA = getEquippedItem('armor'), activeWeapon = getActiveWeapon();
  const renderState = {
    isLoggedIn, player, dummy, mobs, pets, remotePlayers, droppedCoins, droppedItems, projectiles, spellBursts, damagePopups,
    worldBosses, stalls: tradeUI.getStalls(), party: socialUI.getParty(), guildTag: socialUI.getGuildTag(), localEmote,
    nearShop, nearQuestMaster, hasActiveQuest: Boolean(activeQuest), questReady: isActiveQuestReady(),
    activeClass, activeWeapon, equippedWeaponId: eqW ? eqW.itemId : null, equippedArmorId: eqA ? eqA.itemId : null,
    isBlockingNow: isBlockingNow(), isSpawnProtected: isSpawnProtected(), speedBoosted: isSpeedBoosted() || isShadowStepped(),
    invisible: isInvisible(), shadowStepped: isShadowStepped(), divineBuffed: isDivineBuffed(), poisoned: isPoisoned(), drinkAnim,
    inSafeZone: isPlayerInSafeZone(), inAfkZone: isPlayerInAfkZone(),
    afkProgress: Math.min(1, afkElapsedSec / AFK_COIN_INTERVAL_SEC),
    afkRemainingSec: Math.max(0, AFK_COIN_INTERVAL_SEC - afkElapsedSec),
    inDuelBox: isPlayerInDuelBox(), inActiveDuel, isSpectating, arenaQueueCount, arenaBusy, arenaBorder: null, spectatorSeatsUsed: getOccupiedSpectatorSeatIds().size, spectatorSeatsCap: ARENA_SPECTATOR_SEATS.length,
    inCombat: isInCombat(), isDying, isDead, deathAnimElapsed,
    sitting: safeTown.isSitting(), nearBenchId: nearBench?.id || '', inFountainCircle,
    fountain: safeTown.getFountainStats(), tossedCoins: safeTown.getTossedCoins(),
    username: profile?.username || '', touchMode, hasTouchAimed, aimStickPulled, shotAngle: getShotAngle(),
    anyMenuOpen: isAnyMenuOpen(), mouseWorldX, mouseWorldY, showHitboxes, solids: getSolidBoxes(),
    attackBox: player.swingTimer > 0 && isMeleeWeapon(activeWeapon) ? getAttackBox() : null,
  };
  viewTransform = renderWorld(ctx, canvas, renderState, nowMs);
  renderMinimap(minimapCtx, minimapCanvas, renderState, nowMs);
  if (worldMapOpen) renderFullscreenWorldMap(worldmapCtx, worldmapCanvas, renderState, nowMs);
  if (shopScene.isOpen()) shopScene.updateAndRender(dt, nowMs);
  if (duelModal.isOpen()) duelModal.renderAndTick(nowMs);
}

// --- Startup Initialization ---
if (profile) {
  profile = ensureInventoryShape(profile);
  archerUnlocked = Boolean(profile.archerUnlocked); wizardUnlocked = Boolean(profile.wizardUnlocked);
  tamerUnlocked = Boolean(profile.tamerUnlocked); paladinUnlocked = Boolean(profile.paladinUnlocked); assassinUnlocked = Boolean(profile.assassinUnlocked);
  unlockedWeapons = Array.isArray(profile.unlockedWeapons) ? [...profile.unlockedWeapons] : [];
  defeatedGuardians = new Set(Array.isArray(profile.defeatedGuardians) ? profile.defeatedGuardians : []);
  friendsCache.friends = Array.isArray(profile.friends) ? [...profile.friends] : [];
  pets = mergePetsList([], profile.pets);
  activeClass = CLASSES[profile.classId] || CLASSES.basic_swordsman;
  player.level = Math.max(1, Math.floor(Number(profile.level) || 1));
  player.xp = Math.max(0, Math.floor(Number(profile.xp) || 0));
  player.xpToNext = getXpToNext(player.level);
  player.coins = ceilCoins(profile.coins);
  player.inventory = profile.inventory; player.equipped = profile.equipped; player.hotbar = profile.hotbar;
  activeQuest = profile.activeQuest; completedQuests = profile.completedQuests; completedDayUTC = profile.completedDayUTC;
  syncLocalUnlockedGear(); syncMaxHpFromArmor(false); player.hp = player.maxHp;
}
adminPanel.syncProfile(profile, isLoggedIn);
updateXpUI(); updateCoinsUI(); updateStatusBadgesUI(); updateServerButtonUI(); syncHudClassInfo(); syncAuthStageUI(); renderHotbarUI(); renderQuestTrackerUI();
if (isLoggedIn) {
  /* BOOT_POS_RESTORE */
  const bootSaved = loadLastPosition(profile?.username);
  const validBoot = bootSaved ? findSafeRestoredPos(bootSaved.x, bootSaved.y) : null;
  if (validBoot) {
    player.x = validBoot.x;
    player.y = validBoot.y;
  }
  hasRestoredPosition = true;
  setAuthOpen(false); setClassMenuOpen(true, true); spawnProtectedUntil = Date.now() + SPAWN_PROTECTION_MS; wasSpawnProtected = true; connectArenaSocket();
}
else { setClassMenuOpen(false); setAuthOpen(true); updateLobbyStatus(); }
accountUI.initGoogle(0);

let lastTime = performance.now();
function loop(nowMs) {
  const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastTime) / 1000));
  lastTime = nowMs;
  update(dt);
  render(nowMs, dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);


// blacksmith-key-hook
window.__rpgBlacksmith = blacksmith;
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && blacksmith.isOpen()) {
    e.preventDefault();
    e.stopImmediatePropagation();
    blacksmith.close();
    refreshCursorState();
  }
});
