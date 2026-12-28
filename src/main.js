import './style.css';

const ACTIVE_SESSION_KEY = 'pj0_active_session_v2';
const ACCOUNTS_KEY = 'pj0_accounts_v2';
const TAKEN_USERNAMES_KEY = 'pj0_taken_usernames_v2';
const LOCKOUT_KEY = 'pj0_login_lockout_v1';
const TAB_ID_KEY = 'pj0_tab_id_v1';

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
const ARENA_WS_URL = (
  import.meta.env.VITE_ARENA_WS_URL ||
  'wss://rpgreborn-arena.rpgreborn-arena.workers.dev/ws'
).trim();

const MAX_LOGIN_ATTEMPTS = 7;
const LOCKOUT_DURATION_MS = 5 * 60 * 1000;
const SPAWN_PROTECTION_MS = 3000;
const BLOCK_DURATION_SEC = 0.75;
const BLOCK_COOLDOWN_SEC = 1.0;
const SHIELD_CAP_PCT = 35;
const COMBAT_TAG_MS = 30000;
const DEATH_ANIM_SEC = 0.85;
const REMOTE_DEATH_ANIM_SEC = 1.1;
const STALE_PLAYER_MS = 45000;
const HEARTBEAT_INTERVAL_SEC = 2.5;
const KILL_CREDIT_WINDOW_MS = 30000;

const EYE_OPEN_SVG =
  '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF_SVG =
  '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a21.77 21.77 0 0 1 5.06-5.94"/><path d="M9.9 4.24A10.94 10.94 0 0 1 12 5c7 0 11 7 11 7a21.77 21.77 0 0 1-3.17 4.49"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

const CLASSES = {
  basic_swordsman: {
    id: 'basic_swordsman',
    name: 'Basic Swordsman',
    speed: 235,
    armor: { name: 'Leather Armor', physicalReduction: 0.02, magicalReduction: 0.0 },
    weapon: { name: 'Wooden Sword', damage: 3, damageType: 'physical', cooldown: 1.0, range: 46 },
    blockColor: 'rgba(96, 165, 250, 0.92)',
  },
  archer: {
    id: 'archer',
    name: 'Archer',
    speed: 195,
    armor: { name: 'Leather Armor', physicalReduction: 0.02, magicalReduction: 0.0 },
    weapon: {
      name: 'Wooden Bow',
      damage: 3,
      damageType: 'physical',
      cooldown: 3.0,
      maxChargeSec: 3.0,
      minRange: 110,
      maxRange: 275,
    },
    blockColor: 'rgba(96, 165, 250, 0.92)',
  },
  wizard: {
    id: 'wizard',
    name: 'Wizard',
    speed: 160,
    armor: { name: 'Apprentice Robe', physicalReduction: 0.0, magicalReduction: 0.05 },
    weapon: { name: 'Oak Staff', damage: 3.5, damageType: 'magical', cooldown: 2.0, range: 235, splashRadius: 34 },
    blockColor: 'rgba(192, 132, 252, 0.92)',
  },
};

const SLIME_TIERS = {
  E: {
    tier: 'E',
    name: 'Slime',
    maxHp: 25,
    damage: 3,
    xpReward: 8,
    coinDrop: 1,
    radius: 13,
    bodyColor: '#4ade80',
    rimColor: '#166534',
    glossColor: '#dcfce7',
    badgeBg: '#334155',
    badgeText: '#e2e8f0',
  },
};

// Harder RPG curve: Lv 1->2 = 100 XP, 2->3 = 283, 3->4 = 520, 4->5 = 800, 5->6 = 1118
function getXpToNext(level) {
  const safeLvl = Math.max(1, Math.floor(Number(level) || 1));
  return Math.round(100 * Math.pow(safeLvl, 1.5));
}

function getTotalXp(level, xp) {
  const safeLvl = Math.max(1, Math.floor(Number(level) || 1));
  let total = 0;
  for (let l = 1; l < safeLvl; l += 1) {
    total += getXpToNext(l);
  }
  return total + Math.max(0, Math.floor(Number(xp) || 0));
}

function getShieldReductionPct(level) {
  return Math.min(SHIELD_CAP_PCT, 10 + Math.max(0, Math.floor(Number(level) || 1) - 1));
}

function getHpBarColor(ratio) {
  if (ratio > 0.5) return '#4ade80';
  if (ratio > 0.25) return '#facc15';
  return '#f87171';
}

function readJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback));
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getOrCreateTabId() {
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

async function hashPassword(password, salt) {
  const enc = new TextEncoder();
  const data = enc.encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function getLockoutState() {
  const state = readJson(LOCKOUT_KEY, { attempts: 0, lockedUntil: 0 });
  if (state.lockedUntil && Date.now() >= state.lockedUntil) {
    const reset = { attempts: 0, lockedUntil: 0 };
    writeJson(LOCKOUT_KEY, reset);
    return reset;
  }
  return state;
}

function recordFailedAttempt() {
  const state = getLockoutState();
  const attempts = state.attempts + 1;
  const lockedUntil = attempts >= MAX_LOGIN_ATTEMPTS ? Date.now() + LOCKOUT_DURATION_MS : 0;
  const next = { attempts, lockedUntil };
  writeJson(LOCKOUT_KEY, next);
  return next;
}

function clearLockoutState() {
  writeJson(LOCKOUT_KEY, { attempts: 0, lockedUntil: 0 });
}

function formatDuration(ms) {
  const totalSec = Math.max(1, Math.ceil(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return min > 0 ? `${min}m ${sec}s` : `${sec}s`;
}

function normalizeUsername(name) {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

function loadAccounts() {
  return readJson(ACCOUNTS_KEY, {});
}

function saveAccounts(accounts) {
  writeJson(ACCOUNTS_KEY, accounts);
}

function loadTakenUsernames() {
  return readJson(TAKEN_USERNAMES_KEY, {});
}

function saveTakenUsernames(registry) {
  writeJson(TAKEN_USERNAMES_KEY, registry);
}

function loadAuthenticatedProfile() {
  const session = readJson(ACTIVE_SESSION_KEY, null);
  const accounts = loadAccounts();
  if (session?.accountId && accounts[session.accountId] && accounts[session.accountId].googleVerified) {
    return accounts[session.accountId];
  }
  return null;
}

function persistAccount(acct) {
  const accounts = loadAccounts();
  accounts[acct.accountId] = acct;
  saveAccounts(accounts);
  writeJson(ACTIVE_SESSION_KEY, { accountId: acct.accountId });
}

let profile = loadAuthenticatedProfile();
let pendingGoogleAccount = profile ? { ...profile } : null;
let activeClass = CLASSES[profile?.classId] || CLASSES.basic_swordsman;
let hasChosenClass = Boolean(profile?.credentialsReady && profile?.hasChosenClass);

let isLoggedIn = Boolean(profile?.googleVerified && profile?.credentialsReady);
let authOpen = !isLoggedIn;
let classMenuOpen = false;
let isDying = false;
let isDead = false;
let deathAnimElapsed = 0;
let pendingDeathSummary = null;
let spawnProtectedUntil = 0;
let wasSpawnProtected = false;
let combatUntil = 0;

let lastAttackerId = '';
let lastAttackerName = '';
let lastAttackerAt = 0;

let freshGoogleVerified = false;
let resetPasswordMode = false;
let needGoogleReverifyForReset = false;

export const input = { up: false, down: false, left: false, right: false, attack: false, block: false };

let showHitboxes = false;
let mouseWorldX = 480;
let mouseWorldY = 270;
let viewTransform = { scale: 1, offsetX: 0, offsetY: 0 };
let touchAimAngle = 0;
let hasTouchAimed = false;
let touchAimActive = false;
let aimStickPulled = false;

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
  return !isLoggedIn || authOpen || classMenuOpen || isDead || isDying;
}

function isTabletOrTouchDevice() {
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const hasTouch = navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
  return coarsePointer && hasTouch;
}

function getSwordsmanAngle(p) {
  if (p.useAimAngle && Number.isFinite(p.aimAngle)) {
    return p.aimAngle;
  }
  return { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[p.facing || 'right'];
}

const tabletControls = document.getElementById('tablet-controls');
const btnBlock = document.getElementById('btn-block');
const touchMode = isTabletOrTouchDevice();

const app = document.querySelector('#app');
app.innerHTML = `
  <div style="position:relative; width:100%; height:100%;">
    <div id="combat-badge" class="hidden" style="position:fixed; top:46px; left:12px; padding:5px 10px; background:rgba(127,29,29,0.92); border:1px solid #f87171; border-radius:6px; font-size:10.5px; font-weight:700; color:#fecaca; z-index:20; white-space:nowrap; box-shadow:0 6px 16px rgba(0,0,0,0.4);">
      PvP/Combat: 30s
    </div>

    <div class="hud-top-right">
      <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:5px;">
        <span id="class-label" style="color:#38bdf8; font-weight:700;">${activeClass.name}</span>
        <span id="hp-text" style="white-space:nowrap;">100 / 100</span>
      </div>
      <div style="width:100%; height:10px; background:#1e293b; border:1px solid #64748b; border-radius:4px; overflow:hidden; margin-bottom:6px;">
        <div id="hp-fill" style="width:100%; height:100%; background:linear-gradient(90deg,#16a34a,#4ade80);"></div>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:10.5px; color:#facc15; margin-bottom:3px;">
        <span id="level-text">LVL 1</span>
        <span id="xp-text" style="white-space:nowrap;">XP 0 / 100</span>
      </div>
      <div style="width:100%; height:7px; background:#1e293b; border:1px solid #64748b; border-radius:4px; overflow:hidden; margin-bottom:6px;">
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

const combatBadgeEl = document.getElementById('combat-badge');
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

const classMenuEl = document.getElementById('class-menu');
const closeMenuBtn = document.getElementById('close-menu-btn');
const openClassBtn = document.getElementById('open-class-btn');
const openAuthBtn = document.getElementById('open-auth-btn');
const mpStatusEl = document.getElementById('mp-status');

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const VIEW_W = 960;
const VIEW_H = 540;
const TILE = 32;
const BORDER = { x: 32, y: 62, w: VIEW_W - 64, h: VIEW_H - 94 };

const trees = [
  { x: 185, y: 120, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 320, y: 315, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 565, y: 135, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 705, y: 335, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
  { x: 455, y: 225, w: 76, h: 96, hit: { ox: 24, oy: 72, w: 28, h: 18 } },
];
const rocks = [
  { x: 265, y: 205, w: 34, h: 24, hit: { ox: 5, oy: 9, w: 24, h: 12 } },
  { x: 655, y: 255, w: 38, h: 26, hit: { ox: 6, oy: 10, w: 26, h: 12 } },
];
const dummy = {
  x: 520, y: 256, w: 32, h: 42,
  hit: { ox: 8, oy: 24, w: 16, h: 16 },
  hurt: { ox: 5, oy: 2, w: 22, h: 38 },
  hurtTimer: 0,
};
const player = {
  x: 200, y: 256, vx: 0, vy: 0, w: 32, h: 40,
  hit: { ox: 8, oy: 26, w: 16, h: 11 },
  hurt: { ox: 6, oy: 4, w: 20, h: 34 },
  facing: 'right', aimAngle: 0, hp: 100, maxHp: 100,
  level: 1, xp: 0, xpToNext: getXpToNext(1), coins: 0,
  walkPhase: 0, swingTimer: 0, cooldownTimer: 0, chargeSec: 0,
  blockTimer: 0, blockCooldownTimer: 0, hurtFlashTimer: 0,
  wasAttackHeld: false, hitAppliedThisSwing: false,
};

const projectiles = [];
const spellBursts = [];
const damagePopups = [];
const slimes = new Map();
const droppedCoins = new Map();
const remotePlayers = new Map();

const clientId = getOrCreateTabId();
let ws = null;
let wsReconnectTimer = null;
let wsPingTimer = null;
let wsConnected = false;
let wsKicked = false;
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

function saveProgressToProfile() {
  if (!profile) return;
  profile = {
    ...profile,
    classId: activeClass.id,
    hasChosenClass,
    level: player.level,
    xp: player.xp,
    xpToNext: player.xpToNext,
    coins: player.coins,
  };
  persistAccount(profile);
}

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
  coinsLabelEl.textContent = `Coins: ${player.coins}`;
}

function updateCombatBadgeUI() {
  const rem = getCombatRemainingSec();
  if (rem > 0 && isLoggedIn && !isDead && !isDying) {
    combatBadgeEl.classList.remove('hidden');
    combatBadgeEl.textContent = `PvP/Combat: ${rem}s (Leaving = Death)`;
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
    mpStatusEl.textContent = 'Sign in required to enter Arena';
    return;
  }
  if (!ARENA_WS_URL) {
    mpStatusEl.textContent = 'Arena unavailable (missing VITE_ARENA_WS_URL)';
    return;
  }
  if (wsKicked) {
    mpStatusEl.textContent = 'Signed in on another device';
    return;
  }
  if (!wsConnected) {
    mpStatusEl.textContent = mpLastError ? `Arena · ${mpLastError}` : 'Connecting to Arena WS...';
    return;
  }
  pruneStaleRemotePlayers();
  const stateTxt = isDead || isDying ? ' · Dead' : isSpawnProtected() ? ' · Shield 3s' : '';
  const pingTxt = mpPingMs != null ? ` · ${Math.round(mpPingMs)}ms` : '';
  mpStatusEl.textContent = `Global Arena · ${remotePlayers.size + 1} online${pingTxt}${stateTxt}`;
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
    deathAnim: becameDead ? 0 : rp.dead ? (prev?.deathAnim ?? REMOTE_DEATH_ANIM_SEC) : 0,
    updatedAt: Date.now(),
  });
}

function upsertSlime(s) {
  if (!s || !s.id) return;
  const prev = slimes.get(s.id);
  slimes.set(s.id, {
    ...prev,
    ...s,
    renderX: prev?.renderX ?? s.x,
    renderY: prev?.renderY ?? s.y,
    hopPhase: prev?.hopPhase ?? Math.random() * Math.PI * 2,
    hurtTimer: prev?.hurtTimer ?? 0,
    deathFade: s.alive ? 0 : (prev?.deathFade ?? 0.5),
  });
}

function upsertCoin(c) {
  if (!c || !c.id) return;
  const prev = droppedCoins.get(c.id);
  droppedCoins.set(c.id, {
    ...prev,
    ...c,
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
  const useAimAngle = Boolean(touchMode && hasTouchAimed);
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
    coins: player.coins,
    dead: isDead || isDying,
    facing: player.facing,
    classId: activeClass.id,
    walkPhase: Number(player.walkPhase.toFixed(2)),
    aimAngle: Number(player.aimAngle.toFixed(3)),
    useAimAngle,
    swingTimer: Number(player.swingTimer.toFixed(2)),
    block: isBlockingNow(),
    spawnProtected: isSpawnProtected(),
  };
  const sig = `${payload.x},${payload.y},${payload.vx},${payload.vy},${payload.facing},${payload.classId},${payload.aimAngle},${payload.useAimAngle},${payload.swingTimer},${payload.block},${payload.hp},${payload.level},${payload.xp},${payload.dead},${payload.spawnProtected}`;
  if (!force && sig === lastPublishedSig) return;
  if (sendWs(payload)) {
    lastPublishedSig = sig;
  }
}

function publishProjectile(proj) {
  if (isDead || isDying || isSpawnProtected() || isBlockingNow()) return;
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
  if (isDead || isDying || isSpawnProtected() || !rpId || rpId === clientId) return;
  if (hitKind === 'melee' && isBlockingNow()) return;
  tagCombat();

  const hitId = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  // Immediate predicted damage counter so it never feels missing or delayed
  const targetCls = CLASSES[rp?.classId] || CLASSES.basic_swordsman;
  let estDmg = rawAmount;
  if (damageType === 'physical') estDmg *= 1 - targetCls.armor.physicalReduction;
  else if (damageType === 'magical') estDmg *= 1 - targetCls.armor.magicalReduction;
  const estBlockedPct = rp?.block ? getShieldReductionPct(rp.level || 1) : 0;
  if (estBlockedPct > 0) estDmg *= 1 - estBlockedPct / 100;
  estDmg = Math.max(0, Math.round(estDmg * 10) / 10);

  const rx = (rp?.renderX ?? rp?.x ?? player.x) + player.w / 2;
  const ry = (rp?.renderY ?? rp?.y ?? player.y) - 8;
  spawnHitPopups(rx, ry, estDmg, estBlockedPct, damageType, hitId);

  sendWs({
    type: 'hit',
    hitId,
    targetId: rpId,
    amount: rawAmount,
    damageType,
    hitKind,
  });
}

function publishSlimeHit(slime, rawAmount, damageType, hitKind = 'projectile') {
  if (!slime || !slime.alive || isDead || isDying || isSpawnProtected()) return;
  if (hitKind === 'melee' && isBlockingNow()) return;
  tagCombat();

  const hitId = `sh_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const dmg = Math.max(0, Math.round(rawAmount * 10) / 10);
  slime.hurtTimer = 0.16;
  spawnPopup(slime.renderX, slime.renderY - 22, `-${dmg}`, damageType === 'magical' ? '#c084fc' : '#facc15');

  sendWs({
    type: 'slime_hit',
    hitId,
    slimeId: slime.id,
    amount: dmg,
    damageType,
    hitKind,
  });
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
    try { ws.close(1000, 'Client disconnect'); } catch {}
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
      level: player.level,
      xp: player.xp,
      coins: player.coins,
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
      slimes.clear();
      for (const s of Array.isArray(msg.slimes) ? msg.slimes : []) {
        upsertSlime(s);
      }
      droppedCoins.clear();
      for (const c of Array.isArray(msg.coins) ? msg.coins : []) {
        upsertCoin(c);
      }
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

    if (msg.type === 'projectile') {
      projectiles.push({
        ...msg,
        ownerId: msg.ownerId,
        traveled: Number(msg.traveled) || 0,
      });
      return;
    }

    if (msg.type === 'hit') {
      if (msg.targetId === clientId && !isDead && !isDying && !isSpawnProtected()) {
        tagCombat();
        const result = applyDamageToPlayer(
          Number(msg.amount) || 3,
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

    if (msg.type === 'slimes_tick') {
      const list = Array.isArray(msg.slimes) ? msg.slimes : [];
      const seen = new Set();
      for (const s of list) {
        seen.add(s.id);
        upsertSlime(s);
      }
      for (const id of slimes.keys()) {
        if (!seen.has(id)) slimes.delete(id);
      }
      return;
    }

    if (msg.type === 'slime_damaged') {
      const s = slimes.get(msg.slimeId);
      if (s) {
        s.hp = Number(msg.hp) || 0;
        s.hurtTimer = 0.16;
        if (msg.attackerId !== clientId) {
          spawnPopup(s.renderX, s.renderY - 22, `-${msg.amount}`, msg.damageType === 'magical' ? '#c084fc' : '#facc15');
        }
      }
      return;
    }

    if (msg.type === 'slime_killed') {
      const s = slimes.get(msg.slimeId);
      if (s) {
        s.alive = false;
        s.hp = 0;
        s.deathFade = 0.55;
      }
      return;
    }

    if (msg.type === 'slime_kill_reward') {
      const xpGained = Math.max(0, Math.floor(Number(msg.xpGained) || 0));
      if (xpGained > 0 && !isDead && !isDying) {
        gainXP(xpGained);
        spawnPopup(player.x + player.w / 2, player.y - 36, `+${xpGained} XP`, '#4ade80');
      }
      return;
    }

    if (msg.type === 'mob_hit') {
      if (!isDead && !isDying && !isSpawnProtected()) {
        tagCombat();
        applyDamageToPlayer(
          Number(msg.amount) || 3,
          'physical',
          `mob:${msg.slimeId}`,
          `${msg.tier || 'E'}-Tier Slime`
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
      const px = c ? c.x : player.x + player.w / 2;
      const py = c ? c.y - 10 : player.y - 10;
      droppedCoins.delete(msg.coinId);

      if (msg.pickerId === clientId) {
        player.coins += Math.max(1, Math.floor(Number(msg.value) || 1));
        saveProgressToProfile();
        updateCoinsUI();
        spawnPopup(player.x + player.w / 2, player.y - 44, `+${msg.value || 1} COIN`, '#fbbf24');
      } else {
        const rp = remotePlayers.get(msg.pickerId);
        const rx = rp ? (rp.renderX ?? rp.x) + player.w / 2 : px;
        const ry = rp ? (rp.renderY ?? rp.y) - 24 : py;
        spawnPopup(rx, ry, `+${msg.value || 1} COIN`, '#fbbf24');
      }
      return;
    }

    if (msg.type === 'kill_reward') {
      if (isDead || isDying) return;
      const xpGained = Math.max(0, Math.floor(Number(msg.xpGained) || 0));
      const vName = String(msg.victimName || 'Opponent');
      if (xpGained > 0) {
        gainXP(xpGained);
        spawnPopup(player.x + player.w / 2, player.y - 42, `KILL! +${xpGained} XP`, '#4ade80');
      } else {
        spawnPopup(player.x + player.w / 2, player.y - 42, `KO ${vName}`, '#4ade80');
      }
      return;
    }

    if (msg.type === 'combat_log_death') {
      const lostLevel = Math.max(1, Math.floor(Number(msg.lostLevel) || 1));
      const lostTotalXp = Math.max(0, Math.floor(Number(msg.lostTotalXp) || 0));
      const killerName = String(msg.killerName || 'Combat');
      isDying = false;
      isDead = true;
      combatUntil = 0;
      player.hp = 0;
      player.level = 1;
      player.xp = 0;
      player.xpToNext = getXpToNext(1);
      saveProgressToProfile();
      updateHpUI();
      updateXpUI();
      syncBlockButtonUI();
      updateCombatBadgeUI();
      classMenuOpen = false;
      classMenuEl.classList.add('hidden');
      deathKillerEl.textContent = `Combat-Log Death (last hit by ${killerName})`;
      deathLossEl.textContent = `Lost Level ${lostLevel} · ${lostTotalXp} XP for leaving during 30s PvP/Combat`;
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
  disconnectArenaSocket();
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
    if (needGoogleReverifyForReset) {
      authTitleEl.textContent = 'Verify Your Google Account';
      authSubtitleEl.textContent = 'Sign in with Google again to confirm it is you before resetting your password.';
    } else {
      authTitleEl.textContent = 'Player Sign In';
      authSubtitleEl.textContent = 'Sign in with Google first to continue.';
    }
  } else if (isReturningAccount && resetPasswordMode) {
    authTitleEl.textContent = 'Reset Password';
    authSubtitleEl.textContent = `Google verified (${pendingGoogleAccount.email || pendingGoogleAccount.accountId}). Set a new password for ${pendingGoogleAccount.username}.`;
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
    credentialsSubmitBtn.textContent = 'Save New Password & Enter Arena';
  } else if (isReturningAccount) {
    authTitleEl.textContent = 'Welcome Back';
    authSubtitleEl.textContent = `Google verified (${pendingGoogleAccount.email || pendingGoogleAccount.accountId}). Enter your password to log in.`;
    usernameInputEl.value = pendingGoogleAccount.username || '';
    usernameInputEl.readOnly = true;
    passwordLabelEl.textContent = 'Password';
    passwordInputEl.placeholder = 'Enter your password';
    passwordInputEl.setAttribute('autocomplete', 'current-password');
    confirmPasswordGroupEl.classList.add('hidden');
    forgotPasswordBtn.classList.remove('hidden');
    cancelResetBtn.classList.add('hidden');
    credentialsSubmitBtn.textContent = 'Log In & Enter Arena';
  } else {
    authTitleEl.textContent = 'Finish Account Setup';
    authSubtitleEl.textContent = `Google verified (${pendingGoogleAccount.email || pendingGoogleAccount.accountId}). Create your username & password.`;
    usernameInputEl.readOnly = false;
    passwordLabelEl.textContent = 'Create Password';
    passwordInputEl.placeholder = 'Create password (min 6 chars)';
    passwordInputEl.setAttribute('autocomplete', 'new-password');
    confirmPasswordLabelEl.textContent = 'Confirm Password';
    confirmPasswordInputEl.placeholder = 'Confirm password';
    confirmPasswordGroupEl.classList.remove('hidden');
    forgotPasswordBtn.classList.add('hidden');
    cancelResetBtn.classList.add('hidden');
    credentialsSubmitBtn.textContent = 'Create Account & Enter Arena';
  }

  switchAccountBtn.classList.toggle('hidden', (!googleVerified && !isLoggedIn && !needGoogleReverifyForReset));
  closeAuthBtn.classList.toggle('hidden', !isLoggedIn);
}

function syncHudClassInfo() {
  classLabelEl.textContent = activeClass.name;
  const dmgTag = activeClass.weapon.damageType === 'magical' ? 'magic' : 'dmg';
  weaponLabelEl.textContent = `${activeClass.weapon.name} (${activeClass.weapon.damage} ${dmgTag} · ${activeClass.weapon.cooldown}s CD)`;
  document.querySelectorAll('.class-card').forEach((card) => {
    card.classList.toggle('selected', card.dataset.class === activeClass.id);
  });
  syncBlockButtonUI();
  refreshCursorState();
}

function refreshCursorState() {
  const hideForRanged = !isAnyMenuOpen() && !touchMode && activeClass.id !== 'basic_swordsman';
  document.body.classList.toggle('playing-ranged', hideForRanged);
  tabletControls.classList.toggle('hidden', !touchMode || isAnyMenuOpen());

  if (isAnyMenuOpen()) {
    input.up = input.down = input.left = input.right = false;
    input.attack = false;
    player.chargeSec = 0;
    aimStickPulled = false;
    touchAimActive = false;
  }
}

function setAuthOpen(open) {
  authOpen = Boolean(open || !isLoggedIn);
  authMenuEl.classList.toggle('hidden', !authOpen);
  if (authOpen) {
    classMenuOpen = false;
    classMenuEl.classList.add('hidden');
    syncAuthStageUI();
    usernameInputEl.value = pendingGoogleAccount?.username || profile?.username || '';
    passwordInputEl.value = '';
    confirmPasswordInputEl.value = '';
    passwordInputEl.type = 'password';
    confirmPasswordInputEl.type = 'password';
    togglePasswordBtn.innerHTML = EYE_OPEN_SVG;
    toggleConfirmPasswordBtn.innerHTML = EYE_OPEN_SVG;
    const lock = getLockoutState();
    if (!resetPasswordMode && lock.lockedUntil > Date.now()) {
      setAuthError(`Too many attempts. Try again in ${formatDuration(lock.lockedUntil - Date.now())}. (Or verify with Google & reset password.)`);
    }
    if (shouldShowGoogleButton()) {
      requestAnimationFrame(() => renderGoogleButton());
    }
  } else {
    needGoogleReverifyForReset = false;
    resetPasswordMode = false;
  }
  refreshCursorState();
}

function setClassMenuOpen(open) {
  if (open && isInCombat()) {
    spawnPopup(player.x + player.w / 2, player.y - 38, `LOCKED (${getCombatRemainingSec()}s)`, '#f87171');
    return;
  }
  if (!isLoggedIn || authOpen || wsKicked || isDead || isDying) {
    classMenuOpen = false;
    classMenuEl.classList.add('hidden');
    refreshCursorState();
    return;
  }
  classMenuOpen = Boolean(open);
  classMenuEl.classList.toggle('hidden', !classMenuOpen);
  refreshCursorState();
}

function bindPasswordToggle(inputEl, btnEl) {
  if (!inputEl || !btnEl) return;
  btnEl.innerHTML = EYE_OPEN_SVG;
  btnEl.addEventListener('click', () => {
    const show = inputEl.type === 'password';
    inputEl.type = show ? 'text' : 'password';
    btnEl.innerHTML = show ? EYE_OFF_SVG : EYE_OPEN_SVG;
    btnEl.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  });
}
bindPasswordToggle(passwordInputEl, togglePasswordBtn);
bindPasswordToggle(confirmPasswordInputEl, toggleConfirmPasswordBtn);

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
  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

function enterArenaAfterAuth(acct, popupMsg = 'SHIELD 3s') {
  profile = acct;
  activeClass = CLASSES[acct.classId] || CLASSES.basic_swordsman;
  hasChosenClass = Boolean(acct.hasChosenClass);
  player.level = Math.max(1, Math.floor(Number(acct.level) || 1));
  player.xp = Math.max(0, Math.floor(Number(acct.xp) || 0));
  player.xpToNext = getXpToNext(player.level);
  player.coins = Math.max(0, Math.floor(Number(acct.coins) || 0));
  player.hp = player.maxHp;
  player.blockTimer = 0;
  player.blockCooldownTimer = 0;
  input.block = false;
  isDying = false;
  isDead = false;
  deathAnimElapsed = 0;
  pendingDeathSummary = null;
  combatUntil = 0;
  deathMenuEl.classList.add('hidden');
  isLoggedIn = true;
  resetPasswordMode = false;
  needGoogleReverifyForReset = false;
  spawnProtectedUntil = Date.now() + SPAWN_PROTECTION_MS;
  wasSpawnProtected = true;
  clearLockoutState();
  updateHpUI();
  updateXpUI();
  updateCoinsUI();
  updateCombatBadgeUI();
  syncHudClassInfo();
  setAuthOpen(false);
  setClassMenuOpen(!hasChosenClass);
  connectArenaSocket();
  spawnPopup(player.x + player.w / 2, player.y - 38, popupMsg, '#38bdf8');
}

function handleGoogleCredentialResponse(response) {
  try {
    if (!response?.credential) {
      setAuthError('Google did not return a sign-in credential. Please try again.');
      return;
    }
    const info = decodeJwtPayload(response.credential);
    if (!info?.sub) {
      setAuthError('Google token was missing your account ID. Please try again.');
      return;
    }

    const googleAccountId = `google_${info.sub}`;
    const accounts = loadAccounts();
    const existing = accounts[googleAccountId];

    freshGoogleVerified = true;
    const wasReverifyingForReset = needGoogleReverifyForReset;
    needGoogleReverifyForReset = false;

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
      level: existing?.level || 1,
      xp: existing?.xp || 0,
      xpToNext: getXpToNext(existing?.level || 1),
      coins: existing?.coins || 0,
    };

    resetPasswordMode = Boolean(wasReverifyingForReset && pendingGoogleAccount.credentialsReady);
    usernameInputEl.value = pendingGoogleAccount.username;
    passwordInputEl.value = '';
    confirmPasswordInputEl.value = '';
    setAuthError('');
    setAuthOpen(true);
  } catch (err) {
    console.error('Google sign-in callback error:', err);
    setAuthError('Could not process Google sign-in. Try reloading the page or clearing site data.');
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
    setAuthError('Google Sign-In script was blocked or failed to load (check adblock/shields).');
  };
  document.head.appendChild(script);
}

function attachGoogleScriptErrorListener() {
  const existing = document.getElementById('google-gsi-script');
  if (existing) {
    existing.addEventListener('error', () => {
      googleScriptFailed = true;
      googleFallbackBtn.classList.remove('hidden');
      setAuthError('Google Sign-In script was blocked or failed to load (check adblock/shields).');
    });
  }
}

function renderGoogleButton() {
  if (!GOOGLE_CLIENT_ID) {
    googleBtnWrapEl.classList.add('hidden');
    googleFallbackBtn.classList.remove('hidden');
    googleFallbackBtn.textContent = 'Google Client ID Missing';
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

    const measuredW = Math.floor(googleBtnWrapEl.getBoundingClientRect().width || googleBtnWrapEl.parentElement?.clientWidth - 36 || 280);
    const btnWidth = Math.max(200, Math.min(320, measuredW));

    googleBtnWrapEl.innerHTML = '';
    googleBtnWrapEl.classList.remove('hidden');
    window.google.accounts.id.renderButton(googleBtnWrapEl, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      shape: 'rectangular',
      text: 'continue_with',
      logo_alignment: 'left',
      width: btnWidth,
    });
    googleFallbackBtn.classList.add('hidden');
  } catch (err) {
    console.error('Google renderButton error:', err);
    googleFallbackBtn.classList.remove('hidden');
    googleFallbackBtn.textContent = 'Retry Google Sign-In';
    setAuthError('Could not render Google Sign-In button. Check Authorized JavaScript origins in Google Cloud.');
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
  attachGoogleScriptErrorListener();
  if (!window.google?.accounts?.id) {
    if (attempts < 60 && !googleScriptFailed) {
      googleRenderRetryTimer = setTimeout(() => initGoogleSignIn(attempts + 1), 200);
    } else {
      googleFallbackBtn.classList.remove('hidden');
      googleFallbackBtn.textContent = 'Retry Google Sign-In';
      setAuthError('Google Sign-In did not load. Disable adblock/Opera shields for this site and tap Retry.');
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
  const isReturningAccount = Boolean(existing?.passwordHash && existing?.username);

  if (!pendingGoogleAccount?.googleVerified || needGoogleReverifyForReset) {
    setAuthError('Sign in with Google first before entering your credentials.');
    return;
  }

  if (isReturningAccount && resetPasswordMode) {
    if (!freshGoogleVerified) {
      needGoogleReverifyForReset = true;
      resetPasswordMode = false;
      syncAuthStageUI();
      requestAnimationFrame(() => renderGoogleButton());
      return;
    }

    const newPassword = passwordInputEl.value;
    const confirmNewPassword = confirmPasswordInputEl.value;
    if (newPassword.length < 6 || newPassword !== confirmNewPassword) {
      setAuthError('New passwords must match and be at least 6 characters.');
      return;
    }

    const newSalt = crypto.randomUUID().slice(0, 12);
    const newHash = await hashPassword(newPassword, newSalt);
    const updatedAcct = {
      ...existing,
      email: pendingGoogleAccount.email || existing.email || '',
      picture: pendingGoogleAccount.picture || existing.picture || '',
      googleVerified: true,
      credentialsReady: true,
      passwordSalt: newSalt,
      passwordHash: newHash,
    };
    persistAccount(updatedAcct);
    enterArenaAfterAuth(updatedAcct, 'PASSWORD UPDATED · SHIELD 3s');
    return;
  }

  const lock = getLockoutState();
  if (lock.lockedUntil > Date.now()) {
    setAuthError(`Too many attempts. Try again in ${formatDuration(lock.lockedUntil - Date.now())}. (Or click Forgot password? to reset via Google.)`);
    return;
  }

  const password = passwordInputEl.value;

  if (isReturningAccount) {
    if (!password) {
      setAuthError('Please enter your password.');
      return;
    }
    const candidateHash = await hashPassword(password, existing.passwordSalt);
    if (candidateHash !== existing.passwordHash) {
      const nextLock = recordFailedAttempt();
      setAuthError(
        nextLock.lockedUntil
          ? `Locked for ${formatDuration(nextLock.lockedUntil - Date.now())} after ${MAX_LOGIN_ATTEMPTS} failed attempts. Use Forgot password? to reset via Google.`
          : `Incorrect password (${MAX_LOGIN_ATTEMPTS - nextLock.attempts} attempts left).`
      );
      return;
    }
    const refreshedAcct = { ...existing, googleVerified: true, credentialsReady: true };
    persistAccount(refreshedAcct);
    enterArenaAfterAuth(refreshedAcct);
    return;
  }

  const cleanedName = usernameInputEl.value.trim().replace(/\s+/g, ' ');
  const confirmPassword = confirmPasswordInputEl.value;

  if (cleanedName.length < 2) {
    const nextLock = recordFailedAttempt();
    setAuthError(
      nextLock.lockedUntil
        ? `Locked for ${formatDuration(nextLock.lockedUntil - Date.now())} after ${MAX_LOGIN_ATTEMPTS} failed attempts.`
        : `Username must be at least 2 characters (${MAX_LOGIN_ATTEMPTS - nextLock.attempts} attempts left).`
    );
    return;
  }

  if (password.length < 6 || password !== confirmPassword) {
    const nextLock = recordFailedAttempt();
    setAuthError(
      nextLock.lockedUntil
        ? `Locked for ${formatDuration(nextLock.lockedUntil - Date.now())} after ${MAX_LOGIN_ATTEMPTS} failed attempts.`
        : `Passwords must match and be at least 6 characters (${MAX_LOGIN_ATTEMPTS - nextLock.attempts} attempts left).`
    );
    return;
  }

  const key = normalizeUsername(cleanedName);
  const registry = loadTakenUsernames();
  if (registry[key] && registry[key] !== pendingGoogleAccount.accountId) {
    const nextLock = recordFailedAttempt();
    setAuthError(
      nextLock.lockedUntil
        ? `Locked for ${formatDuration(nextLock.lockedUntil - Date.now())} after ${MAX_LOGIN_ATTEMPTS} failed attempts.`
        : `Username "${cleanedName}" is already taken (${MAX_LOGIN_ATTEMPTS - nextLock.attempts} attempts left).`
    );
    return;
  }

  const salt = crypto.randomUUID().slice(0, 12);
  const passwordHash = await hashPassword(password, salt);

  for (const [k, owner] of Object.entries(registry)) {
    if (owner === pendingGoogleAccount.accountId && k !== key) delete registry[k];
  }
  registry[key] = pendingGoogleAccount.accountId;
  saveTakenUsernames(registry);

  const finalAcct = {
    ...pendingGoogleAccount,
    username: cleanedName,
    passwordSalt: salt,
    passwordHash,
    credentialsReady: true,
    classId: existing?.classId || pendingGoogleAccount.classId || 'basic_swordsman',
    hasChosenClass: Boolean(existing?.hasChosenClass),
    level: 1,
    xp: 0,
    xpToNext: getXpToNext(1),
    coins: existing?.coins || 0,
  };

  persistAccount(finalAcct);
  enterArenaAfterAuth(finalAcct);
});

switchAccountBtn.addEventListener('click', () => {
  if (isInCombat()) {
    setAuthError(`Cannot leave during PvP/Combat mode (${getCombatRemainingSec()}s left). Closing tab counts as death!`);
    return;
  }
  disconnectArenaSocket();
  window.google?.accounts?.id?.disableAutoSelect?.();
  wsKicked = false;
  isLoggedIn = false;
  isDying = false;
  isDead = false;
  combatUntil = 0;
  deathMenuEl.classList.add('hidden');
  profile = null;
  pendingGoogleAccount = null;
  freshGoogleVerified = false;
  resetPasswordMode = false;
  needGoogleReverifyForReset = false;
  remotePlayers.clear();
  slimes.clear();
  droppedCoins.clear();
  localStorage.removeItem(ACTIVE_SESSION_KEY);
  updateCombatBadgeUI();
  updateLobbyStatus();
  setAuthOpen(true);
  setAuthError('Signed out. Sign in with Google to continue.');
});

closeAuthBtn.addEventListener('click', () => {
  if (isLoggedIn) {
    wsKicked = false;
    setAuthOpen(false);
    if (!hasChosenClass && !isDead && !isDying) setClassMenuOpen(true);
  }
});

document.querySelectorAll('.class-card').forEach((card) => {
  card.addEventListener('click', () => {
    if (!isLoggedIn || authOpen || isDead || isDying || !profile) return;
    if (isInCombat()) {
      setClassMenuOpen(false);
      spawnPopup(player.x + player.w / 2, player.y - 38, `LOCKED (${getCombatRemainingSec()}s)`, '#f87171');
      return;
    }
    const id = card.dataset.class;
    if (!CLASSES[id]) return;

    const isSwitching = hasChosenClass && id !== activeClass.id;
    activeClass = CLASSES[id];
    hasChosenClass = true;

    if (isSwitching) {
      player.level = 1;
      player.xp = 0;
      player.xpToNext = getXpToNext(1);
      player.hp = player.maxHp;
      player.cooldownTimer = 0;
      player.chargeSec = 0;
      player.swingTimer = 0;
      player.blockTimer = 0;
      player.blockCooldownTimer = 0;
      input.block = false;
      input.attack = false;
      aimStickPulled = false;
      hasTouchAimed = false;
      for (let i = projectiles.length - 1; i >= 0; i--) {
        if (!projectiles[i].ownerId || projectiles[i].ownerId === clientId) {
          projectiles.splice(i, 1);
        }
      }
      spawnPopup(player.x + player.w / 2, player.y - 38, 'CLASS RESET · LVL 1', '#facc15');
    } else {
      player.cooldownTimer = 0;
      player.chargeSec = 0;
      player.swingTimer = 0;
    }

    saveProgressToProfile();
    sendWs({ type: 'sync_profile', level: player.level, xp: player.xp, coins: player.coins });
    updateHpUI();
    updateXpUI();
    closeMenuBtn.classList.remove('hidden');
    syncHudClassInfo();
    publishPlayerState(true);
    setClassMenuOpen(false);
  });
});

closeMenuBtn.addEventListener('click', () => {
  if (hasChosenClass) setClassMenuOpen(false);
});
openClassBtn.addEventListener('click', () => setClassMenuOpen(true));
openAuthBtn.addEventListener('click', () => setAuthOpen(true));

respawnBtn.addEventListener('click', () => {
  if (!isLoggedIn || !isDead) return;
  isDead = false;
  isDying = false;
  deathAnimElapsed = 0;
  pendingDeathSummary = null;
  combatUntil = 0;
  deathMenuEl.classList.add('hidden');
  player.hp = player.maxHp;
  player.x = 200;
  player.y = 256;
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
  updateHpUI();
  updateXpUI();
  updateCombatBadgeUI();
  syncBlockButtonUI();
  refreshCursorState();
  sendWs({ type: 'respawn' });
  publishPlayerState(true);
  updateLobbyStatus();
  spawnPopup(player.x + player.w / 2, player.y - 38, 'RESPAWNED · SHIELD 3s', '#38bdf8');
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

  el.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (activeId !== null) return;
    const t = e.changedTouches[0];
    activeId = t.identifier;
    updateStick(t);
  }, { passive: false });

  el.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === activeId) updateStick(t);
    }
  }, { passive: false });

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
    input.left = input.right = input.up = input.down = false;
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
    if (Math.abs(Math.cos(angle)) >= Math.abs(Math.sin(angle))) {
      player.facing = Math.cos(angle) < 0 ? 'left' : 'right';
    } else {
      player.facing = Math.sin(angle) < 0 ? 'up' : 'down';
    }

    if (isDead || isDying || isSpawnProtected() || isBlockingNow()) {
      input.attack = false;
      aimStickPulled = false;
      return;
    }

    if (dist > 10) {
      aimStickPulled = true;
      if (activeClass.id === 'basic_swordsman') {
        input.attack = true;
      } else if (activeClass.id === 'archer') {
        input.attack = true;
      } else {
        input.attack = false;
      }
    }
  },
  () => {
    const canShootOnRelease =
      aimStickPulled && !isAnyMenuOpen() && !isDead && !isDying && !isSpawnProtected() && !isBlockingNow();

    if (canShootOnRelease) {
      if (activeClass.id === 'archer' && player.cooldownTimer <= 0 && player.chargeSec > 0) {
        fireArrow(player.chargeSec);
        player.chargeSec = 0;
        player.wasAttackHeld = false;
      } else if (activeClass.id === 'wizard' && player.cooldownTimer <= 0) {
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
  btnBlock.addEventListener('touchstart', (e) => {
    e.preventDefault();
    triggerBlock();
  }, { passive: false });
  btnBlock.addEventListener('mousedown', (e) => {
    e.preventDefault();
    triggerBlock();
  });
}

// --- Crisp Non-overlapping Floating Popups (supports update-in-place via hitId) ---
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
  const minYGap = 18;
  const minXGap = 68;
  for (let pass = 0; pass < 8; pass += 1) {
    const collides = damagePopups.some(
      (p) => Math.abs(p.x - x) < minXGap && Math.abs(p.y - adjustedY) < minYGap
    );
    if (!collides) break;
    adjustedY -= minYGap;
  }
  const pop = { id, x, y: adjustedY, text, color, life: 1.0, maxLife: 1.0 };
  damagePopups.push(pop);
  return pop;
}

function spawnHitPopups(x, y, finalDamage, blockedPct, damageType, hitId = '') {
  const dmgColor = damageType === 'magical' ? '#c084fc' : blockedPct > 0 ? '#fb7185' : '#facc15';
  const dmgPop = spawnPopup(x, y, `-${finalDamage}`, dmgColor, hitId ? `dmg:${hitId}` : '');
  if (blockedPct > 0) {
    spawnPopup(x, dmgPop.y - 19, `BLOCKED ${blockedPct}%`, '#60a5fa', hitId ? `blk:${hitId}` : '');
  }
}

function spawnBurst(x, y, radius, color) {
  spellBursts.push({ x, y, radius, color, life: 0.28, maxLife: 0.28 });
}

// Only called on kills (and quests later)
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
  publishPlayerState(true);
}

function startPlayerDeath(killerId, killerName) {
  if (isDead || isDying) return;
  const lostLevel = player.level;
  const lostTotalXp = getTotalXp(player.level, player.xp);
  const isPlayerKill =
    killerId &&
    !killerId.startsWith('mob:') &&
    killerId !== clientId &&
    Date.now() - lastAttackerAt < KILL_CREDIT_WINDOW_MS;
  const displayKiller = killerName || lastAttackerName || 'Arena Hazard';

  isDying = true;
  deathAnimElapsed = 0;
  combatUntil = 0;
  classMenuOpen = false;
  classMenuEl.classList.add('hidden');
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

  // Lose all levels and XP on death (coins stay safe)
  player.level = 1;
  player.xp = 0;
  player.xpToNext = getXpToNext(1);
  saveProgressToProfile();
  updateHpUI();
  updateXpUI();
  updateCombatBadgeUI();
  syncBlockButtonUI();

  pendingDeathSummary = {
    killerText: isPlayerKill ? `Slain by ${displayKiller}` : `Defeated by ${displayKiller}`,
    lossText: `Lost Level ${lostLevel} · ${lostTotalXp} XP`,
  };

  sendWs({
    type: 'died',
    killerId: isPlayerKill ? killerId : '',
    totalXp: lostTotalXp,
    victimName: profile?.username || 'Player',
  });

  publishPlayerState(true);
  refreshCursorState();
  updateLobbyStatus();
}

function applyDamageToPlayer(rawAmount, damageType = 'physical', attackerId = '', attackerName = '') {
  if (isDead || isDying) return { finalDamage: 0, blockedPct: 0, died: false };
  if (isSpawnProtected()) {
    spawnPopup(player.x + player.w / 2, player.y - 34, 'SHIELDED', '#38bdf8');
    return { finalDamage: 0, blockedPct: 0, died: false };
  }

  let finalDamage = rawAmount;
  if (damageType === 'physical') finalDamage *= 1 - activeClass.armor.physicalReduction;
  else if (damageType === 'magical') finalDamage *= 1 - activeClass.armor.magicalReduction;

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

const keyMap = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
};
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyC' && isLoggedIn && !authOpen && !wsKicked && !isDead && !isDying) {
    setClassMenuOpen(!classMenuOpen);
    return;
  }
  if (isAnyMenuOpen()) return;
  if (keyMap[e.code]) input[keyMap[e.code]] = true;
  if (e.code === 'Space') { e.preventDefault(); input.attack = true; }
  if (e.code === 'KeyH') showHitboxes = !showHitboxes;
  if (e.code === 'KeyT') { tagCombat(); applyDamageToPlayer(10, 'physical', 'mob:test', 'Training Test'); }
  if (e.code === 'KeyM') { tagCombat(); applyDamageToPlayer(10, 'magical', 'mob:test', 'Training Test'); }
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

// --- Detailed Arena Ground & Cobblestone Road Cache ---
const groundCanvas = document.createElement('canvas');
groundCanvas.width = VIEW_W;
groundCanvas.height = VIEW_H;
const gctx = groundCanvas.getContext('2d');

function hash2D(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function buildGroundCache() {
  const grassPalette = ['#1b4b2e', '#1f5434', '#24603c', '#2c6f46', '#163f26', '#31794c'];
  for (let y = 0; y < VIEW_H; y += TILE) {
    for (let x = 0; x < VIEW_W; x += TILE) {
      const h = hash2D(x, y);
      gctx.fillStyle = grassPalette[Math.floor(h * grassPalette.length) % grassPalette.length];
      gctx.fillRect(x, y, TILE, TILE);
      if (h > 0.72) {
        gctx.fillStyle = 'rgba(134, 239, 172, 0.16)';
        gctx.fillRect(x + 8, y + 10, 4, 4);
        gctx.fillRect(x + 16, y + 18, 4, 4);
      } else if (h < 0.22) {
        gctx.fillStyle = 'rgba(10, 28, 17, 0.24)';
        gctx.fillRect(x + 6, y + 20, 6, 4);
      }
    }
  }

  const roadY = 258;
  const roadH = 54;
  gctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  gctx.fillRect(BORDER.x, roadY - 5, BORDER.w, roadH + 12);
  gctx.fillStyle = '#5c4632';
  gctx.fillRect(BORDER.x, roadY, BORDER.w, roadH);
  gctx.fillStyle = '#7e6041';
  gctx.fillRect(BORDER.x, roadY + 4, BORDER.w, roadH - 8);
  gctx.fillStyle = '#8b6b4a';
  gctx.fillRect(BORDER.x, roadY + 8, BORDER.w, roadH - 16);

  for (let i = 0; i < 65; i++) {
    const px = BORDER.x + hash2D(i * 11, roadY) * BORDER.w;
    const py = roadY + 10 + hash2D(i * 17, roadY + 9) * (roadH - 20);
    gctx.fillStyle = i % 2 === 0 ? 'rgba(68, 48, 30, 0.35)' : 'rgba(196, 164, 124, 0.25)';
    gctx.fillRect(px, py, 4, 3);
  }

  for (let x = BORDER.x; x < BORDER.x + BORDER.w - 4; x += 26) {
    const w = Math.min(20, BORDER.x + BORDER.w - x - 2);
    if (w < 6) continue;
    const rTop = hash2D(x, roadY - 1);
    const rBot = hash2D(x + 9, roadY + roadH);

    gctx.fillStyle = '#334155';
    gctx.fillRect(x, roadY - 3, w + 2, 8);
    gctx.fillStyle = rTop > 0.5 ? '#94a3b8' : '#7b8ca3';
    gctx.fillRect(x + 1, roadY - 2, w, 6);
    gctx.fillStyle = 'rgba(226, 232, 240, 0.45)';
    gctx.fillRect(x + 2, roadY - 2, w - 2, 2);

    gctx.fillStyle = '#334155';
    gctx.fillRect(x, roadY + roadH - 5, w + 2, 8);
    gctx.fillStyle = rBot > 0.5 ? '#94a3b8' : '#64748b';
    gctx.fillRect(x + 1, roadY + roadH - 4, w, 6);
    gctx.fillStyle = 'rgba(226, 232, 240, 0.4)';
    gctx.fillRect(x + 2, roadY + roadH - 4, w - 2, 2);
  }
}
buildGroundCache();

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

function getHitbox(ent) { return { x: ent.x + ent.hit.ox, y: ent.y + ent.hit.oy, w: ent.hit.w, h: ent.hit.h }; }
function getHurtbox(ent) { const box = ent.hurt || ent.hit; return { x: ent.x + box.ox, y: ent.y + box.oy, w: box.w, h: box.h }; }
function expandRect(r, pad) { return { x: r.x - pad, y: r.y - pad, w: r.w + pad * 2, h: r.h + pad * 2 }; }
function rectsOverlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
function segmentIntersectsRect(x1, y1, x2, y2, r) {
  let t0 = 0, t1 = 1;
  const dx = x2 - x1, dy = y2 - y1;
  for (const [p, q] of [[-dx, x1 - r.x], [dx, r.x + r.w - x1], [-dy, y1 - r.y], [dy, r.y + r.h - y1]]) {
    if (p === 0) { if (q < 0) return false; }
    else {
      const t = q / p;
      if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
      else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
  }
  return t0 <= t1;
}
function getAttackBox() {
  const cx = player.x + player.w / 2;
  const cy = player.y + player.h / 2;
  const r = activeClass.weapon.range;
  const angle = getSwordsmanAngle({
    facing: player.facing,
    aimAngle: player.aimAngle,
    useAimAngle: touchMode && hasTouchAimed,
  });
  return { x: cx + Math.cos(angle) * (r * 0.52) - 24, y: cy + Math.sin(angle) * (r * 0.52) - 24, w: 48, h: 48 };
}
function getObstacleBoxes() { return [...trees.map((t) => getHitbox(t)), ...rocks.map((r) => getHitbox(r))]; }
function getSolidBoxes() { return [...getObstacleBoxes(), getHitbox(dummy)]; }

function getChargeBonusMultiplier(chargeSec) { return 1 + Math.min(3, Math.floor(chargeSec)) * 0.05; }
function getArrowRange(chargeSec) {
  const clamped = Math.min(3, Math.max(0, chargeSec));
  const { minRange, maxRange } = CLASSES.archer.weapon;
  return minRange + (clamped / 3) * (maxRange - minRange);
}
function getShotAngle() {
  if (touchMode) return hasTouchAimed ? touchAimAngle : player.aimAngle;
  return player.aimAngle;
}

function fireArrow(chargeSec) {
  if (isDead || isDying || isSpawnProtected() || isBlockingNow()) return;
  const shotAngle = getShotAngle();
  const dmg = Math.round(activeClass.weapon.damage * getChargeBonusMultiplier(chargeSec) * 100) / 100;
  const speed = 320 + (Math.min(3, chargeSec) / 3) * 240;
  const proj = {
    kind: 'arrow', x: player.x + player.w / 2, y: player.y + 20,
    vx: Math.cos(shotAngle) * speed, vy: Math.sin(shotAngle) * speed,
    angle: shotAngle, damage: dmg, damageType: 'physical', radius: 5, traveled: 0,
    maxDist: getArrowRange(chargeSec),
  };
  projectiles.push(proj);
  publishProjectile(proj);
  player.cooldownTimer = activeClass.weapon.cooldown;
}

function castArcaneBolt() {
  if (isDead || isDying || isSpawnProtected() || isBlockingNow()) return;
  const shotAngle = getShotAngle();
  const speed = 310;
  const proj = {
    kind: 'arcane_bolt',
    x: player.x + player.w / 2 + Math.cos(shotAngle) * 14,
    y: player.y + 20 + Math.sin(shotAngle) * 14,
    vx: Math.cos(shotAngle) * speed, vy: Math.sin(shotAngle) * speed,
    angle: shotAngle, damage: activeClass.weapon.damage, damageType: 'magical',
    radius: 7, splashRadius: activeClass.weapon.splashRadius, traveled: 0, maxDist: activeClass.weapon.range,
  };
  projectiles.push(proj);
  publishProjectile(proj);
  player.cooldownTimer = activeClass.weapon.cooldown;
}

// --- Rendering Helpers ---
function drawRock(rock) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(rock.x + rock.w / 2, rock.y + rock.h - 2, rock.w * 0.48, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  const grad = ctx.createLinearGradient(rock.x, rock.y, rock.x, rock.y + rock.h);
  grad.addColorStop(0, '#94a3b8');
  grad.addColorStop(0.55, '#64748b');
  grad.addColorStop(1, '#334155');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(rock.x + 2, rock.y + 3, rock.w - 4, rock.h - 4, 7);
  ctx.fill();
  ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
  ctx.beginPath();
  ctx.roundRect(rock.x + 5, rock.y + 5, rock.w * 0.46, 6, 3);
  ctx.fill();
}

function drawTree(tree, timeSec, idx) {
  const sway = Math.sin(timeSec * 1.45 + idx * 1.3) * 1.6;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  ctx.ellipse(tree.x + tree.w / 2, tree.y + tree.h - 14, 25, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a2d18';
  ctx.fillRect(tree.x + 26, tree.y + 46, 24, 42);
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(tree.x + 29, tree.y + 46, 15, 42);
  ctx.fillStyle = '#3d2514';
  ctx.fillRect(tree.x + 33, tree.y + 62, 4, 12);
  const clusters = [
    { dx: -13, dy: 2, r: 21, c: '#173f2f' },
    { dx: 13, dy: 3, r: 20, c: '#1e4d39' },
    { dx: 0, dy: -12, r: 25, c: '#2d6a4f' },
    { dx: -8, dy: -17, r: 17, c: '#40916c' },
    { dx: 6, dy: -21, r: 13, c: '#52b788' },
    { dx: -4, dy: -24, r: 8, c: '#74c69d' },
  ];
  for (const cl of clusters) {
    ctx.fillStyle = cl.c;
    ctx.beginPath();
    ctx.arc(tree.x + tree.w / 2 + cl.dx + sway, tree.y + 34 + cl.dy, cl.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDummy(d) {
  const shake = d.hurtTimer > 0 ? (Math.random() - 0.5) * 4 : 0;
  const x = d.x + shake;
  const y = d.y;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(x + d.w / 2, y + d.h - 4, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a2e14';
  ctx.fillRect(x + 12, y + 12, 8, 29);
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(x + 13, y + 12, 6, 28);
  ctx.fillRect(x + 4, y + 18, 24, 5);
  ctx.fillStyle = d.hurtTimer > 0 ? '#fca5a5' : '#d6b27c';
  ctx.beginPath();
  ctx.roundRect(x + 9, y + 12, 14, 18, 4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 16, y + 8, 7, 0, Math.PI * 2);
  ctx.fill();
}

function drawCoin(coin, timeSec) {
  const bob = Math.sin(timeSec * 4.2 + (coin.bobPhase || 0)) * 2.5;
  const spinW = 0.45 + Math.abs(Math.cos(timeSec * 4.5 + (coin.bobPhase || 0))) * 0.55;
  const x = coin.x;
  const y = coin.y - 6 + bob;

  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.beginPath();
  ctx.ellipse(x, coin.y + 4, 7, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle gold glow
  ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, y);
  ctx.scale(spinW, 1);
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(-1.5, -1.8, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSlime(s, timeSec) {
  if (!s.alive && (s.deathFade || 0) <= 0) return;
  const cfg = SLIME_TIERS[s.tier] || SLIME_TIERS.E;
  const x = s.renderX ?? s.x;
  const y = s.renderY ?? s.y;
  const isAggro = Boolean(s.aggro);
  const moving = Math.hypot(s.vx || 0, s.vy || 0) > 4;
  const hop = s.alive ? Math.abs(Math.sin(s.hopPhase)) * (moving ? 5 : 2) : 0;
  const squashX = s.alive ? 1 + Math.sin(s.hopPhase * 2) * (moving ? 0.12 : 0.05) : 1.5;
  const squashY = s.alive ? 1 - Math.sin(s.hopPhase * 2) * (moving ? 0.12 : 0.05) : 0.3;

  ctx.save();
  if (!s.alive) {
    ctx.globalAlpha = Math.max(0, (s.deathFade || 0) / 0.55);
  }

  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(x, y + 10, 14 * squashX, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Slime body
  ctx.save();
  ctx.translate(x, y + 9 - hop);
  ctx.scale(squashX, squashY);
  const flash = s.hurtTimer > 0;
  ctx.fillStyle = flash ? '#fca5a5' : cfg.rimColor;
  ctx.beginPath();
  ctx.ellipse(0, -10, 14, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = flash ? '#fecaca' : cfg.bodyColor;
  ctx.beginPath();
  ctx.ellipse(0, -10.5, 11.8, 9.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gloss highlight
  ctx.fillStyle = flash ? '#fff' : cfg.glossColor;
  ctx.globalAlpha = (ctx.globalAlpha || 1) * 0.72;
  ctx.beginPath();
  ctx.ellipse(-4.5, -14.5, 3.8, 2.2, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Eyes tracking velocity/target
  if (s.alive) {
    const lookX = Math.max(-2.5, Math.min(2.5, (s.vx || 0) * 0.06));
    const lookY = Math.max(-1.5, Math.min(1.5, (s.vy || 0) * 0.04));
    ctx.fillStyle = isAggro ? '#991b1b' : '#0f172a';
    ctx.beginPath();
    ctx.arc(x - 4 + lookX, y - 2 - hop + lookY, 2.2, 0, Math.PI * 2);
    ctx.arc(x + 4 + lookX, y - 2 - hop + lookY, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Small aggro ! indicator
    if (isAggro) {
      ctx.fillStyle = '#f87171';
      ctx.font = 'bold 11px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('!', x + 15, y - 16 - Math.sin(timeSec * 8) * 1.5);
    }

    // Tier label & HP bar
    const maxHp = s.maxHp || cfg.maxHp;
    const hp = Math.max(0, Math.min(maxHp, s.hp ?? maxHp));
    const barW = 34;
    const barH = 4.5;
    const bx = x - barW / 2;
    const by = y - 24;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
    ctx.fillStyle = getHpBarColor(hp / maxHp);
    ctx.fillRect(bx, by, barW * (hp / maxHp), barH);

    ctx.font = 'bold 9.5px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillText(`[${cfg.tier}] Slime`, x + 1, by - 3);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(`[${cfg.tier}] Slime`, x, by - 4);
  }

  ctx.restore();
}

function drawAimLine() {
  if (isDead || isDying || isBlockingNow()) return;
  const startX = player.x + player.w / 2;
  const startY = player.y + 20;
  const angle = getShotAngle();

  if (activeClass.id === 'archer' && player.chargeSec > 0) {
    const isFullyCharged = player.chargeSec >= 3.0;
    const length = getArrowRange(player.chargeSec);
    ctx.save();
    ctx.strokeStyle = isFullyCharged ? 'rgba(239, 68, 68, 0.72)' : 'rgba(74, 222, 128, 0.65)';
    ctx.lineWidth = isFullyCharged ? 3.5 : 2.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(startX + Math.cos(angle) * length, startY + Math.sin(angle) * length);
    ctx.stroke();
    ctx.restore();
  } else if (touchMode && activeClass.id === 'wizard' && aimStickPulled && player.cooldownTimer <= 0 && !isSpawnProtected()) {
    ctx.save();
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(startX + Math.cos(angle) * activeClass.weapon.range, startY + Math.sin(angle) * activeClass.weapon.range);
    ctx.stroke();
    ctx.restore();
  }
}

function drawReticle() {
  if (touchMode || isAnyMenuOpen() || activeClass.id === 'basic_swordsman') return;
  ctx.save();
  ctx.strokeStyle = activeClass.id === 'wizard' ? 'rgba(192, 132, 252, 0.9)' : 'rgba(248, 250, 252, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(mouseWorldX, mouseWorldY, 6, 0, Math.PI * 2);
  ctx.moveTo(mouseWorldX - 10, mouseWorldY); ctx.lineTo(mouseWorldX - 4, mouseWorldY);
  ctx.moveTo(mouseWorldX + 4, mouseWorldY); ctx.lineTo(mouseWorldX + 10, mouseWorldY);
  ctx.moveTo(mouseWorldX, mouseWorldY - 10); ctx.lineTo(mouseWorldX, mouseWorldY - 4);
  ctx.moveTo(mouseWorldX, mouseWorldY + 4); ctx.lineTo(mouseWorldX, mouseWorldY + 10);
  ctx.stroke();
  ctx.restore();
}

function drawHealthBarAboveEntity(cx, topY, hp, maxHp) {
  const ratio = Math.max(0, Math.min(1, maxHp > 0 ? hp / maxHp : 0));
  const barW = 38;
  const barH = 5;
  const bx = cx - barW / 2;
  const by = topY;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
  ctx.fillStyle = getHpBarColor(ratio);
  ctx.fillRect(bx, by, barW * ratio, barH);
}

function drawPlayer(p, opts = {}) {
  const cls = opts.classObj || activeClass;
  const isBlocking = opts.blocking ?? isBlockingNow();
  const labelName = opts.username ?? profile?.username ?? '';
  const shielded = Boolean(opts.shielded);
  const fallProgress = Math.max(0, Math.min(1, Number(opts.fallProgress) || 0));
  const isHurtFlash = Boolean(opts.hurtFlash);
  const hp = Number(opts.hp ?? p.hp ?? 100);
  const maxHp = Number(opts.maxHp ?? p.maxHp ?? 100);
  const bob = fallProgress > 0 ? 0 : Math.abs(Math.sin(p.walkPhase)) * 2.2;
  const x = p.x;
  const y = p.y - bob;

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.ellipse(x + p.w / 2 + fallProgress * 8, p.y + p.h - 5, 12 + fallProgress * 8, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  if (fallProgress > 0) {
    // Ease-out tipping sideways onto the ground around feet pivot
    const eased = 1 - Math.pow(1 - fallProgress, 3);
    const pivotX = x + p.w / 2;
    const pivotY = p.y + p.h - 6;
    ctx.globalAlpha = Math.max(0.28, 1 - fallProgress * 0.55);
    ctx.translate(pivotX, pivotY);
    ctx.rotate(eased * (Math.PI / 2));
    ctx.translate(-pivotX, -pivotY);
  }

  const stride = fallProgress > 0 ? 0 : Math.sin(p.walkPhase) * 4;
  ctx.fillStyle = '#3f2a1d';
  ctx.fillRect(x + 9, y + 29 + stride * 0.5, 5, 9);
  ctx.fillRect(x + 18, y + 29 - stride * 0.5, 5, 9);

  if (cls.id === 'wizard') {
    ctx.fillStyle = isHurtFlash ? '#fda4af' : '#4c1d95';
    ctx.beginPath();
    ctx.roundRect(x + 6, y + 14, 20, 19, 4);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(x + 14.5, y + 15, 3, 17);
  } else {
    ctx.fillStyle = isHurtFlash ? '#fda4af' : '#8b5a2b';
    ctx.beginPath();
    ctx.roundRect(x + 7, y + 14, 18, 17, 4);
    ctx.fill();
    ctx.fillStyle = '#5c3a1a';
    ctx.fillRect(x + 8, y + 25, 16, 3);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(x + 14, y + 25, 4, 3);
  }

  ctx.fillStyle = isHurtFlash ? '#fecaca' : '#f1c27d';
  ctx.beginPath();
  ctx.arc(x + 16, y + 10, 7.5, 0, Math.PI * 2);
  ctx.fill();

  if (cls.id === 'wizard') {
    ctx.fillStyle = '#3b0764';
    ctx.beginPath();
    ctx.ellipse(x + 16, y + 5, 12, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 5);
    ctx.lineTo(x + 16, y - 10);
    ctx.lineTo(x + 24, y + 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(x + 10, y + 2.5, 12, 2);
  } else {
    ctx.fillStyle = cls.id === 'archer' ? '#166534' : '#3b2416';
    ctx.beginPath();
    ctx.arc(x + 16, y + 7.5, 7.5, Math.PI, 0);
    ctx.fill();
  }

  if (fallProgress <= 0) {
    if (shielded) {
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.92)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x + p.w / 2, y + p.h / 2, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (isBlocking) {
      ctx.save();
      ctx.fillStyle = 'rgba(96, 165, 250, 0.16)';
      ctx.strokeStyle = cls.blockColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x + p.w / 2, y + p.h / 2, 27, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(x + p.w / 2, y + 20);
    if (cls.id === 'basic_swordsman') {
      const baseAngle = getSwordsmanAngle(p);
      const swing = p.swingTimer || 0;
      const swingOffset = swing > 0 ? Math.sin((1 - swing / 0.2) * Math.PI) * 1.45 : 0;
      if (swing > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, 29, baseAngle - 0.85, baseAngle + 0.85);
        ctx.stroke();
        ctx.restore();
      }
      ctx.rotate(baseAngle + swingOffset - 0.35);
      ctx.fillStyle = '#4a2e14';
      ctx.fillRect(10, -4.5, 3, 9);
      ctx.fillStyle = '#b8844c';
      ctx.fillRect(13, -1.8, 17, 3.6);
      ctx.fillStyle = '#e6c294';
      ctx.fillRect(14, -1.2, 14, 1.3);
    } else if (cls.id === 'archer') {
      ctx.rotate(p.aimAngle || 0);
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(10, 0, 12, -Math.PI / 2.3, Math.PI / 2.3);
      ctx.stroke();
      const pull = (Math.min(3, p.chargeSec || 0) / 3) * 8;
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(12, -11);
      ctx.lineTo(12 - pull, 0);
      ctx.lineTo(12, 11);
      ctx.stroke();
      if ((p.chargeSec || 0) > 0) {
        ctx.strokeStyle = '#b8844c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(12 - pull, 0);
        ctx.lineTo(25 - pull * 0.4, 0);
        ctx.stroke();
      }
    } else {
      ctx.rotate(p.aimAngle || 0);
      ctx.fillStyle = '#713f12';
      ctx.fillRect(4, -2, 20, 4);
      const orbReady = (p.cooldownTimer || 0) <= 0;
      if (orbReady) {
        ctx.fillStyle = 'rgba(192, 132, 252, 0.35)';
        ctx.beginPath();
        ctx.arc(25, 0, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = orbReady ? '#c084fc' : '#475569';
      ctx.beginPath();
      ctx.arc(25, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      if (orbReady) {
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(25, 0, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  ctx.restore();

  if (fallProgress <= 0) {
    // Health bar + username above character (for BOTH self and remote players)
    drawHealthBarAboveEntity(x + p.w / 2, y - 27, hp, maxHp);

    if (labelName) {
      ctx.save();
      ctx.font = 'bold 11px "Courier New", monospace';
      ctx.textAlign = 'center';
      const text = shielded ? `${labelName} [SHIELD]` : labelName;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
      ctx.fillText(text, x + p.w / 2 + 1, y - 14);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(text, x + p.w / 2, y - 15);
      ctx.restore();
    }
  }
}

function drawRemotePlayer(rp) {
  if (rp.dead && (rp.deathAnim ?? REMOTE_DEATH_ANIM_SEC) >= REMOTE_DEATH_ANIM_SEC) return;
  const cls = CLASSES[rp.classId] || CLASSES.basic_swordsman;
  const rx = rp.renderX ?? rp.x;
  const ry = rp.renderY ?? rp.y;
  const fallProgress = rp.dead ? Math.min(1, (rp.deathAnim || 0) / DEATH_ANIM_SEC) : 0;

  drawPlayer(
    {
      x: rx,
      y: ry,
      w: player.w,
      h: player.h,
      facing: rp.facing,
      aimAngle: rp.renderAim ?? rp.aimAngle,
      useAimAngle: Boolean(rp.useAimAngle),
      walkPhase: rp.renderWalk ?? rp.walkPhase,
      swingTimer: rp.swingTimer,
      chargeSec: 0,
      cooldownTimer: 0,
    },
    {
      classObj: cls,
      blocking: Boolean(rp.block),
      username: rp.username || 'Player',
      shielded: Boolean(rp.spawnProtected),
      hp: rp.hp ?? rp.maxHp ?? 100,
      maxHp: rp.maxHp ?? 100,
      fallProgress,
    }
  );
}

function drawProjectiles() {
  for (const pr of projectiles) {
    ctx.save();
    ctx.translate(pr.x, pr.y);
    ctx.rotate(pr.angle);
    if (pr.kind === 'arrow') {
      ctx.strokeStyle = '#b8844c';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(8, 0);
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(6, -3);
      ctx.lineTo(6, 3);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(192, 132, 252, 0.35)';
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(1, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawSpellBursts() {
  for (const b of spellBursts) {
    const progress = 1 - b.life / b.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, b.life / b.maxLife);
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 8 + progress * b.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawPopups() {
  ctx.save();
  ctx.font = 'bold 14.5px "Courier New", monospace';
  ctx.textAlign = 'center';
  for (const pop of damagePopups) {
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    ctx.fillStyle = '#000000';
    ctx.fillText(pop.text, pop.x + 1.2, pop.y + 1.2);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.restore();
}

function drawHitboxes(solids) {
  if (!showHitboxes) return;
  ctx.save();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#fb7185';
  for (const s of solids) ctx.strokeRect(s.x, s.y, s.w, s.h);
  const dh = getHurtbox(dummy);
  ctx.strokeStyle = '#4ade80';
  ctx.strokeRect(dh.x, dh.y, dh.w, dh.h);
  const ph = getHitbox(player);
  ctx.strokeStyle = '#38bdf8';
  ctx.strokeRect(ph.x, ph.y, ph.w, ph.h);
  for (const s of slimes.values()) {
    if (!s.alive) continue;
    const r = (SLIME_TIERS[s.tier] || SLIME_TIERS.E).radius;
    ctx.strokeStyle = '#a3e635';
    ctx.strokeRect((s.renderX ?? s.x) - r, (s.renderY ?? s.y) - r, r * 2, r * 2);
  }
  if (player.swingTimer > 0 && activeClass.id === 'basic_swordsman') {
    const ab = getAttackBox();
    ctx.strokeStyle = '#facc15';
    ctx.strokeRect(ab.x, ab.y, ab.w, ab.h);
  }
  ctx.restore();
}

function update(dt) {
  // Always tick popups, bursts, coin bob, and combat badge
  for (let i = spellBursts.length - 1; i >= 0; i--) {
    spellBursts[i].life -= dt;
    if (spellBursts[i].life <= 0) spellBursts.splice(i, 1);
  }
  for (let i = damagePopups.length - 1; i >= 0; i--) {
    damagePopups[i].y -= 30 * dt;
    damagePopups[i].life -= dt;
    if (damagePopups[i].life <= 0) damagePopups.splice(i, 1);
  }
  if (player.hurtFlashTimer > 0) {
    player.hurtFlashTimer = Math.max(0, player.hurtFlashTimer - dt);
  }
  updateCombatBadgeUI();

  // Advance local fall-to-ground dying animation, then show Death screen
  if (isDying) {
    deathAnimElapsed += dt;
    if (deathAnimElapsed >= DEATH_ANIM_SEC) {
      isDying = false;
      isDead = true;
      deathKillerEl.textContent = pendingDeathSummary?.killerText || 'Defeated in the arena.';
      deathLossEl.textContent = pendingDeathSummary?.lossText || 'Lost Level 1 · 0 XP';
      deathMenuEl.classList.remove('hidden');
      refreshCursorState();
      updateLobbyStatus();
    }
  }

  // Smooth remote players & death fall animations
  const posAlpha = Math.min(1, dt * 16);
  const aimAlpha = Math.min(1, dt * 20);
  for (const rp of remotePlayers.values()) {
    if (rp.dead) {
      rp.deathAnim = Math.min(REMOTE_DEATH_ANIM_SEC, (rp.deathAnim || 0) + dt);
      continue;
    }
    const speed = Math.hypot(rp.vx || 0, rp.vy || 0);
    const targetX = (rp.x ?? 0) + (rp.vx || 0) * Math.min(dt, 0.05);
    const targetY = (rp.y ?? 0) + (rp.vy || 0) * Math.min(dt, 0.05);
    rp.renderX = (rp.renderX ?? targetX) + (targetX - (rp.renderX ?? targetX)) * posAlpha;
    rp.renderY = (rp.renderY ?? targetY) + (targetY - (rp.renderY ?? targetY)) * posAlpha;
    rp.renderAim = (rp.renderAim ?? rp.aimAngle ?? 0) + ((rp.aimAngle ?? 0) - (rp.renderAim ?? rp.aimAngle ?? 0)) * aimAlpha;
    rp.renderWalk = speed > 8 ? (rp.renderWalk ?? 0) + 12 * dt : 0;
    if (rp.swingTimer > 0) rp.swingTimer = Math.max(0, rp.swingTimer - dt);
  }

  // Smooth slimes
  const slimeAlpha = Math.min(1, dt * 12);
  for (const s of slimes.values()) {
    if (!s.alive) {
      s.deathFade = Math.max(0, (s.deathFade || 0) - dt);
      continue;
    }
    const tx = (s.x ?? 0) + (s.vx || 0) * Math.min(dt, 0.05);
    const ty = (s.y ?? 0) + (s.vy || 0) * Math.min(dt, 0.05);
    s.renderX = (s.renderX ?? tx) + (tx - (s.renderX ?? tx)) * slimeAlpha;
    s.renderY = (s.renderY ?? ty) + (ty - (s.renderY ?? ty)) * slimeAlpha;
    const speed = Math.hypot(s.vx || 0, s.vy || 0);
    s.hopPhase = (s.hopPhase || 0) + (speed > 4 ? 7.5 : 3.2) * dt;
    if (s.hurtTimer > 0) s.hurtTimer = Math.max(0, s.hurtTimer - dt);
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
  if (wasSpawnProtected && !shieldedNow) {
    wasSpawnProtected = false;
    publishPlayerState(true);
    updateLobbyStatus();
  }

  const pcx = player.x + player.w / 2;
  const pcy = player.y + 20;
  player.aimAngle = touchMode && (touchAimActive || hasTouchAimed)
    ? touchAimAngle
    : Math.atan2(mouseWorldY - pcy, mouseWorldX - pcx);

  if (shieldedNow) {
    cdLabelEl.textContent = `Spawn Shield: ${((spawnProtectedUntil - Date.now()) / 1000).toFixed(1)}s`;
    cdLabelEl.style.color = '#38bdf8';
  } else if (isBlockingNow()) {
    cdLabelEl.textContent = 'Attack Locked (Shield)';
    cdLabelEl.style.color = '#60a5fa';
  } else if (player.cooldownTimer > 0) {
    cdLabelEl.textContent = `Cooldown: ${player.cooldownTimer.toFixed(1)}s`;
    cdLabelEl.style.color = '#fb7185';
  } else if (activeClass.id === 'archer' && player.chargeSec > 0) {
    const bonus = Math.min(3, Math.floor(player.chargeSec)) * 5;
    cdLabelEl.textContent = player.chargeSec >= 3 ? 'MAX CHARGE (+15%)' : `Charging: ${player.chargeSec.toFixed(1)}s (+${bonus}%)`;
    cdLabelEl.style.color = player.chargeSec >= 3 ? '#f87171' : '#4ade80';
  } else {
    cdLabelEl.textContent = 'Ready';
    cdLabelEl.style.color = '#4ade80';
  }

  const canAttack = !shieldedNow && !isBlockingNow() && !isDead && !isDying;

  if (canAttack) {
    if (activeClass.id === 'basic_swordsman') {
      if (input.attack && player.swingTimer <= 0 && player.cooldownTimer <= 0) {
        player.swingTimer = 0.2;
        player.cooldownTimer = activeClass.weapon.cooldown;
        player.hitAppliedThisSwing = false;
        publishPlayerState(true);
      }
      if (player.swingTimer > 0) {
        if (!player.hitAppliedThisSwing) {
          const atkBox = getAttackBox();
          let didHit = false;
          if (rectsOverlap(atkBox, getHurtbox(dummy))) {
            didHit = true;
            dummy.hurtTimer = 0.14;
            spawnPopup(dummy.x + dummy.w / 2, dummy.y - 6, `-${activeClass.weapon.damage}`, '#facc15');
          }
          for (const [rpId, rp] of remotePlayers.entries()) {
            if (rp.spawnProtected || rp.dead) continue;
            const rx = rp.renderX ?? rp.x;
            const ry = rp.renderY ?? rp.y;
            const rpBox = { x: rx + 4, y: ry + 2, w: 24, h: 36 };
            if (rectsOverlap(atkBox, rpBox)) {
              didHit = true;
              publishHitToPlayer(rpId, rp, activeClass.weapon.damage, activeClass.weapon.damageType, 'melee');
            }
          }
          for (const s of slimes.values()) {
            if (!s.alive) continue;
            const r = (SLIME_TIERS[s.tier] || SLIME_TIERS.E).radius;
            const sBox = { x: (s.renderX ?? s.x) - r, y: (s.renderY ?? s.y) - r, w: r * 2, h: r * 2 };
            if (rectsOverlap(atkBox, sBox)) {
              didHit = true;
              publishSlimeHit(s, activeClass.weapon.damage, activeClass.weapon.damageType, 'melee');
            }
          }
          if (didHit) {
            player.hitAppliedThisSwing = true;
          }
        }
        player.swingTimer = Math.max(0, player.swingTimer - dt);
      }
    } else if (activeClass.id === 'archer') {
      if (input.attack && player.cooldownTimer <= 0) {
        player.chargeSec = Math.min(3.0, player.chargeSec + dt);
      } else if (!touchMode && player.wasAttackHeld && !input.attack && player.chargeSec > 0 && player.cooldownTimer <= 0) {
        fireArrow(player.chargeSec);
        player.chargeSec = 0;
      } else if (!input.attack) {
        player.chargeSec = 0;
      }
    } else if (activeClass.id === 'wizard' && !touchMode && input.attack && player.cooldownTimer <= 0) {
      castArcaneBolt();
    }
  } else {
    player.chargeSec = 0;
    if (player.swingTimer > 0 && isBlockingNow()) {
      player.swingTimer = 0;
    }
  }
  player.wasAttackHeld = input.attack;

  const dummyHurt = getHurtbox(dummy);
  const obstacles = getObstacleBoxes();

  for (let i = projectiles.length - 1; i >= 0; i--) {
    const pr = projectiles[i];
    const prevX = pr.x;
    const prevY = pr.y;
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.traveled += Math.hypot(pr.vx * dt, pr.vy * dt);
    const isOwnProj = !pr.ownerId || pr.ownerId === clientId;

    // Dummy hit (no XP)
    if (isOwnProj && !shieldedNow && segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect(dummyHurt, pr.radius))) {
      dummy.hurtTimer = 0.14;
      spawnPopup(dummy.x + dummy.w / 2, dummy.y - 6, `-${pr.damage}`, pr.damageType === 'magical' ? '#c084fc' : '#facc15');
      if (pr.kind === 'arcane_bolt') spawnBurst(pr.x, pr.y, pr.splashRadius, '#c084fc');
      projectiles.splice(i, 1);
      continue;
    }

    // Remote player hit
    if (isOwnProj && !shieldedNow) {
      let hitRemote = false;
      for (const [rpId, rp] of remotePlayers.entries()) {
        if (rp.spawnProtected || rp.dead) continue;
        const rx = rp.renderX ?? rp.x;
        const ry = rp.renderY ?? rp.y;
        const rpBox = { x: rx + 4, y: ry + 2, w: 24, h: 36 };
        if (segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect(rpBox, pr.radius))) {
          publishHitToPlayer(rpId, rp, pr.damage, pr.damageType, 'projectile');
          if (pr.kind === 'arcane_bolt') spawnBurst(pr.x, pr.y, pr.splashRadius, '#c084fc');
          hitRemote = true;
          break;
        }
      }
      if (hitRemote) {
        projectiles.splice(i, 1);
        continue;
      }
    }

    // Slime hit
    if (isOwnProj && !shieldedNow) {
      let hitSlime = false;
      for (const s of slimes.values()) {
        if (!s.alive) continue;
        const r = (SLIME_TIERS[s.tier] || SLIME_TIERS.E).radius;
        const sBox = { x: (s.renderX ?? s.x) - r, y: (s.renderY ?? s.y) - r, w: r * 2, h: r * 2 };
        if (segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect(sBox, pr.radius))) {
          publishSlimeHit(s, pr.damage, pr.damageType, 'projectile');
          if (pr.kind === 'arcane_bolt') spawnBurst(pr.x, pr.y, pr.splashRadius, '#c084fc');
          hitSlime = true;
          break;
        }
      }
      if (hitSlime) {
        projectiles.splice(i, 1);
        continue;
      }
    }

    if (
      obstacles.some((obs) => segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect(obs, pr.radius * 0.5))) ||
      pr.traveled >= pr.maxDist ||
      pr.x < BORDER.x ||
      pr.x > BORDER.x + BORDER.w ||
      pr.y < BORDER.y ||
      pr.y > BORDER.y + BORDER.h
    ) {
      if (pr.kind === 'arcane_bolt') spawnBurst(pr.x, pr.y, pr.splashRadius * 0.7, '#a855f7');
      projectiles.splice(i, 1);
    }
  }

  let dx = 0;
  let dy = 0;
  if (input.left) dx -= 1;
  if (input.right) dx += 1;
  if (input.up) dy -= 1;
  if (input.down) dy += 1;
  const solids = getSolidBoxes();
  const moveSpeed = isBlockingNow() ? activeClass.speed * 0.55 : activeClass.speed;
  player.vx = 0;
  player.vy = 0;

  if (dx !== 0 || dy !== 0) {
    if (!(touchMode && touchAimActive)) {
      player.facing = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    }
    const len = Math.hypot(dx, dy);
    const dirX = dx / len;
    const dirY = dy / len;
    const testX = { ...player, x: player.x + dirX * moveSpeed * dt };
    const hitX = getHitbox(testX);
    if (hitX.x >= BORDER.x + 2 && hitX.x + hitX.w <= BORDER.x + BORDER.w - 2 && !solids.some((s) => rectsOverlap(hitX, s))) {
      player.x = testX.x;
      player.vx = dirX * moveSpeed;
    }
    const testY = { ...player, y: player.y + dirY * moveSpeed * dt };
    const hitY = getHitbox(testY);
    if (hitY.y >= BORDER.y + 2 && hitY.y + hitY.h <= BORDER.y + BORDER.h - 2 && !solids.some((s) => rectsOverlap(hitY, s))) {
      player.y = testY.y;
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
  const timeSec = nowMs / 1000;
  ctx.fillStyle = '#070d16';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const isCompact = canvas.width < 760 || canvas.height < 520;
  const zoomBoost = isCompact ? 1.55 : 1.0;
  const baseScale = Math.min(canvas.width / VIEW_W, canvas.height / VIEW_H);
  const scale = baseScale * zoomBoost;

  const camTargetX = isCompact ? player.x + player.w / 2 : VIEW_W / 2;
  const camTargetY = isCompact ? player.y + player.h / 2 : VIEW_H / 2;
  const offsetX = canvas.width / 2 - camTargetX * scale;
  const offsetY = canvas.height / 2 - camTargetY * scale;
  viewTransform = { scale, offsetX, offsetY };

  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);
  ctx.drawImage(groundCanvas, 0, 0);

  if (isLoggedIn) {
    for (const c of droppedCoins.values()) {
      drawCoin(c, timeSec);
    }

    drawAimLine();

    const drawables = [
      ...trees.map((t, i) => ({ kind: 'tree', sortY: t.hit.oy + t.hit.h + t.y, data: t, idx: i })),
      ...rocks.map((r) => ({ kind: 'rock', sortY: r.hit.oy + r.hit.h + r.y, data: r })),
      { kind: 'dummy', sortY: dummy.hit.oy + dummy.hit.h + dummy.y, data: dummy },
      ...[...slimes.values()]
        .filter((s) => s.alive || (s.deathFade || 0) > 0)
        .map((s) => ({ kind: 'slime', sortY: (s.renderY ?? s.y) + 10, data: s })),
      ...[...remotePlayers.values()]
        .filter((rp) => !rp.dead || (rp.deathAnim ?? REMOTE_DEATH_ANIM_SEC) < REMOTE_DEATH_ANIM_SEC)
        .map((rp) => ({ kind: 'remote', sortY: (rp.renderY ?? rp.y) + 37, data: rp })),
      { kind: 'player', sortY: player.hit.oy + player.hit.h + player.y, data: player },
    ].sort((a, b) => a.sortY - b.sortY);

    for (const item of drawables) {
      if (item.kind === 'tree') drawTree(item.data, timeSec, item.idx);
      else if (item.kind === 'rock') drawRock(item.data);
      else if (item.kind === 'dummy') drawDummy(item.data);
      else if (item.kind === 'slime') drawSlime(item.data, timeSec);
      else if (item.kind === 'remote') drawRemotePlayer(item.data);
      else {
        const localFall = isDying ? Math.min(1, deathAnimElapsed / DEATH_ANIM_SEC) : isDead ? 1 : 0;
        drawPlayer(
          { ...item.data, useAimAngle: touchMode && hasTouchAimed },
          {
            shielded: !isDying && !isDead && isSpawnProtected(),
            hp: player.hp,
            maxHp: player.maxHp,
            fallProgress: localFall,
            hurtFlash: player.hurtFlashTimer > 0,
          }
        );
      }
    }

    drawProjectiles();
    drawSpellBursts();
    drawPopups();
    drawHitboxes(getSolidBoxes());
    drawReticle();

    ctx.save();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 6]);
    ctx.strokeRect(BORDER.x, BORDER.y, BORDER.w, BORDER.h);
    ctx.restore();
  }

  ctx.restore();
}

// --- Startup Initialization ---
if (hasChosenClass) closeMenuBtn.classList.remove('hidden');
if (profile) {
  player.level = Math.max(1, Math.floor(Number(profile.level) || 1));
  player.xp = Math.max(0, Math.floor(Number(profile.xp) || 0));
  player.xpToNext = getXpToNext(player.level);
  player.coins = Math.max(0, Math.floor(Number(profile.coins) || 0));
}
updateHpUI();
updateXpUI();
updateCoinsUI();
updateCombatBadgeUI();
syncHudClassInfo();
syncAuthStageUI();

if (isLoggedIn) {
  setAuthOpen(false);
  setClassMenuOpen(!hasChosenClass);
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
