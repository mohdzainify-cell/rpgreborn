import './style.css';
import {
  ACTIVE_SESSION_KEY,
  BLOCK_COOLDOWN_SEC,
  BLOCK_DURATION_SEC,
  CLASSES,
  COMBAT_TAG_MS,
  DEATH_ANIM_SEC,
  DUMMY_INIT,
  EYE_OFF_SVG,
  EYE_OPEN_SVG,
  HEARTBEAT_INTERVAL_SEC,
  HOTBAR_SLOTS,
  ITEM_DEFS,
  KILL_CREDIT_WINDOW_MS,
  MAX_BAG_ITEMS,
  MAX_LOGIN_ATTEMPTS,
  MOB_VISUALS,
  NO_ARMOR,
  QUEST_DEFS,
  QUEST_MASTER,
  REMOTE_DEATH_ANIM_SEC,
  ROCKS,
  SHIELD_CAP_PCT,
  SHOPS,
  SPAWN_POS,
  SPAWN_PROTECTION_MS,
  STALE_PLAYER_MS,
  TREES,
  UNARMED_WEAPON,
  WIZARD_UNLOCK_COINS,
  WIZARD_UNLOCK_LEVEL,
  WORLD_BORDER,
  ceilCoins,
  clearLockoutState,
  createStarterInventory,
  expandRect,
  formatDuration,
  getBowRange,
  getHitbox,
  getHurtbox,
  getItemSvg,
  getLockoutState,
  getOrCreateTabId,
  getShieldReductionPct,
  getSwordsmanAngle,
  getTotalXp,
  getXpToNext,
  getZoneInfo,
  hashPassword,
  isBowWeapon,
  isMeleeWeapon,
  isPointInSafeZone,
  loadAccounts,
  loadAuthenticatedProfile,
  loadTakenUsernames,
  normalizeUsername,
  persistAccount,
  recordFailedAttempt,
  rectsOverlap,
  saveTakenUsernames,
  segmentIntersectsRect,
  stripOldStarterGear,
  xpToLevelProgress,
} from './gameData.js';
import { renderMinimap, renderWorld } from './renderer.js';

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
const ARENA_WS_URL = (
  import.meta.env.VITE_ARENA_WS_URL ||
  'wss://rpgreborn-arena.rpgreborn-arena.workers.dev/ws'
).trim();

// --- Session & UI State ---
let profile = loadAuthenticatedProfile();
let pendingGoogleAccount = profile ? { ...profile } : null;
let wizardUnlocked = Boolean(profile?.wizardUnlocked);
let activeClass = CLASSES[profile?.classId] || CLASSES.basic_swordsman;
if (activeClass.id === 'wizard' && !wizardUnlocked) {
  activeClass = CLASSES.basic_swordsman;
}
let hasChosenClass = Boolean(profile?.credentialsReady && profile?.hasChosenClass);

let activeQuest = null;
let completedQuests = [];

let isLoggedIn = Boolean(profile?.googleVerified && profile?.credentialsReady);
let authOpen = !isLoggedIn;
let classMenuOpen = false;
let classMenuFromLogin = false;
let invMenuOpen = false;
let storeMenuOpen = false;
let questMenuOpen = false;
let activeShopId = 'weapon_shop';
let nearShop = null;
let nearQuestMaster = false;
let selectedInvKey = null;

let isDying = false;
let isDead = false;
let deathAnimElapsed = 0;
let pendingDeathSummary = null;
let needStarterPickOnRespawn = false;

let spawnProtectedUntil = 0;
let wasSpawnProtected = false;
let combatUntil = 0;
let lastSafeBlockWarnAt = 0;

let lastAttackerId = '';
let lastAttackerName = '';
let lastAttackerAt = 0;

let freshGoogleVerified = false;
let resetPasswordMode = false;
let needGoogleReverifyForReset = false;

export const input = {
  up: false,
  down: false,
  left: false,
  right: false,
  attack: false,
  block: false,
};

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
      <div class="hud-row">
        <button type="button" id="open-class-btn" class="hud-btn">Class (C)</button>
        <button type="button" id="open-auth-btn" class="hud-btn">Account</button>
      </div>
    </div>

    <canvas id="game-canvas" style="display:block; width:100%; height:100%;"></canvas>
  </div>
`;

const minimapCanvas = document.getElementById('minimap-canvas');
const minimapCtx = minimapCanvas.getContext('2d');
const zoneLabelEl = document.getElementById('zone-label');
const mpStatusEl = document.getElementById('mp-status');
const openInvBtn = document.getElementById('open-inv-btn');
const questTrackerEl = document.getElementById('quest-tracker');
const combatBadgeEl = document.getElementById('combat-badge');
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

const authMenuEl = document.getElementById('auth-menu');
const authTitleEl = document.getElementById('auth-title');
const authSubtitleEl = document.getElementById('auth-subtitle');
const googleBtnWrapEl = document.getElementById('google-btn-wrap');
const googleFallbackBtn = document.getElementById('google-fallback-btn');
const credentialsSectionEl = document.getElementById('credentials-section');
const usernameInputEl = document.getElementById('username-input');
const passwordLabelEl = document.getElementById('password-label');
const passwordInputEl = document.getElementById('password-input');
const forgotPasswordBtn = document.getElementById('forgot-password-btn');
const confirmPasswordGroupEl = document.getElementById('confirm-password-group');
const confirmPasswordLabelEl = document.getElementById('confirm-password-label');
const confirmPasswordInputEl = document.getElementById('confirm-password-input');
const togglePasswordBtn = document.getElementById('toggle-password-btn');
const toggleConfirmPasswordBtn = document.getElementById('toggle-confirm-password-btn');
const credentialsSubmitBtn = document.getElementById('credentials-submit-btn');
const cancelResetBtn = document.getElementById('cancel-reset-btn');
const switchAccountBtn = document.getElementById('switch-account-btn');
const closeAuthBtn = document.getElementById('close-auth-btn');
const authStatusEl = document.getElementById('auth-status');

const deathMenuEl = document.getElementById('death-menu');
const deathKillerEl = document.getElementById('death-killer');
const deathLossEl = document.getElementById('death-loss');
const respawnBtn = document.getElementById('respawn-btn');

const invMenuEl = document.getElementById('inv-menu');
const closeInvBtn = document.getElementById('close-inv-btn');
const invBagCountEl = document.getElementById('inv-bag-count');
const invEquippedWeaponEl = document.getElementById('inv-equipped-weapon');
const invEquippedArmorEl = document.getElementById('inv-equipped-armor');
const invBagGridEl = document.getElementById('inv-bag-grid');
const invDetailEmptyEl = document.getElementById('inv-detail-empty');
const invDetailContentEl = document.getElementById('inv-detail-content');
const invDetailIconEl = document.getElementById('inv-detail-icon');
const invDetailNameEl = document.getElementById('inv-detail-name');
const invDetailMetaEl = document.getElementById('inv-detail-meta');
const invDetailDescEl = document.getElementById('inv-detail-desc');
const invDetailActionsEl = document.getElementById('inv-detail-actions');
const invMsgEl = document.getElementById('inv-msg');

const storeMenuEl = document.getElementById('store-menu');
const storeTitleEl = document.getElementById('store-title');
const storeSubtitleEl = document.getElementById('store-subtitle');
const storeCoinsEl = document.getElementById('store-coins');
const storeItemsListEl = document.getElementById('store-items-list');
const storeMsgEl = document.getElementById('store-msg');
const closeStoreBtn = document.getElementById('close-store-btn');

const questMenuEl = document.getElementById('quest-menu');
const questStatusPillEl = document.getElementById('quest-status-pill');
const questActiveBoxEl = document.getElementById('quest-active-box');
const questListEl = document.getElementById('quest-list');
const questMsgEl = document.getElementById('quest-msg');
const closeQuestBtn = document.getElementById('close-quest-btn');

const classMenuEl = document.getElementById('class-menu');
const classModalDescEl = document.getElementById('class-modal-desc');
const classGridEl = document.getElementById('class-grid');
const wizardClassCardEl = document.getElementById('wizard-class-card');
const wizardLockOverlayEl = document.getElementById('wizard-lock-overlay');
const wizardReqTextEl = document.getElementById('wizard-req-text');
const classMsgEl = document.getElementById('class-msg');
const closeMenuBtn = document.getElementById('close-menu-btn');
const openClassBtn = document.getElementById('open-class-btn');
const openAuthBtn = document.getElementById('open-auth-btn');

const tabletControls = document.getElementById('tablet-controls');
const btnBlock = document.getElementById('btn-block');

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// --- Runtime Entities ---
const dummy = { ...DUMMY_INIT };
const player = {
  x: SPAWN_POS.x,
  y: SPAWN_POS.y,
  vx: 0,
  vy: 0,
  w: 32,
  h: 40,
  hit: { ox: 8, oy: 26, w: 16, h: 11 },
  hurt: { ox: 6, oy: 4, w: 20, h: 34 },
  facing: 'right',
  aimAngle: 0,
  hp: 100,
  maxHp: 100,
  level: 1,
  xp: 0,
  xpToNext: getXpToNext(1),
  coins: 0,
  inventory: [],
  equipped: { weapon: null, armor: null },
  hotbar: Array(HOTBAR_SLOTS).fill(null),
  webHp: 0,
  walkPhase: 0,
  swingTimer: 0,
  cooldownTimer: 0,
  chargeSec: 0,
  blockTimer: 0,
  blockCooldownTimer: 0,
  hurtFlashTimer: 0,
  wasAttackHeld: false,
  hitAppliedThisSwing: false,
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
let lastPublishedSig = '';
let lastPingSentAt = 0;

let googleInitialized = false;
let googleScriptFailed = false;
let googleRenderRetryTimer = null;
let googleResizeDebounceTimer = null;
let invMsgTimer = null;
let storeMsgTimer = null;
let questMsgTimer = null;
let classMsgTimer = null;

const touchMode =
  window.matchMedia('(pointer: coarse)').matches &&
  (navigator.maxTouchPoints > 0 || 'ontouchstart' in window);

// --- Equipment, Quests, Hotbar & Zone Helpers ---
function getEquippedItem(slot) {
  const uid = player.equipped?.[slot];
  if (!uid) return null;
  const entry = player.inventory.find((item) => item.uid === uid);
  if (!entry) return null;
  const def = ITEM_DEFS[entry.itemId];
  if (!def || def.type !== slot || def.classReq !== activeClass.id) return null;
  return { ...entry, def };
}

function getActiveWeapon() {
  return getEquippedItem('weapon')?.def || UNARMED_WEAPON;
}

function getActiveArmor() {
  return getEquippedItem('armor')?.def || NO_ARMOR;
}

function isPlayerInSafeZone() {
  return isPointInSafeZone(player.x + player.w / 2, player.y + player.h / 2, 0);
}

function isInCombat() {
  return isLoggedIn && !isDead && !isDying && Date.now() < combatUntil;
}

function getCombatRemainingSec() {
  return Math.max(0, Math.ceil((combatUntil - Date.now()) / 1000));
}

function tagCombat() {
  if (!isLoggedIn || isDead || isDying) return;
  combatUntil = Math.max(combatUntil, Date.now() + COMBAT_TAG_MS);
  updateCombatBadgeUI();
}

function isSpawnProtected() {
  return !isLoggedIn || Date.now() < spawnProtectedUntil;
}

function isBlockingNow() {
  return player.blockTimer > 0;
}

function isAnyMenuOpen() {
  return (
    !isLoggedIn ||
    authOpen ||
    classMenuOpen ||
    invMenuOpen ||
    storeMenuOpen ||
    questMenuOpen ||
    isDead ||
    isDying
  );
}

function isActiveQuestReady() {
  if (!activeQuest) return false;
  const def = QUEST_DEFS[activeQuest.id];
  return Boolean(def && activeQuest.progress >= def.targetCount);
}

function countAliveMobs() {
  let count = 0;
  for (const m of mobs.values()) {
    if (m.alive) count += 1;
  }
  return count;
}

function sanitizeLocalQuests(rawQuest, rawCompleted) {
  const completed = [];
  if (Array.isArray(rawCompleted)) {
    for (const qId of rawCompleted) {
      if (QUEST_DEFS[qId] && !completed.includes(qId)) completed.push(qId);
    }
  }
  let active = null;
  if (rawQuest && typeof rawQuest.id === 'string' && QUEST_DEFS[rawQuest.id]) {
    const def = QUEST_DEFS[rawQuest.id];
    const progress = Math.max(0, Math.min(def.targetCount, Math.floor(Number(rawQuest.progress) || 0)));
    active = { id: def.id, progress };
  }
  return { activeQuest: active, completedQuests: completed };
}

function clearTransientCombatState() {
  projectiles.length = 0;
  spellBursts.length = 0;
  damagePopups.length = 0;
  selectedInvKey = null;
  hasTouchAimed = false;
  touchAimActive = false;
  aimStickPulled = false;
  lastAttackerId = '';
  lastAttackerName = '';
  lastAttackerAt = 0;
  player.webHp = 0;
}

function showTimedMsg(el, text, isError, currentTimer, setTimer) {
  el.textContent = text;
  el.classList.toggle('error', isError);
  if (currentTimer) clearTimeout(currentTimer);
  if (text) {
    setTimer(
      setTimeout(() => {
        el.textContent = '';
        el.classList.remove('error');
      }, 3000)
    );
  } else {
    setTimer(null);
  }
}

function setInvMsg(text, isError = false) {
  showTimedMsg(invMsgEl, text, isError, invMsgTimer, (t) => {
    invMsgTimer = t;
  });
}

function setStoreMsg(text, isError = false) {
  showTimedMsg(storeMsgEl, text, isError, storeMsgTimer, (t) => {
    storeMsgTimer = t;
  });
}

function setQuestMsg(text, isError = false) {
  showTimedMsg(questMsgEl, text, isError, questMsgTimer, (t) => {
    questMsgTimer = t;
  });
}

function setClassMsg(text, isError = false) {
  showTimedMsg(classMsgEl, text, isError, classMsgTimer, (t) => {
    classMsgTimer = t;
  });
}

function sendActionOrWarn(payload, warnFn) {
  if (!wsConnected || !ws || ws.readyState !== WebSocket.OPEN) {
    warnFn('Not connected to server — wait a moment and try again.', true);
    return false;
  }
  if (!sendWs(payload)) {
    warnFn('Could not send action right now. Please try again.', true);
    return false;
  }
  return true;
}

function sendInventoryAction(payload) {
  return sendActionOrWarn(payload, setInvMsg);
}

function setPingDisplay(ms) {
  mpPingMs = ms;
  if (ms == null) {
    pingLabelEl.textContent = 'PING --ms';
    pingLabelEl.style.color = '#94a3b8';
    return;
  }
  pingLabelEl.textContent = `PING ${Math.round(ms)}ms`;
  pingLabelEl.style.color = ms < 120 ? '#4ade80' : ms < 300 ? '#facc15' : '#f87171';
}

function ensureInventoryShape(acct) {
  const wizOk = Boolean(acct.wizardUnlocked);
  let clsId = CLASSES[acct.classId] ? acct.classId : 'basic_swordsman';
  if (clsId === 'wizard' && !wizOk) clsId = 'basic_swordsman';

  const qClean = sanitizeLocalQuests(acct.activeQuest, acct.completedQuests);

  if (!Array.isArray(acct.inventory)) {
    const starter = createStarterInventory(clsId);
    return {
      ...acct,
      classId: clsId,
      wizardUnlocked: wizOk,
      inventory: starter.inventory,
      equipped: starter.equipped,
      hotbar: Array(HOTBAR_SLOTS).fill(null),
      coins: ceilCoins(acct.coins),
      activeQuest: qClean.activeQuest,
      completedQuests: qClean.completedQuests,
    };
  }

  const cleanInv = acct.inventory
    .filter((it) => it && typeof it.uid === 'string' && ITEM_DEFS[it.itemId])
    .slice(0, MAX_BAG_ITEMS)
    .map((it) => {
      const def = ITEM_DEFS[it.itemId];
      const maxS = def.maxStack || 1;
      return {
        uid: it.uid,
        itemId: it.itemId,
        starter: Boolean(it.starter),
        qty: Math.max(1, Math.min(maxS, Math.floor(Number(it.qty) || 1))),
      };
    });

  const invIds = new Set(cleanInv.map((i) => i.uid));
  const rawEq = acct.equipped || {};
  const validEq = (uid, slot) => {
    if (!uid || !invIds.has(uid)) return null;
    const item = cleanInv.find((i) => i.uid === uid);
    const def = item ? ITEM_DEFS[item.itemId] : null;
    return def && def.type === slot && def.classReq === clsId ? uid : null;
  };

  const hotbar = Array(HOTBAR_SLOTS).fill(null);
  if (Array.isArray(acct.hotbar)) {
    for (let i = 0; i < HOTBAR_SLOTS; i += 1) {
      if (typeof acct.hotbar[i] === 'string' && invIds.has(acct.hotbar[i])) {
        hotbar[i] = acct.hotbar[i];
      }
    }
  }

  return {
    ...acct,
    classId: clsId,
    wizardUnlocked: wizOk,
    inventory: cleanInv,
    equipped: {
      weapon: validEq(rawEq.weapon, 'weapon'),
      armor: validEq(rawEq.armor, 'armor'),
    },
    hotbar,
    coins: ceilCoins(acct.coins),
    activeQuest: qClean.activeQuest,
    completedQuests: qClean.completedQuests,
  };
}

function swapStarterGearLocally(prevClassId, nextClassId) {
  const kept = stripOldStarterGear(player.inventory, prevClassId);
  const fresh = createStarterInventory(nextClassId);
  for (const item of fresh.inventory) {
    if (kept.length < MAX_BAG_ITEMS) kept.push(item);
  }
  const hasW = kept.find((i) => i.uid === fresh.equipped.weapon);
  const hasA = kept.find((i) => i.uid === fresh.equipped.armor);
  player.inventory = kept;
  player.equipped = {
    weapon: hasW ? hasW.uid : null,
    armor: hasA ? hasA.uid : null,
  };
  const validIds = new Set(player.inventory.map((i) => i.uid));
  player.hotbar = player.hotbar.map((uid) => (uid && validIds.has(uid) ? uid : null));
}

function saveProgressToProfile() {
  if (!profile) return;
  profile = {
    ...profile,
    classId: activeClass.id,
    hasChosenClass,
    wizardUnlocked,
    level: player.level,
    xp: player.xp,
    xpToNext: player.xpToNext,
    coins: ceilCoins(player.coins),
    inventory: player.inventory,
    equipped: player.equipped,
    hotbar: player.hotbar,
    activeQuest,
    completedQuests,
  };
  persistAccount(profile);
}

// --- HUD, Quest Tracker, Hotbar, Inventory, Store & Class UI ---
function updateHpUI() {
  const displayHp = Number.isInteger(player.hp) ? player.hp : player.hp.toFixed(1);
  hpTextEl.textContent = `${displayHp} / ${player.maxHp}`;
  hpFillEl.style.width = `${Math.max(0, (player.hp / player.maxHp) * 100)}%`;
}

function updateXpUI() {
  levelTextEl.textContent = `LVL ${player.level}`;
  xpTextEl.textContent = `XP ${player.xp} / ${player.xpToNext}`;
  xpFillEl.style.width = `${Math.min(100, (player.xp / player.xpToNext) * 100)}%`;
}

function updateCoinsUI() {
  player.coins = ceilCoins(player.coins);
  coinsLabelEl.textContent = `Coins: ${player.coins}`;
  if (storeMenuOpen) renderStoreUI();
  if (classMenuOpen) syncClassModalUI();
}

function updateCombatBadgeUI() {
  const rem = getCombatRemainingSec();
  if (rem > 0 && isLoggedIn && !isDead && !isDying) {
    combatBadgeEl.classList.remove('hidden');
    combatBadgeEl.textContent = `PvP/Combat: ${rem}s (No Safe Zone)`;
  } else {
    combatBadgeEl.classList.add('hidden');
  }
}

function syncBlockButtonUI() {
  const pct = getShieldReductionPct(player.level);
  const capTag = pct >= SHIELD_CAP_PCT ? ' MAX' : '';
  if (player.blockTimer > 0) {
    shieldLabelEl.textContent = `Shield ON (${pct}%): ${player.blockTimer.toFixed(1)}s`;
    shieldLabelEl.style.color = '#38bdf8';
    if (btnBlock) {
      btnBlock.dataset.state = 'active';
      btnBlock.textContent = `SHD ${player.blockTimer.toFixed(1)}s`;
    }
  } else if (player.blockCooldownTimer > 0) {
    shieldLabelEl.textContent = `Shield CD: ${player.blockCooldownTimer.toFixed(1)}s`;
    shieldLabelEl.style.color = '#94a3b8';
    if (btnBlock) {
      btnBlock.dataset.state = 'cooldown';
      btnBlock.textContent = `CD ${player.blockCooldownTimer.toFixed(1)}s`;
    }
  } else {
    shieldLabelEl.textContent = `Shield: ${pct}%${capTag}`;
    shieldLabelEl.style.color = '#60a5fa';
    if (btnBlock) {
      btnBlock.dataset.state = 'ready';
      btnBlock.textContent = 'BLOCK';
    }
  }
}

function renderQuestTrackerUI() {
  const show = Boolean(
    isLoggedIn && hasChosenClass && !authOpen && !isDead && !isDying && activeQuest
  );
  if (!show) {
    questTrackerEl.classList.add('hidden');
    return;
  }
  const def = QUEST_DEFS[activeQuest.id];
  if (!def) {
    questTrackerEl.classList.add('hidden');
    return;
  }
  const ready = activeQuest.progress >= def.targetCount;
  const pct = Math.min(100, (activeQuest.progress / def.targetCount) * 100);

  questTrackerEl.classList.remove('hidden');
  questTrackerEl.classList.toggle('ready', ready);
  questTrackerEl.innerHTML =
    `<span class="quest-tracker-title">${ready ? 'RETURN TO QUEST MASTER' : def.title}</span>` +
    `<span class="quest-tracker-sub">${activeQuest.progress} / ${def.targetCount} ${def.targetLabel}</span>` +
    `<span class="quest-tracker-sub" style="color:#fde68a;">Reward: ${def.coinReward} Coins · ${def.xpReward} XP</span>` +
    '<div class="quest-progress-track">' +
    `<div class="quest-progress-fill${ready ? ' ready' : ''}" style="width:${pct}%;"></div>` +
    '</div>';
}

function renderQuestUI() {
  const ready = isActiveQuestReady();
  questStatusPillEl.classList.toggle('ready', ready);

  if (activeQuest && QUEST_DEFS[activeQuest.id]) {
    const def = QUEST_DEFS[activeQuest.id];
    const pct = Math.min(100, (activeQuest.progress / def.targetCount) * 100);
    questStatusPillEl.textContent = ready ? 'Ready to Claim!' : 'In Progress';

    questActiveBoxEl.classList.remove('hidden');
    questActiveBoxEl.classList.toggle('ready', ready);
    questActiveBoxEl.innerHTML = '';

    const topRow = document.createElement('div');
    topRow.className = 'quest-card';
    topRow.style.border = 'none';
    topRow.style.background = 'transparent';
    topRow.style.padding = '0';

    const info = document.createElement('div');
    info.className = 'quest-card-info';
    info.innerHTML =
      `<div class="quest-card-header"><span class="quest-card-title">${def.title}</span></div>` +
      `<p class="quest-card-desc">${activeQuest.progress} / ${def.targetCount} ${def.targetLabel}</p>` +
      `<span class="quest-card-reward">Reward: ${def.coinReward} Coins · ${def.xpReward} XP</span>` +
      `<div class="quest-progress-track"><div class="quest-progress-fill${ready ? ' ready' : ''}" style="width:${pct}%;"></div></div>`;

    const actions = document.createElement('div');
    actions.className = 'quest-card-actions';

    if (ready) {
      const claimBtn = document.createElement('button');
      claimBtn.type = 'button';
      claimBtn.className = 'quest-btn claim';
      claimBtn.textContent = 'Claim Reward';
      claimBtn.onclick = () => sendActionOrWarn({ type: 'claim_quest' }, setQuestMsg);
      actions.appendChild(claimBtn);
    }

    const abandonBtn = document.createElement('button');
    abandonBtn.type = 'button';
    abandonBtn.className = 'quest-btn abandon';
    abandonBtn.textContent = 'Abandon';
    abandonBtn.onclick = () => sendActionOrWarn({ type: 'abandon_quest' }, setQuestMsg);
    actions.appendChild(abandonBtn);

    topRow.appendChild(info);
    topRow.appendChild(actions);
    questActiveBoxEl.appendChild(topRow);
  } else {
    questStatusPillEl.textContent = 'No Active Quest';
    questActiveBoxEl.classList.add('hidden');
    questActiveBoxEl.innerHTML = '';
  }

  questListEl.innerHTML = '';
  for (const def of Object.values(QUEST_DEFS)) {
    const isCurrent = activeQuest?.id === def.id;
    const isDoneBefore = completedQuests.includes(def.id);

    const card = document.createElement('div');
    card.className = `quest-card${isCurrent ? ' active' : ''}`;

    const info = document.createElement('div');
    info.className = 'quest-card-info';
    info.innerHTML =
      '<div class="quest-card-header">' +
      `<span class="quest-card-title">${def.title}</span>` +
      `${isDoneBefore ? '<span class="quest-done-tag">DONE</span>' : ''}` +
      '</div>' +
      `<p class="quest-card-desc">${def.desc}</p>` +
      `<span class="quest-card-reward">Reward: ${def.coinReward} Coins · ${def.xpReward} XP</span>`;

    const actions = document.createElement('div');
    actions.className = 'quest-card-actions';

    const btn = document.createElement('button');
    btn.type = 'button';
    if (isCurrent) {
      btn.className = 'quest-btn';
      btn.disabled = true;
      btn.textContent = 'Active';
    } else if (activeQuest) {
      btn.className = 'quest-btn';
      btn.disabled = true;
      btn.textContent = 'Busy';
    } else {
      btn.className = 'quest-btn accept';
      btn.textContent = isDoneBefore ? 'Repeat' : 'Accept';
      btn.onclick = () => sendActionOrWarn({ type: 'accept_quest', questId: def.id }, setQuestMsg);
    }

    actions.appendChild(btn);
    card.appendChild(info);
    card.appendChild(actions);
    questListEl.appendChild(card);
  }
}

function activateHotbarSlot(slotIdx) {
  if (!isLoggedIn || isDead || isDying || authOpen || !hasChosenClass) return;
  const uid = player.hotbar?.[slotIdx];
  if (!uid) return;
  const entry = player.inventory.find((i) => i.uid === uid);
  const def = entry ? ITEM_DEFS[entry.itemId] : null;
  if (!entry || !def) return;

  if (def.type === 'consumable') {
    if (player.hp >= player.maxHp) {
      spawnPopup(player.x + player.w / 2, player.y - 38, 'HP FULL', '#94a3b8');
      return;
    }
    sendWs({ type: 'use_item', uid });
  } else if (def.type === 'weapon' || def.type === 'armor') {
    if (def.classReq !== activeClass.id) {
      spawnPopup(player.x + player.w / 2, player.y - 38, 'WRONG CLASS', '#fca5a5');
      return;
    }
    sendWs({ type: 'use_item', uid });
  }
}

function renderHotbarUI() {
  const show = isLoggedIn && hasChosenClass && !authOpen && !isDead && !isDying;
  hotbarEl.classList.toggle('hidden', !show);
  if (!show) return;

  hotbarEl.innerHTML = '';
  for (let i = 0; i < HOTBAR_SLOTS; i += 1) {
    const uid = player.hotbar?.[i] || null;
    const entry = uid ? player.inventory.find((it) => it.uid === uid) : null;
    const def = entry ? ITEM_DEFS[entry.itemId] : null;
    const isEq = Boolean(uid && (player.equipped.weapon === uid || player.equipped.armor === uid));

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `hotbar-slot${isEq ? ' equipped' : ''}${def?.type === 'consumable' ? ' potion' : ''}`;
    btn.title = def ? `${def.name} (Key ${i + 1})` : `Empty Slot ${i + 1}`;
    if (def) {
      btn.innerHTML =
        `<span class="hotbar-key">${i + 1}</span>` +
        `${getItemSvg(entry.itemId, 28)}` +
        `${(entry.qty || 1) > 1 ? `<span class="hotbar-qty">x${entry.qty}</span>` : ''}`;
    } else {
      btn.innerHTML = `<span class="hotbar-key">${i + 1}</span><span class="hotbar-empty">-</span>`;
    }

    btn.addEventListener('click', () => activateHotbarSlot(i));
    hotbarEl.appendChild(btn);
  }
}

function syncClassModalUI() {
  const isStarterPick = !hasChosenClass;

  wizardClassCardEl.classList.toggle('hidden', isStarterPick);
  classGridEl.classList.toggle('starter-two', isStarterPick);
  closeMenuBtn.classList.toggle('hidden', isStarterPick);

  if (!isStarterPick) {
    closeMenuBtn.textContent = classMenuFromLogin ? `Keep ${activeClass.name} (Play)` : 'Close';
  }

  classModalDescEl.textContent = isStarterPick
    ? 'Pick your starting class to enter the town.'
    : classMenuFromLogin
      ? `Welcome back! Keep ${activeClass.name} to keep your level & gear, or switch below (resets level/XP).`
      : 'Switching classes resets level, XP & starter gear. Wizard unlocks at LVL 10 & 100 Coins.';

  if (!isStarterPick) {
    const canUnlock = player.level >= WIZARD_UNLOCK_LEVEL && player.coins >= WIZARD_UNLOCK_COINS;
    wizardLockOverlayEl.classList.toggle('hidden', wizardUnlocked);
    wizardLockOverlayEl.classList.toggle('can-unlock', !wizardUnlocked && canUnlock);
    if (!wizardUnlocked) {
      const titleEl = wizardLockOverlayEl.querySelector('.wizard-lock-title');
      if (titleEl) {
        titleEl.textContent = canUnlock ? 'CLICK TO UNLOCK' : 'LOCKED';
      }
      wizardReqTextEl.textContent = canUnlock
        ? `Spend ${WIZARD_UNLOCK_COINS} Coins to unlock Wizard`
        : `Requires LVL ${WIZARD_UNLOCK_LEVEL} (${player.level}/${WIZARD_UNLOCK_LEVEL}) & ${WIZARD_UNLOCK_COINS} Coins (${player.coins}/${WIZARD_UNLOCK_COINS})`;
    }
  }

  document.querySelectorAll('.class-card').forEach((card) => {
    card.classList.toggle('selected', hasChosenClass && card.dataset.class === activeClass.id);
  });
}

function renderStoreUI() {
  const shop = SHOPS.find((s) => s.id === activeShopId) || SHOPS[0];
  storeTitleEl.textContent = shop.name;
  storeSubtitleEl.innerHTML = `${shop.subtitle} Press <strong>E</strong> or <strong>Esc</strong> to close.`;
  storeCoinsEl.textContent = `Coins: ${player.coins}`;
  storeItemsListEl.innerHTML = '';

  const stock = Object.values(ITEM_DEFS).filter(
    (def) => def.shop === shop.id && (!def.classReq || def.classReq === activeClass.id)
  );

  if (stock.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'inv-detail-empty';
    empty.textContent = `No items sold here for ${activeClass.name} yet.`;
    storeItemsListEl.appendChild(empty);
    return;
  }

  for (const def of stock) {
    const canAfford = player.coins >= def.price;
    const hasStackSpace =
      def.maxStack > 1 &&
      player.inventory.some((it) => it.itemId === def.id && (it.qty || 1) < def.maxStack);
    const bagFull = !hasStackSpace && player.inventory.length >= MAX_BAG_ITEMS;

    const row = document.createElement('div');
    row.className = 'store-item-row';
    row.innerHTML =
      `<div class="inv-detail-icon">${getItemSvg(def.id, 34)}</div>` +
      '<div class="store-item-info">' +
      `<span class="store-item-name">${def.name}</span>` +
      `<p class="store-item-desc">${def.desc}</p>` +
      '</div>';

    const buyBtn = document.createElement('button');
    buyBtn.type = 'button';
    buyBtn.className = 'store-buy-btn';
    buyBtn.disabled = !canAfford || bagFull;
    buyBtn.textContent = bagFull ? 'Bag Full' : `Buy · ${def.price} Coins`;
    buyBtn.onclick = () => sendActionOrWarn({ type: 'buy_item', itemId: def.id }, setStoreMsg);

    row.appendChild(buyBtn);
    storeItemsListEl.appendChild(row);
  }
}

function renderInventoryUI() {
  const eqW = getEquippedItem('weapon');
  const eqA = getEquippedItem('armor');
  const unequippedItems = player.inventory.filter(
    (item) => item.uid !== player.equipped.weapon && item.uid !== player.equipped.armor
  );
  invBagCountEl.textContent = `${player.inventory.length} / ${MAX_BAG_ITEMS}`;

  invEquippedWeaponEl.classList.toggle('selected', Boolean(eqW && selectedInvKey === eqW.uid));
  invEquippedWeaponEl.innerHTML = eqW
    ? `<div class="slot-icon">${getItemSvg(eqW.itemId, 28)}</div><div class="slot-text"><span class="slot-kind">Weapon</span><span class="slot-name">${eqW.def.name}</span></div>`
    : `<div class="slot-icon">${getItemSvg('', 24)}</div><div class="slot-text"><span class="slot-kind">Weapon</span><span class="slot-name empty">Empty (Fists)</span></div>`;
  invEquippedWeaponEl.onclick = () => {
    selectedInvKey = eqW ? eqW.uid : null;
    renderInventoryUI();
  };

  invEquippedArmorEl.classList.toggle('selected', Boolean(eqA && selectedInvKey === eqA.uid));
  invEquippedArmorEl.innerHTML = eqA
    ? `<div class="slot-icon">${getItemSvg(eqA.itemId, 28)}</div><div class="slot-text"><span class="slot-kind">Armor</span><span class="slot-name">${eqA.def.name}</span></div>`
    : `<div class="slot-icon">${getItemSvg('', 24)}</div><div class="slot-text"><span class="slot-kind">Armor</span><span class="slot-name empty">None (0%)</span></div>`;
  invEquippedArmorEl.onclick = () => {
    selectedInvKey = eqA ? eqA.uid : null;
    renderInventoryUI();
  };

  invBagGridEl.innerHTML = '';
  const hasCoins = player.coins > 0;
  if (!hasCoins && unequippedItems.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'inv-empty-bag';
    empty.textContent = 'Bag is empty. Equipped gear is shown above.';
    invBagGridEl.appendChild(empty);
  } else {
    if (hasCoins) {
      const coinBtn = document.createElement('button');
      coinBtn.type = 'button';
      coinBtn.className = `inv-item-card coin-card${selectedInvKey === 'coin' ? ' selected' : ''}`;
      coinBtn.innerHTML =
        `<span class="inv-item-badge coin">x${player.coins}</span>` +
        `${getItemSvg('coin', 30)}` +
        '<span class="inv-item-name">Coins</span>' +
        '<span class="inv-item-class">Currency</span>';
      coinBtn.onclick = () => {
        selectedInvKey = 'coin';
        renderInventoryUI();
      };
      invBagGridEl.appendChild(coinBtn);
    }

    for (const item of unequippedItems) {
      const def = ITEM_DEFS[item.itemId];
      if (!def) continue;
      const wrongClass = Boolean(def.classReq && def.classReq !== activeClass.id);
      const reqName = def.classReq ? CLASSES[def.classReq]?.shortName || def.classReq : 'Consumable';
      const hbIdx = player.hotbar.indexOf(item.uid);

      const badgeHtml = wrongClass
        ? '<span class="inv-item-badge locked">LOCK</span>'
        : (item.qty || 1) > 1
          ? `<span class="inv-item-badge coin">x${item.qty}</span>`
          : hbIdx !== -1
            ? `<span class="inv-item-badge">#${hbIdx + 1}</span>`
            : '';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className =
        `inv-item-card${selectedInvKey === item.uid ? ' selected' : ''}${wrongClass ? ' locked' : ''}`;
      btn.innerHTML =
        `${badgeHtml}${getItemSvg(item.itemId, 30)}` +
        `<span class="inv-item-name">${def.name}</span>` +
        `<span class="inv-item-class">${reqName}</span>`;
      btn.onclick = () => {
        selectedInvKey = item.uid;
        renderInventoryUI();
      };
      invBagGridEl.appendChild(btn);
    }
  }

  renderInventoryDetail();
}

function renderInventoryDetail() {
  invDetailActionsEl.innerHTML = '';

  if (selectedInvKey === 'coin') {
    if (player.coins <= 0) {
      selectedInvKey = null;
    } else {
      invDetailEmptyEl.classList.add('hidden');
      invDetailContentEl.classList.remove('hidden');
      invDetailIconEl.innerHTML = getItemSvg('coin', 34);
      invDetailNameEl.textContent = `Gold Coins (x${player.coins})`;
      invDetailMetaEl.textContent = 'CURRENCY';
      invDetailMetaEl.className = 'inv-detail-meta';
      invDetailDescEl.textContent = 'You keep 75% of coins on death (rounded up) and drop 25%.';

      const d1 = document.createElement('button');
      d1.type = 'button';
      d1.className = 'inv-action-btn drop';
      d1.textContent = 'Drop 1';
      d1.onclick = () => sendInventoryAction({ type: 'drop_coin', amount: 1 });
      invDetailActionsEl.appendChild(d1);

      if (player.coins > 1) {
        const da = document.createElement('button');
        da.type = 'button';
        da.className = 'inv-action-btn drop';
        da.textContent = `Drop All (${player.coins})`;
        da.onclick = () => sendInventoryAction({ type: 'drop_coin', amount: player.coins });
        invDetailActionsEl.appendChild(da);
      }
      return;
    }
  }

  const entry = selectedInvKey ? player.inventory.find((i) => i.uid === selectedInvKey) : null;
  const def = entry ? ITEM_DEFS[entry.itemId] : null;
  if (!entry || !def) {
    selectedInvKey = null;
    invDetailEmptyEl.classList.remove('hidden');
    invDetailContentEl.classList.add('hidden');
    return;
  }

  const wrongClass = Boolean(def.classReq && def.classReq !== activeClass.id);
  const reqFull = def.classReq ? CLASSES[def.classReq]?.name || def.classReq : 'All Classes';
  const isEq = player.equipped.weapon === entry.uid || player.equipped.armor === entry.uid;

  invDetailEmptyEl.classList.add('hidden');
  invDetailContentEl.classList.remove('hidden');
  invDetailIconEl.innerHTML = getItemSvg(entry.itemId, 34);
  invDetailNameEl.textContent = (entry.qty || 1) > 1 ? `${def.name} (x${entry.qty})` : def.name;
  invDetailMetaEl.textContent = wrongClass
    ? `${reqFull} Only`
    : isEq
      ? 'EQUIPPED'
      : `${def.type.toUpperCase()} · ${reqFull}`;
  invDetailMetaEl.className = `inv-detail-meta${wrongClass ? ' locked' : ''}`;
  invDetailDescEl.textContent = wrongClass
    ? `${def.desc} Cannot be ${def.type === 'armor' ? 'worn' : 'used'} by ${activeClass.name}.`
    : def.desc;

  if (def.type === 'consumable') {
    const useBtn = document.createElement('button');
    useBtn.type = 'button';
    useBtn.className = 'inv-action-btn use';
    useBtn.textContent = `Use (+${def.healAmount || 25} HP)`;
    useBtn.onclick = () => sendInventoryAction({ type: 'use_item', uid: entry.uid });
    invDetailActionsEl.appendChild(useBtn);
  } else if (wrongClass) {
    const lockedBtn = document.createElement('button');
    lockedBtn.type = 'button';
    lockedBtn.className = 'inv-action-btn';
    lockedBtn.disabled = true;
    lockedBtn.textContent = `Requires ${CLASSES[def.classReq]?.shortName || reqFull}`;
    invDetailActionsEl.appendChild(lockedBtn);
  } else if (isEq) {
    const uBtn = document.createElement('button');
    uBtn.type = 'button';
    uBtn.className = 'inv-action-btn';
    uBtn.textContent = 'Unequip';
    uBtn.onclick = () => sendInventoryAction({ type: 'unequip_slot', slot: def.type });
    invDetailActionsEl.appendChild(uBtn);
  } else {
    const eBtn = document.createElement('button');
    eBtn.type = 'button';
    eBtn.className = 'inv-action-btn equip';
    eBtn.textContent = def.type === 'armor' ? 'Wear' : 'Equip';
    eBtn.onclick = () => sendInventoryAction({ type: 'equip_item', uid: entry.uid });
    invDetailActionsEl.appendChild(eBtn);
  }

  if (!wrongClass) {
    for (let slot = 0; slot < HOTBAR_SLOTS; slot += 1) {
      const boundHere = player.hotbar[slot] === entry.uid;
      const hbBtn = document.createElement('button');
      hbBtn.type = 'button';
      hbBtn.className = `inv-action-btn${boundHere ? ' equip' : ''}`;
      hbBtn.textContent = boundHere ? `Unbind #${slot + 1}` : `Slot ${slot + 1}`;
      hbBtn.onclick = () =>
        sendInventoryAction({ type: 'set_hotbar', slot, uid: boundHere ? null : entry.uid });
      invDetailActionsEl.appendChild(hbBtn);
    }
  }

  const dropBtn = document.createElement('button');
  dropBtn.type = 'button';
  dropBtn.className = 'inv-action-btn drop';
  dropBtn.textContent = 'Drop';
  dropBtn.onclick = () => sendInventoryAction({ type: 'drop_item', uid: entry.uid });
  invDetailActionsEl.appendChild(dropBtn);
}

// --- Network & Entity Sync ---
function pruneStaleRemotePlayers() {
  const now = Date.now();
  for (const [id, rp] of remotePlayers.entries()) {
    if (id === clientId || !rp || now - (rp.updatedAt || 0) > STALE_PLAYER_MS) {
      remotePlayers.delete(id);
    }
  }
}

function updateLobbyStatus() {
  if (!mpStatusEl) return;
  if (!isLoggedIn || !profile?.username) {
    mpStatusEl.textContent = 'Sign in required';
    mpStatusEl.style.color = '#e2e8f0';
    return;
  }
  if (!ARENA_WS_URL) {
    mpStatusEl.textContent = 'Missing WS URL';
    mpStatusEl.style.color = '#fca5a5';
    return;
  }
  if (wsKicked) {
    mpStatusEl.textContent = 'Signed in elsewhere';
    mpStatusEl.style.color = '#fca5a5';
    return;
  }
  if (!wsConnected) {
    mpStatusEl.textContent = mpLastError ? `World · ${mpLastError}` : 'Connecting...';
    mpStatusEl.style.color = '#fde68a';
    return;
  }
  if (serverOutdated) {
    mpStatusEl.textContent = 'OLD SERVER · Run wrangler deploy';
    mpStatusEl.style.color = '#fca5a5';
    return;
  }
  pruneStaleRemotePlayers();
  const pingTxt = mpPingMs != null ? ` · ${Math.round(mpPingMs)}ms` : '';
  mpStatusEl.textContent = `${remotePlayers.size + 1} online · ${countAliveMobs()} mobs${pingTxt}`;
  mpStatusEl.style.color = '#e2e8f0';
}

function upsertRemotePlayer(id, rp) {
  if (!id || id === clientId || !rp) return;
  const prev = remotePlayers.get(id);
  const becameDead = Boolean(rp.dead) && !prev?.dead;
  remotePlayers.set(id, {
    ...prev,
    ...rp,
    renderX: prev?.renderX ?? rp.x,
    renderY: prev?.renderY ?? rp.y,
    renderAim: prev?.renderAim ?? rp.aimAngle ?? 0,
    renderWalk: prev?.renderWalk ?? rp.walkPhase ?? 0,
    useAimAngle: Boolean(rp.useAimAngle ?? prev?.useAimAngle ?? false),
    dead: Boolean(rp.dead),
    webHp: Number(rp.webHp) || 0,
    deathAnim: becameDead ? 0 : rp.dead ? (prev?.deathAnim ?? REMOTE_DEATH_ANIM_SEC) : 0,
    updatedAt: Date.now(),
  });
}

function upsertMob(m) {
  if (!m || !m.id) return;
  const normalized = m.typeKey
    ? m
    : { ...m, typeKey: m.tier === 'D' ? 'slime_D' : 'slime_E', kind: 'slime' };
  const prev = mobs.get(normalized.id);
  mobs.set(normalized.id, {
    ...prev,
    ...normalized,
    renderX: prev?.renderX ?? normalized.x,
    renderY: prev?.renderY ?? normalized.y,
    hopPhase: prev?.hopPhase ?? Math.random() * Math.PI * 2,
    hurtTimer: prev?.hurtTimer ?? 0,
    deathFade: normalized.alive ? 0 : (prev?.deathFade ?? 0.5),
  });
}

function upsertCoin(c) {
  if (!c || !c.id) return;
  const prev = droppedCoins.get(c.id);
  droppedCoins.set(c.id, {
    ...prev,
    ...c,
    value: ceilCoins(c.value),
    bobPhase: prev?.bobPhase ?? Math.random() * Math.PI * 2,
  });
}

function upsertDroppedItem(d) {
  if (!d || !d.id || !ITEM_DEFS[d.itemId]) return;
  const prev = droppedItems.get(d.id);
  droppedItems.set(d.id, {
    ...prev,
    ...d,
    qty: Math.max(1, Math.floor(Number(d.qty) || 1)),
    bobPhase: prev?.bobPhase ?? Math.random() * Math.PI * 2,
  });
}

function sendWs(obj) {
  if (!isLoggedIn || !ws || ws.readyState !== WebSocket.OPEN || wsKicked) return false;
  try {
    ws.send(JSON.stringify(obj));
    return true;
  } catch {
    return false;
  }
}

function publishPlayerState(force = false) {
  if (!isLoggedIn || !profile?.username || wsKicked) return;
  const eqW = getEquippedItem('weapon');
  const eqA = getEquippedItem('armor');

  const payload = {
    type: 'state',
    id: clientId,
    accountId: profile.accountId,
    username: profile.username,
    x: Math.round(player.x),
    y: Math.round(player.y),
    vx: Number(player.vx.toFixed(1)),
    vy: Number(player.vy.toFixed(1)),
    hp: Number(player.hp.toFixed(1)),
    maxHp: player.maxHp,
    level: player.level,
    xp: player.xp,
    coins: ceilCoins(player.coins),
    dead: isDead || isDying,
    facing: player.facing,
    classId: activeClass.id,
    weaponId: eqW ? eqW.itemId : null,
    armorId: eqA ? eqA.itemId : null,
    walkPhase: Number(player.walkPhase.toFixed(2)),
    aimAngle: Number(player.aimAngle.toFixed(3)),
    useAimAngle: Boolean(touchMode && hasTouchAimed),
    swingTimer: Number(player.swingTimer.toFixed(2)),
    block: isBlockingNow(),
    spawnProtected: isSpawnProtected(),
  };

  const sig = [
    payload.x,
    payload.y,
    payload.vx,
    payload.vy,
    payload.facing,
    payload.classId,
    payload.weaponId,
    payload.armorId,
    payload.aimAngle,
    payload.useAimAngle,
    payload.swingTimer,
    payload.block,
    payload.hp,
    payload.level,
    payload.xp,
    payload.dead,
    payload.spawnProtected,
  ].join(',');

  if (!force && sig === lastPublishedSig) return;
  if (sendWs(payload)) lastPublishedSig = sig;
}

function publishProjectile(proj) {
  if (isDead || isDying || isSpawnProtected() || isBlockingNow() || isPlayerInSafeZone()) return;
  sendWs({
    type: 'projectile',
    kind: proj.kind,
    x: proj.x,
    y: proj.y,
    vx: proj.vx,
    vy: proj.vy,
    angle: proj.angle,
    damage: proj.damage,
    damageType: proj.damageType,
    radius: proj.radius,
    splashRadius: proj.splashRadius || 0,
    maxDist: proj.maxDist,
  });
}

function publishHitToPlayer(rpId, rp, rawAmount, damageType, hitKind = 'projectile') {
  if (isDead || isDying || isSpawnProtected() || isPlayerInSafeZone() || !rpId || rpId === clientId) return;
  if (hitKind === 'melee' && isBlockingNow()) return;
  if (isPointInSafeZone((rp?.renderX ?? rp?.x ?? 0) + 16, (rp?.renderY ?? rp?.y ?? 0) + 20, 0)) return;
  tagCombat();

  const hitId = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const targetArmorDef =
    rp?.armorId && ITEM_DEFS[rp.armorId]?.classReq === rp.classId
      ? ITEM_DEFS[rp.armorId]
      : NO_ARMOR;

  let estDmg = rawAmount;
  if (damageType === 'physical') estDmg *= 1 - (targetArmorDef.physicalReduction || 0);
  else if (damageType === 'magical') estDmg *= 1 - (targetArmorDef.magicalReduction || 0);
  const estBlockedPct = rp?.block ? getShieldReductionPct(rp.level || 1) : 0;
  if (estBlockedPct > 0) estDmg *= 1 - estBlockedPct / 100;
  estDmg = Math.max(0, Math.round(estDmg * 10) / 10);

  spawnHitPopups(
    (rp?.renderX ?? rp?.x ?? player.x) + player.w / 2,
    (rp?.renderY ?? rp?.y ?? player.y) - 8,
    estDmg,
    estBlockedPct,
    damageType,
    hitId
  );
  sendWs({ type: 'hit', hitId, targetId: rpId, amount: rawAmount, damageType, hitKind });
}

function publishMobHit(mob, rawAmount, damageType, hitKind = 'projectile') {
  if (!mob || !mob.alive || isDead || isDying || isSpawnProtected() || isPlayerInSafeZone()) return;
  if (hitKind === 'melee' && isBlockingNow()) return;
  tagCombat();

  const hitId = `mh_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const dmg = Math.max(0, Math.round(rawAmount * 10) / 10);
  mob.hurtTimer = 0.16;
  spawnPopup(
    mob.renderX ?? mob.x,
    (mob.renderY ?? mob.y) - 22,
    `-${dmg}`,
    damageType === 'magical' ? '#c084fc' : '#facc15'
  );
  sendWs({ type: 'mob_hit', hitId, mobId: mob.id, amount: dmg, damageType, hitKind });
}

function damageOwnWeb(rawAmount) {
  if (player.webHp <= 0) return;
  const dmg = Math.max(0.5, Math.round(rawAmount * 10) / 10);
  player.webHp = Math.max(0, Math.round((player.webHp - dmg) * 10) / 10);
  spawnPopup(player.x + player.w / 2, player.y - 36, `-${dmg} WEB`, '#fef08a');
  sendWs({ type: 'web_hit', amount: dmg });
  if (player.webHp <= 0) {
    spawnPopup(player.x + player.w / 2, player.y - 54, 'WEB BROKEN!', '#4ade80');
  }
}

function disconnectArenaSocket() {
  if (wsReconnectTimer) {
    clearTimeout(wsReconnectTimer);
    wsReconnectTimer = null;
  }
  if (wsPingTimer) {
    clearInterval(wsPingTimer);
    wsPingTimer = null;
  }
  if (ws) {
    ws.onclose = null;
    ws.onerror = null;
    ws.onmessage = null;
    ws.onopen = null;
    try {
      ws.close(1000, 'Client disconnect');
    } catch {
      // Ignore already closed socket
    }
    ws = null;
  }
  wsConnected = false;
}

function connectArenaSocket() {
  if (!ARENA_WS_URL || !isLoggedIn || !profile?.username) {
    updateLobbyStatus();
    return;
  }
  disconnectArenaSocket();
  wsKicked = false;
  serverOutdated = false;
  mpLastError = '';
  mpHeartbeatTimer = 0;
  updateLobbyStatus();

  const params = new URLSearchParams({
    room: 'global',
    clientId,
    accountId: profile.accountId,
    username: profile.username,
  });

  const socket = new WebSocket(`${ARENA_WS_URL}?${params.toString()}`);
  ws = socket;

  socket.onopen = () => {
    if (ws !== socket) return;
    wsConnected = true;
    mpLastError = '';
    lastPublishedSig = '';
    sendWs({
      type: 'sync_profile',
      classId: activeClass.id,
      wizardUnlocked,
      level: player.level,
      xp: player.xp,
      coins: ceilCoins(player.coins),
      inventory: player.inventory,
      equipped: player.equipped,
      hotbar: player.hotbar,
      activeQuest,
      completedQuests,
    });
    publishPlayerState(true);
    updateLobbyStatus();

    wsPingTimer = setInterval(() => {
      lastPingSentAt = performance.now();
      sendWs({ type: 'ping', t: Date.now() });
    }, 2000);
  };

  socket.onmessage = (event) => {
    if (ws !== socket) return;
    let msg;
    try {
      msg = JSON.parse(String(event.data || ''));
    } catch {
      return;
    }
    if (!msg || !msg.type) return;

    if (msg.type === 'pong') {
      if (lastPingSentAt > 0) setPingDisplay(performance.now() - lastPingSentAt);
      updateLobbyStatus();
      return;
    }

    if (msg.type === 'snapshot') {
      remotePlayers.clear();
      for (const rp of Array.isArray(msg.players) ? msg.players : []) {
        upsertRemotePlayer(rp.id, rp);
      }

      mobs.clear();
      if (msg.serverVersion !== 'v4' || !Array.isArray(msg.mobs)) {
        serverOutdated = true;
        console.warn(
          '[rpgreborn] Connected server is outdated (expected v4). Run "npx wrangler deploy" in rpgreborn-server.'
        );
        spawnPopup(player.x + player.w / 2, player.y - 52, 'DEPLOY SERVER v4!', '#f87171');
      } else {
        serverOutdated = false;
        for (const m of msg.mobs) {
          upsertMob(m);
        }
      }

      droppedCoins.clear();
      for (const c of Array.isArray(msg.coins) ? msg.coins : []) {
        upsertCoin(c);
      }
      droppedItems.clear();
      for (const it of Array.isArray(msg.items) ? msg.items : []) {
        upsertDroppedItem(it);
      }
      updateLobbyStatus();
      return;
    }

    if (msg.type === 'slimes_tick') {
      serverOutdated = true;
      updateLobbyStatus();
      return;
    }

    if (msg.type === 'state') {
      upsertRemotePlayer(msg.id, msg);
      updateLobbyStatus();
      return;
    }

    if (msg.type === 'leave') {
      remotePlayers.delete(msg.id);
      updateLobbyStatus();
      return;
    }

    if (msg.type === 'inventory_sync') {
      if (msg.classId && CLASSES[msg.classId]) activeClass = CLASSES[msg.classId];
      if (typeof msg.wizardUnlocked === 'boolean') wizardUnlocked = msg.wizardUnlocked;
      if (Number.isFinite(Number(msg.level))) {
        player.level = Math.max(1, Math.floor(Number(msg.level)));
        player.xpToNext = getXpToNext(player.level);
      }
      if (Number.isFinite(Number(msg.xp))) player.xp = Math.max(0, Math.floor(Number(msg.xp)));
      if (Number.isFinite(Number(msg.coins))) player.coins = ceilCoins(msg.coins);
      player.inventory = Array.isArray(msg.inventory) ? msg.inventory : [];
      player.equipped = msg.equipped || { weapon: null, armor: null };
      player.hotbar = Array.isArray(msg.hotbar) ? msg.hotbar : Array(HOTBAR_SLOTS).fill(null);

      saveProgressToProfile();
      updateXpUI();
      updateCoinsUI();
      syncHudClassInfo();
      renderHotbarUI();
      if (invMenuOpen) renderInventoryUI();
      if (storeMenuOpen) renderStoreUI();
      if (classMenuOpen) syncClassModalUI();
      publishPlayerState(true);
      return;
    }

    if (msg.type === 'quest_sync') {
      const prevReady = isActiveQuestReady();
      const qClean = sanitizeLocalQuests(msg.activeQuest, msg.completedQuests);
      activeQuest = qClean.activeQuest;
      completedQuests = qClean.completedQuests;
      saveProgressToProfile();
      renderQuestTrackerUI();
      if (questMenuOpen) renderQuestUI();
      if (!prevReady && isActiveQuestReady()) {
        spawnPopup(player.x + player.w / 2, player.y - 54, 'QUEST COMPLETE! Visit Town', '#4ade80');
      }
      return;
    }

    if (msg.type === 'quest_result') {
      setQuestMsg(msg.message || (msg.ok ? 'Quest updated.' : 'Quest action failed.'), !msg.ok);
      if (msg.claimed) {
        const cGain = ceilCoins(msg.coinReward);
        const xGain = Math.max(0, Math.floor(Number(msg.xpReward) || 0));
        if (cGain > 0) spawnPopup(player.x + player.w / 2, player.y - 42, `+${cGain} COINS`, '#fbbf24');
        if (xGain > 0) spawnPopup(player.x + player.w / 2, player.y - 60, `+${xGain} XP`, '#4ade80');
      }
      if (questMenuOpen) renderQuestUI();
      renderQuestTrackerUI();
      return;
    }

    if (msg.type === 'inv_error') {
      setInvMsg(msg.message || 'Inventory action failed.', true);
      return;
    }

    if (msg.type === 'class_error') {
      setClassMsg(msg.message || 'Cannot switch class.', true);
      return;
    }

    if (msg.type === 'store_result') {
      setStoreMsg(msg.message || (msg.ok ? 'Purchased!' : 'Purchase failed.'), !msg.ok);
      if (msg.ok && storeMenuOpen) renderStoreUI();
      return;
    }

    if (msg.type === 'safe_heal') {
      if (!isDead && !isDying) {
        player.hp = Math.min(player.maxHp, Number(msg.hp) || player.hp);
        updateHpUI();
        spawnPopup(player.x + player.w / 2, player.y - 36, `+${msg.amount || 10} HP`, '#4ade80');
      }
      return;
    }

    if (msg.type === 'potion_used') {
      if (!isDead && !isDying) {
        player.hp = Math.min(player.maxHp, Number(msg.hp) || player.hp);
        updateHpUI();
        spawnPopup(player.x + player.w / 2, player.y - 38, `POTION +${msg.amount || 25} HP`, '#fb7185');
      }
      return;
    }

    if (msg.type === 'webbed') {
      if (!isDead && !isDying) {
        player.webHp = Number(msg.webHp) || 10;
        tagCombat();
        spawnPopup(player.x + player.w / 2, player.y - 46, 'WEBBED! DEAL 10 DMG', '#fef08a');
      }
      return;
    }

    if (msg.type === 'web_update') {
      player.webHp = Math.max(0, Number(msg.webHp) || 0);
      return;
    }

    if (msg.type === 'death_resolved') {
      const keptLvl = Math.max(1, Math.floor(Number(msg.keptLevel) || 1));
      const keptXp = Math.max(0, Math.floor(Number(msg.keptXp) || 0));
      const keptCoins = ceilCoins(msg.keptCoins);
      const droppedCoinsCount = ceilCoins(msg.droppedCoins);
      player.level = keptLvl;
      player.xp = keptXp;
      player.xpToNext = getXpToNext(keptLvl);
      player.coins = keptCoins;
      wizardUnlocked = false;
      if (msg.resetToStarterPick) {
        needStarterPickOnRespawn = true;
        activeClass = CLASSES.basic_swordsman;
      }
      saveProgressToProfile();
      updateXpUI();
      updateCoinsUI();
      syncHudClassInfo();
      const lossLine =
        `Kept 25% XP (LVL ${keptLvl}) & ${keptCoins} coins · Dropped ${droppedCoinsCount} coins & all items`;
      if (pendingDeathSummary) pendingDeathSummary.lossText = lossLine;
      if (isDead) deathLossEl.textContent = lossLine;
      return;
    }

    if (msg.type === 'projectile') {
      projectiles.push({
        ...msg,
        ownerId: msg.ownerId,
        traveled: Number(msg.traveled) || 0,
      });
      return;
    }

    if (msg.type === 'hit') {
      if (msg.targetId === clientId && !isDead && !isDying && !isSpawnProtected() && !isPlayerInSafeZone()) {
        tagCombat();
        const result = applyDamageToPlayer(
          Number(msg.amount) || 1,
          msg.damageType === 'magical' ? 'magical' : 'physical',
          String(msg.attackerId || ''),
          String(msg.attackerName || 'Opponent')
        );
        sendWs({
          type: 'hit_result',
          hitId: msg.hitId || '',
          attackerId: msg.attackerId,
          targetId: clientId,
          finalDamage: result.finalDamage,
          blockedPct: result.blockedPct,
          damageType: msg.damageType === 'magical' ? 'magical' : 'physical',
          x: Math.round(player.x + player.w / 2),
          y: Math.round(player.y - 8),
        });
        publishPlayerState(true);
      }
      return;
    }

    if (msg.type === 'hit_result') {
      const rp = remotePlayers.get(msg.targetId);
      const px = rp ? (rp.renderX ?? rp.x) + player.w / 2 : Number(msg.x) || player.x;
      const py = rp ? (rp.renderY ?? rp.y) - 8 : Number(msg.y) || player.y;
      spawnHitPopups(
        px,
        py,
        Number(msg.finalDamage) || 0,
        Number(msg.blockedPct) || 0,
        msg.damageType,
        msg.hitId || ''
      );
      return;
    }

    if (msg.type === 'mobs_tick') {
      serverOutdated = false;
      const list = Array.isArray(msg.mobs) ? msg.mobs : [];
      const seen = new Set();
      for (const m of list) {
        seen.add(m.id);
        upsertMob(m);
      }
      for (const id of mobs.keys()) {
        if (!seen.has(id)) mobs.delete(id);
      }
      updateLobbyStatus();
      return;
    }

    if (msg.type === 'mob_damaged') {
      const m = mobs.get(msg.mobId);
      if (m) {
        m.hp = Number(msg.hp) || 0;
        m.hurtTimer = 0.16;
        if (msg.attackerId !== clientId) {
          spawnPopup(
            m.renderX ?? m.x,
            (m.renderY ?? m.y) - 22,
            `-${msg.amount}`,
            msg.damageType === 'magical' ? '#c084fc' : '#facc15'
          );
        }
      }
      return;
    }

    if (msg.type === 'mob_regen') {
      const m = mobs.get(msg.mobId);
      if (m && m.alive) {
        m.hp = Number(msg.hp) || m.hp;
        spawnPopup(m.renderX ?? m.x, (m.renderY ?? m.y) - 24, `+${msg.amount || 1}`, '#4ade80');
      }
      return;
    }

    if (msg.type === 'mob_killed') {
      const m = mobs.get(msg.mobId);
      if (m) {
        m.alive = false;
        m.hp = 0;
        m.deathFade = 0.55;
      }
      updateLobbyStatus();
      return;
    }

    if (msg.type === 'mob_kill_reward') {
      const xpGained = Math.max(0, Math.floor(Number(msg.xpGained) || 0));
      if (xpGained > 0 && !isDead && !isDying) {
        gainXP(xpGained);
        spawnPopup(player.x + player.w / 2, player.y - 38, `+${xpGained} XP`, '#4ade80');
      }
      return;
    }

    if (msg.type === 'mob_hit') {
      if (!isDead && !isDying && !isSpawnProtected() && !isPlayerInSafeZone()) {
        tagCombat();
        applyDamageToPlayer(
          Number(msg.amount) || 3,
          'physical',
          `mob:${msg.mobId}`,
          String(msg.label || 'Mob')
        );
        publishPlayerState(true);
      }
      return;
    }

    if (msg.type === 'coin_spawn') {
      upsertCoin(msg.coin);
      return;
    }

    if (msg.type === 'coin_remove') {
      droppedCoins.delete(msg.coinId);
      return;
    }

    if (msg.type === 'coin_picked') {
      const c = droppedCoins.get(msg.coinId);
      droppedCoins.delete(msg.coinId);
      const val = ceilCoins(msg.value);
      if (msg.pickerId === clientId) {
        spawnPopup(player.x + player.w / 2, player.y - 44, `+${val} COIN${val > 1 ? 'S' : ''}`, '#fbbf24');
      } else {
        const rp = remotePlayers.get(msg.pickerId);
        spawnPopup(
          rp ? (rp.renderX ?? rp.x) + player.w / 2 : (c?.x ?? player.x),
          rp ? (rp.renderY ?? rp.y) - 24 : (c?.y ?? player.y) - 10,
          `+${val} COIN${val > 1 ? 'S' : ''}`,
          '#fbbf24'
        );
      }
      return;
    }

    if (msg.type === 'item_spawn') {
      upsertDroppedItem(msg.item);
      return;
    }

    if (msg.type === 'item_remove') {
      droppedItems.delete(msg.dropId);
      return;
    }

    if (msg.type === 'item_picked') {
      const d = droppedItems.get(msg.dropId);
      droppedItems.delete(msg.dropId);
      const def = ITEM_DEFS[msg.itemId];
      const label = def ? `+${def.shortName}` : '+Item';
      if (msg.pickerId === clientId) {
        const wrong = Boolean(def?.classReq && def.classReq !== activeClass.id);
        spawnPopup(
          player.x + player.w / 2,
          player.y - 54,
          wrong ? `${label} (Locked)` : label,
          wrong ? '#fca5a5' : '#38bdf8'
        );
      } else if (d) {
        spawnPopup(d.x, d.y - 12, label, '#38bdf8');
      }
      return;
    }

    if (msg.type === 'kill_reward') {
      if (isDead || isDying) return;
      const xpGained = Math.max(0, Math.floor(Number(msg.xpGained) || 0));
      const sharePct = Math.max(0, Math.min(100, Math.round(Number(msg.sharePct) || 100)));
      const tag = msg.isAssist
        ? `ASSIST (${sharePct}%)`
        : sharePct < 100
          ? `KILL (${sharePct}%)`
          : 'KILL!';
      if (xpGained > 0) {
        gainXP(xpGained);
        spawnPopup(player.x + player.w / 2, player.y - 44, `${tag} +${xpGained} XP`, '#4ade80');
      } else {
        spawnPopup(player.x + player.w / 2, player.y - 44, `KO ${String(msg.victimName || 'Opponent')}`, '#4ade80');
      }
      return;
    }

    if (msg.type === 'combat_log_death') {
      const keptLvl = Math.max(1, Math.floor(Number(msg.keptLevel) || 1));
      const keptXp = Math.max(0, Math.floor(Number(msg.keptXp) || 0));
      const keptCoins = ceilCoins(msg.keptCoins);
      const droppedCoinsCount = ceilCoins(msg.droppedCoins);
      isDying = false;
      isDead = true;
      closeSubMenus();
      selectedInvKey = null;
      combatUntil = 0;
      wizardUnlocked = false;
      player.webHp = 0;
      if (msg.resetToStarterPick) {
        needStarterPickOnRespawn = true;
        activeClass = CLASSES.basic_swordsman;
      }
      player.hp = 0;
      player.level = keptLvl;
      player.xp = keptXp;
      player.xpToNext = getXpToNext(keptLvl);
      player.coins = keptCoins;
      player.inventory = [];
      player.equipped = { weapon: null, armor: null };
      player.hotbar = Array(HOTBAR_SLOTS).fill(null);

      saveProgressToProfile();
      updateHpUI();
      updateXpUI();
      updateCoinsUI();
      syncHudClassInfo();
      renderHotbarUI();
      renderQuestTrackerUI();
      updateCombatBadgeUI();

      deathKillerEl.textContent = `Combat-Log Death (last hit by ${String(msg.killerName || 'Combat')})`;
      deathLossEl.textContent =
        `Kept 25% XP (LVL ${keptLvl}) & ${keptCoins} coins · Dropped ${droppedCoinsCount} coins & all items`;
      deathMenuEl.classList.remove('hidden');
      refreshCursorState();
      updateLobbyStatus();
      return;
    }

    if (msg.type === 'kicked') {
      wsKicked = true;
      disconnectArenaSocket();
      setAuthError(msg.reason || 'This account is active on another device.');
      setAuthOpen(true);
      updateLobbyStatus();
    }
  };

  socket.onerror = () => {
    if (ws !== socket) return;
    mpLastError = 'WS error';
    setPingDisplay(null);
    updateLobbyStatus();
  };

  socket.onclose = (event) => {
    if (ws !== socket) return;
    wsConnected = false;
    setPingDisplay(null);
    if (event.code === 4001) {
      wsKicked = true;
      setAuthError('Signed in on another device.');
      setAuthOpen(true);
      updateLobbyStatus();
      return;
    }
    if (document.visibilityState === 'visible' && isLoggedIn && profile?.username) {
      wsReconnectTimer = setTimeout(connectArenaSocket, 1200);
    }
    updateLobbyStatus();
  };
}

window.addEventListener('beforeunload', (e) => {
  if (isInCombat()) {
    e.preventDefault();
    e.returnValue = 'Leaving during PvP/Combat mode counts as death!';
  }
});
window.addEventListener('pagehide', disconnectArenaSocket);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    projectiles.length = 0;
    lastTime = performance.now();
    if (isLoggedIn && profile?.username) {
      if (!wsConnected) connectArenaSocket();
      else publishPlayerState(true);
    }
  }
});

// --- Auth & Modal Controllers ---
function setAuthError(msg) {
  authStatusEl.textContent = msg;
  authStatusEl.classList.toggle('error', Boolean(msg));
}

function shouldShowGoogleButton() {
  return !pendingGoogleAccount?.googleVerified || needGoogleReverifyForReset;
}

function syncAuthStageUI() {
  const showGoogleBtn = shouldShowGoogleButton();
  const googleVerified = Boolean(pendingGoogleAccount?.googleVerified) && !needGoogleReverifyForReset;
  const isReturningAccount = Boolean(googleVerified && pendingGoogleAccount?.credentialsReady);

  googleBtnWrapEl.classList.toggle('hidden', !showGoogleBtn);
  credentialsSectionEl.classList.toggle('hidden', !googleVerified);

  if (showGoogleBtn) {
    forgotPasswordBtn.classList.add('hidden');
    cancelResetBtn.classList.add('hidden');
    authTitleEl.textContent = needGoogleReverifyForReset ? 'Verify Your Google Account' : 'Player Sign In';
    authSubtitleEl.textContent = needGoogleReverifyForReset
      ? 'Sign in with Google again before resetting your password.'
      : 'Sign in with Google first to continue.';
  } else if (isReturningAccount && resetPasswordMode) {
    authTitleEl.textContent = 'Reset Password';
    authSubtitleEl.textContent = `Google verified. Set a new password for ${pendingGoogleAccount.username}.`;
    usernameInputEl.value = pendingGoogleAccount.username || '';
    usernameInputEl.readOnly = true;
    passwordLabelEl.textContent = 'New Password';
    passwordInputEl.placeholder = 'Enter new password (min 6 chars)';
    passwordInputEl.setAttribute('autocomplete', 'new-password');
    confirmPasswordLabelEl.textContent = 'Confirm New Password';
    confirmPasswordInputEl.placeholder = 'Confirm new password';
    confirmPasswordGroupEl.classList.remove('hidden');
    forgotPasswordBtn.classList.add('hidden');
    cancelResetBtn.classList.remove('hidden');
    credentialsSubmitBtn.textContent = 'Save New Password & Enter Town';
  } else if (isReturningAccount) {
    authTitleEl.textContent = 'Welcome Back';
    authSubtitleEl.textContent =
      `Google verified (${pendingGoogleAccount.email || pendingGoogleAccount.accountId}). Enter your password.`;
    usernameInputEl.value = pendingGoogleAccount.username || '';
    usernameInputEl.readOnly = true;
    passwordLabelEl.textContent = 'Password';
    passwordInputEl.placeholder = 'Enter your password';
    passwordInputEl.setAttribute('autocomplete', 'current-password');
    confirmPasswordGroupEl.classList.add('hidden');
    forgotPasswordBtn.classList.remove('hidden');
    cancelResetBtn.classList.add('hidden');
    credentialsSubmitBtn.textContent = 'Log In & Enter Town';
  } else {
    authTitleEl.textContent = 'Finish Account Setup';
    authSubtitleEl.textContent =
      `Google verified (${pendingGoogleAccount.email || pendingGoogleAccount.accountId}). Create your username & password.`;
    usernameInputEl.readOnly = false;
    passwordLabelEl.textContent = 'Create Password';
    passwordInputEl.placeholder = 'Create password (min 6 chars)';
    passwordInputEl.setAttribute('autocomplete', 'new-password');
    confirmPasswordLabelEl.textContent = 'Confirm Password';
    confirmPasswordInputEl.placeholder = 'Confirm password';
    confirmPasswordGroupEl.classList.remove('hidden');
    forgotPasswordBtn.classList.add('hidden');
    cancelResetBtn.classList.add('hidden');
    credentialsSubmitBtn.textContent = 'Create Account & Enter Town';
  }

  switchAccountBtn.classList.toggle('hidden', !googleVerified && !isLoggedIn && !needGoogleReverifyForReset);
  closeAuthBtn.classList.toggle('hidden', !isLoggedIn);
}

function syncHudClassInfo() {
  const w = getActiveWeapon();
  classLabelEl.textContent = activeClass.name;
  const dmgTag = w.damageType === 'magical' ? 'magic' : 'dmg';
  weaponLabelEl.textContent = w.isUnarmed
    ? 'Fists (1 dmg · Equip a weapon!)'
    : `${w.name} (${w.damage} ${dmgTag} · ${w.cooldown}s CD)`;
  syncClassModalUI();
  syncBlockButtonUI();
  refreshCursorState();
}

function refreshCursorState() {
  const w = getActiveWeapon();
  const hideForRanged = !isAnyMenuOpen() && !touchMode && !isMeleeWeapon(w);
  document.body.classList.toggle('playing-ranged', hideForRanged);
  tabletControls.classList.toggle('hidden', !touchMode || isAnyMenuOpen());
  renderHotbarUI();
  renderQuestTrackerUI();

  if (isAnyMenuOpen()) {
    input.up = false;
    input.down = false;
    input.left = false;
    input.right = false;
    input.attack = false;
    player.chargeSec = 0;
    aimStickPulled = false;
    touchAimActive = false;
  }
}

function closeSubMenus() {
  classMenuOpen = false;
  classMenuFromLogin = false;
  classMenuEl.classList.add('hidden');
  invMenuOpen = false;
  invMenuEl.classList.add('hidden');
  storeMenuOpen = false;
  storeMenuEl.classList.add('hidden');
  questMenuOpen = false;
  questMenuEl.classList.add('hidden');
}

function setAuthOpen(open) {
  authOpen = Boolean(open || !isLoggedIn);
  authMenuEl.classList.toggle('hidden', !authOpen);
  if (authOpen) {
    closeSubMenus();
    syncAuthStageUI();
    usernameInputEl.value = pendingGoogleAccount?.username || profile?.username || '';
    passwordInputEl.value = '';
    confirmPasswordInputEl.value = '';
    passwordInputEl.type = 'password';
    confirmPasswordInputEl.type = 'password';
    togglePasswordBtn.innerHTML = EYE_OPEN_SVG;
    togglePasswordBtn.setAttribute('aria-label', 'Show password');
    toggleConfirmPasswordBtn.innerHTML = EYE_OPEN_SVG;
    toggleConfirmPasswordBtn.setAttribute('aria-label', 'Show confirm password');
    const lock = getLockoutState();
    if (!resetPasswordMode && lock.lockedUntil > Date.now()) {
      setAuthError(`Too many attempts. Try again in ${formatDuration(lock.lockedUntil - Date.now())}.`);
    }
    if (shouldShowGoogleButton()) requestAnimationFrame(() => renderGoogleButton());
  } else {
    needGoogleReverifyForReset = false;
    resetPasswordMode = false;
  }
  refreshCursorState();
}

function setInventoryOpen(open) {
  if (!isLoggedIn || authOpen || wsKicked || isDead || isDying || !hasChosenClass) {
    invMenuOpen = false;
    invMenuEl.classList.add('hidden');
    refreshCursorState();
    return;
  }
  invMenuOpen = Boolean(open);
  if (invMenuOpen) {
    classMenuOpen = false;
    classMenuFromLogin = false;
    classMenuEl.classList.add('hidden');
    storeMenuOpen = false;
    storeMenuEl.classList.add('hidden');
    questMenuOpen = false;
    questMenuEl.classList.add('hidden');
    setInvMsg('');
    renderInventoryUI();
  }
  invMenuEl.classList.toggle('hidden', !invMenuOpen);
  refreshCursorState();
}

function setStoreOpen(open, shopId = activeShopId) {
  if (!isLoggedIn || authOpen || wsKicked || isDead || isDying || !hasChosenClass) {
    storeMenuOpen = false;
    storeMenuEl.classList.add('hidden');
    refreshCursorState();
    return;
  }
  storeMenuOpen = Boolean(open);
  if (storeMenuOpen) {
    activeShopId = shopId;
    classMenuOpen = false;
    classMenuFromLogin = false;
    classMenuEl.classList.add('hidden');
    invMenuOpen = false;
    invMenuEl.classList.add('hidden');
    questMenuOpen = false;
    questMenuEl.classList.add('hidden');
    setStoreMsg('');
    renderStoreUI();
  }
  storeMenuEl.classList.toggle('hidden', !storeMenuOpen);
  refreshCursorState();
}

function setQuestOpen(open) {
  if (!isLoggedIn || authOpen || wsKicked || isDead || isDying || !hasChosenClass) {
    questMenuOpen = false;
    questMenuEl.classList.add('hidden');
    refreshCursorState();
    return;
  }
  questMenuOpen = Boolean(open);
  if (questMenuOpen) {
    classMenuOpen = false;
    classMenuFromLogin = false;
    classMenuEl.classList.add('hidden');
    invMenuOpen = false;
    invMenuEl.classList.add('hidden');
    storeMenuOpen = false;
    storeMenuEl.classList.add('hidden');
    setQuestMsg('');
    renderQuestUI();
  }
  questMenuEl.classList.toggle('hidden', !questMenuOpen);
  refreshCursorState();
}

function setClassMenuOpen(open, fromLogin = false) {
  if (open && !fromLogin && hasChosenClass && isInCombat()) {
    spawnPopup(player.x + player.w / 2, player.y - 38, `LOCKED (${getCombatRemainingSec()}s)`, '#f87171');
    return;
  }
  if (!isLoggedIn || authOpen || wsKicked || isDead || isDying) {
    classMenuOpen = false;
    classMenuFromLogin = false;
    classMenuEl.classList.add('hidden');
    refreshCursorState();
    return;
  }
  classMenuOpen = Boolean(open);
  classMenuFromLogin = classMenuOpen && Boolean(fromLogin);
  if (classMenuOpen) {
    invMenuOpen = false;
    invMenuEl.classList.add('hidden');
    storeMenuOpen = false;
    storeMenuEl.classList.add('hidden');
    questMenuOpen = false;
    questMenuEl.classList.add('hidden');
    setClassMsg('');
    syncClassModalUI();
  }
  classMenuEl.classList.toggle('hidden', !classMenuOpen);
  refreshCursorState();
}

function bindPasswordToggle(inputEl, btnEl, fieldLabel) {
  if (!inputEl || !btnEl) return;
  btnEl.innerHTML = EYE_OPEN_SVG;
  btnEl.setAttribute('aria-label', `Show ${fieldLabel}`);
  btnEl.addEventListener('click', () => {
    const show = inputEl.type === 'password';
    inputEl.type = show ? 'text' : 'password';
    btnEl.innerHTML = show ? EYE_OFF_SVG : EYE_OPEN_SVG;
    btnEl.setAttribute('aria-label', `${show ? 'Hide' : 'Show'} ${fieldLabel}`);
  });
}

bindPasswordToggle(passwordInputEl, togglePasswordBtn, 'password');
bindPasswordToggle(confirmPasswordInputEl, toggleConfirmPasswordBtn, 'confirm password');
[usernameInputEl, passwordInputEl, confirmPasswordInputEl].forEach((el) => {
  el?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      credentialsSubmitBtn.click();
    }
  });
});

forgotPasswordBtn.addEventListener('click', () => {
  if (!pendingGoogleAccount?.credentialsReady) return;
  setAuthError('');
  if (freshGoogleVerified) {
    resetPasswordMode = true;
    passwordInputEl.value = '';
    confirmPasswordInputEl.value = '';
    syncAuthStageUI();
    passwordInputEl.focus();
  } else {
    needGoogleReverifyForReset = true;
    resetPasswordMode = false;
    syncAuthStageUI();
    requestAnimationFrame(() => renderGoogleButton());
  }
});

cancelResetBtn.addEventListener('click', () => {
  resetPasswordMode = false;
  needGoogleReverifyForReset = false;
  passwordInputEl.value = '';
  confirmPasswordInputEl.value = '';
  setAuthError('');
  syncAuthStageUI();
});

function decodeJwtPayload(token) {
  const parts = String(token || '').split('.');
  if (parts.length < 2) throw new Error('Invalid Google ID token');
  let base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4 !== 0) base64 += '=';
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))));
}

function enterArenaAfterAuth(rawAcct, popupMsg = 'WELCOME TO TOWN') {
  clearTransientCombatState();
  const acct = ensureInventoryShape(rawAcct);
  profile = acct;
  wizardUnlocked = Boolean(acct.wizardUnlocked);
  activeClass = CLASSES[acct.classId] || CLASSES.basic_swordsman;
  hasChosenClass = Boolean(acct.hasChosenClass);
  activeQuest = acct.activeQuest;
  completedQuests = acct.completedQuests;

  player.x = SPAWN_POS.x;
  player.y = SPAWN_POS.y;
  player.level = Math.max(1, Math.floor(Number(acct.level) || 1));
  player.xp = Math.max(0, Math.floor(Number(acct.xp) || 0));
  player.xpToNext = getXpToNext(player.level);
  player.coins = ceilCoins(acct.coins);
  player.inventory = acct.inventory;
  player.equipped = acct.equipped;
  player.hotbar = acct.hotbar;
  player.hp = player.maxHp;
  player.blockTimer = 0;
  player.blockCooldownTimer = 0;
  player.chargeSec = 0;
  player.swingTimer = 0;
  input.block = false;
  input.attack = false;

  isDying = false;
  isDead = false;
  deathAnimElapsed = 0;
  pendingDeathSummary = null;
  needStarterPickOnRespawn = false;
  combatUntil = 0;
  deathMenuEl.classList.add('hidden');
  isLoggedIn = true;
  resetPasswordMode = false;
  needGoogleReverifyForReset = false;

  spawnProtectedUntil = Date.now() + SPAWN_PROTECTION_MS;
  wasSpawnProtected = true;
  clearLockoutState();
  persistAccount(acct);

  updateHpUI();
  updateXpUI();
  updateCoinsUI();
  updateCombatBadgeUI();
  syncHudClassInfo();
  renderHotbarUI();
  renderQuestTrackerUI();
  setAuthOpen(false);
  setClassMenuOpen(true, true);
  connectArenaSocket();
  spawnPopup(player.x + player.w / 2, player.y - 38, popupMsg, '#38bdf8');
}

function handleGoogleCredentialResponse(response) {
  try {
    const info = decodeJwtPayload(response?.credential);
    if (!info?.sub) {
      setAuthError('Google token missing account ID.');
      return;
    }
    const googleAccountId = `google_${info.sub}`;
    const existing = loadAccounts()[googleAccountId];
    freshGoogleVerified = true;
    const wasReverifying = needGoogleReverifyForReset;
    needGoogleReverifyForReset = false;

    const starter = createStarterInventory(existing?.classId || 'basic_swordsman');
    const qClean = sanitizeLocalQuests(existing?.activeQuest, existing?.completedQuests);
    pendingGoogleAccount = {
      accountId: googleAccountId,
      email: info.email || '',
      picture: info.picture || '',
      googleVerified: true,
      username: existing?.username || info.given_name || info.name || '',
      passwordHash: existing?.passwordHash || '',
      passwordSalt: existing?.passwordSalt || '',
      credentialsReady: Boolean(existing?.passwordHash && existing?.username),
      classId: existing?.classId || 'basic_swordsman',
      hasChosenClass: Boolean(existing?.hasChosenClass),
      wizardUnlocked: Boolean(existing?.wizardUnlocked),
      level: existing?.level || 1,
      xp: existing?.xp || 0,
      xpToNext: getXpToNext(existing?.level || 1),
      coins: ceilCoins(existing?.coins),
      inventory: Array.isArray(existing?.inventory) ? existing.inventory : starter.inventory,
      equipped: existing?.equipped || starter.equipped,
      hotbar: Array.isArray(existing?.hotbar) ? existing.hotbar : Array(HOTBAR_SLOTS).fill(null),
      activeQuest: qClean.activeQuest,
      completedQuests: qClean.completedQuests,
    };

    resetPasswordMode = Boolean(wasReverifying && pendingGoogleAccount.credentialsReady);
    usernameInputEl.value = pendingGoogleAccount.username;
    passwordInputEl.value = '';
    confirmPasswordInputEl.value = '';
    setAuthError('');
    setAuthOpen(true);
  } catch (err) {
    console.error('Google sign-in error:', err);
    setAuthError('Could not process Google sign-in.');
  }
}

function ensureGoogleScriptLoaded() {
  if (window.google?.accounts?.id) return;
  const existing = document.getElementById('google-gsi-script');
  if (existing && !googleScriptFailed) return;
  if (existing) existing.remove();
  googleScriptFailed = false;
  const script = document.createElement('script');
  script.id = 'google-gsi-script';
  script.src = 'https://accounts.google.com/gsi/client';
  script.async = true;
  script.defer = true;
  script.onerror = () => {
    googleScriptFailed = true;
    googleFallbackBtn.classList.remove('hidden');
    googleFallbackBtn.textContent = 'Retry Google Sign-In';
    setAuthError('Google Sign-In script blocked (check shields/adblock).');
  };
  document.head.appendChild(script);
}

function renderGoogleButton() {
  if (!GOOGLE_CLIENT_ID) {
    googleBtnWrapEl.classList.add('hidden');
    googleFallbackBtn.classList.remove('hidden');
    googleFallbackBtn.textContent = 'Google Client ID Missing';
    setAuthError('Missing VITE_GOOGLE_CLIENT_ID in Vercel env vars. Add it and redeploy.');
    return;
  }
  if (!authOpen || !shouldShowGoogleButton()) return;
  if (!window.google?.accounts?.id) {
    googleFallbackBtn.classList.remove('hidden');
    googleFallbackBtn.textContent = 'Retry Google Sign-In';
    return;
  }
  try {
    if (!googleInitialized) {
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleGoogleCredentialResponse,
        ux_mode: 'popup',
        auto_select: false,
      });
      googleInitialized = true;
    }
    const fallbackParentW = googleBtnWrapEl.parentElement
      ? googleBtnWrapEl.parentElement.clientWidth - 36
      : 280;
    const measuredW = Math.floor(googleBtnWrapEl.getBoundingClientRect().width || fallbackParentW);
    googleBtnWrapEl.innerHTML = '';
    googleBtnWrapEl.classList.remove('hidden');
    window.google.accounts.id.renderButton(googleBtnWrapEl, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      shape: 'rectangular',
      text: 'continue_with',
      logo_alignment: 'left',
      width: Math.max(200, Math.min(320, measuredW)),
    });
    googleFallbackBtn.classList.add('hidden');
  } catch (err) {
    console.error('renderButton error:', err);
    googleFallbackBtn.classList.remove('hidden');
    googleFallbackBtn.textContent = 'Retry Google Sign-In';
    setAuthError('Could not render Google button. Check OAuth origins.');
  }
}

function initGoogleSignIn(attempts = 0) {
  if (googleRenderRetryTimer) {
    clearTimeout(googleRenderRetryTimer);
    googleRenderRetryTimer = null;
  }
  if (!GOOGLE_CLIENT_ID) {
    googleBtnWrapEl.classList.add('hidden');
    googleFallbackBtn.classList.remove('hidden');
    googleFallbackBtn.textContent = 'Google Client ID Missing';
    setAuthError('Missing VITE_GOOGLE_CLIENT_ID in Vercel env vars. Add it and redeploy.');
    return;
  }
  const gsiEl = document.getElementById('google-gsi-script');
  if (gsiEl && attempts === 0) {
    gsiEl.addEventListener('error', () => {
      googleScriptFailed = true;
      googleFallbackBtn.classList.remove('hidden');
      googleFallbackBtn.textContent = 'Retry Google Sign-In';
      setAuthError('Google Sign-In script blocked (check shields/adblock).');
    });
  }
  if (!window.google?.accounts?.id) {
    if (attempts < 60 && !googleScriptFailed) {
      googleRenderRetryTimer = setTimeout(() => initGoogleSignIn(attempts + 1), 200);
    } else {
      googleFallbackBtn.classList.remove('hidden');
      googleFallbackBtn.textContent = 'Retry Google Sign-In';
      setAuthError('Google Sign-In did not load. Disable shields and tap Retry.');
    }
    return;
  }
  renderGoogleButton();
}

googleFallbackBtn.addEventListener('click', () => {
  if (!GOOGLE_CLIENT_ID) {
    setAuthError('Missing VITE_GOOGLE_CLIENT_ID in Vercel env vars. Add it and redeploy.');
    return;
  }
  setAuthError('Reloading Google Sign-In...');
  ensureGoogleScriptLoaded();
  initGoogleSignIn(0);
});

window.addEventListener('resize', () => {
  if (!authOpen || !shouldShowGoogleButton() || !googleInitialized) return;
  clearTimeout(googleResizeDebounceTimer);
  googleResizeDebounceTimer = setTimeout(renderGoogleButton, 150);
});

credentialsSubmitBtn.addEventListener('click', async () => {
  const accounts = loadAccounts();
  const existing = pendingGoogleAccount ? accounts[pendingGoogleAccount.accountId] : null;
  const isReturning = Boolean(existing?.passwordHash && existing?.username);

  if (!pendingGoogleAccount?.googleVerified || needGoogleReverifyForReset) {
    setAuthError('Sign in with Google first.');
    return;
  }

  if (isReturning && resetPasswordMode) {
    if (!freshGoogleVerified) {
      needGoogleReverifyForReset = true;
      resetPasswordMode = false;
      syncAuthStageUI();
      requestAnimationFrame(() => renderGoogleButton());
      return;
    }
    const np = passwordInputEl.value;
    const cp = confirmPasswordInputEl.value;
    if (np.length < 6 || np !== cp) {
      setAuthError('New passwords must match and be at least 6 characters.');
      return;
    }
    const salt = crypto.randomUUID().slice(0, 12);
    const updated = ensureInventoryShape({
      ...existing,
      email: pendingGoogleAccount.email || existing.email || '',
      picture: pendingGoogleAccount.picture || existing.picture || '',
      googleVerified: true,
      credentialsReady: true,
      passwordSalt: salt,
      passwordHash: await hashPassword(np, salt),
    });
    persistAccount(updated);
    enterArenaAfterAuth(updated, 'PASSWORD UPDATED');
    return;
  }

  const lock = getLockoutState();
  if (lock.lockedUntil > Date.now()) {
    setAuthError(`Too many attempts. Try again in ${formatDuration(lock.lockedUntil - Date.now())}.`);
    return;
  }

  const password = passwordInputEl.value;
  if (isReturning) {
    if (!password) {
      setAuthError('Please enter your password.');
      return;
    }
    if ((await hashPassword(password, existing.passwordSalt)) !== existing.passwordHash) {
      const nl = recordFailedAttempt();
      setAuthError(
        nl.lockedUntil
          ? `Locked for ${formatDuration(nl.lockedUntil - Date.now())}. Use Forgot password? to reset via Google.`
          : `Incorrect password (${MAX_LOGIN_ATTEMPTS - nl.attempts} attempts left).`
      );
      return;
    }
    const refreshed = ensureInventoryShape({ ...existing, googleVerified: true, credentialsReady: true });
    persistAccount(refreshed);
    enterArenaAfterAuth(refreshed);
    return;
  }

  const cleanedName = usernameInputEl.value.trim().replace(/\s+/g, ' ');
  if (cleanedName.length < 2 || password.length < 6 || password !== confirmPasswordInputEl.value) {
    const nl = recordFailedAttempt();
    setAuthError(
      nl.lockedUntil
        ? `Locked for ${formatDuration(nl.lockedUntil - Date.now())}.`
        : `Valid username (2+) and matching passwords (6+) required (${MAX_LOGIN_ATTEMPTS - nl.attempts} left).`
    );
    return;
  }

  const key = normalizeUsername(cleanedName);
  const registry = loadTakenUsernames();
  if (registry[key] && registry[key] !== pendingGoogleAccount.accountId) {
    const nl = recordFailedAttempt();
    setAuthError(
      nl.lockedUntil
        ? `Locked for ${formatDuration(nl.lockedUntil - Date.now())}.`
        : `Username "${cleanedName}" is taken (${MAX_LOGIN_ATTEMPTS - nl.attempts} left).`
    );
    return;
  }

  const salt = crypto.randomUUID().slice(0, 12);
  for (const [k, owner] of Object.entries(registry)) {
    if (owner === pendingGoogleAccount.accountId && k !== key) delete registry[k];
  }
  registry[key] = pendingGoogleAccount.accountId;
  saveTakenUsernames(registry);

  const starter = createStarterInventory('basic_swordsman');
  const finalAcct = ensureInventoryShape({
    ...pendingGoogleAccount,
    username: cleanedName,
    passwordSalt: salt,
    passwordHash: await hashPassword(password, salt),
    credentialsReady: true,
    classId: 'basic_swordsman',
    hasChosenClass: false,
    wizardUnlocked: false,
    level: 1,
    xp: 0,
    xpToNext: getXpToNext(1),
    coins: 0,
    inventory: starter.inventory,
    equipped: starter.equipped,
    hotbar: Array(HOTBAR_SLOTS).fill(null),
    activeQuest: null,
    completedQuests: [],
  });
  persistAccount(finalAcct);
  enterArenaAfterAuth(finalAcct);
});

switchAccountBtn.addEventListener('click', () => {
  if (isInCombat()) {
    setAuthError(`Cannot leave during PvP/Combat mode (${getCombatRemainingSec()}s left).`);
    return;
  }
  disconnectArenaSocket();
  window.google?.accounts?.id?.disableAutoSelect?.();
  clearTransientCombatState();
  wsKicked = false;
  serverOutdated = false;
  isLoggedIn = false;
  isDying = false;
  isDead = false;
  activeQuest = null;
  completedQuests = [];
  closeSubMenus();
  combatUntil = 0;
  deathMenuEl.classList.add('hidden');
  profile = null;
  pendingGoogleAccount = null;
  freshGoogleVerified = false;
  resetPasswordMode = false;
  needGoogleReverifyForReset = false;
  remotePlayers.clear();
  mobs.clear();
  droppedCoins.clear();
  droppedItems.clear();
  localStorage.removeItem(ACTIVE_SESSION_KEY);
  updateCombatBadgeUI();
  updateLobbyStatus();
  renderHotbarUI();
  renderQuestTrackerUI();
  setAuthOpen(true);
  setAuthError('Signed out. Sign in with Google to continue.');
});

closeAuthBtn.addEventListener('click', () => {
  if (isLoggedIn) {
    wsKicked = false;
    setAuthOpen(false);
    if (!hasChosenClass && !isDead && !isDying) setClassMenuOpen(true, true);
  }
});

document.querySelectorAll('.class-card').forEach((card) => {
  card.addEventListener('click', () => {
    if (!isLoggedIn || authOpen || isDead || isDying || !profile) return;
    if (hasChosenClass && !classMenuFromLogin && isInCombat()) {
      setClassMenuOpen(false);
      spawnPopup(player.x + player.w / 2, player.y - 38, `LOCKED (${getCombatRemainingSec()}s)`, '#f87171');
      return;
    }

    const id = card.dataset.class;
    if (!CLASSES[id]) return;

    const isInitialPick = !hasChosenClass;
    const isSameReturningClass = hasChosenClass && id === activeClass.id && player.inventory.length > 0;

    if (isSameReturningClass) {
      setClassMenuOpen(false);
      return;
    }

    if (id === 'wizard') {
      if (isInitialPick) return;
      if (!wizardUnlocked) {
        if (player.level < WIZARD_UNLOCK_LEVEL || player.coins < WIZARD_UNLOCK_COINS) {
          setClassMsg(
            `Wizard requires LVL ${WIZARD_UNLOCK_LEVEL} and ${WIZARD_UNLOCK_COINS} coins to unlock.`,
            true
          );
          return;
        }
        player.coins = ceilCoins(player.coins - WIZARD_UNLOCK_COINS);
        wizardUnlocked = true;
      }
    }

    const prevClassId = activeClass.id;
    const isClassChange = id !== prevClassId;
    activeClass = CLASSES[id];
    hasChosenClass = true;
    player.cooldownTimer = 0;
    player.chargeSec = 0;
    player.swingTimer = 0;

    if (!isInitialPick && isClassChange) {
      player.level = 1;
      player.xp = 0;
      player.xpToNext = getXpToNext(1);
      player.hp = player.maxHp;
      player.blockTimer = 0;
      player.blockCooldownTimer = 0;
      input.block = false;
      input.attack = false;
      aimStickPulled = false;
      hasTouchAimed = false;
      selectedInvKey = null;
      for (let i = projectiles.length - 1; i >= 0; i -= 1) {
        if (!projectiles[i].ownerId || projectiles[i].ownerId === clientId) projectiles.splice(i, 1);
      }
      spawnPopup(
        player.x + player.w / 2,
        player.y - 38,
        id === 'wizard' ? 'WIZARD UNLOCKED!' : 'CLASS RESET · LVL 1',
        id === 'wizard' ? '#c084fc' : '#facc15'
      );
    }

    if (isClassChange || isInitialPick || player.inventory.length === 0) {
      swapStarterGearLocally(prevClassId, id);
    }

    sendWs({ type: 'change_class', classId: id, initialPick: isInitialPick });
    saveProgressToProfile();
    updateHpUI();
    updateXpUI();
    updateCoinsUI();
    syncHudClassInfo();
    renderHotbarUI();
    renderQuestTrackerUI();
    publishPlayerState(true);
    setClassMenuOpen(false);
  });
});

openInvBtn.addEventListener('click', () => setInventoryOpen(!invMenuOpen));
closeInvBtn.addEventListener('click', () => setInventoryOpen(false));
closeStoreBtn.addEventListener('click', () => setStoreOpen(false));
closeQuestBtn.addEventListener('click', () => setQuestOpen(false));
closeMenuBtn.addEventListener('click', () => {
  if (hasChosenClass) setClassMenuOpen(false);
});
openClassBtn.addEventListener('click', () => setClassMenuOpen(true, false));
openAuthBtn.addEventListener('click', () => setAuthOpen(true));

interactPromptEl.addEventListener('click', () => {
  if (isAnyMenuOpen()) return;
  if (nearShop) {
    setStoreOpen(true, nearShop.id);
  } else if (nearQuestMaster) {
    setQuestOpen(true);
  }
});

respawnBtn.addEventListener('click', () => {
  if (!isLoggedIn || !isDead) return;
  isDead = false;
  isDying = false;
  deathAnimElapsed = 0;
  pendingDeathSummary = null;
  combatUntil = 0;
  player.webHp = 0;
  deathMenuEl.classList.add('hidden');

  player.hp = player.maxHp;
  player.x = SPAWN_POS.x;
  player.y = SPAWN_POS.y;
  player.vx = 0;
  player.vy = 0;
  player.cooldownTimer = 0;
  player.chargeSec = 0;
  player.swingTimer = 0;
  player.blockTimer = 0;
  player.blockCooldownTimer = 0;
  input.block = false;
  input.attack = false;
  aimStickPulled = false;
  lastAttackerId = '';
  lastAttackerName = '';
  lastAttackerAt = 0;
  spawnProtectedUntil = Date.now() + SPAWN_PROTECTION_MS;
  wasSpawnProtected = true;

  sendWs({ type: 'respawn' });

  if (needStarterPickOnRespawn) {
    needStarterPickOnRespawn = false;
    hasChosenClass = false;
    saveProgressToProfile();
    setClassMenuOpen(true, true);
  } else {
    swapStarterGearLocally(activeClass.id, activeClass.id);
    sendWs({ type: 'change_class', classId: activeClass.id, initialPick: true });
    saveProgressToProfile();
  }

  updateHpUI();
  updateXpUI();
  updateCoinsUI();
  updateCombatBadgeUI();
  syncHudClassInfo();
  renderHotbarUI();
  renderQuestTrackerUI();
  refreshCursorState();
  publishPlayerState(true);
  updateLobbyStatus();
  spawnPopup(player.x + player.w / 2, player.y - 38, 'RESPAWNED IN TOWN', '#38bdf8');
});

function triggerBlock() {
  if (isAnyMenuOpen() || wsKicked || isDead || isDying) return;
  if (player.blockTimer > 0 || player.blockCooldownTimer > 0) return;
  player.blockTimer = BLOCK_DURATION_SEC;
  input.block = true;
  input.attack = false;
  player.chargeSec = 0;
  aimStickPulled = false;
  syncBlockButtonUI();
  publishPlayerState(true);
}

// --- Dual-Stick Touch Controls ---
function setupTouchJoystick(el, knobEl, onMove, onEnd) {
  if (!el || !knobEl) return;
  let activeId = null;
  const maxR = 34;

  const updateStick = (touch) => {
    const rect = el.getBoundingClientRect();
    const dx = touch.clientX - (rect.left + rect.width / 2);
    const dy = touch.clientY - (rect.top + rect.height / 2);
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 0 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 0 ? Math.sin(angle) * clamped : 0;
    knobEl.style.transform = `translate(calc(-50% + ${kx}px), calc(-50% + ${ky}px))`;
    onMove(kx / maxR, ky / maxR, dist, angle);
  };

  el.addEventListener(
    'touchstart',
    (e) => {
      e.preventDefault();
      if (activeId !== null) return;
      activeId = e.changedTouches[0].identifier;
      updateStick(e.changedTouches[0]);
    },
    { passive: false }
  );
  el.addEventListener(
    'touchmove',
    (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) if (t.identifier === activeId) updateStick(t);
    },
    { passive: false }
  );
  const endStick = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === activeId) {
        activeId = null;
        knobEl.style.transform = 'translate(-50%, -50%)';
        onEnd();
      }
    }
  };
  el.addEventListener('touchend', endStick);
  el.addEventListener('touchcancel', endStick);
}

setupTouchJoystick(
  document.getElementById('move-joystick'),
  document.getElementById('move-joystick-knob'),
  (nx, ny) => {
    input.left = nx < -0.25;
    input.right = nx > 0.25;
    input.up = ny < -0.25;
    input.down = ny > 0.25;
  },
  () => {
    input.left = false;
    input.right = false;
    input.up = false;
    input.down = false;
  }
);

setupTouchJoystick(
  document.getElementById('aim-joystick'),
  document.getElementById('aim-joystick-knob'),
  (_nx, _ny, dist, angle) => {
    if (dist <= 6) return;
    touchAimAngle = angle;
    player.aimAngle = angle;
    hasTouchAimed = true;
    touchAimActive = true;
    player.facing =
      Math.abs(Math.cos(angle)) >= Math.abs(Math.sin(angle))
        ? Math.cos(angle) < 0
          ? 'left'
          : 'right'
        : Math.sin(angle) < 0
          ? 'up'
          : 'down';

    if (isDead || isDying || isSpawnProtected() || isBlockingNow() || isPlayerInSafeZone()) {
      input.attack = false;
      aimStickPulled = false;
      return;
    }
    if (dist > 10) {
      aimStickPulled = true;
      const w = getActiveWeapon();
      input.attack = isMeleeWeapon(w) || isBowWeapon(w);
    }
  },
  () => {
    if (
      aimStickPulled &&
      !isAnyMenuOpen() &&
      !isDead &&
      !isDying &&
      !isSpawnProtected() &&
      !isBlockingNow() &&
      !isPlayerInSafeZone()
    ) {
      const w = getActiveWeapon();
      if (isBowWeapon(w) && player.cooldownTimer <= 0 && player.chargeSec > 0) {
        fireArrow(player.chargeSec);
      } else if (w.id === 'oak_staff' && player.cooldownTimer <= 0) {
        castArcaneBolt();
      }
    }
    aimStickPulled = false;
    touchAimActive = false;
    input.attack = false;
    player.chargeSec = 0;
    player.wasAttackHeld = false;
  }
);

if (btnBlock) {
  btnBlock.addEventListener(
    'touchstart',
    (e) => {
      e.preventDefault();
      triggerBlock();
    },
    { passive: false }
  );
  btnBlock.addEventListener('mousedown', (e) => {
    e.preventDefault();
    triggerBlock();
  });
}

// --- Popups, XP & Damage ---
function spawnPopup(x, y, text, color, id = '') {
  if (id) {
    const existing = damagePopups.find((p) => p.id === id);
    if (existing) {
      existing.text = text;
      existing.color = color;
      existing.life = existing.maxLife;
      return existing;
    }
  }
  let adjustedY = y;
  for (let pass = 0; pass < 8; pass += 1) {
    if (!damagePopups.some((p) => Math.abs(p.x - x) < 68 && Math.abs(p.y - adjustedY) < 18)) break;
    adjustedY -= 18;
  }
  const pop = { id, x, y: adjustedY, text, color, life: 1.0, maxLife: 1.0 };
  damagePopups.push(pop);
  return pop;
}

function spawnHitPopups(x, y, finalDamage, blockedPct, damageType, hitId = '') {
  const dmgColor = damageType === 'magical' ? '#c084fc' : blockedPct > 0 ? '#fb7185' : '#facc15';
  const dmgPop = spawnPopup(x, y, `-${finalDamage}`, dmgColor, hitId ? `dmg:${hitId}` : '');
  const blkId = hitId ? `blk:${hitId}` : '';
  if (blockedPct > 0) {
    spawnPopup(x, dmgPop.y - 19, `BLOCKED ${blockedPct}%`, '#60a5fa', blkId);
  } else if (blkId) {
    const staleIdx = damagePopups.findIndex((p) => p.id === blkId);
    if (staleIdx !== -1) damagePopups.splice(staleIdx, 1);
  }
}

function spawnBurst(x, y, radius, color) {
  spellBursts.push({ x, y, radius, color, life: 0.28, maxLife: 0.28 });
}

function gainXP(amount) {
  const whole = Math.floor(amount);
  if (whole <= 0) return;
  player.xp += whole;
  while (player.xp >= player.xpToNext) {
    player.xp -= player.xpToNext;
    player.level += 1;
    player.xpToNext = getXpToNext(player.level);
    spawnPopup(player.x + player.w / 2, player.y - 46, `LEVEL ${player.level}!`, '#4ade80');
  }
  saveProgressToProfile();
  updateXpUI();
  syncBlockButtonUI();
  if (classMenuOpen) syncClassModalUI();
  publishPlayerState(true);
}

function startPlayerDeath(killerId, killerName) {
  if (isDead || isDying) return;
  const prevTotalXp = getTotalXp(player.level, player.xp);
  const keptProg = xpToLevelProgress(Math.floor(prevTotalXp * 0.25));
  const prevCoins = ceilCoins(player.coins);
  const keptCoins = ceilCoins(prevCoins * 0.75);
  const droppedCoinsCount = Math.max(0, prevCoins - keptCoins);
  const isPlayerKill = Boolean(
    killerId &&
      !killerId.startsWith('mob:') &&
      killerId !== clientId &&
      Date.now() - lastAttackerAt < KILL_CREDIT_WINDOW_MS
  );
  const displayKiller = killerName || lastAttackerName || 'Wilderness Hazard';

  isDying = true;
  deathAnimElapsed = 0;
  combatUntil = 0;
  player.webHp = 0;
  closeSubMenus();
  selectedInvKey = null;

  player.hp = 0;
  player.vx = 0;
  player.vy = 0;
  player.blockTimer = 0;
  player.blockCooldownTimer = 0;
  player.chargeSec = 0;
  player.swingTimer = 0;
  input.block = false;
  input.attack = false;
  aimStickPulled = false;

  if (activeClass.id === 'wizard') {
    needStarterPickOnRespawn = true;
    activeClass = CLASSES.basic_swordsman;
  }
  wizardUnlocked = false;

  player.level = keptProg.level;
  player.xp = keptProg.xp;
  player.xpToNext = keptProg.xpToNext;
  player.coins = keptCoins;
  player.inventory = [];
  player.equipped = { weapon: null, armor: null };
  player.hotbar = Array(HOTBAR_SLOTS).fill(null);

  saveProgressToProfile();
  updateHpUI();
  updateXpUI();
  updateCoinsUI();
  updateCombatBadgeUI();
  syncHudClassInfo();
  renderHotbarUI();
  renderQuestTrackerUI();

  pendingDeathSummary = {
    killerText: isPlayerKill ? `Slain by ${displayKiller}` : `Defeated by ${displayKiller}`,
    lossText: `Kept 25% XP (LVL ${keptProg.level}) & ${keptCoins} coins · Dropped ${droppedCoinsCount} coins & all items`,
  };
  sendWs({ type: 'died', killerId: isPlayerKill ? killerId : '', victimName: profile?.username || 'Player' });
  publishPlayerState(true);
  refreshCursorState();
  updateLobbyStatus();
}

function applyDamageToPlayer(rawAmount, damageType = 'physical', attackerId = '', attackerName = '') {
  if (isDead || isDying || isPlayerInSafeZone()) return { finalDamage: 0, blockedPct: 0, died: false };
  if (isSpawnProtected()) {
    spawnPopup(player.x + player.w / 2, player.y - 34, 'SHIELDED', '#38bdf8');
    return { finalDamage: 0, blockedPct: 0, died: false };
  }
  const armor = getActiveArmor();
  let finalDamage =
    rawAmount * (1 - (damageType === 'magical' ? armor.magicalReduction || 0 : armor.physicalReduction || 0));
  let blockedPct = 0;
  if (isBlockingNow()) {
    blockedPct = getShieldReductionPct(player.level);
    finalDamage *= 1 - blockedPct / 100;
  }
  finalDamage = Math.max(0, Math.round(finalDamage * 10) / 10);
  player.hp = Math.max(0, Math.round((player.hp - finalDamage) * 10) / 10);
  player.hurtFlashTimer = 0.16;
  if (attackerId) {
    lastAttackerId = attackerId;
    lastAttackerName = attackerName || 'Opponent';
    lastAttackerAt = Date.now();
  }
  updateHpUI();
  spawnHitPopups(player.x + player.w / 2, player.y - 36, finalDamage, blockedPct, damageType);
  if (player.hp <= 0) {
    startPlayerDeath(attackerId || lastAttackerId, attackerName || lastAttackerName);
    return { finalDamage, blockedPct, died: true };
  }
  return { finalDamage, blockedPct, died: false };
}

// --- Keyboard & Mouse Controls ---
const keyMap = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
};

window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape') {
    if (invMenuOpen) setInventoryOpen(false);
    else if (storeMenuOpen) setStoreOpen(false);
    else if (questMenuOpen) setQuestOpen(false);
    else if (classMenuOpen && hasChosenClass) setClassMenuOpen(false);
    return;
  }

  // Contextual E: closes open panel, opens Shop or Quest Master when nearby, else opens Inventory
  if (e.code === 'KeyE' && isLoggedIn && !authOpen && !wsKicked && !isDead && !isDying && hasChosenClass) {
    if (storeMenuOpen) {
      setStoreOpen(false);
    } else if (questMenuOpen) {
      setQuestOpen(false);
    } else if (invMenuOpen) {
      setInventoryOpen(false);
    } else if (nearShop && !classMenuOpen) {
      setStoreOpen(true, nearShop.id);
    } else if (nearQuestMaster && !classMenuOpen) {
      setQuestOpen(true);
    } else {
      setInventoryOpen(true);
    }
    return;
  }

  if (e.code === 'KeyI' && isLoggedIn && !authOpen && !wsKicked && !isDead && !isDying && hasChosenClass) {
    setInventoryOpen(!invMenuOpen);
    return;
  }

  if (e.code === 'KeyC' && isLoggedIn && !authOpen && !wsKicked && !isDead && !isDying && hasChosenClass) {
    setClassMenuOpen(!classMenuOpen, false);
    return;
  }

  if (
    !authOpen &&
    !classMenuOpen &&
    !storeMenuOpen &&
    !questMenuOpen &&
    isLoggedIn &&
    !isDead &&
    !isDying &&
    hasChosenClass &&
    /^Digit[1-5]$/.test(e.code)
  ) {
    activateHotbarSlot(Number(e.code.slice(5)) - 1);
    return;
  }

  if (isAnyMenuOpen()) return;
  if (keyMap[e.code]) input[keyMap[e.code]] = true;
  if (e.code === 'Space') {
    e.preventDefault();
    input.attack = true;
  }
  if (e.code === 'KeyH') showHitboxes = !showHitboxes;
  if (e.code === 'KeyT' && !isPlayerInSafeZone()) {
    tagCombat();
    applyDamageToPlayer(10, 'physical', 'mob:test', 'Training Test');
  }
});

window.addEventListener('keyup', (e) => {
  if (keyMap[e.code]) input[keyMap[e.code]] = false;
  if (e.code === 'Space') input.attack = false;
});

window.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  mouseWorldX = (e.clientX - rect.left - viewTransform.offsetX) / viewTransform.scale;
  mouseWorldY = (e.clientY - rect.top - viewTransform.offsetY) / viewTransform.scale;
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('mousedown', (e) => {
  if (isAnyMenuOpen() || wsKicked) return;
  if (e.button === 0 && !isBlockingNow()) input.attack = true;
  if (e.button === 2) triggerBlock();
});
window.addEventListener('mouseup', (e) => {
  if (e.button === 0) input.attack = false;
});

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// --- Obstacles & Combat Projectiles ---
function getObstacleBoxes() {
  return [
    ...SHOPS.map((s) => ({ x: s.x, y: s.y, w: s.w, h: s.h })),
    { x: QUEST_MASTER.x, y: QUEST_MASTER.y, w: QUEST_MASTER.w, h: QUEST_MASTER.h },
    ...TREES.map((t) => getHitbox(t)),
    ...ROCKS.map((r) => getHitbox(r)),
  ];
}

function getSolidBoxes() {
  return [...getObstacleBoxes(), getHitbox(dummy)];
}

function getAttackBox() {
  const cx = player.x + player.w / 2;
  const cy = player.y + player.h / 2;
  const r = getActiveWeapon().range;
  const angle = getSwordsmanAngle({
    facing: player.facing,
    aimAngle: player.aimAngle,
    useAimAngle: touchMode && hasTouchAimed,
  });
  return {
    x: cx + Math.cos(angle) * (r * 0.52) - 24,
    y: cy + Math.sin(angle) * (r * 0.52) - 24,
    w: 48,
    h: 48,
  };
}

function getShotAngle() {
  return touchMode && hasTouchAimed ? touchAimAngle : player.aimAngle;
}

function fireArrow(chargeSec) {
  const w = getActiveWeapon();
  if (!isBowWeapon(w) || isDead || isDying || isSpawnProtected() || isBlockingNow() || isPlayerInSafeZone()) return;
  const maxC = w.maxChargeSec || 2.5;
  const clamped = Math.min(maxC, Math.max(0, chargeSec));
  const dmg = Math.round(w.damage * (1 + clamped * 0.08) * 100) / 100;

  if (player.webHp > 0) {
    damageOwnWeb(dmg);
    player.cooldownTimer = w.cooldown;
    return;
  }

  const shotAngle = getShotAngle();
  const speed = 360 + (clamped / maxC) * 260;
  const proj = {
    kind: 'arrow',
    x: player.x + player.w / 2,
    y: player.y + 20,
    vx: Math.cos(shotAngle) * speed,
    vy: Math.sin(shotAngle) * speed,
    angle: shotAngle,
    damage: dmg,
    damageType: 'physical',
    radius: 5,
    traveled: 0,
    maxDist: getBowRange(w, clamped),
  };
  projectiles.push(proj);
  publishProjectile(proj);
  player.cooldownTimer = w.cooldown;
}

function castArcaneBolt() {
  const w = getActiveWeapon();
  if (w.id !== 'oak_staff' || isDead || isDying || isSpawnProtected() || isBlockingNow() || isPlayerInSafeZone()) return;

  if (player.webHp > 0) {
    damageOwnWeb(w.damage);
    player.cooldownTimer = w.cooldown;
    return;
  }

  const shotAngle = getShotAngle();
  const speed = 310;
  const proj = {
    kind: 'arcane_bolt',
    x: player.x + player.w / 2 + Math.cos(shotAngle) * 14,
    y: player.y + 20 + Math.sin(shotAngle) * 14,
    vx: Math.cos(shotAngle) * speed,
    vy: Math.sin(shotAngle) * speed,
    angle: shotAngle,
    damage: w.damage,
    damageType: 'magical',
    radius: 7,
    splashRadius: w.splashRadius,
    traveled: 0,
    maxDist: w.range,
  };
  projectiles.push(proj);
  publishProjectile(proj);
  player.cooldownTimer = w.cooldown;
}

// --- Update & Render Loop ---
function update(dt) {
  for (let i = spellBursts.length - 1; i >= 0; i -= 1) {
    spellBursts[i].life -= dt;
    if (spellBursts[i].life <= 0) spellBursts.splice(i, 1);
  }
  for (let i = damagePopups.length - 1; i >= 0; i -= 1) {
    damagePopups[i].y -= 30 * dt;
    damagePopups[i].life -= dt;
    if (damagePopups[i].life <= 0) damagePopups.splice(i, 1);
  }
  if (player.hurtFlashTimer > 0) player.hurtFlashTimer = Math.max(0, player.hurtFlashTimer - dt);
  updateCombatBadgeUI();

  const zInfo = getZoneInfo(player.x + player.w / 2, player.y + player.h / 2);
  zoneLabelEl.textContent = zInfo.label;
  zoneLabelEl.classList.toggle('danger', zInfo.danger);

  if (isDying) {
    deathAnimElapsed += dt;
    if (deathAnimElapsed >= DEATH_ANIM_SEC) {
      isDying = false;
      isDead = true;
      deathKillerEl.textContent = pendingDeathSummary?.killerText || 'Defeated in the wilderness.';
      deathLossEl.textContent =
        pendingDeathSummary?.lossText || 'Kept 25% XP & 75% coins · Dropped all items';
      deathMenuEl.classList.remove('hidden');
      refreshCursorState();
      updateLobbyStatus();
    }
  }

  const posA = Math.min(1, dt * 16);
  const aimA = Math.min(1, dt * 20);
  for (const rp of remotePlayers.values()) {
    if (rp.dead) {
      rp.deathAnim = Math.min(REMOTE_DEATH_ANIM_SEC, (rp.deathAnim || 0) + dt);
      continue;
    }
    const tx = (rp.x ?? 0) + (rp.vx || 0) * Math.min(dt, 0.05);
    const ty = (rp.y ?? 0) + (rp.vy || 0) * Math.min(dt, 0.05);
    rp.renderX = (rp.renderX ?? tx) + (tx - (rp.renderX ?? tx)) * posA;
    rp.renderY = (rp.renderY ?? ty) + (ty - (rp.renderY ?? ty)) * posA;
    rp.renderAim =
      (rp.renderAim ?? rp.aimAngle ?? 0) + ((rp.aimAngle ?? 0) - (rp.renderAim ?? rp.aimAngle ?? 0)) * aimA;
    rp.renderWalk = Math.hypot(rp.vx || 0, rp.vy || 0) > 8 ? (rp.renderWalk ?? 0) + 12 * dt : 0;
    if (rp.swingTimer > 0) rp.swingTimer = Math.max(0, rp.swingTimer - dt);
  }

  const mobA = Math.min(1, dt * 12);
  for (const m of mobs.values()) {
    if (!m.alive) {
      m.deathFade = Math.max(0, (m.deathFade || 0) - dt);
      continue;
    }
    const tx = (m.x ?? 0) + (m.vx || 0) * Math.min(dt, 0.05);
    const ty = (m.y ?? 0) + (m.vy || 0) * Math.min(dt, 0.05);
    m.renderX = (m.renderX ?? tx) + (tx - (m.renderX ?? tx)) * mobA;
    m.renderY = (m.renderY ?? ty) + (ty - (m.renderY ?? ty)) * mobA;
    m.hopPhase = (m.hopPhase || 0) + (Math.hypot(m.vx || 0, m.vy || 0) > 4 ? 7.5 : 3.2) * dt;
    if (m.hurtTimer > 0) m.hurtTimer = Math.max(0, m.hurtTimer - dt);
  }

  // Contextual proximity check for Shops and Quest Master
  nearShop = null;
  nearQuestMaster = false;
  if (isLoggedIn && !isDead && !isDying) {
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;
    for (const shop of SHOPS) {
      if (Math.hypot(px - shop.doorX, py - shop.doorY) <= shop.interactRadius) {
        nearShop = shop;
        break;
      }
    }
    if (!nearShop && Math.hypot(px - QUEST_MASTER.standX, py - QUEST_MASTER.standY) <= QUEST_MASTER.interactRadius) {
      nearQuestMaster = true;
    }
  }

  if (nearShop && !isAnyMenuOpen()) {
    interactPromptEl.classList.remove('hidden', 'quest-prompt');
    interactPromptEl.innerHTML = touchMode
      ? `Tap to open <strong>${nearShop.name}</strong>`
      : `Press <strong>E</strong> to open ${nearShop.name}`;
  } else if (nearQuestMaster && !isAnyMenuOpen()) {
    interactPromptEl.classList.remove('hidden');
    interactPromptEl.classList.add('quest-prompt');
    const actionLabel = isActiveQuestReady() ? 'claim reward from' : 'talk to';
    interactPromptEl.innerHTML = touchMode
      ? `Tap to ${actionLabel} <strong>Quest Master</strong>`
      : `Press <strong>E</strong> to ${actionLabel} Quest Master`;
  } else {
    interactPromptEl.classList.add('hidden');
    interactPromptEl.classList.remove('quest-prompt');
  }

  if (isAnyMenuOpen() || wsKicked) return;

  if (player.cooldownTimer > 0) player.cooldownTimer = Math.max(0, player.cooldownTimer - dt);
  if (dummy.hurtTimer > 0) dummy.hurtTimer = Math.max(0, dummy.hurtTimer - dt);

  if (player.blockTimer > 0) {
    player.blockTimer -= dt;
    if (player.blockTimer <= 0) {
      player.blockTimer = 0;
      input.block = false;
      player.blockCooldownTimer = BLOCK_COOLDOWN_SEC;
      publishPlayerState(true);
    }
  } else if (player.blockCooldownTimer > 0) {
    player.blockCooldownTimer = Math.max(0, player.blockCooldownTimer - dt);
  }
  syncBlockButtonUI();

  const shieldedNow = isSpawnProtected();
  const inSafeZone = isPlayerInSafeZone();
  if (wasSpawnProtected && !shieldedNow) {
    wasSpawnProtected = false;
    publishPlayerState(true);
    updateLobbyStatus();
  }

  player.aimAngle =
    touchMode && (touchAimActive || hasTouchAimed)
      ? touchAimAngle
      : Math.atan2(mouseWorldY - (player.y + 20), mouseWorldX - (player.x + player.w / 2));

  const w = getActiveWeapon();
  if (inSafeZone) {
    cdLabelEl.textContent = 'Safe Town (No PvP)';
    cdLabelEl.style.color = '#4ade80';
  } else if (player.webHp > 0) {
    cdLabelEl.textContent = `Webbed! (${player.webHp} dmg left)`;
    cdLabelEl.style.color = '#facc15';
  } else if (shieldedNow) {
    cdLabelEl.textContent = `Spawn Shield: ${((spawnProtectedUntil - Date.now()) / 1000).toFixed(1)}s`;
    cdLabelEl.style.color = '#38bdf8';
  } else if (isBlockingNow()) {
    cdLabelEl.textContent = 'Attack Locked (Shield)';
    cdLabelEl.style.color = '#60a5fa';
  } else if (player.cooldownTimer > 0) {
    cdLabelEl.textContent = `Cooldown: ${player.cooldownTimer.toFixed(1)}s`;
    cdLabelEl.style.color = '#fb7185';
  } else if (isBowWeapon(w) && player.chargeSec > 0) {
    const maxC = w.maxChargeSec || 2.5;
    const bonusPct = Math.round(player.chargeSec * 8);
    cdLabelEl.textContent =
      player.chargeSec >= maxC ? 'MAX CHARGE (+20%)' : `Charging: ${player.chargeSec.toFixed(1)}s (+${bonusPct}%)`;
    cdLabelEl.style.color =
      player.chargeSec >= maxC ? '#f87171' : player.chargeSec / maxC >= 0.42 ? '#facc15' : '#4ade80';
  } else {
    cdLabelEl.textContent = 'Ready';
    cdLabelEl.style.color = '#4ade80';
  }

  const canAttack = !inSafeZone && !shieldedNow && !isBlockingNow() && !isDead && !isDying;

  if (canAttack) {
    if (isMeleeWeapon(w)) {
      if (input.attack && player.swingTimer <= 0 && player.cooldownTimer <= 0) {
        player.swingTimer = 0.2;
        player.cooldownTimer = w.cooldown;
        player.hitAppliedThisSwing = false;
        publishPlayerState(true);
      }
      if (player.swingTimer > 0) {
        if (!player.hitAppliedThisSwing) {
          if (player.webHp > 0) {
            damageOwnWeb(w.damage);
            player.hitAppliedThisSwing = true;
          } else {
            const atkBox = getAttackBox();
            let didHit = false;
            if (rectsOverlap(atkBox, getHurtbox(dummy))) {
              didHit = true;
              dummy.hurtTimer = 0.14;
              spawnPopup(dummy.x + dummy.w / 2, dummy.y - 6, `-${w.damage}`, '#facc15');
            }
            for (const [rpId, rp] of remotePlayers.entries()) {
              if (rp.spawnProtected || rp.dead) continue;
              const rpBox = { x: (rp.renderX ?? rp.x) + 4, y: (rp.renderY ?? rp.y) + 2, w: 24, h: 36 };
              if (rectsOverlap(atkBox, rpBox)) {
                didHit = true;
                publishHitToPlayer(rpId, rp, w.damage, w.damageType, 'melee');
              }
            }
            for (const m of mobs.values()) {
              if (!m.alive) continue;
              const r = (MOB_VISUALS[m.typeKey] || MOB_VISUALS.slime_E).radius;
              const mBox = { x: (m.renderX ?? m.x) - r, y: (m.renderY ?? m.y) - r, w: r * 2, h: r * 2 };
              if (rectsOverlap(atkBox, mBox)) {
                didHit = true;
                publishMobHit(m, w.damage, w.damageType, 'melee');
              }
            }
            if (didHit) player.hitAppliedThisSwing = true;
          }
        }
        player.swingTimer = Math.max(0, player.swingTimer - dt);
      }
    } else if (isBowWeapon(w)) {
      const maxC = w.maxChargeSec || 2.5;
      if (input.attack && player.cooldownTimer <= 0) {
        player.chargeSec = Math.min(maxC, player.chargeSec + dt);
      } else if (
        !touchMode &&
        player.wasAttackHeld &&
        !input.attack &&
        player.chargeSec > 0 &&
        player.cooldownTimer <= 0
      ) {
        fireArrow(player.chargeSec);
        player.chargeSec = 0;
      } else if (!input.attack) {
        player.chargeSec = 0;
      }
    } else if (w.id === 'oak_staff' && !touchMode && input.attack && player.cooldownTimer <= 0) {
      castArcaneBolt();
    }
  } else {
    player.chargeSec = 0;
    if (player.swingTimer > 0 && (isBlockingNow() || inSafeZone)) player.swingTimer = 0;
  }
  player.wasAttackHeld = input.attack;

  const dummyHurt = getHurtbox(dummy);
  const obstacles = getObstacleBoxes();

  for (let i = projectiles.length - 1; i >= 0; i -= 1) {
    const pr = projectiles[i];
    const prevX = pr.x;
    const prevY = pr.y;
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.traveled += Math.hypot(pr.vx * dt, pr.vy * dt);
    const own = !pr.ownerId || pr.ownerId === clientId;

    if (isPointInSafeZone(pr.x, pr.y, 0)) {
      if (pr.kind === 'arcane_bolt') spawnBurst(pr.x, pr.y, pr.splashRadius * 0.6, '#a855f7');
      projectiles.splice(i, 1);
      continue;
    }

    if (own && !shieldedNow && segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect(dummyHurt, pr.radius))) {
      dummy.hurtTimer = 0.14;
      spawnPopup(
        dummy.x + dummy.w / 2,
        dummy.y - 6,
        `-${pr.damage}`,
        pr.damageType === 'magical' ? '#c084fc' : '#facc15'
      );
      if (pr.kind === 'arcane_bolt') spawnBurst(pr.x, pr.y, pr.splashRadius, '#c084fc');
      projectiles.splice(i, 1);
      continue;
    }

    if (own && !shieldedNow) {
      let hit = false;
      for (const [rpId, rp] of remotePlayers.entries()) {
        if (rp.spawnProtected || rp.dead) continue;
        const rpBox = { x: (rp.renderX ?? rp.x) + 4, y: (rp.renderY ?? rp.y) + 2, w: 24, h: 36 };
        if (segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect(rpBox, pr.radius))) {
          publishHitToPlayer(rpId, rp, pr.damage, pr.damageType, 'projectile');
          if (pr.kind === 'arcane_bolt') spawnBurst(pr.x, pr.y, pr.splashRadius, '#c084fc');
          hit = true;
          break;
        }
      }
      if (hit) {
        projectiles.splice(i, 1);
        continue;
      }

      for (const m of mobs.values()) {
        if (!m.alive) continue;
        const r = (MOB_VISUALS[m.typeKey] || MOB_VISUALS.slime_E).radius;
        const mBox = { x: (m.renderX ?? m.x) - r, y: (m.renderY ?? m.y) - r, w: r * 2, h: r * 2 };
        if (segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect(mBox, pr.radius))) {
          publishMobHit(m, pr.damage, pr.damageType, 'projectile');
          if (pr.kind === 'arcane_bolt') spawnBurst(pr.x, pr.y, pr.splashRadius, '#c084fc');
          hit = true;
          break;
        }
      }
      if (hit) {
        projectiles.splice(i, 1);
        continue;
      }
    }

    const hitObs = obstacles.some((o) =>
      segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect(o, pr.radius * 0.5))
    );
    const outBounds =
      pr.traveled >= pr.maxDist ||
      pr.x < WORLD_BORDER.x ||
      pr.x > WORLD_BORDER.x + WORLD_BORDER.w ||
      pr.y < WORLD_BORDER.y ||
      pr.y > WORLD_BORDER.y + WORLD_BORDER.h;

    if (hitObs || outBounds) {
      if (pr.kind === 'arcane_bolt') spawnBurst(pr.x, pr.y, pr.splashRadius * 0.7, '#a855f7');
      projectiles.splice(i, 1);
    }
  }

  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const solids = getSolidBoxes();
  const moveSpeed = isBlockingNow() ? activeClass.speed * 0.55 : activeClass.speed;
  player.vx = 0;
  player.vy = 0;

  if (player.webHp <= 0 && (dx !== 0 || dy !== 0)) {
    if (!(touchMode && touchAimActive)) {
      player.facing =
        Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    }
    const len = Math.hypot(dx, dy);
    const dirX = dx / len;
    const dirY = dy / len;
    const combatLocked = isInCombat();

    const canOccupy = (nx, ny) => {
      const box = getHitbox({ ...player, x: nx, y: ny });
      if (
        box.x < WORLD_BORDER.x + 2 ||
        box.x + box.w > WORLD_BORDER.x + WORLD_BORDER.w - 2 ||
        box.y < WORLD_BORDER.y + 2 ||
        box.y + box.h > WORLD_BORDER.y + WORLD_BORDER.h - 2
      ) {
        return false;
      }
      if (combatLocked && isPointInSafeZone(nx + player.w / 2, ny + player.h / 2, 4)) {
        if (Date.now() - lastSafeBlockWarnAt > 1200) {
          lastSafeBlockWarnAt = Date.now();
          spawnPopup(player.x + player.w / 2, player.y - 38, 'COMBAT: NO SAFE ZONE', '#f87171');
        }
        return false;
      }
      return !solids.some((s) => rectsOverlap(box, s));
    };

    const nextX = player.x + dirX * moveSpeed * dt;
    if (canOccupy(nextX, player.y)) {
      player.x = nextX;
      player.vx = dirX * moveSpeed;
    }

    const nextY = player.y + dirY * moveSpeed * dt;
    if (canOccupy(player.x, nextY)) {
      player.y = nextY;
      player.vy = dirY * moveSpeed;
    }
    player.walkPhase += 12 * dt;
  } else {
    player.walkPhase = 0;
  }

  mpSendTimer += dt;
  mpHeartbeatTimer += dt;
  if (mpHeartbeatTimer >= HEARTBEAT_INTERVAL_SEC) {
    mpHeartbeatTimer = 0;
    mpSendTimer = 0;
    publishPlayerState(true);
  } else if (mpSendTimer >= 0.05) {
    mpSendTimer = 0;
    publishPlayerState(false);
  }
}

function render(nowMs) {
  const eqW = getEquippedItem('weapon');
  const eqA = getEquippedItem('armor');
  const activeWeapon = getActiveWeapon();

  const renderState = {
    isLoggedIn,
    player,
    dummy,
    mobs,
    remotePlayers,
    droppedCoins,
    droppedItems,
    projectiles,
    spellBursts,
    damagePopups,
    nearShop,
    nearQuestMaster,
    hasActiveQuest: Boolean(activeQuest),
    questReady: isActiveQuestReady(),
    activeClass,
    activeWeapon,
    equippedWeaponId: eqW ? eqW.itemId : null,
    equippedArmorId: eqA ? eqA.itemId : null,
    isBlockingNow: isBlockingNow(),
    isSpawnProtected: isSpawnProtected(),
    inSafeZone: isPlayerInSafeZone(),
    inCombat: isInCombat(),
    isDying,
    isDead,
    deathAnimElapsed,
    username: profile?.username || '',
    touchMode,
    hasTouchAimed,
    aimStickPulled,
    shotAngle: getShotAngle(),
    anyMenuOpen: isAnyMenuOpen(),
    mouseWorldX,
    mouseWorldY,
    showHitboxes,
    solids: getSolidBoxes(),
    attackBox: player.swingTimer > 0 && isMeleeWeapon(activeWeapon) ? getAttackBox() : null,
  };

  viewTransform = renderWorld(ctx, canvas, renderState, nowMs);
  renderMinimap(minimapCtx, minimapCanvas, renderState);
}

// --- Startup Initialization ---
if (profile) {
  profile = ensureInventoryShape(profile);
  wizardUnlocked = Boolean(profile.wizardUnlocked);
  activeClass = CLASSES[profile.classId] || CLASSES.basic_swordsman;
  player.level = Math.max(1, Math.floor(Number(profile.level) || 1));
  player.xp = Math.max(0, Math.floor(Number(profile.xp) || 0));
  player.xpToNext = getXpToNext(player.level);
  player.coins = ceilCoins(profile.coins);
  player.inventory = profile.inventory;
  player.equipped = profile.equipped;
  player.hotbar = profile.hotbar;
  activeQuest = profile.activeQuest;
  completedQuests = profile.completedQuests;
}

updateHpUI();
updateXpUI();
updateCoinsUI();
updateCombatBadgeUI();
syncHudClassInfo();
syncAuthStageUI();
renderHotbarUI();
renderQuestTrackerUI();

if (isLoggedIn) {
  setAuthOpen(false);
  setClassMenuOpen(true, true);
  spawnProtectedUntil = Date.now() + SPAWN_PROTECTION_MS;
  wasSpawnProtected = true;
  connectArenaSocket();
} else {
  setClassMenuOpen(false);
  setAuthOpen(true);
  updateLobbyStatus();
}

initGoogleSignIn(0);

let lastTime = performance.now();
function loop(nowMs) {
  const dt = Math.min(0.05, (nowMs - lastTime) / 1000);
  lastTime = nowMs;
  update(dt);
  render(nowMs);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
    vy: Math.sin(shotAngle) * speed,
    angle: shotAngle,
    damage: dmg,
    damageType: 'physical',
    radius: 5,
    traveled: 0,
    maxDist: getBowRange(w, clamped),
  };
  projectiles.push(proj);
  publishProjectile(proj);
  player.cooldownTimer = w.cooldown;
}

function castArcaneBolt() {
  const w = getActiveWeapon();
  if (w.id !== 'oak_staff' || isDead || isDying || isSpawnProtected() || isBlockingNow() || isPlayerInSafeZone()) return;

  if (player.webHp > 0) {
    damageOwnWeb(w.damage);
    player.cooldownTimer = w.cooldown;
    return;
  }

  const shotAngle = getShotAngle();
  const speed = 310;
  const proj = {
    kind: 'arcane_bolt',
    x: player.x + player.w / 2 + Math.cos(shotAngle) * 14,
    y: player.y + 20 + Math.sin(shotAngle) * 14,
    vx: Math.cos(shotAngle) * speed,
    vy: Math.sin(shotAngle) * speed,
    angle: shotAngle,
    damage: w.damage,
    damageType: 'magical',
    radius: 7,
    splashRadius: w.splashRadius,
    traveled: 0,
    maxDist: w.range,
  };
  projectiles.push(proj);
  publishProjectile(proj);
  player.cooldownTimer = w.cooldown;
}

// --- Update & Render Loop ---
function update(dt) {
  for (let i = spellBursts.length - 1; i >= 0; i -= 1) {
    spellBursts[i].life -= dt;
    if (spellBursts[i].life <= 0) spellBursts.splice(i, 1);
  }
  for (let i = damagePopups.length - 1; i >= 0; i -= 1) {
    damagePopups[i].y -= 30 * dt;
    damagePopups[i].life -= dt;
    if (damagePopups[i].life <= 0) damagePopups.splice(i, 1);
  }
  if (player.hurtFlashTimer > 0) player.hurtFlashTimer = Math.max(0, player.hurtFlashTimer - dt);
  updateCombatBadgeUI();

  // Refresh IST countdown pill once per second while Quest Master modal is open
  questCountdownTimer += dt;
  if (questCountdownTimer >= 1) {
    questCountdownTimer = 0;
    syncLocalQuestDay();
    if (questMenuOpen && !activeQuest) {
      questStatusPillEl.textContent = `Reset ${formatCountdown(getMsUntilNextISTMidnight())}`;
    }
  }

  const zInfo = getZoneInfo(player.x + player.w / 2, player.y + player.h / 2);
  zoneLabelEl.textContent = zInfo.label;
  zoneLabelEl.classList.toggle('danger', zInfo.danger);

  if (isDying) {
    deathAnimElapsed += dt;
    if (deathAnimElapsed >= DEATH_ANIM_SEC) {
      isDying = false;
      isDead = true;
      deathKillerEl.textContent = pendingDeathSummary?.killerText || 'Defeated in the wilderness.';
      deathLossEl.textContent =
        pendingDeathSummary?.lossText || 'Kept 25% XP, 75% coins & gear · Dropped potions';
      deathMenuEl.classList.remove('hidden');
      refreshCursorState();
      updateLobbyStatus();
    }
  }

  const posA = Math.min(1, dt * 16);
  const aimA = Math.min(1, dt * 20);
  for (const rp of remotePlayers.values()) {
    if (rp.dead) {
      rp.deathAnim = Math.min(REMOTE_DEATH_ANIM_SEC, (rp.deathAnim || 0) + dt);
      continue;
    }
    const tx = (rp.x ?? 0) + (rp.vx || 0) * Math.min(dt, 0.05);
    const ty = (rp.y ?? 0) + (rp.vy || 0) * Math.min(dt, 0.05);
    rp.renderX = (rp.renderX ?? tx) + (tx - (rp.renderX ?? tx)) * posA;
    rp.renderY = (rp.renderY ?? ty) + (ty - (rp.renderY ?? ty)) * posA;
    rp.renderAim =
      (rp.renderAim ?? rp.aimAngle ?? 0) + ((rp.aimAngle ?? 0) - (rp.renderAim ?? rp.aimAngle ?? 0)) * aimA;
    rp.renderWalk = Math.hypot(rp.vx || 0, rp.vy || 0) > 8 ? (rp.renderWalk ?? 0) + 12 * dt : 0;
    if (rp.swingTimer > 0) rp.swingTimer = Math.max(0, rp.swingTimer - dt);
  }

  const mobA = Math.min(1, dt * 12);
  for (const m of mobs.values()) {
    if (!m.alive) {
      m.deathFade = Math.max(0, (m.deathFade || 0) - dt);
      continue;
    }
    const tx = (m.x ?? 0) + (m.vx || 0) * Math.min(dt, 0.05);
    const ty = (m.y ?? 0) + (m.vy || 0) * Math.min(dt, 0.05);
    m.renderX = (m.renderX ?? tx) + (tx - (m.renderX ?? tx)) * mobA;
    m.renderY = (m.renderY ?? ty) + (ty - (m.renderY ?? ty)) * mobA;
    m.hopPhase = (m.hopPhase || 0) + (Math.hypot(m.vx || 0, m.vy || 0) > 4 ? 7.5 : 3.2) * dt;
    if (m.hurtTimer > 0) m.hurtTimer = Math.max(0, m.hurtTimer - dt);
  }

  // Contextual proximity check for Shops and Quest Master
  nearShop = null;
  nearQuestMaster = false;
  if (isLoggedIn && !isDead && !isDying) {
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;
    for (const shop of SHOPS) {
      if (Math.hypot(px - shop.doorX, py - shop.doorY) <= shop.interactRadius) {
        nearShop = shop;
        break;
      }
    }
    if (!nearShop && Math.hypot(px - QUEST_MASTER.standX, py - QUEST_MASTER.standY) <= QUEST_MASTER.interactRadius) {
      nearQuestMaster = true;
    }
  }

  if (nearShop && !isAnyMenuOpen()) {
    interactPromptEl.classList.remove('hidden', 'quest-prompt');
    interactPromptEl.innerHTML = touchMode
      ? `Tap to open <strong>${nearShop.name}</strong>`
      : `Press <strong>E</strong> to open ${nearShop.name}`;
  } else if (nearQuestMaster && !isAnyMenuOpen()) {
    interactPromptEl.classList.remove('hidden');
    interactPromptEl.classList.add('quest-prompt');
    const actionLabel = isActiveQuestReady() ? 'claim reward from' : 'talk to';
    interactPromptEl.innerHTML = touchMode
      ? `Tap to ${actionLabel} <strong>Quest Master</strong>`
      : `Press <strong>E</strong> to ${actionLabel} Quest Master`;
  } else {
    interactPromptEl.classList.add('hidden');
    interactPromptEl.classList.remove('quest-prompt');
  }

  if (isAnyMenuOpen() || wsKicked) return;

  if (player.cooldownTimer > 0) player.cooldownTimer = Math.max(0, player.cooldownTimer - dt);
  if (dummy.hurtTimer > 0) dummy.hurtTimer = Math.max(0, dummy.hurtTimer - dt);

  if (player.blockTimer > 0) {
    player.blockTimer -= dt;
    if (player.blockTimer <= 0) {
      player.blockTimer = 0;
      input.block = false;
      player.blockCooldownTimer = BLOCK_COOLDOWN_SEC;
      publishPlayerState(true);
    }
  } else if (player.blockCooldownTimer > 0) {
    player.blockCooldownTimer = Math.max(0, player.blockCooldownTimer - dt);
  }
  syncBlockButtonUI();

  const shieldedNow = isSpawnProtected();
  const inSafeZone = isPlayerInSafeZone();
  if (wasSpawnProtected && !shieldedNow) {
    wasSpawnProtected = false;
    publishPlayerState(true);
    updateLobbyStatus();
  }

  player.aimAngle =
    touchMode && (touchAimActive || hasTouchAimed)
      ? touchAimAngle
      : Math.atan2(mouseWorldY - (player.y + 20), mouseWorldX - (player.x + player.w / 2));

  const w = getActiveWeapon();
  if (inSafeZone) {
    cdLabelEl.textContent = 'Safe Town (No PvP)';
    cdLabelEl.style.color = '#4ade80';
  } else if (player.webHp > 0) {
    cdLabelEl.textContent = `Webbed! (${player.webHp} dmg left)`;
    cdLabelEl.style.color = '#facc15';
  } else if (shieldedNow) {
    cdLabelEl.textContent = `Spawn Shield: ${((spawnProtectedUntil - Date.now()) / 1000).toFixed(1)}s`;
    cdLabelEl.style.color = '#38bdf8';
  } else if (isBlockingNow()) {
    cdLabelEl.textContent = 'Attack Locked (Shield)';
    cdLabelEl.style.color = '#60a5fa';
  } else if (player.cooldownTimer > 0) {
    cdLabelEl.textContent = `Cooldown: ${player.cooldownTimer.toFixed(1)}s`;
    cdLabelEl.style.color = '#fb7185';
  } else if (isBowWeapon(w) && player.chargeSec > 0) {
    const maxC = w.maxChargeSec || 2.5;
    const bonusPct = Math.round(player.chargeSec * 8);
    cdLabelEl.textContent =
      player.chargeSec >= maxC ? 'MAX CHARGE (+20%)' : `Charging: ${player.chargeSec.toFixed(1)}s (+${bonusPct}%)`;
    cdLabelEl.style.color =
      player.chargeSec >= maxC ? '#f87171' : player.chargeSec / maxC >= 0.42 ? '#facc15' : '#4ade80';
  } else {
    cdLabelEl.textContent = 'Ready';
    cdLabelEl.style.color = '#4ade80';
  }

  const canAttack = !inSafeZone && !shieldedNow && !isBlockingNow() && !isDead && !isDying;

  if (canAttack) {
    if (isMeleeWeapon(w)) {
      if (input.attack && player.swingTimer <= 0 && player.cooldownTimer <= 0) {
        player.swingTimer = 0.2;
        player.cooldownTimer = w.cooldown;
        player.hitAppliedThisSwing = false;
        publishPlayerState(true);
      }
      if (player.swingTimer > 0) {
        if (!player.hitAppliedThisSwing) {
          if (player.webHp > 0) {
            damageOwnWeb(w.damage);
            player.hitAppliedThisSwing = true;
          } else {
            const atkBox = getAttackBox();
            let didHit = false;
            if (rectsOverlap(atkBox, getHurtbox(dummy))) {
              didHit = true;
              dummy.hurtTimer = 0.14;
              spawnPopup(dummy.x + dummy.w / 2, dummy.y - 6, `-${w.damage}`, '#facc15');
            }
            for (const [rpId, rp] of remotePlayers.entries()) {
              if (rp.spawnProtected || rp.dead) continue;
              const rpBox = { x: (rp.renderX ?? rp.x) + 4, y: (rp.renderY ?? rp.y) + 2, w: 24, h: 36 };
              if (rectsOverlap(atkBox, rpBox)) {
                didHit = true;
                publishHitToPlayer(rpId, rp, w.damage, w.damageType, 'melee');
              }
            }
            for (const m of mobs.values()) {
              if (!m.alive) continue;
              const r = (MOB_VISUALS[m.typeKey] || MOB_VISUALS.slime_E).radius;
              const mBox = { x: (m.renderX ?? m.x) - r, y: (m.renderY ?? m.y) - r, w: r * 2, h: r * 2 };
              if (rectsOverlap(atkBox, mBox)) {
                didHit = true;
                publishMobHit(m, w.damage, w.damageType, 'melee');
              }
            }
            if (didHit) player.hitAppliedThisSwing = true;
          }
        }
        player.swingTimer = Math.max(0, player.swingTimer - dt);
      }
    } else if (isBowWeapon(w)) {
      const maxC = w.maxChargeSec || 2.5;
      if (input.attack && player.cooldownTimer <= 0) {
        player.chargeSec = Math.min(maxC, player.chargeSec + dt);
      } else if (
        !touchMode &&
        player.wasAttackHeld &&
        !input.attack &&
        player.chargeSec > 0 &&
        player.cooldownTimer <= 0
      ) {
        fireArrow(player.chargeSec);
        player.chargeSec = 0;
      } else if (!input.attack) {
        player.chargeSec = 0;
      }
    } else if (w.id === 'oak_staff' && !touchMode && input.attack && player.cooldownTimer <= 0) {
      castArcaneBolt();
    }
  } else {
    player.chargeSec = 0;
    if (player.swingTimer > 0 && (isBlockingNow() || inSafeZone)) player.swingTimer = 0;
  }
  player.wasAttackHeld = input.attack;

  const dummyHurt = getHurtbox(dummy);
  const obstacles = getObstacleBoxes();

  for (let i = projectiles.length - 1; i >= 0; i -= 1) {
    const pr = projectiles[i];
    const prevX = pr.x;
    const prevY = pr.y;
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.traveled += Math.hypot(pr.vx * dt, pr.vy * dt);
    const own = !pr.ownerId || pr.ownerId === clientId;

    if (isPointInSafeZone(pr.x, pr.y, 0)) {
      if (pr.kind === 'arcane_bolt') spawnBurst(pr.x, pr.y, pr.splashRadius * 0.6, '#a855f7');
      projectiles.splice(i, 1);
      continue;
    }

    if (own && !shieldedNow && segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect(dummyHurt, pr.radius))) {
      dummy.hurtTimer = 0.14;
      spawnPopup(
        dummy.x + dummy.w / 2,
        dummy.y - 6,
        `-${pr.damage}`,
        pr.damageType === 'magical' ? '#c084fc' : '#facc15'
      );
      if (pr.kind === 'arcane_bolt') spawnBurst(pr.x, pr.y, pr.splashRadius, '#c084fc');
      projectiles.splice(i, 1);
      continue;
    }

    if (own && !shieldedNow) {
      let hit = false;
      for (const [rpId, rp] of remotePlayers.entries()) {
        if (rp.spawnProtected || rp.dead) continue;
        const rpBox = { x: (rp.renderX ?? rp.x) + 4, y: (rp.renderY ?? rp.y) + 2, w: 24, h: 36 };
        if (segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect(rpBox, pr.radius))) {
          publishHitToPlayer(rpId, rp, pr.damage, pr.damageType, 'projectile');
          if (pr.kind === 'arcane_bolt') spawnBurst(pr.x, pr.y, pr.splashRadius, '#c084fc');
          hit = true;
          break;
        }
      }
      if (hit) {
        projectiles.splice(i, 1);
        continue;
      }

      for (const m of mobs.values()) {
        if (!m.alive) continue;
        const r = (MOB_VISUALS[m.typeKey] || MOB_VISUALS.slime_E).radius;
        const mBox = { x: (m.renderX ?? m.x) - r, y: (m.renderY ?? m.y) - r, w: r * 2, h: r * 2 };
        if (segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect(mBox, pr.radius))) {
          publishMobHit(m, pr.damage, pr.damageType, 'projectile');
          if (pr.kind === 'arcane_bolt') spawnBurst(pr.x, pr.y, pr.splashRadius, '#c084fc');
          hit = true;
          break;
        }
      }
      if (hit) {
        projectiles.splice(i, 1);
        continue;
      }
    }

    const hitObs = obstacles.some((o) =>
      segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect(o, pr.radius * 0.5))
    );
    const outBounds =
      pr.traveled >= pr.maxDist ||
      pr.x < WORLD_BORDER.x ||
      pr.x > WORLD_BORDER.x + WORLD_BORDER.w ||
      pr.y < WORLD_BORDER.y ||
      pr.y > WORLD_BORDER.y + WORLD_BORDER.h;

    if (hitObs || outBounds) {
      if (pr.kind === 'arcane_bolt') spawnBurst(pr.x, pr.y, pr.splashRadius * 0.7, '#a855f7');
      projectiles.splice(i, 1);
    }
  }

  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const solids = getSolidBoxes();
  const moveSpeed = isBlockingNow() ? activeClass.speed * 0.55 : activeClass.speed;
  player.vx = 0;
  player.vy = 0;

  if (player.webHp <= 0 && (dx !== 0 || dy !== 0)) {
    if (!(touchMode && touchAimActive)) {
      player.facing =
        Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    }
    const len = Math.hypot(dx, dy);
    const dirX = dx / len;
    const dirY = dy / len;
    const combatLocked = isInCombat();

    const canOccupy = (nx, ny) => {
      const box = getHitbox({ ...player, x: nx, y: ny });
      if (
        box.x < WORLD_BORDER.x + 2 ||
        box.x + box.w > WORLD_BORDER.x + WORLD_BORDER.w - 2 ||
        box.y < WORLD_BORDER.y + 2 ||
        box.y + box.h > WORLD_BORDER.y + WORLD_BORDER.h - 2
      ) {
        return false;
      }
      if (combatLocked && isPointInSafeZone(nx + player.w / 2, ny + player.h / 2, 4)) {
        if (Date.now() - lastSafeBlockWarnAt > 1200) {
          lastSafeBlockWarnAt = Date.now();
          spawnPopup(player.x + player.w / 2, player.y - 38, 'COMBAT: NO SAFE ZONE', '#f87171');
        }
        return false;
      }
      return !solids.some((s) => rectsOverlap(box, s));
    };

    const nextX = player.x + dirX * moveSpeed * dt;
    if (canOccupy(nextX, player.y)) {
      player.x = nextX;
      player.vx = dirX * moveSpeed;
    }

    const nextY = player.y + dirY * moveSpeed * dt;
    if (canOccupy(player.x, nextY)) {
      player.y = nextY;
      player.vy = dirY * moveSpeed;
    }
    player.walkPhase += 12 * dt;
  } else {
    player.walkPhase = 0;
  }

  mpSendTimer += dt;
  mpHeartbeatTimer += dt;
  if (mpHeartbeatTimer >= HEARTBEAT_INTERVAL_SEC) {
    mpHeartbeatTimer = 0;
    mpSendTimer = 0;
    publishPlayerState(true);
  } else if (mpSendTimer >= 0.05) {
    mpSendTimer = 0;
    publishPlayerState(false);
  }
}

function render(nowMs) {
  const eqW = getEquippedItem('weapon');
  const eqA = getEquippedItem('armor');
  const activeWeapon = getActiveWeapon();

  const renderState = {
    isLoggedIn,
    player,
    dummy,
    mobs,
    remotePlayers,
    droppedCoins,
    droppedItems,
    projectiles,
    spellBursts,
    damagePopups,
    nearShop,
    nearQuestMaster,
    hasActiveQuest: Boolean(activeQuest),
    questReady: isActiveQuestReady(),
    activeClass,
    activeWeapon,
    equippedWeaponId: eqW ? eqW.itemId : null,
    equippedArmorId: eqA ? eqA.itemId : null,
    isBlockingNow: isBlockingNow(),
    isSpawnProtected: isSpawnProtected(),
    inSafeZone: isPlayerInSafeZone(),
    inCombat: isInCombat(),
    isDying,
    isDead,
    deathAnimElapsed,
    username: profile?.username || '',
    touchMode,
    hasTouchAimed,
    aimStickPulled,
    shotAngle: getShotAngle(),
    anyMenuOpen: isAnyMenuOpen(),
    mouseWorldX,
    mouseWorldY,
    showHitboxes,
    solids: getSolidBoxes(),
    attackBox: player.swingTimer > 0 && isMeleeWeapon(activeWeapon) ? getAttackBox() : null,
  };

  viewTransform = renderWorld(ctx, canvas, renderState, nowMs);
  renderMinimap(minimapCtx, minimapCanvas, renderState);
}

// --- Startup Initialization ---
if (profile) {
  profile = ensureInventoryShape(profile);
  wizardUnlocked = Boolean(profile.wizardUnlocked);
  activeClass = CLASSES[profile.classId] || CLASSES.basic_swordsman;
  player.level = Math.max(1, Math.floor(Number(profile.level) || 1));
  player.xp = Math.max(0, Math.floor(Number(profile.xp) || 0));
  player.xpToNext = getXpToNext(player.level);
  player.coins = ceilCoins(profile.coins);
  player.inventory = profile.inventory;
  player.equipped = profile.equipped;
  player.hotbar = profile.hotbar;
  activeQuest = profile.activeQuest;
  completedQuests = profile.completedQuests;
  completedDayIST = profile.completedDayIST;
}

updateHpUI();
updateXpUI();
updateCoinsUI();
updateCombatBadgeUI();
syncHudClassInfo();
syncAuthStageUI();
renderHotbarUI();
renderQuestTrackerUI();

if (isLoggedIn) {
  setAuthOpen(false);
  setClassMenuOpen(true, true);
  spawnProtectedUntil = Date.now() + SPAWN_PROTECTION_MS;
  wasSpawnProtected = true;
  connectArenaSocket();
} else {
  setClassMenuOpen(false);
  setAuthOpen(true);
  updateLobbyStatus();
}

initGoogleSignIn(0);

let lastTime = performance.now();
function loop(nowMs) {
  const dt = Math.min(0.05, (nowMs - lastTime) / 1000);
  lastTime = nowMs;
  update(dt);
  render(nowMs);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
