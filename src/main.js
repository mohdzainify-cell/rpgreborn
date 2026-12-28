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
const STALE_PLAYER_MS = 15000;

const CLASSES = {
  basic_swordsman: {
    id: 'basic_swordsman',
    name: 'Basic Swordsman',
    speed: 235,
    armor: { name: 'Leather Armor', physicalReduction: 0.02, magicalReduction: 0.0 },
    weapon: { name: 'Wooden Sword', damage: 3, damageType: 'physical', cooldown: 1.0, range: 46 },
    blockPhysical: 0.5,
    blockMagical: 0.0,
    blockColor: 'rgba(96, 165, 250, 0.9)',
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
    blockPhysical: 0.5,
    blockMagical: 0.0,
    blockColor: 'rgba(96, 165, 250, 0.9)',
  },
  wizard: {
    id: 'wizard',
    name: 'Wizard',
    speed: 160,
    armor: { name: 'Apprentice Robe', physicalReduction: 0.0, magicalReduction: 0.05 },
    weapon: { name: 'Oak Staff', damage: 3.5, damageType: 'magical', cooldown: 2.0, range: 235, splashRadius: 34 },
    blockPhysical: 0.4,
    blockMagical: 0.4,
    blockColor: 'rgba(192, 132, 252, 0.9)',
  },
};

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
let classMenuOpen = Boolean(isLoggedIn && !hasChosenClass);
let spawnProtectedUntil = 0;

export const input = { up: false, down: false, left: false, right: false, attack: false, block: false };

let showHitboxes = false;
let mouseWorldX = 480;
let mouseWorldY = 270;
let viewTransform = { scale: 1, offsetX: 0, offsetY: 0 };
let touchAimAngle = 0;
let hasTouchAimed = false;
let touchAimActive = false;

function isSpawnProtected() {
  return !isLoggedIn || Date.now() < spawnProtectedUntil;
}

function isAnyMenuOpen() {
  return !isLoggedIn || authOpen || classMenuOpen;
}

function isTabletOrTouchDevice() {
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const hasTouch = navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
  return coarsePointer && hasTouch;
}

const tabletControls = document.getElementById('tablet-controls');
const touchMode = isTabletOrTouchDevice();

const app = document.querySelector('#app');
app.innerHTML = `
  <div style="position:relative; width:100%; height:100%;">
    <div class="hud-top-right" style="position:fixed; top:12px; right:12px; width:230px; z-index:20;">
      <div style="display:flex; justify-content:space-between; font-size:11px; margin-bottom:4px;">
        <span id="class-label" style="color:#38bdf8; font-weight:700;">${activeClass.name}</span>
        <span id="hp-text">100 / 100</span>
      </div>
      <div style="width:100%; height:10px; background:#1e293b; border:1px solid #64748b; border-radius:3px; overflow:hidden; margin-bottom:5px;">
        <div id="hp-fill" style="width:100%; height:100%; background:linear-gradient(90deg,#16a34a,#4ade80);"></div>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:10px; color:#facc15; margin-bottom:3px;">
        <span id="level-text">LVL 1</span>
        <span id="xp-text">XP 0 / 25</span>
      </div>
      <div style="width:100%; height:7px; background:#1e293b; border:1px solid #64748b; border-radius:3px; overflow:hidden; margin-bottom:5px;">
        <div id="xp-fill" style="width:0%; height:100%; background:linear-gradient(90deg,#eab308,#fde047);"></div>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:10px; color:#cbd5e1; line-height:1.3;">
        <span id="weapon-label"></span>
        <span id="ping-label" style="color:#38bdf8; font-weight:700;">PING --ms</span>
      </div>
      <div style="font-size:10px; line-height:1.3;">
        <span id="cd-label" style="color:#4ade80;">Ready</span>
      </div>
      <div class="hud-row">
        <button type="button" id="open-class-btn" class="hud-btn">Class (C)</button>
        <button type="button" id="open-auth-btn" class="hud-btn">Account</button>
      </div>
    </div>

    <canvas id="game-canvas" style="display:block; width:100%; height:100%;"></canvas>
  </div>
`;

const classLabelEl = document.getElementById('class-label');
const weaponLabelEl = document.getElementById('weapon-label');
const pingLabelEl = document.getElementById('ping-label');
const cdLabelEl = document.getElementById('cd-label');
const hpTextEl = document.getElementById('hp-text');
const hpFillEl = document.getElementById('hp-fill');
const levelTextEl = document.getElementById('level-text');
const xpTextEl = document.getElementById('xp-text');
const xpFillEl = document.getElementById('xp-fill');

const authMenuEl = document.getElementById('auth-menu');
const authSubtitleEl = document.getElementById('auth-subtitle');
const credentialsSectionEl = document.getElementById('credentials-section');
const usernameInputEl = document.getElementById('username-input');
const passwordInputEl = document.getElementById('password-input');
const confirmPasswordInputEl = document.getElementById('confirm-password-input');
const togglePasswordBtn = document.getElementById('toggle-password-btn');
const toggleConfirmPasswordBtn = document.getElementById('toggle-confirm-password-btn');
const credentialsSubmitBtn = document.getElementById('credentials-submit-btn');
const switchAccountBtn = document.getElementById('switch-account-btn');
const closeAuthBtn = document.getElementById('close-auth-btn');
const googleFallbackBtn = document.getElementById('google-fallback-btn');
const authStatusEl = document.getElementById('auth-status');

const classMenuEl = document.getElementById('class-menu');
const closeMenuBtn = document.getElementById('close-menu-btn');
const openClassBtn = document.getElementById('open-class-btn');
const openAuthBtn = document.getElementById('open-auth-btn');
const mpStatusEl = document.getElementById('mp-status');

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const VIEW_W = 960, VIEW_H = 540, TILE = 32;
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
const dummy = { x: 520, y: 256, w: 32, h: 42, hit: { ox: 8, oy: 24, w: 16, h: 16 }, hurt: { ox: 5, oy: 2, w: 22, h: 38 }, hurtTimer: 0 };
const player = {
  x: 200, y: 256, vx: 0, vy: 0, w: 32, h: 40, hit: { ox: 8, oy: 26, w: 16, h: 11 },
  hurt: { ox: 6, oy: 4, w: 20, h: 34 },
  facing: 'right', aimAngle: 0, hp: 100, maxHp: 100, level: 1, xp: 0, xpToNext: 25,
  walkPhase: 0, swingTimer: 0, cooldownTimer: 0, chargeSec: 0, wasAttackHeld: false, hitAppliedThisSwing: false,
};

const projectiles = [];
const spellBursts = [];
const damagePopups = [];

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
let lastPublishedSig = '';
let lastPingSentAt = 0;
let googleInitialized = false;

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
  const shieldTxt = isSpawnProtected() ? ' · Shield 3s' : '';
  const pingTxt = mpPingMs != null ? ` · ${Math.round(mpPingMs)}ms` : '';
  mpStatusEl.textContent = `Global Arena · ${remotePlayers.size + 1} online${pingTxt}${shieldTxt}`;
}

function upsertRemotePlayer(id, rp) {
  if (!id || id === clientId || !rp) return;
  const prev = remotePlayers.get(id);
  remotePlayers.set(id, {
    ...prev,
    ...rp,
    renderX: prev?.renderX ?? rp.x,
    renderY: prev?.renderY ?? rp.y,
    renderAim: prev?.renderAim ?? rp.aimAngle ?? 0,
    renderWalk: prev?.renderWalk ?? rp.walkPhase ?? 0,
    updatedAt: Date.now(),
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
    facing: player.facing,
    classId: activeClass.id,
    walkPhase: Number(player.walkPhase.toFixed(2)),
    aimAngle: Number(player.aimAngle.toFixed(3)),
    swingTimer: Number(player.swingTimer.toFixed(2)),
    block: Boolean(input.block),
    spawnProtected: isSpawnProtected(),
  };
  const sig = `${payload.x},${payload.y},${payload.vx},${payload.vy},${payload.facing},${payload.classId},${payload.aimAngle},${payload.swingTimer},${payload.block},${payload.hp},${payload.spawnProtected}`;
  if (!force && sig === lastPublishedSig) return;
  if (sendWs(payload)) {
    lastPublishedSig = sig;
  }
}

function publishProjectile(proj) {
  if (isSpawnProtected()) return;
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

function publishHitToPlayer(targetId, amount, damageType) {
  if (isSpawnProtected() || !targetId || targetId === clientId) return;
  const hitId = `${clientId}_${targetId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  sendWs({
    type: 'hit',
    hitId,
    targetId,
    amount,
    damageType,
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
      const list = Array.isArray(msg.players) ? msg.players : [];
      for (const rp of list) upsertRemotePlayer(rp.id, rp);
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
      if (msg.targetId === clientId && !isSpawnProtected()) {
        applyDamageToPlayer(Number(msg.amount) || 3, msg.damageType === 'magical' ? 'magical' : 'physical');
        publishPlayerState(true);
      }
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

window.addEventListener('beforeunload', disconnectArenaSocket);
window.addEventListener('pagehide', disconnectArenaSocket);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    projectiles.length = 0;
    lastTime = performance.now();
    if (isLoggedIn && profile?.username && !wsConnected) connectArenaSocket();
  }
});

function setAuthError(msg) {
  authStatusEl.textContent = msg;
  authStatusEl.classList.toggle('error', Boolean(msg));
}

function syncAuthStageUI() {
  const googleVerified = Boolean(pendingGoogleAccount?.googleVerified);
  credentialsSectionEl.classList.toggle('hidden', !googleVerified);
  authSubtitleEl.textContent = googleVerified
    ? `Google verified (${pendingGoogleAccount.email || pendingGoogleAccount.accountId}). Set or confirm your username & password.`
    : 'Sign in with Google first to unlock username & password setup.';

  switchAccountBtn.classList.toggle('hidden', !googleVerified && !isLoggedIn);
  closeAuthBtn.classList.toggle('hidden', !isLoggedIn);
}

function syncHudClassInfo() {
  classLabelEl.textContent = activeClass.name;
  const dmgTag = activeClass.weapon.damageType === 'magical' ? 'magic' : 'dmg';
  weaponLabelEl.textContent = `${activeClass.weapon.name} (${activeClass.weapon.damage} ${dmgTag} · ${activeClass.weapon.cooldown}s CD)`;
  document.querySelectorAll('.class-card').forEach((card) => {
    card.classList.toggle('selected', card.dataset.class === activeClass.id);
  });
}

function refreshCursorState() {
  document.body.classList.toggle('playing', !isAnyMenuOpen() && !touchMode);
  if (isAnyMenuOpen()) {
    input.up = input.down = input.left = input.right = false;
    input.attack = input.block = false;
    player.chargeSec = 0;
  }
}

function setAuthOpen(open) {
  authOpen = open || !isLoggedIn;
  authMenuEl.classList.toggle('hidden', !authOpen);
  syncAuthStageUI();
  if (authOpen) {
    usernameInputEl.value = pendingGoogleAccount?.username || profile?.username || '';
    passwordInputEl.value = '';
    confirmPasswordInputEl.value = '';
    const lock = getLockoutState();
    if (lock.lockedUntil > Date.now()) {
      setAuthError(`Too many attempts. Try again in ${formatDuration(lock.lockedUntil - Date.now())}.`);
    }
  }
  refreshCursorState();
}

function setClassMenuOpen(open) {
  if (!isLoggedIn) return;
  classMenuOpen = open;
  classMenuEl.classList.toggle('hidden', !open);
  refreshCursorState();
}

function bindPasswordToggle(inputEl, btnEl) {
  if (!inputEl || !btnEl) return;
  btnEl.addEventListener('click', () => {
    const show = inputEl.type === 'password';
    inputEl.type = show ? 'text' : 'password';
    btnEl.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  });
}
bindPasswordToggle(passwordInputEl, togglePasswordBtn);
bindPasswordToggle(confirmPasswordInputEl, toggleConfirmPasswordBtn);

function decodeJwtPayload(token) {
  const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(atob(base64));
}

function enterArenaAfterAuth(acct) {
  profile = acct;
  activeClass = CLASSES[acct.classId] || CLASSES.basic_swordsman;
  hasChosenClass = Boolean(acct.hasChosenClass);
  isLoggedIn = true;
  spawnProtectedUntil = Date.now() + SPAWN_PROTECTION_MS;
  clearLockoutState();
  syncHudClassInfo();
  setAuthOpen(false);
  if (!hasChosenClass) {
    setClassMenuOpen(true);
  }
  connectArenaSocket();
  spawnPopup(player.x + player.w / 2, player.y - 18, 'SHIELD 3s', '#38bdf8');
}

function handleGoogleCredentialResponse(response) {
  const info = decodeJwtPayload(response.credential);
  const googleAccountId = `google_${info.sub}`;
  const accounts = loadAccounts();
  const existing = accounts[googleAccountId];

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
  };
  usernameInputEl.value = pendingGoogleAccount.username;
  setAuthError('');
  syncAuthStageUI();
}

function initGoogleSignIn() {
  const wrap = document.getElementById('google-btn-wrap');
  if (!GOOGLE_CLIENT_ID) {
    wrap.classList.add('hidden');
    googleFallbackBtn.classList.remove('hidden');
    googleFallbackBtn.addEventListener('click', () => {
      setAuthError('Missing VITE_GOOGLE_CLIENT_ID in Vercel env vars. Add it and redeploy.');
    });
    return;
  }

  googleFallbackBtn.addEventListener('click', () => {
    if (googleInitialized && window.google?.accounts?.id) {
      window.google.accounts.id.prompt((notification) => {
        if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
          setAuthError('Google prompt blocked. Allow third-party sign-in or use the Google button.');
        }
      });
    } else {
      setAuthError('Google Sign-In is still loading or blocked by browser shields/origins.');
    }
  });

  let attempts = 0;
  const tryRender = () => {
    attempts += 1;
    if (!window.google?.accounts?.id) {
      if (attempts < 25) {
        setTimeout(tryRender, 200);
      } else {
        googleFallbackBtn.classList.remove('hidden');
        setAuthError('Google Sign-In script did not load. Check Opera shields and OAuth origins.');
      }
      return;
    }

    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: handleGoogleCredentialResponse,
    });
    googleInitialized = true;
    window.google.accounts.id.renderButton(wrap, { theme: 'outline', size: 'large', width: 320 });
    googleFallbackBtn.classList.add('hidden');
  };
  tryRender();
}

credentialsSubmitBtn.addEventListener('click', async () => {
  const lock = getLockoutState();
  if (lock.lockedUntil > Date.now()) {
    setAuthError(`Too many attempts. Try again in ${formatDuration(lock.lockedUntil - Date.now())}.`);
    return;
  }

  if (!pendingGoogleAccount?.googleVerified) {
    setAuthError('Sign in with Google first before setting username and password.');
    return;
  }

  const cleanedName = usernameInputEl.value.trim().replace(/\s+/g, ' ');
  const password = passwordInputEl.value;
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

  const accounts = loadAccounts();
  const existing = accounts[pendingGoogleAccount.accountId];
  const salt = existing?.passwordSalt || crypto.randomUUID().slice(0, 12);
  const passwordHash = await hashPassword(password, salt);

  if (existing?.passwordHash && existing.passwordHash !== passwordHash) {
    const nextLock = recordFailedAttempt();
    setAuthError(
      nextLock.lockedUntil
        ? `Locked for ${formatDuration(nextLock.lockedUntil - Date.now())} after ${MAX_LOGIN_ATTEMPTS} failed attempts.`
        : `Incorrect password for this account (${MAX_LOGIN_ATTEMPTS - nextLock.attempts} attempts left).`
    );
    return;
  }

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
  };

  persistAccount(finalAcct);
  enterArenaAfterAuth(finalAcct);
});

switchAccountBtn.addEventListener('click', () => {
  disconnectArenaSocket();
  wsKicked = false;
  isLoggedIn = false;
  profile = null;
  pendingGoogleAccount = null;
  remotePlayers.clear();
  localStorage.removeItem(ACTIVE_SESSION_KEY);
  syncAuthStageUI();
  updateLobbyStatus();
  setAuthOpen(true);
  setAuthError('Signed out. Sign in with Google to continue.');
});

closeAuthBtn.addEventListener('click', () => {
  if (isLoggedIn) {
    wsKicked = false;
    setAuthOpen(false);
  }
});

document.querySelectorAll('.class-card').forEach((card) => {
  card.addEventListener('click', () => {
    if (!isLoggedIn || !profile) return;
    const id = card.dataset.class;
    if (!CLASSES[id]) return;
    activeClass = CLASSES[id];
    hasChosenClass = true;
    profile = { ...profile, classId: id, hasChosenClass: true };
    persistAccount(profile);
    player.cooldownTimer = 0;
    player.chargeSec = 0;
    player.swingTimer = 0;
    closeMenuBtn.classList.remove('hidden');
    syncHudClassInfo();
    publishPlayerState(true);
    setClassMenuOpen(false);
  });
});

closeMenuBtn.addEventListener('click', () => { if (hasChosenClass) setClassMenuOpen(false); });
openClassBtn.addEventListener('click', () => setClassMenuOpen(true));
openAuthBtn.addEventListener('click', () => setAuthOpen(true));

if (hasChosenClass) closeMenuBtn.classList.remove('hidden');
syncHudClassInfo();
syncAuthStageUI();
refreshCursorState();
initGoogleSignIn();
if (isLoggedIn) {
  spawnProtectedUntil = Date.now() + SPAWN_PROTECTION_MS;
  connectArenaSocket();
} else {
  updateLobbyStatus();
}

function spawnPopup(x, y, text, color) { damagePopups.push({ x, y, text, color, life: 0.85, maxLife: 0.85 }); }
function spawnBurst(x, y, radius, color) { spellBursts.push({ x, y, radius, color, life: 0.28, maxLife: 0.28 }); }

function updateHpUI() {
  const displayHp = Number.isInteger(player.hp) ? player.hp : player.hp.toFixed(1);
  hpTextEl.textContent = `${displayHp} / ${player.maxHp}`;
  hpFillEl.style.width = `${Math.max(0, (player.hp / player.maxHp) * 100)}%`;
}

function gainXP(amount) {
  player.xp += amount;
  while (player.xp >= player.xpToNext) {
    player.xp -= player.xpToNext;
    player.level += 1;
    player.xpToNext = Math.round(player.xpToNext * 1.4);
    spawnPopup(player.x + player.w / 2, player.y - 22, `LEVEL ${player.level}!`, '#4ade80');
  }
  levelTextEl.textContent = `LVL ${player.level}`;
  xpTextEl.textContent = `XP ${player.xp} / ${player.xpToNext}`;
  xpFillEl.style.width = `${Math.min(100, (player.xp / player.xpToNext) * 100)}%`;
}

function applyDamageToPlayer(rawAmount, damageType = 'physical') {
  if (isSpawnProtected()) {
    spawnPopup(player.x + player.w / 2, player.y - 10, 'SHIELDED', '#38bdf8');
    return;
  }
  let finalDamage = rawAmount;
  let blocked = false;
  if (damageType === 'physical') {
    finalDamage *= 1 - activeClass.armor.physicalReduction;
    if (input.block && activeClass.blockPhysical > 0) { finalDamage *= 1 - activeClass.blockPhysical; blocked = true; }
  } else if (damageType === 'magical') {
    finalDamage *= 1 - activeClass.armor.magicalReduction;
    if (input.block && activeClass.blockMagical > 0) { finalDamage *= 1 - activeClass.blockMagical; blocked = true; }
  }
  finalDamage = Math.round(finalDamage * 10) / 10;
  player.hp = Math.max(0, Math.round((player.hp - finalDamage) * 10) / 10);
  if (player.hp <= 0) {
    player.hp = player.maxHp;
    player.x = 200;
    player.y = 256;
    spawnProtectedUntil = Date.now() + SPAWN_PROTECTION_MS;
    spawnPopup(player.x + player.w / 2, player.y - 16, 'RESPAWNED · SHIELD 3s', '#38bdf8');
  }
  updateHpUI();
  const label = blocked ? `-${finalDamage} BLK` : `-${finalDamage}`;
  const color = damageType === 'magical' ? '#c084fc' : blocked ? '#60a5fa' : '#fb7185';
  spawnPopup(player.x + player.w / 2, player.y - 6, label, color);
}

const keyMap = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
};
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyC' && isLoggedIn && !authOpen) { setClassMenuOpen(!classMenuOpen); return; }
  if (isAnyMenuOpen()) return;
  if (keyMap[e.code]) input[keyMap[e.code]] = true;
  if (e.code === 'Space') { e.preventDefault(); input.attack = true; }
  if (e.code === 'KeyH') showHitboxes = !showHitboxes;
  if (e.code === 'KeyT') applyDamageToPlayer(10, 'physical');
  if (e.code === 'KeyM') applyDamageToPlayer(10, 'magical');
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
  if (e.button === 0) input.attack = true;
  if (e.button === 2) { input.block = true; publishPlayerState(true); }
});
window.addEventListener('mouseup', (e) => {
  if (e.button === 0) input.attack = false;
  if (e.button === 2) { input.block = false; publishPlayerState(true); }
});

const groundCanvas = document.createElement('canvas');
groundCanvas.width = VIEW_W;
groundCanvas.height = VIEW_H;
const gctx = groundCanvas.getContext('2d');
function hash2D(x, y) { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123; return n - Math.floor(n); }
function buildGroundCache() {
  const baseGrad = gctx.createLinearGradient(0, 0, 0, VIEW_H);
  baseGrad.addColorStop(0, '#2d5a3c'); baseGrad.addColorStop(1, '#1e3f2b');
  gctx.fillStyle = baseGrad; gctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (let y = 0; y < VIEW_H; y += TILE) {
    for (let x = 0; x < VIEW_W; x += TILE) {
      gctx.fillStyle = hash2D(x, y) > 0.5 ? 'rgba(98, 178, 96, 0.14)' : 'rgba(12, 28, 20, 0.14)';
      gctx.fillRect(x, y, TILE, TILE);
    }
  }
  gctx.fillStyle = '#5c4632'; gctx.fillRect(BORDER.x, 258, BORDER.w, 54);
  gctx.fillStyle = '#8b6b4a'; gctx.fillRect(BORDER.x, 263, BORDER.w, 44);
}
buildGroundCache();

function resizeCanvas() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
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
  const cx = player.x + player.w / 2, cy = player.y + player.h / 2, r = activeClass.weapon.range;
  const angle = touchMode && hasTouchAimed ? touchAimAngle : { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[player.facing];
  return { x: cx + Math.cos(angle) * (r * 0.5) - 24, y: cy + Math.sin(angle) * (r * 0.5) - 24, w: 48, h: 48 };
}
function getObstacleBoxes() { return [...trees.map((t) => getHitbox(t)), ...rocks.map((r) => getHitbox(r))]; }
function getSolidBoxes() { return [...getObstacleBoxes(), getHitbox(dummy)]; }

function fireArrow(chargeSec) {
  if (isSpawnProtected()) return;
  const dmg = Math.round(activeClass.weapon.damage * (1 + Math.min(3, Math.floor(chargeSec)) * 0.05) * 100) / 100;
  const speed = 320 + (Math.min(3, chargeSec) / 3) * 240;
  const proj = {
    kind: 'arrow', x: player.x + player.w / 2, y: player.y + 20,
    vx: Math.cos(player.aimAngle) * speed, vy: Math.sin(player.aimAngle) * speed,
    angle: player.aimAngle, damage: dmg, damageType: 'physical', radius: 5, traveled: 0,
    maxDist: 110 + (Math.min(3, chargeSec) / 3) * 165,
  };
  projectiles.push(proj);
  publishProjectile(proj);
  player.cooldownTimer = activeClass.weapon.cooldown;
}

function castArcaneBolt() {
  if (isSpawnProtected()) return;
  const speed = 310;
  const proj = {
    kind: 'arcane_bolt',
    x: player.x + player.w / 2 + Math.cos(player.aimAngle) * 14,
    y: player.y + 20 + Math.sin(player.aimAngle) * 14,
    vx: Math.cos(player.aimAngle) * speed, vy: Math.sin(player.aimAngle) * speed,
    angle: player.aimAngle, damage: activeClass.weapon.damage, damageType: 'magical',
    radius: 7, splashRadius: activeClass.weapon.splashRadius, traveled: 0, maxDist: activeClass.weapon.range,
  };
  projectiles.push(proj);
  publishProjectile(proj);
  player.cooldownTimer = activeClass.weapon.cooldown;
}

function drawRock(rock) {
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(rock.x + rock.w / 2, rock.y + rock.h - 2, rock.w * 0.48, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#64748b'; ctx.beginPath(); ctx.roundRect(rock.x + 2, rock.y + 3, rock.w - 4, rock.h - 4, 7); ctx.fill();
}

function drawTree(tree, timeSec, idx) {
  const sway = Math.sin(timeSec * 1.5 + idx * 1.3) * 1.6;
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath(); ctx.ellipse(tree.x + tree.w / 2, tree.y + tree.h - 14, 24, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5c3a21'; ctx.fillRect(tree.x + 26, tree.y + 46, 24, 42);
  ctx.fillStyle = '#2d6a4f'; ctx.beginPath(); ctx.arc(tree.x + tree.w / 2 + sway, tree.y + 24, 25, 0, Math.PI * 2); ctx.fill();
}

function drawDummy(d) {
  const shake = d.hurtTimer > 0 ? (Math.random() - 0.5) * 4 : 0;
  ctx.fillStyle = '#6b4423'; ctx.fillRect(d.x + shake + 13, d.y + 12, 6, 28);
  ctx.fillStyle = d.hurtTimer > 0 ? '#fca5a5' : '#d6b27c';
  ctx.beginPath(); ctx.roundRect(d.x + shake + 9, d.y + 12, 14, 18, 4); ctx.fill();
}

function drawPlayer(p, opts = {}) {
  const cls = opts.classObj || activeClass;
  const isBlocking = opts.blocking ?? input.block;
  const labelName = opts.username ?? profile?.username ?? '';
  const shielded = Boolean(opts.shielded);
  const bob = Math.abs(Math.sin(p.walkPhase)) * 2.2;
  const x = p.x, y = p.y - bob;

  ctx.fillStyle = cls.id === 'wizard' ? '#4c1d95' : '#8b5a2b';
  ctx.beginPath(); ctx.roundRect(x + 7, y + 14, 18, 17, 4); ctx.fill();
  ctx.fillStyle = '#f1c27d'; ctx.beginPath(); ctx.arc(x + 16, y + 10, 7.5, 0, Math.PI * 2); ctx.fill();

  if (shielded) {
    ctx.save(); ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x + p.w / 2, y + p.h / 2, 23, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  if (isBlocking) {
    ctx.save(); ctx.strokeStyle = cls.blockColor; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x + p.w / 2, y + p.h / 2, 26, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  if (labelName) {
    ctx.save(); ctx.font = 'bold 11px "Courier New", monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = '#f8fafc'; ctx.fillText(shielded ? `${labelName} [SHIELD]` : labelName, x + p.w / 2, y - 14); ctx.restore();
  }
}

function drawRemotePlayer(rp) {
  const cls = CLASSES[rp.classId] || CLASSES.basic_swordsman;
  const rx = rp.renderX ?? rp.x;
  const ry = rp.renderY ?? rp.y;
  drawPlayer(
    { x: rx, y: ry, w: player.w, h: player.h, walkPhase: rp.renderWalk ?? 0 },
    { classObj: cls, blocking: Boolean(rp.block), username: rp.username || 'Player', shielded: Boolean(rp.spawnProtected) }
  );
}

function drawProjectiles() {
  for (const pr of projectiles) {
    ctx.save(); ctx.translate(pr.x, pr.y); ctx.rotate(pr.angle);
    ctx.fillStyle = pr.kind === 'arcane_bolt' ? '#a855f7' : '#e2e8f0';
    ctx.beginPath(); ctx.arc(0, 0, pr.radius || 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawSpellBursts() {
  for (const b of spellBursts) {
    ctx.save(); ctx.globalAlpha = Math.max(0, b.life / b.maxLife); ctx.strokeStyle = b.color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
}

function drawPopups() {
  ctx.save(); ctx.font = 'bold 16px "Courier New", monospace'; ctx.textAlign = 'center';
  for (const pop of damagePopups) {
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    ctx.fillStyle = pop.color; ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.restore();
}

function drawHitboxes(solids) {
  if (!showHitboxes) return;
  ctx.save(); ctx.strokeStyle = '#fb7185';
  for (const s of solids) ctx.strokeRect(s.x, s.y, s.w, s.h);
  ctx.restore();
}

function update(dt) {
  if (isAnyMenuOpen() || wsKicked) return;
  if (player.cooldownTimer > 0) player.cooldownTimer = Math.max(0, player.cooldownTimer - dt);
  if (dummy.hurtTimer > 0) dummy.hurtTimer = Math.max(0, dummy.hurtTimer - dt);

  const pcx = player.x + player.w / 2, pcy = player.y + 20;
  player.aimAngle = touchMode && (touchAimActive || hasTouchAimed)
    ? touchAimAngle
    : Math.atan2(mouseWorldY - pcy, mouseWorldX - pcx);

  cdLabelEl.textContent = isSpawnProtected()
    ? `Spawn Shield: ${((spawnProtectedUntil - Date.now()) / 1000).toFixed(1)}s`
    : player.cooldownTimer > 0
      ? `Cooldown: ${player.cooldownTimer.toFixed(1)}s`
      : 'Ready';

  if (!isSpawnProtected()) {
    if (activeClass.id === 'basic_swordsman') {
      if (input.attack && !input.block && player.swingTimer <= 0 && player.cooldownTimer <= 0) {
        player.swingTimer = 0.2; player.cooldownTimer = activeClass.weapon.cooldown; player.hitAppliedThisSwing = false;
        publishPlayerState(true);
      }
      if (player.swingTimer > 0) {
        if (!player.hitAppliedThisSwing) {
          const atkBox = getAttackBox();
          let didHit = false;
          if (rectsOverlap(atkBox, getHurtbox(dummy))) {
            didHit = true; dummy.hurtTimer = 0.14;
            spawnPopup(dummy.x + dummy.w / 2, dummy.y - 6, `-${activeClass.weapon.damage}`, '#facc15');
          }
          for (const [rpId, rp] of remotePlayers.entries()) {
            if (rp.spawnProtected) continue;
            const rpBox = { x: rp.x + 6, y: rp.y + 4, w: 20, h: 34 };
            if (rectsOverlap(atkBox, rpBox)) {
              didHit = true;
              publishHitToPlayer(rpId, activeClass.weapon.damage, activeClass.weapon.damageType);
              spawnPopup(rp.x + player.w / 2, rp.y - 8, `-${activeClass.weapon.damage}`, '#facc15');
            }
          }
          if (didHit) { player.hitAppliedThisSwing = true; gainXP(5); }
        }
        player.swingTimer = Math.max(0, player.swingTimer - dt);
      }
    } else if (activeClass.id === 'archer') {
      if (input.attack && !input.block && player.cooldownTimer <= 0) player.chargeSec = Math.min(3.0, player.chargeSec + dt);
      else if (player.wasAttackHeld && !input.attack && player.chargeSec > 0 && player.cooldownTimer <= 0) {
        fireArrow(player.chargeSec); player.chargeSec = 0;
      } else if (!input.attack) player.chargeSec = 0;
    } else if (activeClass.id === 'wizard' && input.attack && !input.block && player.cooldownTimer <= 0) {
      castArcaneBolt();
    }
  }
  player.wasAttackHeld = input.attack;

  const dummyHurt = getHurtbox(dummy);
  const obstacles = getObstacleBoxes();

  for (let i = projectiles.length - 1; i >= 0; i--) {
    const pr = projectiles[i];
    const prevX = pr.x, prevY = pr.y;
    pr.x += pr.vx * dt; pr.y += pr.vy * dt;
    pr.traveled += Math.hypot(pr.vx * dt, pr.vy * dt);
    const isOwnProj = !pr.ownerId || pr.ownerId === clientId;

    if (isOwnProj && !isSpawnProtected() && segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect(dummyHurt, pr.radius))) {
      dummy.hurtTimer = 0.14;
      spawnPopup(dummy.x + dummy.w / 2, dummy.y - 6, `-${pr.damage}`, '#facc15');
      gainXP(5); projectiles.splice(i, 1); continue;
    }
    if (isOwnProj && !isSpawnProtected()) {
      let hitRemote = false;
      for (const [rpId, rp] of remotePlayers.entries()) {
        if (rp.spawnProtected) continue;
        const rpBox = { x: rp.x + 6, y: rp.y + 4, w: 20, h: 34 };
        if (segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect(rpBox, pr.radius))) {
          publishHitToPlayer(rpId, pr.damage, pr.damageType);
          spawnPopup(rp.x + player.w / 2, rp.y - 8, `-${pr.damage}`, '#facc15');
          gainXP(5); hitRemote = true; break;
        }
      }
      if (hitRemote) { projectiles.splice(i, 1); continue; }
    }
    if (obstacles.some((obs) => segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect(obs, pr.radius * 0.5)))
      || pr.traveled >= pr.maxDist || pr.x < BORDER.x || pr.x > BORDER.x + BORDER.w || pr.y < BORDER.y || pr.y > BORDER.y + BORDER.h) {
      projectiles.splice(i, 1);
    }
  }

  for (let i = spellBursts.length - 1; i >= 0; i--) { spellBursts[i].life -= dt; if (spellBursts[i].life <= 0) spellBursts.splice(i, 1); }
  for (let i = damagePopups.length - 1; i >= 0; i--) { damagePopups[i].y -= 32 * dt; damagePopups[i].life -= dt; if (damagePopups[i].life <= 0) damagePopups.splice(i, 1); }

  let dx = 0, dy = 0;
  if (input.left) dx -= 1; if (input.right) dx += 1; if (input.up) dy -= 1; if (input.down) dy += 1;
  const solids = getSolidBoxes();
  const moveSpeed = input.block ? activeClass.speed * 0.55 : activeClass.speed;
  player.vx = 0; player.vy = 0;
  if (dx !== 0 || dy !== 0) {
    player.facing = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    const len = Math.hypot(dx, dy);
    const dirX = dx / len, dirY = dy / len;
    const testX = { ...player, x: player.x + dirX * moveSpeed * dt };
    const hitX = getHitbox(testX);
    if (hitX.x >= BORDER.x + 2 && hitX.x + hitX.w <= BORDER.x + BORDER.w - 2 && !solids.some((s) => rectsOverlap(hitX, s))) {
      player.x = testX.x; player.vx = dirX * moveSpeed;
    }
    const testY = { ...player, y: player.y + dirY * moveSpeed * dt };
    const hitY = getHitbox(testY);
    if (hitY.y >= BORDER.y + 2 && hitY.y + hitY.h <= BORDER.y + BORDER.h - 2 && !solids.some((s) => rectsOverlap(hitY, s))) {
      player.y = testY.y; player.vy = dirY * moveSpeed;
    }
    player.walkPhase += 12 * dt;
  } else {
    player.walkPhase = 0;
  }

  const posAlpha = Math.min(1, dt * 16);
  const aimAlpha = Math.min(1, dt * 20);
  for (const rp of remotePlayers.values()) {
    const speed = Math.hypot(rp.vx || 0, rp.vy || 0);
    const targetX = (rp.x ?? 0) + (rp.vx || 0) * Math.min(dt, 0.05);
    const targetY = (rp.y ?? 0) + (rp.vy || 0) * Math.min(dt, 0.05);
    rp.renderX = (rp.renderX ?? targetX) + (targetX - (rp.renderX ?? targetX)) * posAlpha;
    rp.renderY = (rp.renderY ?? targetY) + (targetY - (rp.renderY ?? targetY)) * posAlpha;
    rp.renderAim = (rp.renderAim ?? rp.aimAngle ?? 0) + ((rp.aimAngle ?? 0) - (rp.renderAim ?? rp.aimAngle ?? 0)) * aimAlpha;
    rp.renderWalk = speed > 8 ? (rp.renderWalk ?? 0) + 12 * dt : 0;
  }

  mpSendTimer += dt;
  if (mpSendTimer >= 0.05) { mpSendTimer = 0; publishPlayerState(false); }
}

function render(nowMs) {
  const timeSec = nowMs / 1000;
  ctx.fillStyle = '#070d16'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const baseScale = Math.min(canvas.width / VIEW_W, canvas.height / VIEW_H);
  const offsetX = canvas.width / 2 - (VIEW_W / 2) * baseScale;
  const offsetY = canvas.height / 2 - (VIEW_H / 2) * baseScale;
  viewTransform = { scale: baseScale, offsetX, offsetY };

  ctx.save(); ctx.translate(offsetX, offsetY); ctx.scale(baseScale, baseScale);
  ctx.drawImage(groundCanvas, 0, 0);

  if (isLoggedIn) {
    for (const [i, t] of trees.entries()) drawTree(t, timeSec, i);
    for (const r of rocks) drawRock(r);
    drawDummy(dummy);
    for (const rp of remotePlayers.values()) drawRemotePlayer(rp);
    drawPlayer(player, { shielded: isSpawnProtected() });
  }

  drawProjectiles(); drawSpellBursts(); drawPopups(); drawHitboxes(getSolidBoxes());
  ctx.restore();
}

let lastTime = performance.now();
function loop(nowMs) {
  const dt = Math.min(0.05, (nowMs - lastTime) / 1000);
  lastTime = nowMs;
  update(dt); render(nowMs);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
