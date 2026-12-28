import './style.css';

const ACTIVE_SESSION_KEY = 'pj0_active_session_v1';
const ACCOUNTS_KEY = 'pj0_accounts_v1';
const TAKEN_USERNAMES_KEY = 'pj0_taken_usernames_v1';
const TAB_ID_KEY = 'pj0_tab_id_v1';
const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
const FIREBASE_DB_URL = (import.meta.env.VITE_FIREBASE_DATABASE_URL || '').trim().replace(/\/+$/, '');

const NAME_CHANGE_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000;
const STALE_PLAYER_MS = 15000;
const ACCOUNT_LEASE_TTL_MS = 5000;
const LOCK_MODAL_GRACE_MS = 2500;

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

function createLocalAccountId() {
  return `local_${Math.random().toString(36).slice(2, 10)}`;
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

function formatRemainingCooldown(ms) {
  const totalHours = Math.ceil(ms / (60 * 60 * 1000));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (days > 0) return `${days}d ${hours}h`;
  return `${hours}h`;
}

function claimUsername(rawName, ownerId, currentAcct = null) {
  const cleaned = rawName.trim().replace(/\s+/g, ' ');
  if (cleaned.length < 2) {
    return { ok: false, error: 'Username must be at least 2 characters.', changed: false };
  }

  const key = normalizeUsername(cleaned);
  const existingName = currentAcct?.username || '';
  const isSameName = existingName && normalizeUsername(existingName) === key;

  if (!isSameName && existingName && currentAcct?.lastUsernameChangeAt) {
    const elapsed = Date.now() - currentAcct.lastUsernameChangeAt;
    if (elapsed < NAME_CHANGE_COOLDOWN_MS) {
      const rem = formatRemainingCooldown(NAME_CHANGE_COOLDOWN_MS - elapsed);
      return {
        ok: false,
        error: `You can change your username again in ${rem} (14-day cooldown).`,
        changed: false,
      };
    }
  }

  const registry = loadTakenUsernames();
  const existingOwner = registry[key];

  if (existingOwner && existingOwner !== ownerId) {
    return { ok: false, error: `"${cleaned}" is already bound to another account.`, changed: false };
  }

  for (const [k, owner] of Object.entries(registry)) {
    if (owner === ownerId && k !== key) {
      delete registry[k];
    }
  }

  registry[key] = ownerId;
  saveTakenUsernames(registry);
  return { ok: true, username: cleaned, changed: !isSameName };
}

function loadActiveProfile() {
  const session = readJson(ACTIVE_SESSION_KEY, null);
  const accounts = loadAccounts();
  if (session?.accountId && accounts[session.accountId]) {
    return accounts[session.accountId];
  }
  return {
    accountId: session?.accountId || createLocalAccountId(),
    username: '',
    lastUsernameChangeAt: 0,
    provider: null,
    email: '',
    picture: '',
    classId: 'basic_swordsman',
    hasChosenClass: false,
  };
}

function persistAccount(acct) {
  const accounts = loadAccounts();
  accounts[acct.accountId] = acct;
  saveAccounts(accounts);
  writeJson(ACTIVE_SESSION_KEY, { accountId: acct.accountId });
}

let profile = loadActiveProfile();
let activeClass = CLASSES[profile.classId] || CLASSES.basic_swordsman;
let hasChosenClass = Boolean(profile.username && profile.hasChosenClass);
let authOpen = !profile.username;
let classMenuOpen = Boolean(profile.username && !hasChosenClass);

export const input = { up: false, down: false, left: false, right: false, attack: false, block: false };

let showHitboxes = false;
let mouseWorldX = 480;
let mouseWorldY = 270;
let viewTransform = { scale: 1, offsetX: 0, offsetY: 0 };
let touchAimAngle = 0;
let hasTouchAimed = false;
let touchAimActive = false;

function isAnyMenuOpen() {
  return authOpen || classMenuOpen;
}

function isTabletOrTouchDevice() {
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const hasTouch = navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
  return coarsePointer && hasTouch;
}

const tabletControls = document.getElementById('tablet-controls');
const touchMode = isTabletOrTouchDevice();

function bindControls() {
  if (!touchMode || !tabletControls) return;
  tabletControls.classList.remove('hidden');

  const moveBase = document.getElementById('move-joystick');
  const moveKnob = document.getElementById('move-joystick-knob');
  let movePointerId = null;

  const resetMoveStick = () => {
    movePointerId = null;
    input.up = input.down = input.left = input.right = false;
    if (moveKnob) moveKnob.style.transform = 'translate(0px, 0px)';
  };

  function updateMoveStick(clientX, clientY) {
    if (!moveBase || !moveKnob) return;
    const rect = moveBase.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(maxR, dist);
    const angle = Math.atan2(dy, dx);
    moveKnob.style.transform = `translate(${(Math.cos(angle) * clampedDist).toFixed(1)}px, ${(Math.sin(angle) * clampedDist).toFixed(1)}px)`;

    const deadzone = 10;
    input.left = dist > deadzone && Math.cos(angle) < -0.35;
    input.right = dist > deadzone && Math.cos(angle) > 0.35;
    input.up = dist > deadzone && Math.sin(angle) < -0.35;
    input.down = dist > deadzone && Math.sin(angle) > 0.35;
  }

  moveBase?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    movePointerId = e.pointerId;
    moveBase.setPointerCapture(e.pointerId);
    updateMoveStick(e.clientX, e.clientY);
  });
  moveBase?.addEventListener('pointermove', (e) => {
    if (e.pointerId !== movePointerId) return;
    e.preventDefault();
    updateMoveStick(e.clientX, e.clientY);
  });
  moveBase?.addEventListener('pointerup', (e) => { if (e.pointerId === movePointerId) resetMoveStick(); });
  moveBase?.addEventListener('pointercancel', (e) => { if (e.pointerId === movePointerId) resetMoveStick(); });

  const aimBase = document.getElementById('aim-joystick');
  const aimKnob = document.getElementById('aim-joystick-knob');
  let aimPointerId = null;

  const resetAimStick = () => {
    aimPointerId = null;
    touchAimActive = false;
    input.attack = false;
    if (aimKnob) aimKnob.style.transform = 'translate(0px, 0px)';
  };

  function updateAimStick(clientX, clientY) {
    if (!aimBase || !aimKnob) return;
    const rect = aimBase.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(maxR, dist);
    const angle = Math.atan2(dy, dx);
    aimKnob.style.transform = `translate(${(Math.cos(angle) * clampedDist).toFixed(1)}px, ${(Math.sin(angle) * clampedDist).toFixed(1)}px)`;
    if (dist > 6) {
      touchAimAngle = angle;
      hasTouchAimed = true;
      player.aimAngle = angle;
    }
  }

  aimBase?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    aimPointerId = e.pointerId;
    aimBase.setPointerCapture(e.pointerId);
    touchAimActive = true;
    input.attack = true;
    updateAimStick(e.clientX, e.clientY);
  });
  aimBase?.addEventListener('pointermove', (e) => {
    if (e.pointerId !== aimPointerId) return;
    e.preventDefault();
    updateAimStick(e.clientX, e.clientY);
  });
  aimBase?.addEventListener('pointerup', (e) => { if (e.pointerId === aimPointerId) resetAimStick(); });
  aimBase?.addEventListener('pointercancel', (e) => { if (e.pointerId === aimPointerId) resetAimStick(); });

  const blockBtn = document.getElementById('btn-block');
  if (blockBtn) {
    const press = (e) => { e.preventDefault(); input.block = true; blockBtn.classList.add('active'); publishPlayerState(); };
    const release = (e) => { e.preventDefault(); input.block = false; blockBtn.classList.remove('active'); publishPlayerState(); };
    blockBtn.addEventListener('pointerdown', press);
    blockBtn.addEventListener('pointerup', release);
    blockBtn.addEventListener('pointercancel', release);
    blockBtn.addEventListener('pointerleave', release);
  }
}
bindControls();

const keyMap = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
};

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyC' && !authOpen) {
    setClassMenuOpen(!classMenuOpen);
    return;
  }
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

const app = document.querySelector('#app');
app.innerHTML = `
  <div style="position:relative; width:100%; height:100%;">
    <div class="hud-top-right">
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
        <button type="button" id="open-auth-btn" class="hud-btn">Profile</button>
      </div>
    </div>

    <canvas id="game-canvas"></canvas>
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
const usernameInputEl = document.getElementById('username-input');
const localSigninBtn = document.getElementById('local-signin-btn');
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
  x: 200, y: 256, w: 32, h: 40, hit: { ox: 8, oy: 26, w: 16, h: 11 },
  hurt: { ox: 6, oy: 4, w: 20, h: 34 },
  facing: 'right', aimAngle: 0, hp: 100, maxHp: 100, level: 1, xp: 0, xpToNext: 25,
  walkPhase: 0, swingTimer: 0, cooldownTimer: 0, chargeSec: 0, wasAttackHeld: false, hitAppliedThisSwing: false,
};

const projectiles = [];
const spellBursts = [];
const damagePopups = [];

// --- Real-Time Multiplayer (Firebase SSE + Fast Publish + Ping) ---
const remotePlayers = new Map();
const seenProjIds = new Set();
const seenHitIds = new Set();
const clientId = getOrCreateTabId();
let mpSendTimer = 0;
let mpPublishInFlight = false;
let mpLastError = '';
let mpPingMs = null;
let leaseIntervalId = null;
let playersStream = null;
let projStream = null;
let hitsStream = null;
let accountLockedByOtherDevice = false;
let foreignLockFirstSeenAt = 0;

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

function buildPlayerPayload() {
  return {
    id: clientId,
    accountId: profile.accountId,
    x: Math.round(player.x),
    y: Math.round(player.y),
    hp: Number(player.hp.toFixed(1)),
    maxHp: player.maxHp,
    facing: player.facing,
    classId: activeClass.id,
    username: profile.username || 'Guest',
    walkPhase: Number(player.walkPhase.toFixed(2)),
    aimAngle: Number(player.aimAngle.toFixed(3)),
    swingTimer: Number(player.swingTimer.toFixed(2)),
    block: Boolean(input.block),
    updatedAt: Date.now(),
  };
}

function updateLobbyStatus() {
  if (!FIREBASE_DB_URL) {
    mpStatusEl.textContent = 'Solo (missing VITE_FIREBASE_DATABASE_URL)';
    return;
  }
  if (accountLockedByOtherDevice) {
    mpStatusEl.textContent = 'Account active on another device';
    return;
  }
  pruneStaleRemotePlayers();
  if (mpLastError) {
    mpStatusEl.textContent = `Global Arena · ${mpLastError}`;
    return;
  }
  const pingTxt = mpPingMs != null ? ` · ${Math.round(mpPingMs)}ms` : '';
  mpStatusEl.textContent = `Global Arena · ${remotePlayers.size + 1} online${pingTxt}`;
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
    updatedAt: rp.updatedAt || Date.now(),
  });
}

async function claimAccountLease(forceTakeover = false) {
  if (!FIREBASE_DB_URL || !profile.username) return true;
  if (document.visibilityState === 'hidden' && !forceTakeover) return !accountLockedByOtherDevice;

  const lockKey = encodeURIComponent(profile.accountId);
  const url = `${FIREBASE_DB_URL}/arena/accountLocks/${lockKey}.json`;
  const now = Date.now();
  try {
    const res = await fetch(`${url}?t=${now}`, { cache: 'no-store' });
    if (!res.ok) return true;
    const current = await res.json();
    const hasForeignHolder =
      !forceTakeover &&
      current &&
      current.holderId &&
      current.holderId !== clientId &&
      now - (current.updatedAt || 0) < ACCOUNT_LEASE_TTL_MS;

    if (hasForeignHolder) {
      if (!foreignLockFirstSeenAt) foreignLockFirstSeenAt = now;
      if (now - foreignLockFirstSeenAt >= LOCK_MODAL_GRACE_MS) {
        accountLockedByOtherDevice = true;
        setAuthError('Another active session holds this account. Click Save & Continue to take over.');
        if (!authOpen) setAuthOpen(true);
        updateLobbyStatus();
      }
      return false;
    }

    foreignLockFirstSeenAt = 0;
    accountLockedByOtherDevice = false;
    await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ holderId: clientId, updatedAt: now }),
      keepalive: true,
    });
    return true;
  } catch {
    return true;
  }
}

async function publishPlayerState() {
  if (!FIREBASE_DB_URL || !profile.username || accountLockedByOtherDevice || mpPublishInFlight) return;
  mpPublishInFlight = true;
  const t0 = performance.now();
  try {
    const res = await fetch(`${FIREBASE_DB_URL}/arena/players/${encodeURIComponent(clientId)}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildPlayerPayload()),
      keepalive: true,
    });
    if (res.ok) {
      mpLastError = '';
      setPingDisplay(performance.now() - t0);
    } else {
      mpLastError = `DB HTTP ${res.status}`;
    }
  } catch {
    mpLastError = 'DB network error';
    setPingDisplay(null);
  } finally {
    mpPublishInFlight = false;
    updateLobbyStatus();
  }
}

async function removePlayerState() {
  if (!FIREBASE_DB_URL) return;
  try {
    await fetch(`${FIREBASE_DB_URL}/arena/players/${encodeURIComponent(clientId)}.json`, {
      method: 'DELETE',
      keepalive: true,
    });
    if (profile.accountId) {
      const lockUrl = `${FIREBASE_DB_URL}/arena/accountLocks/${encodeURIComponent(profile.accountId)}.json`;
      const res = await fetch(`${lockUrl}?t=${Date.now()}`, { cache: 'no-store' });
      const current = res.ok ? await res.json() : null;
      if (!current || current.holderId === clientId) {
        await fetch(lockUrl, { method: 'DELETE', keepalive: true });
      }
    }
  } catch {
    // Ignore
  }
}

async function publishProjectile(proj) {
  if (!FIREBASE_DB_URL || accountLockedByOtherDevice) return;
  const projId = `${clientId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  seenProjIds.add(projId);
  try {
    await fetch(`${FIREBASE_DB_URL}/arena/projectiles/${encodeURIComponent(projId)}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...proj, ownerId: clientId, createdAt: Date.now() }),
    });
  } catch {
    // Ignore transient network hiccups
  }
}

async function publishHitToPlayer(targetId, amount, damageType) {
  if (!FIREBASE_DB_URL || !targetId || targetId === clientId || accountLockedByOtherDevice) return;
  const hitId = `${clientId}_${targetId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  seenHitIds.add(hitId);
  try {
    await fetch(`${FIREBASE_DB_URL}/arena/hits/${encodeURIComponent(hitId)}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        attackerId: clientId,
        targetId,
        amount,
        damageType,
        createdAt: Date.now(),
      }),
    });
  } catch {
    // Ignore transient network hiccups
  }
}

function closeStreams() {
  playersStream?.close();
  projStream?.close();
  hitsStream?.close();
  playersStream = null;
  projStream = null;
  hitsStream = null;
}

function openStreams() {
  if (!FIREBASE_DB_URL) return;
  closeStreams();

  playersStream = new EventSource(`${FIREBASE_DB_URL}/arena/players.json`);
  const handlePlayerStream = (event) => {
    const payload = JSON.parse(event.data || 'null');
    if (!payload) return;
    if (payload.path === '/') {
      remotePlayers.clear();
      const map = payload.data || {};
      for (const [id, rp] of Object.entries(map)) upsertRemotePlayer(id, rp);
    } else {
      const id = payload.path.replace(/^\/+/, '');
      if (!id || id === clientId) return;
      if (payload.data) upsertRemotePlayer(id, payload.data);
      else remotePlayers.delete(id);
    }
    mpLastError = '';
    updateLobbyStatus();
  };
  playersStream.addEventListener('put', handlePlayerStream);
  playersStream.addEventListener('patch', handlePlayerStream);

  projStream = new EventSource(`${FIREBASE_DB_URL}/arena/projectiles.json`);
  const handleProjStream = (event) => {
    if (document.visibilityState !== 'visible') return;
    const payload = JSON.parse(event.data || 'null');
    const data = payload?.data;
    if (!data) return;
    const entries = payload.path === '/' ? Object.entries(data) : [[payload.path.replace(/^\/+/, ''), data]];
    const cutoff = Date.now() - 3500;
    for (const [id, pr] of entries) {
      if (!pr || pr.ownerId === clientId || seenProjIds.has(id) || (pr.createdAt || 0) < cutoff) continue;
      seenProjIds.add(id);
      projectiles.push(pr);
    }
  };
  projStream.addEventListener('put', handleProjStream);
  projStream.addEventListener('patch', handleProjStream);

  hitsStream = new EventSource(`${FIREBASE_DB_URL}/arena/hits.json`);
  const handleHitStream = (event) => {
    const payload = JSON.parse(event.data || 'null');
    const data = payload?.data;
    if (!data) return;
    const entries = payload.path === '/' ? Object.entries(data) : [[payload.path.replace(/^\/+/, ''), data]];
    const cutoff = Date.now() - 4000;
    for (const [id, hit] of entries) {
      if (!hit || seenHitIds.has(id) || (hit.createdAt || 0) < cutoff) continue;
      seenHitIds.add(id);
      if (hit.targetId === clientId) {
        applyDamageToPlayer(hit.amount, hit.damageType);
        publishPlayerState();
      }
    }
  };
  hitsStream.addEventListener('put', handleHitStream);
  hitsStream.addEventListener('patch', handleHitStream);
}

function startGlobalArenaSync() {
  if (!FIREBASE_DB_URL) {
    updateLobbyStatus();
    return;
  }

  openStreams();
  claimAccountLease(true).then((ok) => {
    if (ok) publishPlayerState();
  });

  if (leaseIntervalId) clearInterval(leaseIntervalId);
  leaseIntervalId = setInterval(async () => {
    const ok = await claimAccountLease(false);
    if (ok && document.visibilityState === 'visible') {
      publishPlayerState();
    }
    updateLobbyStatus();
  }, 2000);

  const cleanup = () => {
    if (leaseIntervalId) clearInterval(leaseIntervalId);
    closeStreams();
    removePlayerState();
    if (navigator.sendBeacon) {
      navigator.sendBeacon(`${FIREBASE_DB_URL}/arena/players/${encodeURIComponent(clientId)}.json?x-http-method-override=DELETE`);
    }
  };
  window.addEventListener('beforeunload', cleanup);
  window.addEventListener('pagehide', cleanup);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      projectiles.length = 0;
      lastTime = performance.now();
      openStreams();
      claimAccountLease(false).then((ok) => {
        if (ok) publishPlayerState();
      });
    } else {
      closeStreams();
    }
  });
}
startGlobalArenaSync();

function setAuthError(msg) {
  authStatusEl.textContent = msg;
  authStatusEl.classList.toggle('error', Boolean(msg));
}

function syncProfileHud() {
  switchAccountBtn.classList.toggle('hidden', !profile.username);
  closeAuthBtn.classList.toggle('hidden', !profile.username);
}

function syncHudClassInfo() {
  classLabelEl.textContent = activeClass.name;
  const dmgTag = activeClass.weapon.damageType === 'magical' ? 'magic' : 'dmg';
  weaponLabelEl.textContent = `${activeClass.weapon.name} (${activeClass.weapon.damage} ${dmgTag} · ${activeClass.weapon.cooldown}s CD · SPD ${activeClass.speed})`;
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
  authOpen = open;
  authMenuEl.classList.toggle('hidden', !open);
  if (open) {
    usernameInputEl.value = profile.username || '';
    if (accountLockedByOtherDevice) {
      setAuthError('Another active session holds this account. Click Save & Continue to take over.');
    } else if (profile.username && profile.lastUsernameChangeAt) {
      const elapsed = Date.now() - profile.lastUsernameChangeAt;
      if (elapsed < NAME_CHANGE_COOLDOWN_MS) {
        const rem = formatRemainingCooldown(NAME_CHANGE_COOLDOWN_MS - elapsed);
        setAuthError(`Name lock active: next change in ${rem}.`);
      } else {
        setAuthError('');
      }
    } else {
      setAuthError('');
    }
  }
  refreshCursorState();
}

function setClassMenuOpen(open) {
  classMenuOpen = open;
  classMenuEl.classList.toggle('hidden', !open);
  refreshCursorState();
}

function decodeJwtPayload(token) {
  const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(atob(base64));
}

function initGoogleSignIn() {
  const wrap = document.getElementById('google-btn-wrap');
  if (!GOOGLE_CLIENT_ID) {
    wrap.classList.add('hidden');
    googleFallbackBtn.addEventListener('click', () => {
      setAuthError('Missing VITE_GOOGLE_CLIENT_ID in .env. Add it and restart npm run dev.');
    });
    return;
  }

  googleFallbackBtn.classList.add('hidden');
  const tryRender = () => {
    if (!window.google?.accounts?.id) { setTimeout(tryRender, 200); return; }
    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: async (response) => {
        const info = decodeJwtPayload(response.credential);
        const googleAccountId = `google_${info.sub}`;
        const accounts = loadAccounts();
        const existing = accounts[googleAccountId];

        const typedName = usernameInputEl.value.trim();
        const candidateName = typedName || existing?.username || info.given_name || info.name || 'GooglePlayer';
        const claim = claimUsername(candidateName, googleAccountId, existing);
        if (!claim.ok) {
          setAuthError(claim.error);
          return;
        }

        profile = {
          accountId: googleAccountId,
          username: claim.username,
          lastUsernameChangeAt: claim.changed ? Date.now() : (existing?.lastUsernameChangeAt || Date.now()),
          provider: 'google',
          email: info.email || '',
          picture: info.picture || '',
          classId: existing?.classId || profile.classId || 'basic_swordsman',
          hasChosenClass: Boolean(existing?.hasChosenClass),
        };
        activeClass = CLASSES[profile.classId] || CLASSES.basic_swordsman;
        hasChosenClass = profile.hasChosenClass;
        persistAccount(profile);
        syncProfileHud();
        syncHudClassInfo();
        await claimAccountLease(true);
        publishPlayerState();
        setAuthOpen(false);
        if (!hasChosenClass) setClassMenuOpen(true);
      },
    });
    window.google.accounts.id.renderButton(wrap, { theme: 'outline', size: 'large', width: 320 });
  };
  tryRender();
}

localSigninBtn.addEventListener('click', async () => {
  const existing = loadAccounts()[profile.accountId] || profile;
  const claim = claimUsername(usernameInputEl.value, profile.accountId, existing);
  if (!claim.ok) {
    setAuthError(claim.error);
    return;
  }
  profile = {
    ...profile,
    username: claim.username,
    lastUsernameChangeAt: claim.changed ? Date.now() : (existing?.lastUsernameChangeAt || Date.now()),
    provider: profile.provider === 'google' ? 'google' : 'local',
  };
  persistAccount(profile);
  syncProfileHud();
  await claimAccountLease(true);
  publishPlayerState();
  setAuthOpen(false);
  if (!hasChosenClass) setClassMenuOpen(true);
});

switchAccountBtn.addEventListener('click', async () => {
  await removePlayerState();
  accountLockedByOtherDevice = false;
  foreignLockFirstSeenAt = 0;
  const freshId = createLocalAccountId();
  writeJson(ACTIVE_SESSION_KEY, { accountId: freshId });
  profile = {
    accountId: freshId,
    username: '',
    lastUsernameChangeAt: 0,
    provider: null,
    email: '',
    picture: '',
    classId: 'basic_swordsman',
    hasChosenClass: false,
  };
  activeClass = CLASSES.basic_swordsman;
  hasChosenClass = false;
  usernameInputEl.value = '';
  syncProfileHud();
  syncHudClassInfo();
  updateLobbyStatus();
  setAuthError('Logged out. Sign in with Google or pick a new unused username.');
});

closeAuthBtn.addEventListener('click', () => {
  if (profile.username) {
    accountLockedByOtherDevice = false;
    foreignLockFirstSeenAt = 0;
    setAuthOpen(false);
  }
});

document.querySelectorAll('.class-card').forEach((card) => {
  card.addEventListener('click', () => {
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
    publishPlayerState();
    setClassMenuOpen(false);
  });
});

closeMenuBtn.addEventListener('click', () => { if (hasChosenClass) setClassMenuOpen(false); });
openClassBtn.addEventListener('click', () => setClassMenuOpen(true));
openAuthBtn.addEventListener('click', () => setAuthOpen(true));

if (hasChosenClass) closeMenuBtn.classList.remove('hidden');
syncProfileHud();
syncHudClassInfo();
refreshCursorState();
initGoogleSignIn();

window.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  mouseWorldX = (e.clientX - rect.left - viewTransform.offsetX) / viewTransform.scale;
  mouseWorldY = (e.clientY - rect.top - viewTransform.offsetY) / viewTransform.scale;
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('mousedown', (e) => {
  if (isAnyMenuOpen() || accountLockedByOtherDevice) return;
  if (e.button === 0) input.attack = true;
  if (e.button === 2) { input.block = true; publishPlayerState(); }
});
window.addEventListener('mouseup', (e) => {
  if (e.button === 0) input.attack = false;
  if (e.button === 2) { input.block = false; publishPlayerState(); }
});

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
    spawnPopup(player.x + player.w / 2, player.y - 16, 'RESPAWNED', '#38bdf8');
  }
  updateHpUI();
  const label = blocked ? `-${finalDamage} BLK` : `-${finalDamage}`;
  const color = damageType === 'magical' ? '#c084fc' : blocked ? '#60a5fa' : '#fb7185';
  spawnPopup(player.x + player.w / 2, player.y - 6, label, color);
}

const groundCanvas = document.createElement('canvas');
groundCanvas.width = VIEW_W;
groundCanvas.height = VIEW_H;
const gctx = groundCanvas.getContext('2d');

function hash2D(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function buildGroundCache() {
  const baseGrad = gctx.createLinearGradient(0, 0, 0, VIEW_H);
  baseGrad.addColorStop(0, '#2d5a3c');
  baseGrad.addColorStop(1, '#1e3f2b');
  gctx.fillStyle = baseGrad;
  gctx.fillRect(0, 0, VIEW_W, VIEW_H);

  for (let y = 0; y < VIEW_H; y += TILE) {
    for (let x = 0; x < VIEW_W; x += TILE) {
      const r = hash2D(x, y);
      gctx.fillStyle = r > 0.5 ? 'rgba(98, 178, 96, 0.14)' : 'rgba(12, 28, 20, 0.14)';
      gctx.fillRect(x, y, TILE, TILE);
    }
  }

  const roadY = 258, roadH = 54;
  gctx.fillStyle = '#5c4632';
  gctx.fillRect(BORDER.x, roadY, BORDER.w, roadH);
  gctx.fillStyle = '#8b6b4a';
  gctx.fillRect(BORDER.x, roadY + 5, BORDER.w, roadH - 10);

  for (let x = BORDER.x + 8; x < BORDER.x + BORDER.w - 16; x += 28) {
    const r = hash2D(x, roadY);
    gctx.fillStyle = r > 0.5 ? '#94a3b8' : '#64748b';
    gctx.fillRect(x, roadY - 3, 20, 7);
    gctx.fillRect(x + 8, roadY + roadH - 4, 20, 7);
  }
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

function getAttackBox() {
  const cx = player.x + player.w / 2, cy = player.y + player.h / 2, r = activeClass.weapon.range;
  const angle = touchMode && hasTouchAimed ? touchAimAngle : { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[player.facing];
  return { x: cx + Math.cos(angle) * (r * 0.5) - 24, y: cy + Math.sin(angle) * (r * 0.5) - 24, w: 48, h: 48 };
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
  if (touchMode) {
    return hasTouchAimed ? touchAimAngle : player.aimAngle;
  }
  return player.aimAngle;
}

function fireArrow(chargeSec) {
  const shotAngle = getShotAngle();
  const dmg = Math.round(activeClass.weapon.damage * getChargeBonusMultiplier(chargeSec) * 100) / 100;
  const speed = 320 + (Math.min(3, chargeSec) / 3) * 240;
  const proj = {
    kind: 'arrow', x: player.x + player.w / 2, y: player.y + 20,
    vx: Math.cos(shotAngle) * speed, vy: Math.sin(shotAngle) * speed,
    angle: shotAngle, damage: dmg, damageType: 'physical', radius: 5, traveled: 0, maxDist: getArrowRange(chargeSec),
  };
  projectiles.push(proj);
  publishProjectile(proj);
  player.cooldownTimer = activeClass.weapon.cooldown;
}

function castArcaneBolt() {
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

function drawRock(rock) {
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(rock.x + rock.w / 2, rock.y + rock.h - 2, rock.w * 0.48, 6, 0, 0, Math.PI * 2); ctx.fill();
  const grad = ctx.createLinearGradient(rock.x, rock.y, rock.x, rock.y + rock.h);
  grad.addColorStop(0, '#94a3b8'); grad.addColorStop(1, '#334155');
  ctx.fillStyle = grad; ctx.beginPath(); ctx.roundRect(rock.x + 2, rock.y + 3, rock.w - 4, rock.h - 4, 7); ctx.fill();
}

function drawTree(tree, timeSec, idx) {
  const sway = Math.sin(timeSec * 1.5 + idx * 1.3) * 1.6;
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath(); ctx.ellipse(tree.x + tree.w / 2, tree.y + tree.h - 14, 24, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5c3a21'; ctx.fillRect(tree.x + 26, tree.y + 46, 24, 42);
  for (const cl of [{ dx: -12, dy: 0, r: 22, c: '#1b4332' }, { dx: 12, dy: 2, r: 21, c: '#23533d' }, { dx: 0, dy: -14, r: 25, c: '#2d6a4f' }, { dx: -5, dy: -20, r: 14, c: '#52b788' }]) {
    ctx.fillStyle = cl.c;
    ctx.beginPath(); ctx.arc(tree.x + tree.w / 2 + cl.dx + sway, tree.y + 34 + cl.dy, cl.r, 0, Math.PI * 2); ctx.fill();
  }
}

function drawDummy(d) {
  const shake = d.hurtTimer > 0 ? (Math.random() - 0.5) * 4 : 0;
  const x = d.x + shake, y = d.y;
  ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.beginPath(); ctx.ellipse(x + d.w / 2, y + d.h - 4, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b4423'; ctx.fillRect(x + 13, y + 12, 6, 28); ctx.fillRect(x + 4, y + 18, 24, 5);
  ctx.fillStyle = d.hurtTimer > 0 ? '#fca5a5' : '#d6b27c';
  ctx.beginPath(); ctx.roundRect(x + 9, y + 12, 14, 18, 4); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 16, y + 8, 7, 0, Math.PI * 2); ctx.fill();
}

function drawAimLine() {
  if (activeClass.id !== 'archer' || player.chargeSec <= 0) return;
  const isFullyCharged = player.chargeSec >= 3.0;
  const length = getArrowRange(player.chargeSec);
  const startX = player.x + player.w / 2, startY = player.y + 20;
  const angle = getShotAngle();
  ctx.save();
  ctx.strokeStyle = isFullyCharged ? 'rgba(239, 68, 68, 0.65)' : 'rgba(74, 222, 128, 0.6)';
  ctx.lineWidth = isFullyCharged ? 3.5 : 2.5;
  ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.moveTo(startX, startY); ctx.lineTo(startX + Math.cos(angle) * length, startY + Math.sin(angle) * length); ctx.stroke();
  ctx.restore();
}

function drawReticle() {
  if (touchMode || isAnyMenuOpen() || activeClass.id === 'basic_swordsman') return;
  ctx.save();
  ctx.strokeStyle = activeClass.id === 'wizard' ? 'rgba(192, 132, 252, 0.85)' : 'rgba(248, 250, 252, 0.75)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(mouseWorldX, mouseWorldY, 6, 0, Math.PI * 2);
  ctx.moveTo(mouseWorldX - 10, mouseWorldY); ctx.lineTo(mouseWorldX - 4, mouseWorldY);
  ctx.moveTo(mouseWorldX + 4, mouseWorldY); ctx.lineTo(mouseWorldX + 10, mouseWorldY);
  ctx.moveTo(mouseWorldX, mouseWorldY - 10); ctx.lineTo(mouseWorldX, mouseWorldY - 4);
  ctx.moveTo(mouseWorldX, mouseWorldY + 4); ctx.lineTo(mouseWorldX, mouseWorldY + 10);
  ctx.stroke();
  ctx.restore();
}

function drawPlayer(p, opts = {}) {
  const cls = opts.classObj || activeClass;
  const isBlocking = opts.blocking ?? input.block;
  const labelName = opts.username ?? profile.username;

  const bob = Math.abs(Math.sin(p.walkPhase)) * 2.2;
  const x = p.x, y = p.y - bob;
  ctx.fillStyle = 'rgba(0,0,0,0.36)'; ctx.beginPath(); ctx.ellipse(x + p.w / 2, p.y + p.h - 5, 12, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  const stride = Math.sin(p.walkPhase) * 4;
  ctx.fillStyle = '#3f2a1d'; ctx.fillRect(x + 9, y + 29 + stride * 0.5, 5, 9); ctx.fillRect(x + 18, y + 29 - stride * 0.5, 5, 9);

  if (cls.id === 'wizard') {
    ctx.fillStyle = '#4c1d95'; ctx.beginPath(); ctx.roundRect(x + 6, y + 14, 20, 19, 4); ctx.fill();
    ctx.fillStyle = '#facc15'; ctx.fillRect(x + 14.5, y + 15, 3, 17);
  } else {
    ctx.fillStyle = '#8b5a2b'; ctx.beginPath(); ctx.roundRect(x + 7, y + 14, 18, 17, 4); ctx.fill();
    ctx.fillStyle = '#5c3a1a'; ctx.fillRect(x + 8, y + 25, 16, 3);
  }

  ctx.fillStyle = '#f1c27d'; ctx.beginPath(); ctx.arc(x + 16, y + 10, 7.5, 0, Math.PI * 2); ctx.fill();
  if (cls.id === 'wizard') {
    ctx.fillStyle = '#3b0764'; ctx.beginPath(); ctx.ellipse(x + 16, y + 5, 12, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 8, y + 5); ctx.lineTo(x + 16, y - 10); ctx.lineTo(x + 24, y + 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#facc15'; ctx.fillRect(x + 10, y + 2.5, 12, 2);
  } else {
    ctx.fillStyle = cls.id === 'archer' ? '#166534' : '#3b2416';
    ctx.beginPath(); ctx.arc(x + 16, y + 7.5, 7.5, Math.PI, 0); ctx.fill();
  }

  if (isBlocking) {
    ctx.save(); ctx.strokeStyle = cls.blockColor; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x + p.w / 2, y + p.h / 2, 24, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }

  ctx.save();
  ctx.translate(x + p.w / 2, y + 20);
  if (cls.id === 'basic_swordsman') {
    const baseAngle = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[p.facing];
    const swingOffset = p.swingTimer > 0 ? Math.sin((1 - p.swingTimer / 0.2) * Math.PI) * 1.45 : 0;
    ctx.rotate(baseAngle + swingOffset - 0.35);
    ctx.fillStyle = '#4a2e14'; ctx.fillRect(10, -4.5, 3, 9);
    ctx.fillStyle = '#b8844c'; ctx.fillRect(13, -1.8, 17, 3.6);
  } else if (cls.id === 'archer') {
    ctx.rotate(p.aimAngle); ctx.strokeStyle = '#92400e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(10, 0, 12, -Math.PI / 2.3, Math.PI / 2.3); ctx.stroke();
    const pull = (Math.min(3, p.chargeSec) / 3) * 8;
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(12, -11); ctx.lineTo(12 - pull, 0); ctx.lineTo(12, 11); ctx.stroke();
  } else {
    ctx.rotate(p.aimAngle); ctx.fillStyle = '#713f12'; ctx.fillRect(4, -2, 20, 4);
    const orbReady = p.cooldownTimer <= 0;
    ctx.fillStyle = orbReady ? '#c084fc' : '#475569'; ctx.beginPath(); ctx.arc(25, 0, 4.5, 0, Math.PI * 2); ctx.fill();
    if (orbReady) { ctx.fillStyle = '#e0f2fe'; ctx.beginPath(); ctx.arc(25, 0, 2, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();

  if (labelName) {
    ctx.save(); ctx.font = 'bold 11px "Courier New", monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'; ctx.fillText(labelName, x + p.w / 2 + 1, y - 13);
    ctx.fillStyle = '#f8fafc'; ctx.fillText(labelName, x + p.w / 2, y - 14); ctx.restore();
  }
}

function drawRemotePlayer(rp) {
  const cls = CLASSES[rp.classId] || CLASSES.basic_swordsman;
  const rx = rp.renderX ?? rp.x;
  const ry = rp.renderY ?? rp.y;
  drawPlayer(
    {
      x: rx, y: ry, w: player.w, h: player.h,
      facing: rp.facing, aimAngle: rp.renderAim ?? rp.aimAngle,
      walkPhase: rp.renderWalk ?? rp.walkPhase, swingTimer: rp.swingTimer,
      chargeSec: 0, cooldownTimer: 0,
    },
    {
      classObj: cls,
      blocking: Boolean(rp.block),
      username: rp.username || 'Player',
    }
  );

  const maxHp = rp.maxHp || 100;
  const hp = Math.max(0, Math.min(maxHp, rp.hp ?? maxHp));
  const barW = 36, barH = 5;
  const bx = rx + player.w / 2 - barW / 2;
  const by = ry - 28;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(bx, by, barW, barH);
  ctx.fillStyle = '#f87171';
  ctx.fillRect(bx, by, barW * (hp / maxHp), barH);
}

function drawProjectiles() {
  for (const pr of projectiles) {
    ctx.save(); ctx.translate(pr.x, pr.y); ctx.rotate(pr.angle);
    if (pr.kind === 'arrow') {
      ctx.strokeStyle = '#b8844c'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(8, 0); ctx.stroke();
      ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(6, -3); ctx.lineTo(6, 3); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(192, 132, 252, 0.35)'; ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a855f7'; ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e0f2fe'; ctx.beginPath(); ctx.arc(1, 0, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

function drawSpellBursts() {
  for (const b of spellBursts) {
    const progress = 1 - b.life / b.maxLife;
    ctx.save(); ctx.globalAlpha = Math.max(0, b.life / b.maxLife); ctx.strokeStyle = b.color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(b.x, b.y, 8 + progress * b.radius, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
}

function drawPopups() {
  ctx.save(); ctx.font = 'bold 16px "Courier New", monospace'; ctx.textAlign = 'center';
  for (const pop of damagePopups) {
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    ctx.fillStyle = '#000000'; ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
    ctx.fillStyle = pop.color; ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.restore();
}

function drawHitboxes(solids) {
  if (!showHitboxes) return;
  ctx.save(); ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#fb7185'; for (const s of solids) ctx.strokeRect(s.x, s.y, s.w, s.h);
  const dh = getHurtbox(dummy); ctx.strokeStyle = '#4ade80'; ctx.strokeRect(dh.x, dh.y, dh.w, dh.h);
  const ph = getHitbox(player); ctx.strokeStyle = '#38bdf8'; ctx.strokeRect(ph.x, ph.y, ph.w, ph.h);
  if (player.swingTimer > 0 && activeClass.id === 'basic_swordsman') {
    const ab = getAttackBox(); ctx.strokeStyle = '#facc15'; ctx.strokeRect(ab.x, ab.y, ab.w, ab.h);
  }
  ctx.restore();
}

function update(dt) {
  if (isAnyMenuOpen() || accountLockedByOtherDevice) return;
  if (player.cooldownTimer > 0) player.cooldownTimer = Math.max(0, player.cooldownTimer - dt);
  if (dummy.hurtTimer > 0) dummy.hurtTimer = Math.max(0, dummy.hurtTimer - dt);

  const pcx = player.x + player.w / 2, pcy = player.y + 20;
  if (touchMode) {
    if (touchAimActive || hasTouchAimed) player.aimAngle = touchAimAngle;
  } else {
    player.aimAngle = Math.atan2(mouseWorldY - pcy, mouseWorldX - pcx);
  }

  if (player.cooldownTimer > 0) {
    cdLabelEl.textContent = `Cooldown: ${player.cooldownTimer.toFixed(1)}s`; cdLabelEl.style.color = '#fb7185';
  } else if (activeClass.id === 'archer' && player.chargeSec > 0) {
    const bonus = Math.min(3, Math.floor(player.chargeSec)) * 5;
    cdLabelEl.textContent = player.chargeSec >= 3 ? 'MAX CHARGE (+15%)' : `Charging: ${player.chargeSec.toFixed(1)}s (+${bonus}%)`;
    cdLabelEl.style.color = player.chargeSec >= 3 ? '#f87171' : '#4ade80';
  } else {
    cdLabelEl.textContent = 'Ready'; cdLabelEl.style.color = '#4ade80';
  }

  if (activeClass.id === 'basic_swordsman') {
    if (input.attack && !input.block && player.swingTimer <= 0 && player.cooldownTimer <= 0) {
      player.swingTimer = 0.2; player.cooldownTimer = activeClass.weapon.cooldown; player.hitAppliedThisSwing = false;
      publishPlayerState();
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
          const rpBox = { x: rp.x + 6, y: rp.y + 4, w: 20, h: 34 };
          if (rectsOverlap(atkBox, rpBox)) {
            didHit = true;
            publishHitToPlayer(rpId, activeClass.weapon.damage, activeClass.weapon.damageType);
            spawnPopup(rp.x + player.w / 2, rp.y - 8, `-${activeClass.weapon.damage}`, '#facc15');
          }
        }
        if (didHit) {
          player.hitAppliedThisSwing = true;
          gainXP(5);
        }
      }
      player.swingTimer = Math.max(0, player.swingTimer - dt);
    }
  } else if (activeClass.id === 'archer') {
    if (input.attack && !input.block && player.cooldownTimer <= 0) player.chargeSec = Math.min(3.0, player.chargeSec + dt);
    else if (player.wasAttackHeld && !input.attack && player.chargeSec > 0 && player.cooldownTimer <= 0) { fireArrow(player.chargeSec); player.chargeSec = 0; }
    else if (!input.attack) player.chargeSec = 0;
  } else if (activeClass.id === 'wizard' && input.attack && !input.block && player.cooldownTimer <= 0) {
    castArcaneBolt();
  }
  player.wasAttackHeld = input.attack;

  const dummyHurt = getHurtbox(dummy);
  const obstacles = getObstacleBoxes();

  for (let i = projectiles.length - 1; i >= 0; i--) {
    const pr = projectiles[i];
    const prevX = pr.x, prevY = pr.y;
    const stepX = pr.vx * dt, stepY = pr.vy * dt;
    pr.x += stepX; pr.y += stepY; pr.traveled += Math.hypot(stepX, stepY);
    const isOwnProj = !pr.ownerId || pr.ownerId === clientId;

    if (isOwnProj && segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect(dummyHurt, pr.radius))) {
      dummy.hurtTimer = 0.14;
      spawnPopup(dummy.x + dummy.w / 2, dummy.y - 6, `-${pr.damage}`, pr.damageType === 'magical' ? '#c084fc' : '#facc15');
      if (pr.kind === 'arcane_bolt') spawnBurst(pr.x, pr.y, pr.splashRadius, '#c084fc');
      gainXP(5); projectiles.splice(i, 1); continue;
    }

    if (isOwnProj) {
      let hitRemote = false;
      for (const [rpId, rp] of remotePlayers.entries()) {
        const rpBox = { x: rp.x + 6, y: rp.y + 4, w: 20, h: 34 };
        if (segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect(rpBox, pr.radius))) {
          publishHitToPlayer(rpId, pr.damage, pr.damageType);
          spawnPopup(rp.x + player.w / 2, rp.y - 8, `-${pr.damage}`, pr.damageType === 'magical' ? '#c084fc' : '#facc15');
          if (pr.kind === 'arcane_bolt') spawnBurst(pr.x, pr.y, pr.splashRadius, '#c084fc');
          gainXP(5);
          hitRemote = true;
          break;
        }
      }
      if (hitRemote) { projectiles.splice(i, 1); continue; }
    }

    if (obstacles.some((obs) => segmentIntersectsRect(prevX, prevY, pr.x, pr.y, expandRect(obs, pr.radius * 0.5)))) {
      if (pr.kind === 'arcane_bolt') spawnBurst(pr.x, pr.y, pr.splashRadius, '#c084fc');
      projectiles.splice(i, 1); continue;
    }
    if (pr.traveled >= pr.maxDist || pr.x < BORDER.x || pr.x > BORDER.x + BORDER.w || pr.y < BORDER.y || pr.y > BORDER.y + BORDER.h) {
      if (pr.kind === 'arcane_bolt') spawnBurst(pr.x, pr.y, pr.splashRadius * 0.7, '#a855f7');
      projectiles.splice(i, 1);
    }
  }

  for (let i = spellBursts.length - 1; i >= 0; i--) { spellBursts[i].life -= dt; if (spellBursts[i].life <= 0) spellBursts.splice(i, 1); }
  for (let i = damagePopups.length - 1; i >= 0; i--) { damagePopups[i].y -= 32 * dt; damagePopups[i].life -= dt; if (damagePopups[i].life <= 0) damagePopups.splice(i, 1); }

  let dx = 0, dy = 0;
  if (input.left) dx -= 1; if (input.right) dx += 1; if (input.up) dy -= 1; if (input.down) dy += 1;
  const solids = getSolidBoxes();
  const moveSpeed = input.block ? activeClass.speed * 0.55 : activeClass.speed;
  let moved = false;

  if (dx !== 0 || dy !== 0) {
    player.facing = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    const len = Math.hypot(dx, dy);
    const vx = (dx / len) * moveSpeed * dt, vy = (dy / len) * moveSpeed * dt;

    const testX = { ...player, x: player.x + vx };
    const hitX = getHitbox(testX);
    if (hitX.x >= BORDER.x + 2 && hitX.x + hitX.w <= BORDER.x + BORDER.w - 2 && !solids.some((s) => rectsOverlap(hitX, s))) {
      player.x = testX.x;
      moved = true;
    }

    const testY = { ...player, y: player.y + vy };
    const hitY = getHitbox(testY);
    if (hitY.y >= BORDER.y + 2 && hitY.y + hitY.h <= BORDER.y + BORDER.h - 2 && !solids.some((s) => rectsOverlap(hitY, s))) {
      player.y = testY.y;
      moved = true;
    }

    player.walkPhase += 12 * dt;
  } else {
    player.walkPhase = 0;
  }

  const posAlpha = Math.min(1, dt * 32);
  const animAlpha = Math.min(1, dt * 28);
  for (const rp of remotePlayers.values()) {
    rp.renderX = (rp.renderX ?? rp.x) + (rp.x - (rp.renderX ?? rp.x)) * posAlpha;
    rp.renderY = (rp.renderY ?? rp.y) + (rp.y - (rp.renderY ?? rp.y)) * posAlpha;
    rp.renderAim = (rp.renderAim ?? rp.aimAngle ?? 0) + ((rp.aimAngle ?? 0) - (rp.renderAim ?? rp.aimAngle ?? 0)) * animAlpha;
    rp.renderWalk = (rp.renderWalk ?? rp.walkPhase ?? 0) + ((rp.walkPhase ?? 0) - (rp.renderWalk ?? rp.walkPhase ?? 0)) * animAlpha;
    if (rp.swingTimer > 0) rp.swingTimer = Math.max(0, rp.swingTimer - dt);
  }

  if (FIREBASE_DB_URL) {
    mpSendTimer += dt;
    if (mpSendTimer >= (moved || player.swingTimer > 0 ? 0.05 : 0.35)) {
      mpSendTimer = 0;
      publishPlayerState();
    }
  }
}

function render(nowMs) {
  const timeSec = nowMs / 1000;
  ctx.fillStyle = '#070d16'; ctx.fillRect(0, 0, canvas.width, canvas.height);

  const isCompact = canvas.width < 760 || canvas.height < 520;
  const zoomBoost = isCompact ? 1.55 : 1.0;
  const baseScale = Math.min(canvas.width / VIEW_W, canvas.height / VIEW_H);
  const scale = baseScale * zoomBoost;

  const camTargetX = isCompact ? (player.x + player.w / 2) : (VIEW_W / 2);
  const camTargetY = isCompact ? (player.y + player.h / 2) : (VIEW_H / 2);
  const offsetX = canvas.width / 2 - camTargetX * scale;
  const offsetY = canvas.height / 2 - camTargetY * scale;
  viewTransform = { scale, offsetX, offsetY };

  ctx.save(); ctx.translate(offsetX, offsetY); ctx.scale(scale, scale);
  ctx.drawImage(groundCanvas, 0, 0);
  drawAimLine();

  const drawables = [
    ...trees.map((t, i) => ({ kind: 'tree', sortY: t.hit.oy + t.hit.h + t.y, data: t, idx: i })),
    ...rocks.map((r) => ({ kind: 'rock', sortY: r.hit.oy + r.hit.h + r.y, data: r })),
    { kind: 'dummy', sortY: dummy.hit.oy + dummy.hit.h + dummy.y, data: dummy },
    ...[...remotePlayers.values()].map((rp) => ({ kind: 'remote', sortY: (rp.renderY ?? rp.y) + 37, data: rp })),
    { kind: 'player', sortY: player.hit.oy + player.hit.h + player.y, data: player },
  ].sort((a, b) => a.sortY - b.sortY);

  for (const item of drawables) {
    if (item.kind === 'tree') drawTree(item.data, timeSec, item.idx);
    else if (item.kind === 'rock') drawRock(item.data);
    else if (item.kind === 'dummy') drawDummy(item.data);
    else if (item.kind === 'remote') drawRemotePlayer(item.data);
    else drawPlayer(item.data);
  }

  drawProjectiles(); drawSpellBursts(); drawPopups(); drawHitboxes(getSolidBoxes()); drawReticle();

  ctx.save(); ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.5; ctx.setLineDash([10, 6]);
  ctx.strokeRect(BORDER.x, BORDER.y, BORDER.w, BORDER.h); ctx.restore();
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
