import './style.css';
import {
  ACTIVE_SESSION_KEY,
  ARCHER_UNLOCK_COINS,
  ARCHER_UNLOCK_LEVEL,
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
  RUIN_PILLARS,
  SHIELD_CAP_PCT,
  SHOPS,
  SPAWN_POS,
  SPAWN_PROTECTION_MS,
  SPEED_POTION_MULT,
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
  formatCountdown,
  formatDuration,
  getBowRange,
  getHitbox,
  getHurtbox,
  getItemSvg,
  getLockoutState,
  getMsUntilNextISTMidnight,
  getOrCreateTabId,
  getShieldReductionPct,
  getSwordsmanAngle,
  getTodayIST,
  getTotalXp,
  getXpToNext,
  getZoneInfo,
  hashPassword,
  isBowWeapon,
  isMeleeWeapon,
  isPointInSafeZone,
  isStaffWeapon,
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
const ARENA_WS_URL = (import.meta.env.VITE_ARENA_WS_URL || 'wss://rpgreborn-arena.rpgreborn-arena.workers.dev/ws').trim();

let profile = loadAuthenticatedProfile();
let pendingGoogleAccount = profile ? { ...profile } : null;
let archerUnlocked = Boolean(profile?.archerUnlocked);
let wizardUnlocked = Boolean(profile?.wizardUnlocked);
let activeClass = CLASSES[profile?.classId] || CLASSES.basic_swordsman;
if (activeClass.id === 'wizard' && !wizardUnlocked) activeClass = CLASSES.basic_swordsman;
if (activeClass.id === 'archer' && !archerUnlocked) activeClass = CLASSES.basic_swordsman;
let hasChosenClass = Boolean(profile?.credentialsReady && profile?.hasChosenClass);

let completedDayIST = profile?.completedDayIST || getTodayIST();
let activeQuest = null;
let completedQuests = [];

let isLoggedIn = Boolean(profile?.googleVerified && profile?.credentialsReady);
let authOpen = !isLoggedIn, classMenuOpen = false, classMenuFromLogin = false, invMenuOpen = false, storeMenuOpen = false, questMenuOpen = false;
let activeShopId = 'weapon_shop', nearShop = null, nearQuestMaster = false, selectedInvKey = null;
let isDying = false, isDead = false, deathAnimElapsed = 0, pendingDeathSummary = null, needStarterPickOnRespawn = false;
let spawnProtectedUntil = 0, wasSpawnProtected = false, combatUntil = 0, speedBoostUntil = 0, lastSafeBlockWarnAt = 0;
let lastAttackerId = '', lastAttackerName = '', lastAttackerAt = 0;
let freshGoogleVerified = false, resetPasswordMode = false, needGoogleReverifyForReset = false;

export const input = { up: false, down: false, left: false, right: false, attack: false, block: false };
let showHitboxes = false, mouseWorldX = SPAWN_POS.x, mouseWorldY = SPAWN_POS.y, viewTransform = { scale: 1, offsetX: 0, offsetY: 0 };
let touchAimAngle = 0, hasTouchAimed = false, touchAimActive = false, aimStickPulled = false;

const app = document.querySelector('#app');
app.innerHTML = `
  <div style="position:relative; width:100%; height:100%;">
    <div class="hud-top-right">
      <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:5px;">
        <span id="class-label" style="color:#38bdf8; font-weight:700;">${activeClass.name}</span>
        <span id="hp-text">100 / 100</span>
      </div>
      <div style="width:100%; height:10px; background:#1e293b; border:1px solid #64748b; border-radius:2px; overflow:hidden; margin-bottom:6px;">
        <div id="hp-fill" style="width:100%; height:100%; background:linear-gradient(90deg,#16a34a,#4ade80);"></div>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:10.5px; color:#facc15; margin-bottom:3px;">
        <span id="level-text">LVL 1</span>
        <span id="xp-text">XP 0 / 100</span>
      </div>
      <div style="width:100%; height:7px; background:#1e293b; border:1px solid #64748b; border-radius:2px; overflow:hidden; margin-bottom:6px;">
        <div id="xp-fill" style="width:0%; height:100%; background:linear-gradient(90deg,#eab308,#fde047);"></div>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:10.5px; color:#fbbf24; margin-bottom:4px; font-weight:700;">
        <span id="coins-label">Coins: 0</span>
        <span id="ping-label" style="color:#38bdf8;">PING --ms</span>
      </div>
      <div style="font-size:10px; color:#cbd5e1;"><span id="weapon-label"></span></div>
      <div style="display:flex; justify-content:space-between; font-size:10px; margin-top:2px;">
        <span id="cd-label" style="color:#4ade80;">Ready</span>
        <span id="shield-label" style="color:#60a5fa;">Shield: 10%</span>
      </div>
      <div class="hud-row">
        <button type="button" id="open-class-btn" class="hud-btn">Class (C)</button>
        <button type="button" id="open-auth-btn" class="hud-btn">Account</button>
      </div>
    </div>
    <canvas id="game-canvas" style="display:block; width:100%; height:100%;"></canvas>
  </div>
`;

const minimapCanvas = document.getElementById('minimap-canvas'), minimapCtx = minimapCanvas.getContext('2d');
const zoneLabelEl = document.getElementById('zone-label'), mpStatusEl = document.getElementById('mp-status'), openInvBtn = document.getElementById('open-inv-btn');
const questTrackerEl = document.getElementById('quest-tracker'), combatBadgeEl = document.getElementById('combat-badge'), interactPromptEl = document.getElementById('interact-prompt'), hotbarEl = document.getElementById('hotbar');
const classLabelEl = document.getElementById('class-label'), weaponLabelEl = document.getElementById('weapon-label'), coinsLabelEl = document.getElementById('coins-label'), pingLabelEl = document.getElementById('ping-label'), cdLabelEl = document.getElementById('cd-label'), shieldLabelEl = document.getElementById('shield-label'), hpTextEl = document.getElementById('hp-text'), hpFillEl = document.getElementById('hp-fill'), levelTextEl = document.getElementById('level-text'), xpTextEl = document.getElementById('xp-text'), xpFillEl = document.getElementById('xp-fill');
const authMenuEl = document.getElementById('auth-menu'), authTitleEl = document.getElementById('auth-title'), authSubtitleEl = document.getElementById('auth-subtitle'), googleBtnWrapEl = document.getElementById('google-btn-wrap'), googleFallbackBtn = document.getElementById('google-fallback-btn'), credentialsSectionEl = document.getElementById('credentials-section'), usernameInputEl = document.getElementById('username-input'), passwordLabelEl = document.getElementById('password-label'), passwordInputEl = document.getElementById('password-input'), forgotPasswordBtn = document.getElementById('forgot-password-btn'), confirmPasswordGroupEl = document.getElementById('confirm-password-group'), confirmPasswordLabelEl = document.getElementById('confirm-password-label'), confirmPasswordInputEl = document.getElementById('confirm-password-input'), togglePasswordBtn = document.getElementById('toggle-password-btn'), toggleConfirmPasswordBtn = document.getElementById('toggle-confirm-password-btn'), credentialsSubmitBtn = document.getElementById('credentials-submit-btn'), cancelResetBtn = document.getElementById('cancel-reset-btn'), switchAccountBtn = document.getElementById('switch-account-btn'), closeAuthBtn = document.getElementById('close-auth-btn'), authStatusEl = document.getElementById('auth-status');
const deathMenuEl = document.getElementById('death-menu'), deathKillerEl = document.getElementById('death-killer'), deathLossEl = document.getElementById('death-loss'), respawnBtn = document.getElementById('respawn-btn');
const invMenuEl = document.getElementById('inv-menu'), closeInvBtn = document.getElementById('close-inv-btn'), invBagCountEl = document.getElementById('inv-bag-count'), invEquippedWeaponEl = document.getElementById('inv-equipped-weapon'), invEquippedArmorEl = document.getElementById('inv-equipped-armor'), invBagGridEl = document.getElementById('inv-bag-grid'), invDetailEmptyEl = document.getElementById('inv-detail-empty'), invDetailContentEl = document.getElementById('inv-detail-content'), invDetailIconEl = document.getElementById('inv-detail-icon'), invDetailNameEl = document.getElementById('inv-detail-name'), invDetailMetaEl = document.getElementById('inv-detail-meta'), invDetailDescEl = document.getElementById('inv-detail-desc'), invDetailActionsEl = document.getElementById('inv-detail-actions'), invMsgEl = document.getElementById('inv-msg');
const storeMenuEl = document.getElementById('store-menu'), storeTitleEl = document.getElementById('store-title'), storeSubtitleEl = document.getElementById('store-subtitle'), storeCoinsEl = document.getElementById('store-coins'), storeItemsListEl = document.getElementById('store-items-list'), storeMsgEl = document.getElementById('store-msg'), closeStoreBtn = document.getElementById('close-store-btn');
const questMenuEl = document.getElementById('quest-menu'), questStatusPillEl = document.getElementById('quest-status-pill'), questActiveBoxEl = document.getElementById('quest-active-box'), questListEl = document.getElementById('quest-list'), questMsgEl = document.getElementById('quest-msg'), closeQuestBtn = document.getElementById('close-quest-btn');
const classMenuEl = document.getElementById('class-menu'), classModalDescEl = document.getElementById('class-modal-desc'), archerLockOverlayEl = document.getElementById('archer-lock-overlay'), archerReqTextEl = document.getElementById('archer-req-text'), wizardLockOverlayEl = document.getElementById('wizard-lock-overlay'), wizardReqTextEl = document.getElementById('wizard-req-text'), classMsgEl = document.getElementById('class-msg'), closeMenuBtn = document.getElementById('close-menu-btn'), openClassBtn = document.getElementById('open-class-btn'), openAuthBtn = document.getElementById('open-auth-btn');
const tabletControls = document.getElementById('tablet-controls'), btnBlock = document.getElementById('btn-block');
const canvas = document.getElementById('game-canvas'), ctx = canvas.getContext('2d');

const dummy = { ...DUMMY_INIT };
const player = { x: SPAWN_POS.x, y: SPAWN_POS.y, vx: 0, vy: 0, w: 32, h: 40, hit: { ox: 8, oy: 26, w: 16, h: 11 }, hurt: { ox: 6, oy: 4, w: 20, h: 34 }, facing: 'right', aimAngle: 0, hp: 100, maxHp: 100, level: 1, xp: 0, xpToNext: getXpToNext(1), coins: 0, inventory: [], equipped: { weapon: null, armor: null }, hotbar: Array(HOTBAR_SLOTS).fill(null), webHp: 0, walkPhase: 0, swingTimer: 0, cooldownTimer: 0, chargeSec: 0, blockTimer: 0, blockCooldownTimer: 0, hurtFlashTimer: 0, wasAttackHeld: false, hitAppliedThisSwing: false };
const projectiles = [], spellBursts = [], damagePopups = [], mobs = new Map(), droppedCoins = new Map(), droppedItems = new Map(), remotePlayers = new Map();

const clientId = getOrCreateTabId();
let ws = null, wsReconnectTimer = null, wsPingTimer = null, wsConnected = false, wsKicked = false, serverOutdated = false;
let mpLastError = '', mpPingMs = null, mpSendTimer = 0, mpHeartbeatTimer = 0, questCountdownTimer = 0, lastPublishedSig = '', lastPingSentAt = 0;
let googleInitialized = false, googleScriptFailed = false, googleRenderRetryTimer = null, googleResizeDebounceTimer = null;
let invMsgTimer = null, storeMsgTimer = null, questMsgTimer = null, classMsgTimer = null;

const touchMode = window.matchMedia('(pointer: coarse)').matches && (navigator.maxTouchPoints > 0 || 'ontouchstart' in window);

function getEquippedItem(slot) {
  const uid = player.equipped?.[slot]; if (!uid) return null;
  const entry = player.inventory.find((item) => item.uid === uid); if (!entry) return null;
  const def = ITEM_DEFS[entry.itemId]; if (!def || def.type !== slot || def.classReq !== activeClass.id) return null;
  return { ...entry, def };
}
function getActiveWeapon() { return getEquippedItem('weapon')?.def || UNARMED_WEAPON; }
function getActiveArmor() { return getEquippedItem('armor')?.def || NO_ARMOR; }
function syncMaxHpFromArmor(healDelta = false) {
  const nextMax = 100 + (Number(getActiveArmor().bonusHp) || 0);
  const diff = nextMax - player.maxHp;
  player.maxHp = nextMax;
  if (healDelta && diff > 0) player.hp = Math.min(player.maxHp, player.hp + diff);
  else player.hp = Math.min(player.maxHp, player.hp);
  updateHpUI();
}
function isPlayerInSafeZone() { return isPointInSafeZone(player.x + player.w / 2, player.y + player.h / 2, 0); }
function isSpeedBoosted() { return Date.now() < speedBoostUntil; }
function isInCombat() { return isLoggedIn && !isDead && !isDying && Date.now() < combatUntil; }
function getCombatRemainingSec() { return Math.max(0, Math.ceil((combatUntil - Date.now()) / 1000)); }
function tagCombat() { if (!isLoggedIn || isDead || isDying) return; combatUntil = Math.max(combatUntil, Date.now() + COMBAT_TAG_MS); updateCombatBadgeUI(); }
function isSpawnProtected() { return !isLoggedIn || Date.now() < spawnProtectedUntil; }
function isBlockingNow() { return player.blockTimer > 0; }
function isAnyMenuOpen() { return !isLoggedIn || authOpen || classMenuOpen || invMenuOpen || storeMenuOpen || questMenuOpen || isDead || isDying; }
function isActiveQuestReady() { if (!activeQuest) return false; const def = QUEST_DEFS[activeQuest.id]; return Boolean(def && activeQuest.progress >= def.targetCount); }
function countAliveMobs() { let c = 0; for (const m of mobs.values()) if (m.alive) c += 1; return c; }

function getSpellColor(kind) { return kind === 'fire_bolt' ? '#fb923c' : kind === 'water_bolt' ? '#38bdf8' : '#c084fc'; }
function triggerSpellSplash(proj, primaryMobId = '') {
  const radius = proj.splashRadius || 48, splashDmg = Math.max(1, Math.round(proj.damage * 0.65 * 10) / 10);
  spawnBurst(proj.x, proj.y, radius, getSpellColor(proj.kind));
  for (const m of mobs.values()) {
    if (!m.alive || m.id === primaryMobId) continue;
    if (Math.hypot((m.renderX ?? m.x) - proj.x, (m.renderY ?? m.y) - proj.y) <= radius) publishMobHit(m, splashDmg, 'magical', 'projectile');
  }
}

function sanitizeLocalQuests(rawQuest, rawCompleted, rawDay) {
  const today = getTodayIST(), completed = [];
  if (rawDay === today && Array.isArray(rawCompleted)) for (const qId of rawCompleted) if (QUEST_DEFS[qId] && !completed.includes(qId)) completed.push(qId);
  let active = null;
  if (rawQuest && typeof rawQuest.id === 'string' && QUEST_DEFS[rawQuest.id]) {
    const def = QUEST_DEFS[rawQuest.id], progress = Math.max(0, Math.min(def.targetCount, Math.floor(Number(rawQuest.progress) || 0)));
    if (!completed.includes(def.id)) active = { id: def.id, progress };
  }
  return { activeQuest: active, completedQuests: completed, completedDayIST: today };
}
function syncLocalQuestDay() { const today = getTodayIST(); if (completedDayIST !== today) { completedDayIST = today; completedQuests = []; saveProgressToProfile(); renderQuestTrackerUI(); if (questMenuOpen) renderQuestUI(); } }
function clearTransientCombatState() { projectiles.length = 0; spellBursts.length = 0; damagePopups.length = 0; selectedInvKey = null; hasTouchAimed = false; touchAimActive = false; aimStickPulled = false; lastAttackerId = ''; lastAttackerName = ''; lastAttackerAt = 0; speedBoostUntil = 0; player.webHp = 0; }
function showTimedMsg(el, text, isError, t, setT) { el.textContent = text; el.classList.toggle('error', isError); if (t) clearTimeout(t); setT(text ? setTimeout(() => { el.textContent = ''; el.classList.remove('error'); }, 3000) : null); }
function setInvMsg(text, err = false) { showTimedMsg(invMsgEl, text, err, invMsgTimer, (t) => { invMsgTimer = t; }); }
function setStoreMsg(text, err = false) { showTimedMsg(storeMsgEl, text, err, storeMsgTimer, (t) => { storeMsgTimer = t; }); }
function setQuestMsg(text, err = false) { showTimedMsg(questMsgEl, text, err, questMsgTimer, (t) => { questMsgTimer = t; }); }
function setClassMsg(text, err = false) { showTimedMsg(classMsgEl, text, err, classMsgTimer, (t) => { classMsgTimer = t; }); }
function sendActionOrWarn(payload, warnFn) { if (!wsConnected || !ws || ws.readyState !== WebSocket.OPEN) { warnFn('Not connected to server.', true); return false; } if (!sendWs(payload)) { warnFn('Could not send action.', true); return false; } return true; }
function sendInventoryAction(payload) { return sendActionOrWarn(payload, setInvMsg); }
function setPingDisplay(ms) { mpPingMs = ms; pingLabelEl.textContent = ms == null ? 'PING --ms' : `PING ${Math.round(ms)}ms`; pingLabelEl.style.color = ms == null ? '#94a3b8' : ms < 120 ? '#4ade80' : ms < 300 ? '#facc15' : '#f87171'; }

function ensureInventoryShape(acct) {
  const wizOk = Boolean(acct.wizardUnlocked), archOk = Boolean(acct.archerUnlocked);
  let clsId = CLASSES[acct.classId] ? acct.classId : 'basic_swordsman';
  if (clsId === 'wizard' && !wizOk) clsId = 'basic_swordsman';
  if (clsId === 'archer' && !archOk) clsId = 'basic_swordsman';
  const qClean = sanitizeLocalQuests(acct.activeQuest, acct.completedQuests, acct.completedDayIST);
  if (!Array.isArray(acct.inventory)) { const st = createStarterInventory(clsId); return { ...acct, classId: clsId, archerUnlocked: archOk, wizardUnlocked: wizOk, inventory: st.inventory, equipped: st.equipped, hotbar: Array(HOTBAR_SLOTS).fill(null), coins: ceilCoins(acct.coins), ...qClean }; }
  const cleanInv = acct.inventory.filter((it) => it && typeof it.uid === 'string' && ITEM_DEFS[it.itemId]).slice(0, MAX_BAG_ITEMS).map((it) => ({ uid: it.uid, itemId: it.itemId, starter: Boolean(it.starter), qty: Math.max(1, Math.min(ITEM_DEFS[it.itemId].maxStack || 1, Math.floor(Number(it.qty) || 1))) }));
  const invIds = new Set(cleanInv.map((i) => i.uid)), rawEq = acct.equipped || {};
  const validEq = (uid, slot) => { if (!uid || !invIds.has(uid)) return null; const def = ITEM_DEFS[cleanInv.find((i) => i.uid === uid)?.itemId]; return def && def.type === slot && def.classReq === clsId ? uid : null; };
  const hotbar = Array(HOTBAR_SLOTS).fill(null);
  if (Array.isArray(acct.hotbar)) for (let i = 0; i < HOTBAR_SLOTS; i += 1) if (typeof acct.hotbar[i] === 'string' && invIds.has(acct.hotbar[i])) hotbar[i] = acct.hotbar[i];
  return { ...acct, classId: clsId, archerUnlocked: archOk, wizardUnlocked: wizOk, inventory: cleanInv, equipped: { weapon: validEq(rawEq.weapon, 'weapon'), armor: validEq(rawEq.armor, 'armor') }, hotbar, coins: ceilCoins(acct.coins), ...qClean };
}

function swapStarterGearLocally(prevClassId, nextClassId) {
  const kept = stripOldStarterGear(player.inventory, prevClassId), fresh = createStarterInventory(nextClassId);
  for (const item of fresh.inventory) if (kept.length < MAX_BAG_ITEMS) kept.push(item);
  const hasW = kept.find((i) => i.uid === fresh.equipped.weapon), hasA = kept.find((i) => i.uid === fresh.equipped.armor);
  player.inventory = kept; player.equipped = { weapon: hasW ? hasW.uid : null, armor: hasA ? hasA.uid : null };
  const validIds = new Set(player.inventory.map((i) => i.uid)); player.hotbar = player.hotbar.map((uid) => (uid && validIds.has(uid) ? uid : null));
}

function ensureOwnedGearEquippedLocally() {
  let hasW = false, hasA = false;
  for (const item of player.inventory) { const def = ITEM_DEFS[item.itemId]; if (!def || def.classReq !== activeClass.id) continue; if (def.type === 'weapon') { hasW = true; if (!player.equipped.weapon) player.equipped.weapon = item.uid; } if (def.type === 'armor') { hasA = true; if (!player.equipped.armor) player.equipped.armor = item.uid; } }
  if (!hasW && !hasA && player.inventory.length === 0) swapStarterGearLocally(activeClass.id, activeClass.id);
}

function saveProgressToProfile() {
  if (!profile) return;
  profile = { ...profile, classId: activeClass.id, hasChosenClass, archerUnlocked, wizardUnlocked, level: player.level, xp: player.xp, xpToNext: player.xpToNext, coins: ceilCoins(player.coins), inventory: player.inventory, equipped: player.equipped, hotbar: player.hotbar, activeQuest, completedQuests, completedDayIST };
  persistAccount(profile);
}

function updateHpUI() { hpTextEl.textContent = `${Number.isInteger(player.hp) ? player.hp : player.hp.toFixed(1)} / ${player.maxHp}`; hpFillEl.style.width = `${Math.max(0, (player.hp / player.maxHp) * 100)}%`; }
function updateXpUI() { levelTextEl.textContent = `LVL ${player.level}`; xpTextEl.textContent = `XP ${player.xp} / ${player.xpToNext}`; xpFillEl.style.width = `${Math.min(100, (player.xp / player.xpToNext) * 100)}%`; }
function updateCoinsUI() { player.coins = ceilCoins(player.coins); coinsLabelEl.textContent = `Coins: ${player.coins}`; if (storeMenuOpen) renderStoreUI(); if (classMenuOpen) syncClassModalUI(); }
function updateCombatBadgeUI() { const rem = getCombatRemainingSec(); if (rem > 0 && isLoggedIn && !isDead && !isDying) { combatBadgeEl.classList.remove('hidden'); combatBadgeEl.textContent = `Combat: ${rem}s (No Safe Zone)`; } else combatBadgeEl.classList.add('hidden'); }
function syncBlockButtonUI() {
  const pct = getShieldReductionPct(player.level), capTag = pct >= SHIELD_CAP_PCT ? ' MAX' : '';
  if (player.blockTimer > 0) { shieldLabelEl.textContent = `Shield ON (${pct}%): ${player.blockTimer.toFixed(1)}s`; if (btnBlock) { btnBlock.dataset.state = 'active'; btnBlock.textContent = `SHD ${player.blockTimer.toFixed(1)}s`; } }
  else if (player.blockCooldownTimer > 0) { shieldLabelEl.textContent = `Shield CD: ${player.blockCooldownTimer.toFixed(1)}s`; if (btnBlock) { btnBlock.dataset.state = 'cooldown'; btnBlock.textContent = `CD ${player.blockCooldownTimer.toFixed(1)}s`; } }
  else { shieldLabelEl.textContent = `Shield: ${pct}%${capTag}`; if (btnBlock) { btnBlock.dataset.state = 'ready'; btnBlock.textContent = 'BLOCK'; } }
}

function renderQuestTrackerUI() {
  if (!isLoggedIn || !hasChosenClass || authOpen || isDead || isDying || !activeQuest || !QUEST_DEFS[activeQuest.id]) { questTrackerEl.classList.add('hidden'); return; }
  const def = QUEST_DEFS[activeQuest.id], ready = activeQuest.progress >= def.targetCount, pct = Math.min(100, (activeQuest.progress / def.targetCount) * 100);
  questTrackerEl.classList.remove('hidden'); questTrackerEl.classList.toggle('ready', ready);
  questTrackerEl.innerHTML = `<span class="quest-tracker-title">${ready ? 'RETURN TO QUEST MASTER' : def.title}</span><span class="quest-tracker-sub">${activeQuest.progress} / ${def.targetCount} ${def.targetLabel}</span><span class="quest-tracker-sub" style="color:#fde68a;">Reward: ${def.coinReward} Coins · ${def.xpReward} XP</span><div class="quest-progress-track"><div class="quest-progress-fill${ready ? ' ready' : ''}" style="width:${pct}%;"></div></div>`;
}

function renderQuestUI() {
  const resetInStr = formatCountdown(getMsUntilNextISTMidnight()), ready = isActiveQuestReady();
  questStatusPillEl.classList.toggle('ready', ready);
  if (activeQuest && QUEST_DEFS[activeQuest.id]) {
    const def = QUEST_DEFS[activeQuest.id], pct = Math.min(100, (activeQuest.progress / def.targetCount) * 100);
    questStatusPillEl.textContent = ready ? 'Ready to Claim!' : 'In Progress';
    questActiveBoxEl.classList.remove('hidden'); questActiveBoxEl.classList.toggle('ready', ready); questActiveBoxEl.innerHTML = '';
    const topRow = document.createElement('div'); topRow.className = 'quest-card'; topRow.style.cssText = 'border:none;background:transparent;padding:0;';
    const info = document.createElement('div'); info.className = 'quest-card-info';
    info.innerHTML = `<div class="quest-card-header"><span class="quest-card-title">${def.title}</span></div><p class="quest-card-desc">${activeQuest.progress} / ${def.targetCount} ${def.targetLabel}</p><span class="quest-card-reward">Reward: ${def.coinReward} Coins · ${def.xpReward} XP</span><div class="quest-progress-track"><div class="quest-progress-fill${ready ? ' ready' : ''}" style="width:${pct}%;"></div></div>`;
    const actions = document.createElement('div'); actions.className = 'quest-card-actions';
    if (ready) { const b = document.createElement('button'); b.type = 'button'; b.className = 'quest-btn claim'; b.textContent = 'Claim Reward'; b.onclick = () => sendActionOrWarn({ type: 'claim_quest' }, setQuestMsg); actions.appendChild(b); }
    const ab = document.createElement('button'); ab.type = 'button'; ab.className = 'quest-btn abandon'; ab.textContent = 'Abandon'; ab.onclick = () => sendActionOrWarn({ type: 'abandon_quest' }, setQuestMsg); actions.appendChild(ab);
    topRow.appendChild(info); topRow.appendChild(actions); questActiveBoxEl.appendChild(topRow);
  } else { questStatusPillEl.textContent = `Reset ${resetInStr}`; questActiveBoxEl.classList.add('hidden'); questActiveBoxEl.innerHTML = ''; }

  questListEl.innerHTML = '';
  for (const def of Object.values(QUEST_DEFS)) {
    const isCurrent = activeQuest?.id === def.id, isDoneToday = completedQuests.includes(def.id);
    const card = document.createElement('div'); card.className = `quest-card${isCurrent ? ' active' : ''}${isDoneToday ? ' completed' : ''}`;
    card.innerHTML = `<div class="quest-card-info"><div class="quest-card-header"><span class="quest-card-title">${def.title}</span>${isDoneToday ? '<span class="quest-done-tag">DONE TODAY</span>' : ''}</div><p class="quest-card-desc">${def.desc}</p><span class="quest-card-reward">Reward: ${def.coinReward} Coins · ${def.xpReward} XP</span></div>`;
    const actions = document.createElement('div'); actions.className = 'quest-card-actions';
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'quest-btn';
    if (isCurrent) { btn.disabled = true; btn.textContent = 'Active'; }
    else if (isDoneToday) { btn.disabled = true; btn.textContent = 'IST Reset'; }
    else if (activeQuest) { btn.disabled = true; btn.textContent = 'Busy'; }
    else { btn.className = 'quest-btn accept'; btn.textContent = 'Accept'; btn.onclick = () => sendActionOrWarn({ type: 'accept_quest', questId: def.id }, setQuestMsg); }
    actions.appendChild(btn); card.appendChild(actions); questListEl.appendChild(card);
  }
}

function activateHotbarSlot(slotIdx) {
  if (!isLoggedIn || isDead || isDying || authOpen || !hasChosenClass) return;
  const uid = player.hotbar?.[slotIdx]; if (!uid) return;
  const entry = player.inventory.find((i) => i.uid === uid), def = entry ? ITEM_DEFS[entry.itemId] : null;
  if (!entry || !def) return;
  if (def.type === 'consumable') { if (def.effect !== 'speed' && player.hp >= player.maxHp) { spawnPopup(player.x + player.w / 2, player.y - 38, 'HP FULL', '#94a3b8'); return; } sendWs({ type: 'use_item', uid }); }
  else if (def.classReq === activeClass.id) sendWs({ type: 'use_item', uid });
}

function renderHotbarUI() {
  const show = isLoggedIn && hasChosenClass && !authOpen && !isDead && !isDying;
  hotbarEl.classList.toggle('hidden', !show); if (!show) return;
  hotbarEl.innerHTML = '';
  for (let i = 0; i < HOTBAR_SLOTS; i += 1) {
    const uid = player.hotbar?.[i] || null, entry = uid ? player.inventory.find((it) => it.uid === uid) : null, def = entry ? ITEM_DEFS[entry.itemId] : null;
    const isEq = Boolean(uid && (player.equipped.weapon === uid || player.equipped.armor === uid));
    const potClass = def?.type === 'consumable' ? (def.effect === 'speed' ? ' speed-potion' : ' potion') : '';
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = `hotbar-slot${isEq ? ' equipped' : ''}${potClass}`;
    btn.innerHTML = def ? `<span class="hotbar-key">${i + 1}</span>${getItemSvg(entry.itemId, 28)}${(entry.qty || 1) > 1 ? `<span class="hotbar-qty">x${entry.qty}</span>` : ''}` : `<span class="hotbar-key">${i + 1}</span><span class="hotbar-empty">-</span>`;
    btn.addEventListener('click', () => activateHotbarSlot(i)); hotbarEl.appendChild(btn);
  }
}

function syncLockOverlay(overlayEl, reqEl, unlocked, reqLvl, reqCoins, className) {
  if (!overlayEl || !reqEl) return;
  const canUnlock = player.level >= reqLvl && player.coins >= reqCoins;
  overlayEl.classList.toggle('hidden', unlocked); overlayEl.classList.toggle('can-unlock', !unlocked && canUnlock);
  if (!unlocked) {
    const titleEl = overlayEl.querySelector('.wizard-lock-title'); if (titleEl) titleEl.textContent = canUnlock ? 'CLICK TO UNLOCK' : 'LOCKED';
    reqEl.textContent = canUnlock ? `Spend ${reqCoins} Coins to unlock ${className}` : `Requires LVL ${reqLvl} (${player.level}/${reqLvl}) & ${reqCoins} Coins (${player.coins}/${reqCoins})`;
  }
}
function syncClassModalUI() {
  const isStarterPick = !hasChosenClass;
  closeMenuBtn.classList.toggle('hidden', isStarterPick);
  if (!isStarterPick) closeMenuBtn.textContent = classMenuFromLogin ? `Keep ${activeClass.name} (Play)` : 'Close';
  classModalDescEl.textContent = isStarterPick ? 'Start as Basic Swordsman, or unlock Archer (LVL 2 · 25c) & Wizard (LVL 5 · 100c).' : 'Switching classes resets level, XP & starter gear. Archer: LVL 2 · 25c | Wizard: LVL 5 · 100c.';
  syncLockOverlay(archerLockOverlayEl, archerReqTextEl, archerUnlocked, ARCHER_UNLOCK_LEVEL, ARCHER_UNLOCK_COINS, 'Archer');
  syncLockOverlay(wizardLockOverlayEl, wizardReqTextEl, wizardUnlocked, WIZARD_UNLOCK_LEVEL, WIZARD_UNLOCK_COINS, 'Wizard');
  document.querySelectorAll('.class-card').forEach((card) => card.classList.toggle('selected', hasChosenClass && card.dataset.class === activeClass.id));
}

function renderStoreUI() {
  const shop = SHOPS.find((s) => s.id === activeShopId) || SHOPS[0];
  storeTitleEl.textContent = shop.name; storeSubtitleEl.innerHTML = `${shop.subtitle} Press <strong>E</strong> or <strong>Esc</strong> to close.`;
  storeCoinsEl.textContent = `Coins: ${player.coins}`; storeItemsListEl.innerHTML = '';
  const stock = Object.values(ITEM_DEFS).filter((def) => def.shop === shop.id && (!def.classReq || def.classReq === activeClass.id));
  for (const def of stock) {
    const canAfford = player.coins >= def.price;
    const row = document.createElement('div'); row.className = 'store-item-row';
    row.innerHTML = `<div class="inv-detail-icon">${getItemSvg(def.id, 34)}</div><div class="store-item-info"><span class="store-item-name">${def.name}</span><p class="store-item-desc">${def.desc}</p></div>`;
    const buyBtn = document.createElement('button'); buyBtn.type = 'button'; buyBtn.className = 'store-buy-btn'; buyBtn.disabled = !canAfford;
    buyBtn.textContent = `Buy · ${def.price} Coins`; buyBtn.onclick = () => sendActionOrWarn({ type: 'buy_item', itemId: def.id }, setStoreMsg);
    row.appendChild(buyBtn); storeItemsListEl.appendChild(row);
  }
}

function renderInventoryUI() {
  const eqW = getEquippedItem('weapon'), eqA = getEquippedItem('armor');
  const unequipped = player.inventory.filter((i) => i.uid !== player.equipped.weapon && i.uid !== player.equipped.armor);
  invBagCountEl.textContent = `${player.inventory.length} / ${MAX_BAG_ITEMS}`;
  invEquippedWeaponEl.innerHTML = eqW ? `<div class="slot-icon">${getItemSvg(eqW.itemId, 28)}</div><div class="slot-text"><span class="slot-kind">Weapon</span><span class="slot-name">${eqW.def.name}</span></div>` : `<div class="slot-text"><span class="slot-kind">Weapon</span><span class="slot-name empty">Fists</span></div>`;
  invEquippedArmorEl.innerHTML = eqA ? `<div class="slot-icon">${getItemSvg(eqA.itemId, 28)}</div><div class="slot-text"><span class="slot-kind">Armor</span><span class="slot-name">${eqA.def.name}</span></div>` : `<div class="slot-text"><span class="slot-kind">Armor</span><span class="slot-name empty">None</span></div>`;
  invBagGridEl.innerHTML = '';
  if (player.coins > 0) {
    const cb = document.createElement('button'); cb.type = 'button'; cb.className = `inv-item-card coin-card${selectedInvKey === 'coin' ? ' selected' : ''}`;
    cb.innerHTML = `<span class="inv-item-badge coin">x${player.coins}</span>${getItemSvg('coin', 28)}<span class="inv-item-name">Coins</span>`;
    cb.onclick = () => { selectedInvKey = 'coin'; renderInventoryUI(); }; invBagGridEl.appendChild(cb);
  }
  for (const item of unequipped) {
    const def = ITEM_DEFS[item.itemId]; if (!def) continue;
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = `inv-item-card${selectedInvKey === item.uid ? ' selected' : ''}`;
    btn.innerHTML = `${getItemSvg(item.itemId, 28)}<span class="inv-item-name">${def.name}</span>`;
    btn.onclick = () => { selectedInvKey = item.uid; renderInventoryUI(); }; invBagGridEl.appendChild(btn);
  }
  renderInventoryDetail();
}

function renderInventoryDetail() {
  invDetailActionsEl.innerHTML = '';
  if (selectedInvKey === 'coin' && player.coins > 0) {
    invDetailEmptyEl.classList.add('hidden'); invDetailContentEl.classList.remove('hidden');
    invDetailIconEl.innerHTML = getItemSvg('coin', 34); invDetailNameEl.textContent = `Gold Coins (x${player.coins})`; invDetailDescEl.textContent = '75% kept on death.';
    const d1 = document.createElement('button'); d1.type = 'button'; d1.className = 'inv-action-btn drop'; d1.textContent = 'Drop 1'; d1.onclick = () => sendInventoryAction({ type: 'drop_coin', amount: 1 }); invDetailActionsEl.appendChild(d1);
    return;
  }
  const entry = selectedInvKey ? player.inventory.find((i) => i.uid === selectedInvKey) : null, def = entry ? ITEM_DEFS[entry.itemId] : null;
  if (!entry || !def) { invDetailEmptyEl.classList.remove('hidden'); invDetailContentEl.classList.add('hidden'); return; }
  invDetailEmptyEl.classList.add('hidden'); invDetailContentEl.classList.remove('hidden'); invDetailIconEl.innerHTML = getItemSvg(entry.itemId, 34); invDetailNameEl.textContent = def.name; invDetailDescEl.textContent = def.desc;
  if (def.type === 'consumable') { const b = document.createElement('button'); b.type = 'button'; b.className = 'inv-action-btn use'; b.textContent = 'Use'; b.onclick = () => sendInventoryAction({ type: 'use_item', uid: entry.uid }); invDetailActionsEl.appendChild(b); }
  else if (def.classReq === activeClass.id) { const b = document.createElement('button'); b.type = 'button'; b.className = 'inv-action-btn equip'; b.textContent = 'Equip'; b.onclick = () => sendInventoryAction({ type: 'equip_item', uid: entry.uid }); invDetailActionsEl.appendChild(b); }
  for (let slot = 0; slot < HOTBAR_SLOTS; slot += 1) { const b = document.createElement('button'); b.type = 'button'; b.className = 'inv-action-btn'; b.textContent = `Slot ${slot + 1}`; b.onclick = () => sendInventoryAction({ type: 'set_hotbar', slot, uid: entry.uid }); invDetailActionsEl.appendChild(b); }
}

function pruneStaleRemotePlayers() { const now = Date.now(); for (const [id, rp] of remotePlayers.entries()) if (id === clientId || !rp || now - (rp.updatedAt || 0) > STALE_PLAYER_MS) remotePlayers.delete(id); }
function updateLobbyStatus() {
  if (!isLoggedIn || !profile?.username) { mpStatusEl.textContent = 'Sign in required'; return; }
  if (!wsConnected) { mpStatusEl.textContent = mpLastError ? `World · ${mpLastError}` : 'Connecting...'; return; }
  if (serverOutdated) { mpStatusEl.textContent = 'OLD SERVER · Run wrangler deploy'; return; }
  pruneStaleRemotePlayers();
  mpStatusEl.textContent = `${remotePlayers.size + 1} online · ${countAliveMobs()} mobs${mpPingMs != null ? ` · ${Math.round(mpPingMs)}ms` : ''}`;
}

function upsertRemotePlayer(id, rp) { if (!id || id === clientId || !rp) return; const prev = remotePlayers.get(id); remotePlayers.set(id, { ...prev, ...rp, renderX: prev?.renderX ?? rp.x, renderY: prev?.renderY ?? rp.y, renderAim: prev?.renderAim ?? rp.aimAngle ?? 0, renderWalk: prev?.renderWalk ?? rp.walkPhase ?? 0, updatedAt: Date.now() }); }
function upsertMob(m) { if (!m || !m.id) return; const prev = mobs.get(m.id); mobs.set(m.id, { ...prev, ...m, renderX: prev?.renderX ?? m.x, renderY: prev?.renderY ?? m.y, hopPhase: prev?.hopPhase ?? Math.random() * Math.PI * 2, hurtTimer: prev?.hurtTimer ?? 0, deathFade: m.alive ? 0 : (prev?.deathFade ?? 0.5) }); }
function upsertCoin(c) { if (!c || !c.id) return; droppedCoins.set(c.id, { ...c, value: ceilCoins(c.value) }); }
function upsertDroppedItem(d) { if (!d || !d.id || !ITEM_DEFS[d.itemId]) return; droppedItems.set(d.id, d); }
function sendWs(obj) { if (!isLoggedIn || !ws || ws.readyState !== WebSocket.OPEN || wsKicked) return false; try { ws.send(JSON.stringify(obj)); return true; } catch { return false; } }

function publishPlayerState(force = false) {
  if (!isLoggedIn || !profile?.username || wsKicked) return;
  const eqW = getEquippedItem('weapon'), eqA = getEquippedItem('armor');
  const payload = { type: 'state', id: clientId, accountId: profile.accountId, username: profile.username, x: Math.round(player.x), y: Math.round(player.y), vx: Number(player.vx.toFixed(1)), vy: Number(player.vy.toFixed(1)), hp: Number(player.hp.toFixed(1)), maxHp: player.maxHp, level: player.level, xp: player.xp, coins: ceilCoins(player.coins), dead: isDead || isDying, facing: player.facing, classId: activeClass.id, weaponId: eqW ? eqW.itemId : null, armorId: eqA ? eqA.itemId : null, walkPhase: Number(player.walkPhase.toFixed(2)), aimAngle: Number(player.aimAngle.toFixed(3)), useAimAngle: Boolean(touchMode && hasTouchAimed), swingTimer: Number(player.swingTimer.toFixed(2)), block: isBlockingNow(), spawnProtected: isSpawnProtected() };
  const sig = Object.values(payload).join(',');
  if (!force && sig === lastPublishedSig) return;
  if (sendWs(payload)) lastPublishedSig = sig;
}

function publishProjectile(proj) { sendWs({ type: 'projectile', kind: proj.kind, x: proj.x, y: proj.y, vx: proj.vx, vy: proj.vy, angle: proj.angle, damage: proj.damage, damageType: proj.damageType, radius: proj.radius, splashRadius: proj.splashRadius || 0, pierceLeft: proj.pierceLeft || 0, maxDist: proj.maxDist }); }
function publishHitToPlayer(rpId, rp, rawAmount, damageType, hitKind = 'projectile') {
  if (isDead || isDying || isSpawnProtected() || isPlayerInSafeZone() || !rpId || rpId === clientId) return;
  tagCombat();
  const hitId = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  sendWs({ type: 'hit', hitId, targetId: rpId, amount: rawAmount, damageType, hitKind });
}
function publishMobHit(mob, rawAmount, damageType, hitKind = 'projectile') {
  if (!mob || !mob.alive || isDead || isDying || isSpawnProtected() || isPlayerInSafeZone()) return;
  tagCombat();
  const hitId = `mh_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`, dmg = Math.max(0, Math.round(rawAmount * 10) / 10);
  mob.hurtTimer = 0.16; spawnPopup(mob.renderX ?? mob.x, (mob.renderY ?? mob.y) - 22, `-${dmg}`, damageType === 'magical' ? '#c084fc' : '#facc15');
  sendWs({ type: 'mob_hit', hitId, mobId: mob.id, amount: dmg, damageType, hitKind });
}
function damageOwnWeb(rawAmount) { if (player.webHp <= 0) return; player.webHp = Math.max(0, Math.round((player.webHp - rawAmount) * 10) / 10); sendWs({ type: 'web_hit', amount: rawAmount }); }

function disconnectArenaSocket() { if (wsReconnectTimer) clearTimeout(wsReconnectTimer); if (wsPingTimer) clearInterval(wsPingTimer); if (ws) { ws.onclose = null; try { ws.close(1000); } catch {} ws = null; } wsConnected = false; }
function connectArenaSocket() {
  if (!ARENA_WS_URL || !isLoggedIn || !profile?.username) { updateLobbyStatus(); return; }
  disconnectArenaSocket(); wsKicked = false; serverOutdated = false; mpLastError = '';
  const params = new URLSearchParams({ room: 'global', clientId, accountId: profile.accountId, username: profile.username });
  const socket = new WebSocket(`${ARENA_WS_URL}?${params.toString()}`); ws = socket;
  socket.onopen = () => {
    if (ws !== socket) return; wsConnected = true; lastPublishedSig = ''; syncLocalQuestDay();
    sendWs({ type: 'sync_profile', classId: activeClass.id, archerUnlocked, wizardUnlocked, level: player.level, xp: player.xp, coins: ceilCoins(player.coins), inventory: player.inventory, equipped: player.equipped, hotbar: player.hotbar, activeQuest, completedQuests, completedDayIST });
    publishPlayerState(true); updateLobbyStatus();
    wsPingTimer = setInterval(() => { lastPingSentAt = performance.now(); sendWs({ type: 'ping', t: Date.now() }); }, 2000);
  };
  socket.onmessage = (event) => {
    if (ws !== socket) return;
    let msg; try { msg = JSON.parse(String(event.data || '')); } catch { return; }
    if (!msg?.type) return;
    if (msg.type === 'pong') { if (lastPingSentAt > 0) setPingDisplay(performance.now() - lastPingSentAt); updateLobbyStatus(); }
    else if (msg.type === 'snapshot') {
      remotePlayers.clear(); for (const rp of msg.players || []) upsertRemotePlayer(rp.id, rp);
      mobs.clear(); serverOutdated = msg.serverVersion !== 'v8' || !Array.isArray(msg.mobs);
      if (!serverOutdated) for (const m of msg.mobs) upsertMob(m);
      droppedCoins.clear(); for (const c of msg.coins || []) upsertCoin(c);
      droppedItems.clear(); for (const it of msg.items || []) upsertDroppedItem(it);
      updateLobbyStatus();
    } else if (msg.type === 'state') { upsertRemotePlayer(msg.id, msg); updateLobbyStatus(); }
    else if (msg.type === 'leave') { remotePlayers.delete(msg.id); updateLobbyStatus(); }
    else if (msg.type === 'inventory_sync') {
      if (msg.classId && CLASSES[msg.classId]) activeClass = CLASSES[msg.classId];
      if (typeof msg.archerUnlocked === 'boolean') archerUnlocked = msg.archerUnlocked;
      if (typeof msg.wizardUnlocked === 'boolean') wizardUnlocked = msg.wizardUnlocked;
      if (Number.isFinite(Number(msg.level))) { player.level = Math.max(1, Math.floor(Number(msg.level))); player.xpToNext = getXpToNext(player.level); }
      if (Number.isFinite(Number(msg.xp))) player.xp = Math.max(0, Math.floor(Number(msg.xp)));
      if (Number.isFinite(Number(msg.coins))) player.coins = ceilCoins(msg.coins);
      player.inventory = msg.inventory || []; player.equipped = msg.equipped || { weapon: null, armor: null }; player.hotbar = msg.hotbar || Array(HOTBAR_SLOTS).fill(null);
      if (Number.isFinite(Number(msg.maxHp))) player.maxHp = Number(msg.maxHp);
      if (Number.isFinite(Number(msg.hp))) player.hp = Math.min(player.maxHp, Number(msg.hp));
      saveProgressToProfile(); updateHpUI(); updateXpUI(); updateCoinsUI(); syncHudClassInfo(); renderHotbarUI();
      if (invMenuOpen) renderInventoryUI(); if (storeMenuOpen) renderStoreUI(); publishPlayerState(true);
    } else if (msg.type === 'quest_sync') {
      const qClean = sanitizeLocalQuests(msg.activeQuest, msg.completedQuests, msg.completedDayIST);
      activeQuest = qClean.activeQuest; completedQuests = qClean.completedQuests; completedDayIST = qClean.completedDayIST;
      saveProgressToProfile(); renderQuestTrackerUI(); if (questMenuOpen) renderQuestUI();
    } else if (msg.type === 'quest_result') { setQuestMsg(msg.message || '', !msg.ok); if (questMenuOpen) renderQuestUI(); renderQuestTrackerUI(); }
    else if (msg.type === 'store_result') { setStoreMsg(msg.message || '', !msg.ok); if (storeMenuOpen) renderStoreUI(); }
    else if (msg.type === 'safe_heal') { player.hp = Math.min(player.maxHp, Number(msg.hp) || player.hp); updateHpUI(); }
    else if (msg.type === 'potion_used') { player.hp = Math.min(player.maxHp, Number(msg.hp) || player.hp); updateHpUI(); spawnPopup(player.x + 16, player.y - 38, `+${msg.amount || 25} HP`, '#fb7185'); }
    else if (msg.type === 'speed_boost') { speedBoostUntil = Number(msg.until) || Date.now() + 12000; spawnPopup(player.x + 16, player.y - 42, 'SPEED +35%', '#38bdf8'); }
    else if (msg.type === 'webbed') { player.webHp = Number(msg.webHp) || 10; tagCombat(); spawnPopup(player.x + 16, player.y - 46, `WEBBED (${player.webHp} HP)`, '#fef08a'); }
    else if (msg.type === 'web_update') { player.webHp = Math.max(0, Number(msg.webHp) || 0); }
    else if (msg.type === 'projectile') { projectiles.push({ ...msg, pierceLeft: Number(msg.pierceLeft) || 0, hitMobIds: [], traveled: 0 }); }
    else if (msg.type === 'mobs_tick') { serverOutdated = false; const seen = new Set(); for (const m of msg.mobs || []) { seen.add(m.id); upsertMob(m); } for (const id of mobs.keys()) if (!seen.has(id)) mobs.delete(id); updateLobbyStatus(); }
    else if (msg.type === 'mob_damaged') { const m = mobs.get(msg.mobId); if (m) { m.hp = Number(msg.hp) || 0; m.hurtTimer = 0.16; } }
    else if (msg.type === 'mob_killed') { const m = mobs.get(msg.mobId); if (m) { m.alive = false; m.hp = 0; m.deathFade = 0.55; } updateLobbyStatus(); }
    else if (msg.type === 'mob_kill_reward') { const xpG = Math.floor(Number(msg.xpGained) || 0); if (xpG > 0) { gainXP(xpG); spawnPopup(player.x + 16, player.y - 38, `+${xpG} XP`, '#4ade80'); } }
    else if (msg.type === 'mob_hit') { if (!isDead && !isDying && !isSpawnProtected() && !isPlayerInSafeZone()) { tagCombat(); applyDamageToPlayer(Number(msg.amount) || 3, 'physical', `mob:${msg.mobId}`, String(msg.label || 'Mob')); publishPlayerState(true); } }
    else if (msg.type === 'coin_spawn') upsertCoin(msg.coin);
    else if (msg.type === 'coin_remove') droppedCoins.delete(msg.coinId);
    else if (msg.type === 'coin_picked') { droppedCoins.delete(msg.coinId); if (msg.pickerId === clientId) spawnPopup(player.x + 16, player.y - 44, `+${ceilCoins(msg.value)} COINS`, '#fbbf24'); }
    else if (msg.type === 'item_spawn') upsertDroppedItem(msg.item);
    else if (msg.type === 'item_remove') droppedItems.delete(msg.dropId);
    else if (msg.type === 'item_picked') droppedItems.delete(msg.dropId);
    else if (msg.type === 'hit') { if (msg.targetId === clientId && !isDead && !isDying && !isSpawnProtected() && !isPlayerInSafeZone()) { tagCombat(); applyDamageToPlayer(Number(msg.amount) || 1, msg.damageType === 'magical' ? 'magical' : 'physical', msg.attackerId, msg.attackerName); publishPlayerState(true); } }
    else if (msg.type === 'kicked') { wsKicked = true; disconnectArenaSocket(); setAuthError(msg.reason || 'Signed in elsewhere.'); setAuthOpen(true); }
  };
  socket.onclose = () => { if (ws === socket) { wsConnected = false; setPingDisplay(null); if (document.visibilityState === 'visible' && isLoggedIn) wsReconnectTimer = setTimeout(connectArenaSocket, 1200); updateLobbyStatus(); } };
}

function setAuthError(msg) { authStatusEl.textContent = msg; authStatusEl.classList.toggle('error', Boolean(msg)); }
function shouldShowGoogleButton() { return !pendingGoogleAccount?.googleVerified || needGoogleReverifyForReset; }
function syncAuthStageUI() {
  const showGoogleBtn = shouldShowGoogleButton(), googleVerified = Boolean(pendingGoogleAccount?.googleVerified) && !needGoogleReverifyForReset, isReturning = Boolean(googleVerified && pendingGoogleAccount?.credentialsReady);
  googleBtnWrapEl.classList.toggle('hidden', !showGoogleBtn); credentialsSectionEl.classList.toggle('hidden', !googleVerified);
  if (isReturning && !resetPasswordMode) { usernameInputEl.value = pendingGoogleAccount.username || ''; usernameInputEl.readOnly = true; confirmPasswordGroupEl.classList.add('hidden'); forgotPasswordBtn.classList.remove('hidden'); credentialsSubmitBtn.textContent = 'Log In & Enter Town'; }
  else if (googleVerified) { usernameInputEl.readOnly = Boolean(isReturning); confirmPasswordGroupEl.classList.remove('hidden'); credentialsSubmitBtn.textContent = resetPasswordMode ? 'Save New Password' : 'Create Account & Enter Town'; }
  closeAuthBtn.classList.toggle('hidden', !isLoggedIn);
}
function syncHudClassInfo() { const w = getActiveWeapon(); classLabelEl.textContent = activeClass.name; weaponLabelEl.textContent = w.isUnarmed ? 'Fists (1 dmg)' : `${w.name} (${w.damage} ${w.damageType === 'magical' ? 'magic' : 'dmg'} · ${w.cooldown}s CD)`; syncClassModalUI(); syncBlockButtonUI(); refreshCursorState(); }
function refreshCursorState() { const w = getActiveWeapon(); document.body.classList.toggle('playing-ranged', !isAnyMenuOpen() && !touchMode && !isMeleeWeapon(w)); tabletControls.classList.toggle('hidden', !touchMode || isAnyMenuOpen()); renderHotbarUI(); renderQuestTrackerUI(); }
function closeSubMenus() { classMenuOpen = false; classMenuFromLogin = false; classMenuEl.classList.add('hidden'); invMenuOpen = false; invMenuEl.classList.add('hidden'); storeMenuOpen = false; storeMenuEl.classList.add('hidden'); questMenuOpen = false; questMenuEl.classList.add('hidden'); }
function setAuthOpen(open) { authOpen = Boolean(open || !isLoggedIn); authMenuEl.classList.toggle('hidden', !authOpen); if (authOpen) { closeSubMenus(); syncAuthStageUI(); requestAnimationFrame(() => renderGoogleButton()); } refreshCursorState(); }
function setInventoryOpen(open) { if (!isLoggedIn || authOpen || isDead || isDying || !hasChosenClass) return; invMenuOpen = Boolean(open); closeSubMenus(); if (invMenuOpen) renderInventoryUI(); invMenuEl.classList.toggle('hidden', !invMenuOpen); refreshCursorState(); }
function setStoreOpen(open, shopId = activeShopId) { if (!isLoggedIn || authOpen || isDead || isDying || !hasChosenClass) return; storeMenuOpen = Boolean(open); activeShopId = shopId; closeSubMenus(); if (storeMenuOpen) renderStoreUI(); storeMenuEl.classList.toggle('hidden', !storeMenuOpen); refreshCursorState(); }
function setQuestOpen(open) { if (!isLoggedIn || authOpen || isDead || isDying || !hasChosenClass) return; syncLocalQuestDay(); questMenuOpen = Boolean(open); closeSubMenus(); if (questMenuOpen) renderQuestUI(); questMenuEl.classList.toggle('hidden', !questMenuOpen); refreshCursorState(); }
function setClassMenuOpen(open, fromLogin = false) { if (open && !fromLogin && hasChosenClass && isInCombat()) { spawnPopup(player.x + 16, player.y - 38, `LOCKED (${getCombatRemainingSec()}s)`, '#f87171'); return; } classMenuOpen = Boolean(open); classMenuFromLogin = classMenuOpen && fromLogin; closeSubMenus(); if (classMenuOpen) syncClassModalUI(); classMenuEl.classList.toggle('hidden', !classMenuOpen); refreshCursorState(); }

function bindPasswordToggle(inputEl, btnEl) { if (!inputEl || !btnEl) return; btnEl.innerHTML = EYE_OPEN_SVG; btnEl.addEventListener('click', () => { const show = inputEl.type === 'password'; inputEl.type = show ? 'text' : 'password'; btnEl.innerHTML = show ? EYE_OFF_SVG : EYE_OPEN_SVG; }); }
bindPasswordToggle(passwordInputEl, togglePasswordBtn); bindPasswordToggle(confirmPasswordInputEl, toggleConfirmPasswordBtn);

function decodeJwtPayload(token) { const parts = String(token || '').split('.'); let b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/'); while (b64.length % 4 !== 0) b64 += '='; return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)))); }
function enterArenaAfterAuth(rawAcct) {
  clearTransientCombatState(); const acct = ensureInventoryShape(rawAcct); profile = acct; archerUnlocked = Boolean(acct.archerUnlocked); wizardUnlocked = Boolean(acct.wizardUnlocked); activeClass = CLASSES[acct.classId] || CLASSES.basic_swordsman; hasChosenClass = Boolean(acct.hasChosenClass);
  const qClean = sanitizeLocalQuests(acct.activeQuest, acct.completedQuests, acct.completedDayIST); activeQuest = qClean.activeQuest; completedQuests = qClean.completedQuests; completedDayIST = qClean.completedDayIST;
  player.x = SPAWN_POS.x; player.y = SPAWN_POS.y; player.level = acct.level || 1; player.xp = acct.xp || 0; player.xpToNext = getXpToNext(player.level); player.coins = ceilCoins(acct.coins); player.inventory = acct.inventory; player.equipped = acct.equipped; player.hotbar = acct.hotbar;
  syncMaxHpFromArmor(false); player.hp = player.maxHp; isLoggedIn = true; spawnProtectedUntil = Date.now() + SPAWN_PROTECTION_MS; wasSpawnProtected = true; clearLockoutState(); persistAccount(acct);
  updateXpUI(); updateCoinsUI(); syncHudClassInfo(); setAuthOpen(false); setClassMenuOpen(true, true); connectArenaSocket();
}

function handleGoogleCredentialResponse(response) {
  try {
    const info = decodeJwtPayload(response?.credential); const googleAccountId = `google_${info.sub}`, existing = loadAccounts()[googleAccountId]; freshGoogleVerified = true;
    const starter = createStarterInventory(existing?.classId || 'basic_swordsman');
    pendingGoogleAccount = { accountId: googleAccountId, email: info.email || '', googleVerified: true, username: existing?.username || info.given_name || '', passwordHash: existing?.passwordHash || '', passwordSalt: existing?.passwordSalt || '', credentialsReady: Boolean(existing?.passwordHash && existing?.username), classId: existing?.classId || 'basic_swordsman', hasChosenClass: Boolean(existing?.hasChosenClass), archerUnlocked: Boolean(existing?.archerUnlocked), wizardUnlocked: Boolean(existing?.wizardUnlocked), level: existing?.level || 1, xp: existing?.xp || 0, coins: ceilCoins(existing?.coins), inventory: existing?.inventory || starter.inventory, equipped: existing?.equipped || starter.equipped, hotbar: existing?.hotbar || Array(HOTBAR_SLOTS).fill(null) };
    usernameInputEl.value = pendingGoogleAccount.username; setAuthOpen(true);
  } catch { setAuthError('Could not process Google sign-in.'); }
}

function renderGoogleButton() { if (!GOOGLE_CLIENT_ID || !authOpen || !shouldShowGoogleButton() || !window.google?.accounts?.id) return; if (!googleInitialized) { window.google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: handleGoogleCredentialResponse, ux_mode: 'popup' }); googleInitialized = true; } googleBtnWrapEl.innerHTML = ''; window.google.accounts.id.renderButton(googleBtnWrapEl, { type: 'standard', theme: 'outline', size: 'large', width: 280 }); }
function initGoogleSignIn(attempts = 0) { if (googleRenderRetryTimer) clearTimeout(googleRenderRetryTimer); if (window.google?.accounts?.id) renderGoogleButton(); else if (attempts < 60 && !googleScriptFailed) googleRenderRetryTimer = setTimeout(() => initGoogleSignIn(attempts + 1), 200); }

credentialsSubmitBtn.addEventListener('click', async () => {
  const accounts = loadAccounts(), existing = pendingGoogleAccount ? accounts[pendingGoogleAccount.accountId] : null, isReturning = Boolean(existing?.passwordHash && existing?.username);
  if (!pendingGoogleAccount?.googleVerified) { setAuthError('Sign in with Google first.'); return; }
  const password = passwordInputEl.value;
  if (isReturning && !resetPasswordMode) {
    if (!password || (await hashPassword(password, existing.passwordSalt)) !== existing.passwordHash) { recordFailedAttempt(); setAuthError('Incorrect password.'); return; }
    enterArenaAfterAuth({ ...existing, googleVerified: true, credentialsReady: true }); return;
  }
  const cleanedName = usernameInputEl.value.trim().replace(/\s+/g, ' ');
  if (cleanedName.length < 2 || password.length < 6 || password !== confirmPasswordInputEl.value) { setAuthError('Valid username & matching passwords (6+) required.'); return; }
  const salt = crypto.randomUUID().slice(0, 12);
  const starter = createStarterInventory('basic_swordsman');
  enterArenaAfterAuth({ ...pendingGoogleAccount, username: cleanedName, passwordSalt: salt, passwordHash: await hashPassword(password, salt), credentialsReady: true, classId: 'basic_swordsman', hasChosenClass: false, inventory: starter.inventory, equipped: starter.equipped, hotbar: Array(HOTBAR_SLOTS).fill(null), completedDayIST: getTodayIST() });
});

document.querySelectorAll('.class-card').forEach((card) => {
  card.addEventListener('click', () => {
    if (!isLoggedIn || authOpen || isDead || isDying) return;
    const id = card.dataset.class; if (!CLASSES[id]) return;
    if (id === 'archer' && !archerUnlocked) { if (player.level < ARCHER_UNLOCK_LEVEL || player.coins < ARCHER_UNLOCK_COINS) { setClassMsg(`Archer needs LVL ${ARCHER_UNLOCK_LEVEL} & ${ARCHER_UNLOCK_COINS}c.`, true); return; } player.coins -= ARCHER_UNLOCK_COINS; archerUnlocked = true; }
    if (id === 'wizard' && !wizardUnlocked) { if (player.level < WIZARD_UNLOCK_LEVEL || player.coins < WIZARD_UNLOCK_COINS) { setClassMsg(`Wizard needs LVL ${WIZARD_UNLOCK_LEVEL} & ${WIZARD_UNLOCK_COINS}c.`, true); return; } player.coins -= WIZARD_UNLOCK_COINS; wizardUnlocked = true; }
    const prev = activeClass.id, isChange = id !== prev; activeClass = CLASSES[id]; hasChosenClass = true;
    if (isChange || player.inventory.length === 0) swapStarterGearLocally(prev, id);
    syncMaxHpFromArmor(false); player.hp = player.maxHp;
    sendWs({ type: 'change_class', classId: id, initialPick: !hasChosenClass });
    saveProgressToProfile(); updateCoinsUI(); syncHudClassInfo(); publishPlayerState(true); setClassMenuOpen(false);
  });
});

openInvBtn.addEventListener('click', () => setInventoryOpen(!invMenuOpen));
closeInvBtn.addEventListener('click', () => setInventoryOpen(false));
closeStoreBtn.addEventListener('click', () => setStoreOpen(false));
closeQuestBtn.addEventListener('click', () => setQuestOpen(false));
closeMenuBtn.addEventListener('click', () => setClassMenuOpen(false));
openClassBtn.addEventListener('click', () => setClassMenuOpen(true, false));
openAuthBtn.addEventListener('click', () => setAuthOpen(true));
interactPromptEl.addEventListener('click', () => { if (nearShop) setStoreOpen(true, nearShop.id); else if (nearQuestMaster) setQuestOpen(true); });

respawnBtn.addEventListener('click', () => {
  isDead = false; isDying = false; combatUntil = 0; speedBoostUntil = 0; player.webHp = 0; deathMenuEl.classList.add('hidden');
  player.x = SPAWN_POS.x; player.y = SPAWN_POS.y; syncMaxHpFromArmor(false); player.hp = player.maxHp;
  spawnProtectedUntil = Date.now() + SPAWN_PROTECTION_MS; wasSpawnProtected = true;
  sendWs({ type: 'respawn' }); ensureOwnedGearEquippedLocally(); saveProgressToProfile(); updateHpUI(); syncHudClassInfo(); publishPlayerState(true);
});

function triggerBlock() { if (isAnyMenuOpen() || player.blockTimer > 0 || player.blockCooldownTimer > 0) return; player.blockTimer = BLOCK_DURATION_SEC; input.block = true; syncBlockButtonUI(); publishPlayerState(true); }

function spawnPopup(x, y, text, color) { damagePopups.push({ x, y, text, color, life: 1.0, maxLife: 1.0 }); }
function spawnBurst(x, y, radius, color) { spellBursts.push({ x, y, radius, color, life: 0.28, maxLife: 0.28 }); }
function gainXP(amount) { player.xp += Math.floor(amount); while (player.xp >= player.xpToNext) { player.xp -= player.xpToNext; player.level += 1; player.xpToNext = getXpToNext(player.level); } saveProgressToProfile(); updateXpUI(); }

function applyDamageToPlayer(rawAmount, damageType = 'physical', attackerId = '', attackerName = '') {
  if (isDead || isDying || isPlayerInSafeZone() || isSpawnProtected()) return;
  const armor = getActiveArmor();
  let dmg = rawAmount * (1 - (damageType === 'magical' ? armor.magicalReduction || 0 : armor.physicalReduction || 0));
  if (isBlockingNow()) dmg *= 1 - getShieldReductionPct(player.level) / 100;
  dmg = Math.max(0, Math.round(dmg * 10) / 10);
  player.hp = Math.max(0, Math.round((player.hp - dmg) * 10) / 10); player.hurtFlashTimer = 0.16;
  if (attackerId) { lastAttackerId = attackerId; lastAttackerName = attackerName; lastAttackerAt = Date.now(); }
  updateHpUI(); spawnPopup(player.x + 16, player.y - 36, `-${dmg}`, '#f87171');
  if (player.hp <= 0) { isDead = true; combatUntil = 0; speedBoostUntil = 0; deathKillerEl.textContent = `Defeated by ${attackerName || 'Wilderness'}`; deathMenuEl.classList.remove('hidden'); sendWs({ type: 'died', killerId: attackerId }); }
}

const keyMap = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape') { closeSubMenus(); return; }
  if (e.code === 'KeyE' && isLoggedIn && !authOpen && !isDead && hasChosenClass) {
    if (invMenuOpen || storeMenuOpen || questMenuOpen) closeSubMenus();
    else if (nearShop) setStoreOpen(true, nearShop.id);
    else if (nearQuestMaster) setQuestOpen(true);
    else setInventoryOpen(true);
    return;
  }
  if (e.code === 'KeyC' && isLoggedIn && !authOpen && !isDead) { setClassMenuOpen(!classMenuOpen, false); return; }
  if (!isAnyMenuOpen() && /^Digit[1-5]$/.test(e.code)) { activateHotbarSlot(Number(e.code.slice(5)) - 1); return; }
  if (isAnyMenuOpen()) return;
  if (keyMap[e.code]) input[keyMap[e.code]] = true;
  if (e.code === 'Space') { e.preventDefault(); input.attack = true; }
  if (e.code === 'KeyH') showHitboxes = !showHitboxes;
});
window.addEventListener('keyup', (e) => { if (keyMap[e.code]) input[keyMap[e.code]] = false; if (e.code === 'Space') input.attack = false; });
window.addEventListener('mousemove', (e) => { const r = canvas.getBoundingClientRect(); mouseWorldX = (e.clientX - r.left - viewTransform.offsetX) / viewTransform.scale; mouseWorldY = (e.clientY - r.top - viewTransform.offsetY) / viewTransform.scale; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('mousedown', (e) => { if (isAnyMenuOpen()) return; if (e.button === 0 && !isBlockingNow()) input.attack = true; if (e.button === 2) triggerBlock(); });
window.addEventListener('mouseup', (e) => { if (e.button === 0) input.attack = false; });
function resizeCanvas() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
resizeCanvas(); window.addEventListener('resize', resizeCanvas);

function getObstacleBoxes() { return [...SHOPS.map((s) => ({ x: s.x, y: s.y, w: s.w, h: s.h })), { x: QUEST_MASTER.x, y: QUEST_MASTER.y, w: QUEST_MASTER.w, h: QUEST_MASTER.h }, ...TREES.map((t) => getHitbox(t)), ...RUIN_PILLARS, ...ROCKS.map((r) => getHitbox(r))]; }
function getSolidBoxes() { return [...getObstacleBoxes(), getHitbox(dummy)]; }
function getAttackBox() { const cx = player.x + 16, cy = player.y + 20, r = getActiveWeapon().range, a = getSwordsmanAngle({ facing: player.facing, aimAngle: player.aimAngle, useAimAngle: touchMode && hasTouchAimed }); return { x: cx + Math.cos(a) * (r * 0.52) - 24, y: cy + Math.sin(a) * (r * 0.52) - 24, w: 48, h: 48 }; }
function getShotAngle() { return touchMode && hasTouchAimed ? touchAimAngle : player.aimAngle; }

function fireArrow(chargeSec) {
  const w = getActiveWeapon(); if (!isBowWeapon(w) || isDead || isSpawnProtected() || isBlockingNow() || isPlayerInSafeZone()) return;
  const maxC = w.maxChargeSec || 2.5, clamped = Math.min(maxC, Math.max(0, chargeSec)), dmg = Math.round(w.damage * (1 + clamped * 0.08) * 100) / 100;
  if (player.webHp > 0) { damageOwnWeb(dmg); player.cooldownTimer = w.cooldown; return; }
  const a = getShotAngle(), speed = 360 + (clamped / maxC) * 260;
  const proj = { kind: 'arrow', x: player.x + 16, y: player.y + 20, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, angle: a, damage: dmg, damageType: 'physical', radius: 5, pierceLeft: w.pierceCount || 0, hitMobIds: [], traveled: 0, maxDist: getBowRange(w, clamped) };
  projectiles.push(proj); publishProjectile(proj); player.cooldownTimer = w.cooldown;
}

function castStaffSpell() {
  const w = getActiveWeapon(); if (!isStaffWeapon(w) || isDead || isSpawnProtected() || isBlockingNow() || isPlayerInSafeZone()) return;
  if (player.webHp > 0) { damageOwnWeb(w.damage); player.cooldownTimer = w.cooldown; return; }
  const a = getShotAngle();
  const proj = { kind: w.projectileKind || 'arcane_bolt', x: player.x + 16 + Math.cos(a) * 14, y: player.y + 20 + Math.sin(a) * 14, vx: Math.cos(a) * 335, vy: Math.sin(a) * 335, angle: a, damage: w.damage, damageType: 'magical', radius: 7, splashRadius: w.splashRadius || 48, pierceLeft: 0, hitMobIds: [], traveled: 0, maxDist: w.range };
  projectiles.push(proj); publishProjectile(proj); player.cooldownTimer = w.cooldown;
}

function update(dt) {
  for (let i = spellBursts.length - 1; i >= 0; i -= 1) { spellBursts[i].life -= dt; if (spellBursts[i].life <= 0) spellBursts.splice(i, 1); }
  for (let i = damagePopups.length - 1; i >= 0; i -= 1) { damagePopups[i].y -= 30 * dt; damagePopups[i].life -= dt; if (damagePopups[i].life <= 0) damagePopups.splice(i, 1); }
  if (player.hurtFlashTimer > 0) player.hurtFlashTimer = Math.max(0, player.hurtFlashTimer - dt);
  updateCombatBadgeUI();
  questCountdownTimer += dt; if (questCountdownTimer >= 1) { questCountdownTimer = 0; syncLocalQuestDay(); if (questMenuOpen && !activeQuest) questStatusPillEl.textContent = `Reset ${formatCountdown(getMsUntilNextISTMidnight())}`; }
  const zInfo = getZoneInfo(player.x + 16, player.y + 20); zoneLabelEl.textContent = zInfo.label; zoneLabelEl.classList.toggle('danger', zInfo.danger);

  const posA = Math.min(1, dt * 16), mobA = Math.min(1, dt * 12);
  for (const rp of remotePlayers.values()) { if (rp.dead) continue; rp.renderX = (rp.renderX ?? rp.x) + (rp.x - (rp.renderX ?? rp.x)) * posA; rp.renderY = (rp.renderY ?? rp.y) + (rp.y - (rp.renderY ?? rp.y)) * posA; }
  for (const m of mobs.values()) { if (!m.alive) { m.deathFade = Math.max(0, (m.deathFade || 0) - dt); continue; } m.renderX = (m.renderX ?? m.x) + (m.x - (m.renderX ?? m.x)) * mobA; m.renderY = (m.renderY ?? m.y) + (m.y - (m.renderY ?? m.y)) * mobA; m.hopPhase = (m.hopPhase || 0) + 6 * dt; if (m.hurtTimer > 0) m.hurtTimer = Math.max(0, m.hurtTimer - dt); }

  nearShop = null; nearQuestMaster = false;
  if (isLoggedIn && !isDead) {
    const px = player.x + 16, py = player.y + 20;
    for (const s of SHOPS) if (Math.hypot(px - s.doorX, py - s.doorY) <= s.interactRadius) { nearShop = s; break; }
    if (!nearShop && Math.hypot(px - QUEST_MASTER.standX, py - QUEST_MASTER.standY) <= QUEST_MASTER.interactRadius) nearQuestMaster = true;
  }
  if (nearShop && !isAnyMenuOpen()) { interactPromptEl.classList.remove('hidden'); interactPromptEl.innerHTML = `Press <strong>E</strong> to open ${nearShop.name}`; }
  else if (nearQuestMaster && !isAnyMenuOpen()) { interactPromptEl.classList.remove('hidden'); interactPromptEl.innerHTML = `Press <strong>E</strong> to talk to Quest Master`; }
  else interactPromptEl.classList.add('hidden');

  if (isAnyMenuOpen()) return;
  if (player.cooldownTimer > 0) player.cooldownTimer = Math.max(0, player.cooldownTimer - dt);
  if (player.blockTimer > 0) { player.blockTimer -= dt; if (player.blockTimer <= 0) { player.blockTimer = 0; input.block = false; player.blockCooldownTimer = BLOCK_COOLDOWN_SEC; publishPlayerState(true); } }
  else if (player.blockCooldownTimer > 0) player.blockCooldownTimer = Math.max(0, player.blockCooldownTimer - dt);
  syncBlockButtonUI();

  const shieldedNow = isSpawnProtected(), inSafeZone = isPlayerInSafeZone();
  if (wasSpawnProtected && !shieldedNow) { wasSpawnProtected = false; publishPlayerState(true); }
  player.aimAngle = Math.atan2(mouseWorldY - (player.y + 20), mouseWorldX - (player.x + 16));

  const w = getActiveWeapon();
  if (inSafeZone) cdLabelEl.textContent = 'Safe Town';
  else if (player.webHp > 0) cdLabelEl.textContent = `Webbed (${player.webHp} HP)`;
  else if (player.cooldownTimer > 0) cdLabelEl.textContent = `CD ${player.cooldownTimer.toFixed(1)}s`;
  else if (isSpeedBoosted()) cdLabelEl.textContent = `SPEED +35% ${Math.ceil((speedBoostUntil - Date.now()) / 1000)}s`;
  else cdLabelEl.textContent = 'Ready';

  if (!inSafeZone && !shieldedNow && !isBlockingNow()) {
    if (isMeleeWeapon(w)) {
      if (input.attack && player.swingTimer <= 0 && player.cooldownTimer <= 0) { player.swingTimer = 0.2; player.cooldownTimer = w.cooldown; player.hitAppliedThisSwing = false; publishPlayerState(true); }
      if (player.swingTimer > 0) {
        if (!player.hitAppliedThisSwing) {
          if (player.webHp > 0) { damageOwnWeb(w.damage); player.hitAppliedThisSwing = true; }
          else {
            const atk = getAttackBox(); let did = false;
            if (rectsOverlap(atk, getHurtbox(dummy))) { did = true; dummy.hurtTimer = 0.14; spawnPopup(dummy.x + 16, dummy.y - 6, `-${w.damage}`, '#facc15'); }
            for (const m of mobs.values()) { if (!m.alive) continue; const r = (MOB_VISUALS[m.typeKey] || MOB_VISUALS.slime_E).radius; if (rectsOverlap(atk, { x: (m.renderX ?? m.x) - r, y: (m.renderY ?? m.y) - r, w: r * 2, h: r * 2 })) { did = true; publishMobHit(m, w.damage, w.damageType, 'melee'); } }
            if (did) player.hitAppliedThisSwing = true;
          }
        }
        player.swingTimer = Math.max(0, player.swingTimer - dt);
      }
    } else if (isBowWeapon(w)) {
      if (input.attack && player.cooldownTimer <= 0) player.chargeSec = Math.min(w.maxChargeSec || 2.5, player.chargeSec + dt);
      else if (player.wasAttackHeld && !input.attack && player.chargeSec > 0 && player.cooldownTimer <= 0) { fireArrow(player.chargeSec); player.chargeSec = 0; }
      else if (!input.attack) player.chargeSec = 0;
    } else if (isStaffWeapon(w) && input.attack && player.cooldownTimer <= 0) castStaffSpell();
  }
  player.wasAttackHeld = input.attack;

  const obstacles = getObstacleBoxes();
  for (let i = projectiles.length - 1; i >= 0; i -= 1) {
    const pr = projectiles[i], prevX = pr.x, prevY = pr.y;
    pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.traveled += Math.hypot(pr.vx * dt, pr.vy * dt);
    const isSpell = pr.kind !== 'arrow';
    if (isPointInSafeZone(pr.x, pr.y, 0)) { projectiles.splice(i, 1); continue; }
    let removeProj = false;
    for (const m of mobs.values()) {
      if (!m.alive || (pr.hitMobIds && pr.hitMobIds.includes(m.id))) continue;
      const r = (MOB_VISUALS[m.typeKey] || MOB_VISUALS.slime_E).radius;
      if (segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect({ x: (m.renderX ?? m.x) - r, y: (m.renderY ?? m.y) - r, w: r * 2, h: r * 2 }, pr.radius))) {
        publishMobHit(m, pr.damage, pr.damageType, 'projectile');
        if (isSpell) { triggerSpellSplash(pr, m.id); removeProj = true; break; }
        if ((pr.pierceLeft || 0) > 0) { pr.pierceLeft -= 1; pr.hitMobIds.push(m.id); spawnPopup(m.renderX ?? m.x, (m.renderY ?? m.y) - 38, 'PIERCE!', '#facc15'); }
        else { removeProj = true; break; }
      }
    }
    if (removeProj || obstacles.some((o) => segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect(o, pr.radius * 0.5))) || pr.traveled >= pr.maxDist || pr.x < WORLD_BORDER.x || pr.x > WORLD_BORDER.x + WORLD_BORDER.w || pr.y < WORLD_BORDER.y || pr.y > WORLD_BORDER.y + WORLD_BORDER.h) {
      if (isSpell && !removeProj) triggerSpellSplash(pr, '');
      projectiles.splice(i, 1);
    }
  }

  const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0), dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const armorSpeedMult = Number(getActiveArmor().speedMult) || 1;
  const moveSpeed = (isBlockingNow() ? activeClass.speed * 0.55 : activeClass.speed) * armorSpeedMult * (isSpeedBoosted() ? SPEED_POTION_MULT : 1);
  const solids = getSolidBoxes();
  player.vx = 0; player.vy = 0;
  if (player.webHp <= 0 && (dx !== 0 || dy !== 0)) {
    player.facing = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    const len = Math.hypot(dx, dy), dirX = dx / len, dirY = dy / len, combatLocked = isInCombat();
    const canOccupy = (nx, ny) => {
      const box = getHitbox({ ...player, x: nx, y: ny });
      if (box.x < WORLD_BORDER.x + 2 || box.x + box.w > WORLD_BORDER.x + WORLD_BORDER.w - 2 || box.y < WORLD_BORDER.y + 2 || box.y + box.h > WORLD_BORDER.y + WORLD_BORDER.h - 2) return false;
      if (combatLocked && isPointInSafeZone(nx + 16, ny + 20, 4)) { if (Date.now() - lastSafeBlockWarnAt > 1200) { lastSafeBlockWarnAt = Date.now(); spawnPopup(player.x + 16, player.y - 38, 'COMBAT: NO SAFE ZONE', '#f87171'); } return false; }
      return !solids.some((s) => rectsOverlap(box, s));
    };
    const nx = player.x + dirX * moveSpeed * dt; if (canOccupy(nx, player.y)) { player.x = nx; player.vx = dirX * moveSpeed; }
    const ny = player.y + dirY * moveSpeed * dt; if (canOccupy(player.x, ny)) { player.y = ny; player.vy = dirY * moveSpeed; }
    player.walkPhase += (isSpeedBoosted() ? 16 : 12) * dt;
  } else player.walkPhase = 0;

  mpSendTimer += dt; mpHeartbeatTimer += dt;
  if (mpHeartbeatTimer >= HEARTBEAT_INTERVAL_SEC) { mpHeartbeatTimer = 0; mpSendTimer = 0; publishPlayerState(true); }
  else if (mpSendTimer >= 0.05) { mpSendTimer = 0; publishPlayerState(false); }
}

function render(nowMs) {
  const eqW = getEquippedItem('weapon'), eqA = getEquippedItem('armor'), activeWeapon = getActiveWeapon();
  const state = { isLoggedIn, player, dummy, mobs, remotePlayers, droppedCoins, droppedItems, projectiles, spellBursts, damagePopups, nearShop, nearQuestMaster, hasActiveQuest: Boolean(activeQuest), questReady: isActiveQuestReady(), activeClass, activeWeapon, equippedWeaponId: eqW ? eqW.itemId : null, equippedArmorId: eqA ? eqA.itemId : null, isBlockingNow: isBlockingNow(), isSpawnProtected: isSpawnProtected(), speedBoosted: isSpeedBoosted(), inSafeZone: isPlayerInSafeZone(), inCombat: isInCombat(), isDying, isDead, deathAnimElapsed, username: profile?.username || '', touchMode, hasTouchAimed, aimStickPulled, shotAngle: getShotAngle(), anyMenuOpen: isAnyMenuOpen(), mouseWorldX, mouseWorldY, showHitboxes, solids: getSolidBoxes(), attackBox: player.swingTimer > 0 && isMeleeWeapon(activeWeapon) ? getAttackBox() : null };
  viewTransform = renderWorld(ctx, canvas, state, nowMs);
  renderMinimap(minimapCtx, minimapCanvas, state);
}

if (profile) {
  profile = ensureInventoryShape(profile); archerUnlocked = Boolean(profile.archerUnlocked); wizardUnlocked = Boolean(profile.wizardUnlocked); activeClass = CLASSES[profile.classId] || CLASSES.basic_swordsman;
  player.level = profile.level || 1; player.xp = profile.xp || 0; player.xpToNext = getXpToNext(player.level); player.coins = ceilCoins(profile.coins); player.inventory = profile.inventory; player.equipped = profile.equipped; player.hotbar = profile.hotbar;
  activeQuest = profile.activeQuest; completedQuests = profile.completedQuests; completedDayIST = profile.completedDayIST;
  syncMaxHpFromArmor(false); player.hp = player.maxHp;
}
updateXpUI(); updateCoinsUI(); updateCombatBadgeUI(); syncHudClassInfo(); syncAuthStageUI(); renderHotbarUI(); renderQuestTrackerUI();
if (isLoggedIn) { setAuthOpen(false); setClassMenuOpen(true, true); spawnProtectedUntil = Date.now() + SPAWN_PROTECTION_MS; wasSpawnProtected = true; connectArenaSocket(); }
else { setAuthOpen(true); updateLobbyStatus(); }
initGoogleSignIn(0);

let lastTime = performance.now();
function loop(nowMs) { const dt = Math.min(0.05, (nowMs - lastTime) / 1000); lastTime = nowMs; update(dt); render(nowMs); requestAnimationFrame(loop); }
requestAnimationFrame(loop);
