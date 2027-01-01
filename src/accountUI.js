import {
  CLASSES,
  EYE_OFF_SVG,
  EYE_OPEN_SVG,
  HOTBAR_SLOTS,
  ITEM_DEFS,
  MAX_LOGIN_ATTEMPTS,
  MAX_PETS,
  ceilCoins,
  clearLockoutState,
  createStarterInventory,
  formatDuration,
  getItemSvg,
  getLockoutState,
  getQuestSlot,
  getXpToNext,
  hashPassword,
  isAssassinWeapon,
  isPaladinWeapon,
  loadAccounts,
  loadTakenUsernames,
  normalizeUsername,
  persistAccount,
  recordFailedAttempt,
  saveTakenUsernames,
} from './gameData.js';
import { drawPlayerPixel } from './renderEntities.js';
import { px } from './renderWorldObjects.js';

/**
 * Masks the middle of an email's local part with asterisks.
 * Example: mohdzainify@gmail.com -> mo*******fy@gmail.com
 */
export function redactEmail(email) {
  const raw = String(email || '').trim();
  const atIdx = raw.indexOf('@');
  if (atIdx <= 0) return raw ? '****' : 'No email linked';
  const local = raw.slice(0, atIdx);
  const domain = raw.slice(atIdx);
  if (local.length <= 2) return `${local[0]}*${domain}`;
  if (local.length <= 4) {
    return `${local[0]}${'*'.repeat(local.length - 2)}${local[local.length - 1]}${domain}`;
  }
  const maskedCount = Math.max(3, local.length - 4);
  return `${local.slice(0, 2)}${'*'.repeat(maskedCount)}${local.slice(-2)}${domain}`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const PREVIEW_FACINGS = ['right', 'down', 'left', 'up'];
const FACING_ANGLES = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };

function drawPreviewCustomWeapon(c, ent, weaponId, timeSec) {
  const def = weaponId ? ITEM_DEFS[weaponId] : null;
  if (!def || def.type !== 'weapon') return;
  const cx = Math.round(ent.x + ent.w / 2);
  const cy = Math.round(ent.y + 22);
  const bob = Math.round(Math.sin(timeSec * 3.2) * 1.1);
  const baseAngle = FACING_ANGLES[ent.facing] ?? 0;
  const isBack = ent.facing === 'up';

  if (isAssassinWeapon(def)) {
    const bladeMain =
      weaponId === 'eclipse_twins' ? '#e11d48'
      : weaponId === 'nightblade_daggers' ? '#9333ea'
      : weaponId === 'venom_fangs' ? '#22c55e'
      : '#94a3b8';
    const bladeEdge =
      weaponId === 'eclipse_twins' ? '#fecdd3'
      : weaponId === 'nightblade_daggers' ? '#e9d5ff'
      : weaponId === 'venom_fangs' ? '#bbf7d0'
      : '#f8fafc';
    const guardCol = weaponId === 'eclipse_twins' ? '#facc15' : '#334155';
    const pairs = isBack ? [[-0.24, -10], [0.24, 10]] : [[-0.22, -4], [0.28, 4]];
    for (const [angOff, yShift] of pairs) {
      c.save();
      c.translate(cx, cy + bob - (isBack ? 2 : 0));
      c.rotate(baseAngle + angOff);
      px(c, 5, yShift - 1, 4, 3, '#0f172a');
      px(c, 8, yShift - 3, 2, 7, guardCol);
      px(c, 10, yShift - 1, 11, 3, bladeMain);
      px(c, 10, yShift, 10, 1, bladeEdge);
      px(c, 21, yShift, 2, 1, bladeEdge);
      c.restore();
    }
  } else if (isPaladinWeapon(def)) {
    c.save();
    c.translate(cx + (isBack ? 9 : 0), cy + bob - (isBack ? 2 : 0));
    c.rotate(baseAngle + (isBack ? 0.18 : 0));
    if (weaponId === 'kings_blade') {
      px(c, 4, -2, 6, 4, '#facc15');
      px(c, 9, -8, 3, 16, '#facc15');
      px(c, 12, -3, 22, 6, '#18181b');
      px(c, 13, -2, 20, 4, '#f43f5e');
      px(c, 14, -1, 18, 2, '#fef08a');
    } else if (weaponId === 'initiate_mace') {
      px(c, 5, -2, 14, 3, '#78350f');
      px(c, 17, -5, 9, 9, '#ca8a04');
      px(c, 19, -3, 5, 5, '#fef08a');
    } else if (weaponId === 'radiant_hammer') {
      px(c, 4, -2, 16, 3, '#78350f');
      px(c, 17, -8, 8, 15, '#d97706');
      px(c, 19, -6, 4, 11, '#fef08a');
    } else {
      const isSeraph = weaponId === 'seraphim_greatsword';
      px(c, 4, -2, 6, 4, '#f8fafc');
      px(c, 9, isSeraph ? -7 : -5, 3, isSeraph ? 14 : 10, '#facc15');
      px(c, 12, isSeraph ? -3 : -2, isSeraph ? 19 : 16, isSeraph ? 6 : 4, '#eab308');
      px(c, 12, -1, isSeraph ? 18 : 15, 2, '#fef9c3');
    }
    c.restore();
  } else if (weaponId === 'primordial_staff') {
    c.save();
    c.translate(cx + (isBack ? 9 : 0), cy + bob - (isBack ? 2 : 0));
    c.rotate(baseAngle + (isBack ? 0.14 : 0));
    px(c, 4, -1, 17, 3, '#18181b');
    px(c, 19, -4, 7, 8, '#facc15');
    px(c, 20, -3, 5, 6, def.color || '#f43f5e');
    if (Math.sin(timeSec * 8) > -0.2) px(c, 21, -2, 2, 2, '#ffffff');
    c.restore();
  }
}


export function createAccountUIController({
  googleClientId,
  getProfile,
  isLoggedIn,
  isBlockedFromOpening,
  getAccountStats,
  getFriendsData,
  sanitizeAccount,
  sanitizeQuests,
  onLoginSuccess,
  onPasswordChanged,
  onSignOut,
  onOpenChange,
  onBlockedPopup,
  onSendFriendRequest,
  onAcceptFriendRequest,
  onDeclineFriendRequest,
  onRemoveFriend,
}) {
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

  // Inject Logged-In Account & Stats Overview container inside #auth-menu
  let overviewSectionEl = document.getElementById('account-overview-section');
  if (!overviewSectionEl && credentialsSectionEl?.parentNode) {
    overviewSectionEl = document.createElement('div');
    overviewSectionEl.id = 'account-overview-section';
    overviewSectionEl.className = 'hidden';
    overviewSectionEl.style.cssText = 'display:flex; flex-direction:column; gap:10px; margin:10px 0 12px;';
    credentialsSectionEl.parentNode.insertBefore(overviewSectionEl, credentialsSectionEl);
  }

  // Inject Friends List & Friend Request sub-view inside #auth-menu
  let friendsSectionEl = document.getElementById('account-friends-section');
  if (!friendsSectionEl && credentialsSectionEl?.parentNode) {
    friendsSectionEl = document.createElement('div');
    friendsSectionEl.id = 'account-friends-section';
    friendsSectionEl.className = 'hidden';
    friendsSectionEl.style.cssText = 'display:flex; flex-direction:column; gap:9px; margin:10px 0 12px;';
    credentialsSectionEl.parentNode.insertBefore(friendsSectionEl, credentialsSectionEl);
  }

  // Cancel button shown during Google re-verification for Forgot Password
  let reverifyCancelBtn = document.getElementById('reverify-cancel-btn');
  if (!reverifyCancelBtn && googleFallbackBtn?.parentNode) {
    reverifyCancelBtn = document.createElement('button');
    reverifyCancelBtn.type = 'button';
    reverifyCancelBtn.id = 'reverify-cancel-btn';
    reverifyCancelBtn.className = 'hidden';
    reverifyCancelBtn.textContent = 'Cancel Password Reset';
    reverifyCancelBtn.style.cssText =
      'width:100%; margin-top:8px; padding:8px 10px; border-radius:7px; border:1px solid #475569; background:#1e293b; color:#e2e8f0; font-family:inherit; font-size:12px; font-weight:700; cursor:pointer;';
    googleFallbackBtn.parentNode.insertBefore(reverifyCancelBtn, googleFallbackBtn.nextSibling);
  }

  let authOpen = !isLoggedIn();
  let pendingGoogleAccount = getProfile() ? { ...getProfile() } : null;
  let freshGoogleVerified = false;
  let resetPasswordMode = false;
  let needGoogleReverifyForReset = false;
  let friendsViewOpen = false;
  let isSubmitting = false;

  // Live Character Portrait Preview State
  let previewCanvasEl = null;
  let previewRafId = null;
  let previewFacingIdx = 0;

  let googleInitialized = false;
  let googleScriptFailed = false;
  let googleRenderRetryTimer = null;
  let googleResizeDebounceTimer = null;

  function setStatus(msg, isError = true) {
    if (!authStatusEl) return;
    authStatusEl.textContent = msg || '';
    authStatusEl.classList.toggle('error', Boolean(msg && isError));
    authStatusEl.style.color = !msg ? '' : isError ? '#f87171' : '#4ade80';
  }

  function bindPasswordToggle(inputEl, btnEl, fieldLabel) {
    if (!inputEl || !btnEl) return;
    btnEl.innerHTML = EYE_OPEN_SVG;
    btnEl.setAttribute('aria-label', `Show ${fieldLabel}`);
    btnEl.addEventListener('click', () => {
      const show = inputEl.type === 'password';
      inputEl.type = show ? 'text' : 'password';
      btnEl.innerHTML = show ? EYE_OFF_SVG : EYE_OPEN_SVG;
    });
  }

  bindPasswordToggle(passwordInputEl, togglePasswordBtn, 'password');
  bindPasswordToggle(confirmPasswordInputEl, toggleConfirmPasswordBtn, 'confirm password');

  function isInResetFlow() {
    return resetPasswordMode || needGoogleReverifyForReset;
  }

  function canCloseModal() {
    // Strictly block closing if logged out OR inside Forgot/Reset Password flow
    return Boolean(isLoggedIn() && !isInResetFlow());
  }

  function shouldShowGoogleButton() {
    if (needGoogleReverifyForReset) return true;
    if (isLoggedIn()) return false;
    return !pendingGoogleAccount?.googleVerified;
  }

  // --- Live Character Form Preview Canvas ---
  function stopCharacterPreview() {
    if (previewRafId !== null) {
      cancelAnimationFrame(previewRafId);
      previewRafId = null;
    }
    previewCanvasEl = null;
  }

  function startCharacterPreview(canvasEl) {
    stopCharacterPreview();
    if (!canvasEl) return;
    previewCanvasEl = canvasEl;
    const pctx = canvasEl.getContext('2d');
    if (!pctx) return;

    const drawFrame = (nowMs) => {
      if (!authOpen || !isLoggedIn() || isInResetFlow() || friendsViewOpen || previewCanvasEl !== canvasEl) {
        previewRafId = null;
        return;
      }

      const timeSec = nowMs / 1000;
      const stats = getAccountStats?.() || {};
      const classObj = CLASSES[stats.classId] || CLASSES.basic_swordsman;
      const weaponId = stats.weaponId ?? null;
      const armorId = stats.armorId ?? null;
      const wDef = weaponId ? ITEM_DEFS[weaponId] : null;
      const isCustomWep = Boolean(
        wDef && (isPaladinWeapon(wDef) || isAssassinWeapon(wDef) || wDef.id === 'primordial_staff')
      );

      pctx.imageSmoothingEnabled = false;
      pctx.clearRect(0, 0, canvasEl.width, canvasEl.height);

      // Subtle RPG pedestal backdrop
      const grad = pctx.createRadialGradient(
        canvasEl.width / 2,
        canvasEl.height * 0.52,
        6,
        canvasEl.width / 2,
        canvasEl.height * 0.52,
        canvasEl.width * 0.62
      );
      grad.addColorStop(0, stats.divineBuffed ? '#422006' : stats.shadowStepped ? '#4c0519' : '#1e293b');
      grad.addColorStop(1, '#090f1d');
      pctx.fillStyle = grad;
      pctx.fillRect(0, 0, canvasEl.width, canvasEl.height);

      // Ground tile pedestal under feet
      pctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      pctx.beginPath();
      pctx.ellipse(canvasEl.width / 2, canvasEl.height - 15, 24, 7, 0, 0, Math.PI * 2);
      pctx.fill();
      pctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
      pctx.lineWidth = 1;
      pctx.stroke();

      // Render player pixel sprite scaled cleanly 2x in center
      const scale = 2;
      const ent = {
        x: Math.round(canvasEl.width / (2 * scale) - 16),
        y: Math.round(canvasEl.height / (2 * scale) - 21),
        w: 32,
        h: 40,
        facing: PREVIEW_FACINGS[previewFacingIdx] || 'right',
        aimAngle: FACING_ANGLES[PREVIEW_FACINGS[previewFacingIdx] || 'right'] ?? 0,
        useAimAngle: false,
        walkPhase: timeSec * 2.6,
        swingTimer: 0,
        chargeSec: 0,
        cooldownTimer: 0,
      };

      pctx.save();
      pctx.scale(scale, scale);

      if (stats.divineBuffed) {
        pctx.fillStyle = 'rgba(250, 204, 21, 0.20)';
        pctx.beginPath();
        pctx.arc(ent.x + 16, ent.y + 22, 18 + Math.sin(timeSec * 6) * 1.5, 0, Math.PI * 2);
        pctx.fill();
      }
      const customBehind = isCustomWep && ent.facing === 'up';
      if (customBehind) {
        pctx.globalAlpha = 1;
        drawPreviewCustomWeapon(pctx, ent, weaponId, timeSec);
      }

      if (stats.shadowStepped || stats.invisible) {
        pctx.globalAlpha = 0.45;
      }

      drawPlayerPixel(
        pctx,
        ent,
        {
          classObj,
          weaponId: isCustomWep ? null : weaponId,
          armorId,
          blocking: false,
          shielded: Boolean(stats.shielded),
          speedBoosted: Boolean(stats.speedBoosted),
          poisoned: Boolean(stats.poisoned),
          drinkAnim: { timer: 0, kind: 'heal' },
          fallProgress: 0,
          hurtFlash: false,
        },
        timeSec
      );

      pctx.globalAlpha = 1;
      if (isCustomWep && !customBehind) {
        drawPreviewCustomWeapon(pctx, ent, weaponId, timeSec);
      }
      
      pctx.restore();

      previewRafId = requestAnimationFrame(drawFrame);
    };

    previewRafId = requestAnimationFrame(drawFrame);
  }

  // --- Logged-In Account & Player Stats Overview ---
  function renderAccountOverview() {
    if (!overviewSectionEl) return;
    const stats = getAccountStats?.() || {};
    const friendsData = getFriendsData?.() || {};
    const friendsList = Array.isArray(friendsData.friends) ? friendsData.friends : [];
    const incomingReqs = Array.isArray(friendsData.requests) ? friendsData.requests : [];
    const maskedEmail = redactEmail(stats.email || getProfile()?.email || '');
    const xpPct = Math.max(0, Math.min(100, ((stats.xp || 0) / Math.max(1, stats.xpToNext || 100)) * 100));
    const hpPct = Math.max(0, Math.min(100, ((stats.hp || 0) / Math.max(1, stats.maxHp || 100)) * 100));
    const coinsCount = ceilCoins(stats.coins ?? 0);
    const friendReqBadge =
      incomingReqs.length > 0
        ? `<span style="margin-left:5px; padding:1px 5px; border-radius:999px; background:#ef4444; color:#fff; font-size:9.5px; font-weight:800;">+${incomingReqs.length}</span>`
        : '';

    overviewSectionEl.innerHTML = `
      <div style="display:flex; gap:10px; align-items:stretch; padding:10px; border-radius:8px; background:#0f172a; border:1px solid #334155;">
        <!-- Small Live Character Form Preview Window -->
        <div style="position:relative; width:96px; flex-shrink:0; display:flex; flex-direction:column; align-items:center; justify-content:center; border-radius:8px; border:1.5px solid #38bdf8; background:#090f1d; overflow:hidden;">
          <canvas
            id="account-char-preview-canvas"
            width="96"
            height="104"
            style="display:block; width:96px; height:104px; image-rendering:pixelated;"
          ></canvas>
          <button
            type="button"
            id="account-preview-rotate-btn"
            title="Rotate character view"
            style="position:absolute; top:4px; right:4px; padding:1px 5px; border-radius:4px; border:1px solid #475569; background:rgba(15,23,42,0.86); color:#bae6fd; font-family:inherit; font-size:10px; font-weight:800; cursor:pointer;"
          >↻</button>
          <div style="position:absolute; bottom:3px; left:0; right:0; text-align:center; font-size:9px; font-weight:800; color:#7dd3fc; letter-spacing:0.4px; pointer-events:none;">
            CURRENT FORM
          </div>
        </div>

        <!-- Identity & Redacted Gmail -->
        <div style="flex:1; min-width:0; display:flex; flex-direction:column; justify-content:space-between; gap:5px;">
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
              <span style="font-size:15px; font-weight:800; color:#f8fafc; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(stats.username || 'Player')}</span>
              <span style="padding:2px 7px; border-radius:999px; background:#1e293b; border:1px solid #38bdf8; color:#7dd3fc; font-size:10px; font-weight:800;">
                ${escapeHtml(stats.className || 'Adventurer')}
              </span>
            </div>
            <div style="font-size:11px; color:#94a3b8; margin-top:4px; word-break:break-all;">
              Gmail: <span style="color:#e2e8f0; font-weight:700;">${escapeHtml(maskedEmail)}</span>
              <span style="color:#4ade80; font-size:10px; font-weight:800;"> ✓</span>
            </div>
          </div>

          <div style="font-size:10.5px; color:#cbd5e1; display:flex; flex-direction:column; gap:2px; padding-top:4px; border-top:1px solid #1e293b;">
            <div style="display:flex; justify-content:space-between; gap:6px;">
              <span style="color:#94a3b8;">Weapon:</span>
              <strong style="color:#f8fafc; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(stats.weaponName || 'Fists')}</strong>
            </div>
            <div style="display:flex; justify-content:space-between; gap:6px;">
              <span style="color:#94a3b8;">Armor:</span>
              <strong style="color:#f8fafc; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(stats.armorName || 'None')}</strong>
            </div>
            <div style="display:flex; justify-content:space-between; gap:6px;">
              <span style="color:#94a3b8;">Server:</span>
              <strong style="color:#38bdf8;">${escapeHtml(stats.serverName || 'Server 1')}</strong>
            </div>
          </div>
        </div>
      </div>

      <!-- Core Stats Grid (Level/XP, Health, Coins, Clickable Friends) -->
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <div style="padding:8px 10px; border-radius:7px; background:#0f172a; border:1px solid #334155;">
          <div style="font-size:10px; color:#94a3b8; margin-bottom:2px;">LEVEL &amp; XP</div>
          <div style="font-size:13px; font-weight:800; color:#facc15;">LVL ${stats.level ?? 1}</div>
          <div style="font-size:10px; color:#cbd5e1; margin-top:2px;">${stats.xp ?? 0} / ${stats.xpToNext ?? 100} XP</div>
          <div style="width:100%; height:5px; background:#1e293b; border-radius:3px; overflow:hidden; margin-top:4px;">
            <div style="width:${xpPct.toFixed(1)}%; height:100%; background:#facc15;"></div>
          </div>
        </div>

        <div style="padding:8px 10px; border-radius:7px; background:#0f172a; border:1px solid #334155;">
          <div style="font-size:10px; color:#94a3b8; margin-bottom:2px;">HEALTH</div>
          <div style="font-size:13px; font-weight:800; color:#4ade80;">${stats.hp ?? 100} / ${stats.maxHp ?? 100}</div>
          <div style="font-size:10px; color:#cbd5e1; margin-top:2px;">Shield: ${stats.shieldPct ?? 10}%</div>
          <div style="width:100%; height:5px; background:#1e293b; border-radius:3px; overflow:hidden; margin-top:4px;">
            <div style="width:${hpPct.toFixed(1)}%; height:100%; background:#4ade80;"></div>
          </div>
        </div>

        <!-- Coins Stat Card -->
        <div style="padding:8px 10px; border-radius:7px; background:#0f172a; border:1px solid #ca8a04; display:flex; align-items:center; justify-content:space-between; gap:8px;">
          <div>
            <div style="font-size:10px; color:#fde68a;">COINS</div>
            <div style="font-size:14px; font-weight:800; color:#facc15; margin-top:2px;">${coinsCount.toLocaleString()}</div>
          </div>
          <div style="flex-shrink:0;">${getItemSvg('coin', 24)}</div>
        </div>

        <!-- Clickable Friends Stat Card -->
        <button
          type="button"
          id="account-open-friends-btn"
          style="text-align:left; padding:8px 10px; border-radius:7px; background:#0f172a; border:1.5px solid #38bdf8; cursor:pointer; font-family:inherit; display:flex; flex-direction:column; justify-content:center;"
        >
          <div style="font-size:10px; color:#7dd3fc; font-weight:800; display:flex; align-items:center;">
            FRIENDS ${friendReqBadge}
          </div>
          <div style="font-size:14px; font-weight:800; color:#f8fafc; margin-top:2px; display:flex; align-items:center; justify-content:space-between; width:100%;">
            <span>${friendsList.length}</span>
            <span style="font-size:10px; color:#38bdf8; font-weight:700;">View ▸</span>
          </div>
        </button>
      </div>

      <div style="padding:7px 10px; border-radius:7px; background:#0f172a; border:1px solid #334155; font-size:11px; color:#cbd5e1; display:flex; justify-content:space-between; gap:8px;">
        <span>Guardians: <strong style="color:#fda4af;">${stats.guardiansDefeated ?? 0}/${stats.totalGuardians ?? 6}</strong></span>
        <span>Pets: <strong style="color:#34d399;">${stats.petsCount ?? 0}/${stats.maxPets ?? MAX_PETS}</strong></span>
      </div>

      <button
        type="button"
        id="account-change-pw-btn"
        style="width:100%; padding:8px 10px; border-radius:7px; border:1px solid #475569; background:#1e293b; color:#e2e8f0; font-family:inherit; font-size:12px; font-weight:700; cursor:pointer;"
      >
        Change Password
      </button>
    `;

    const rotateBtn = document.getElementById('account-preview-rotate-btn');
    rotateBtn?.addEventListener('click', () => {
      previewFacingIdx = (previewFacingIdx + 1) % PREVIEW_FACINGS.length;
    });

    const openFriendsBtn = document.getElementById('account-open-friends-btn');
    openFriendsBtn?.addEventListener('click', () => {
      friendsViewOpen = true;
      setStatus('');
      syncUI();
    });

    const changePwBtn = document.getElementById('account-change-pw-btn');
    changePwBtn?.addEventListener('click', startPasswordResetFlow);

    const canvasEl = document.getElementById('account-char-preview-canvas');
    startCharacterPreview(canvasEl);
  }

  // --- Friends List & Send Friend Request Sub-View ---
  function renderFriendsView() {
    if (!friendsSectionEl) return;
    const data = getFriendsData?.() || {};
    const friendsList = Array.isArray(data.friends) ? data.friends : [];
    const incomingReqs = Array.isArray(data.requests) ? data.requests : [];
    const onlinePlayers = Array.isArray(data.onlinePlayers) ? data.onlinePlayers : [];

    const friendIds = new Set(friendsList.map((f) => f.accountId || f.username?.toLowerCase()));
    const quickAddPlayers = onlinePlayers.filter(
      (p) => p?.username && !friendIds.has(p.accountId) && !friendIds.has(p.username.toLowerCase())
    );

    const reqRowsHtml =
      incomingReqs.length === 0
        ? ''
        : `
        <div style="padding:8px 10px; border-radius:7px; background:#172033; border:1px solid #f59e0b;">
          <div style="font-size:10.5px; font-weight:800; color:#fde047; margin-bottom:6px;">
            INCOMING REQUESTS (${incomingReqs.length})
          </div>
          <div style="display:flex; flex-direction:column; gap:5px; max-height:92px; overflow-y:auto;">
            ${incomingReqs
              .map(
                (req) => `
              <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; padding:5px 7px; border-radius:6px; background:#0f172a; border:1px solid #334155;">
                <span style="font-size:11.5px; font-weight:700; color:#f8fafc; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(req.username || req.fromUsername || 'Player')}</span>
                <div style="display:flex; gap:4px; flex-shrink:0;">
                  <button type="button" class="acct-req-accept" data-id="${escapeHtml(req.accountId || req.fromAccountId || req.username || '')}" style="padding:3px 7px; border-radius:4px; border:1px solid #4ade80; background:#15803d; color:#fff; font-family:inherit; font-size:10px; font-weight:800; cursor:pointer;">Accept</button>
                  <button type="button" class="acct-req-decline" data-id="${escapeHtml(req.accountId || req.fromAccountId || req.username || '')}" style="padding:3px 7px; border-radius:4px; border:1px solid #f87171; background:#7f1d1d; color:#fecaca; font-family:inherit; font-size:10px; font-weight:800; cursor:pointer;">✕</button>
                </div>
              </div>`
              )
              .join('')}
          </div>
        </div>`;

    const friendsRowsHtml =
      friendsList.length === 0
        ? `<div style="padding:12px 10px; text-align:center; font-size:11.5px; color:#94a3b8; border-radius:7px; background:#0f172a; border:1px dashed #334155;">
            No friends yet. Send a friend request above!
          </div>`
        : `<div style="display:flex; flex-direction:column; gap:5px; max-height:155px; overflow-y:auto;">
            ${friendsList
              .map((f) => {
                const online = Boolean(f.online);
                const sub = online
                  ? `${escapeHtml(f.serverName || 'Online')}${f.level ? ` · LVL ${f.level}` : ''}`
                  : 'Offline';
                return `
                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:6px 8px; border-radius:6px; background:#0f172a; border:1px solid ${online ? '#1e3a5f' : '#1e293b'};">
                  <div style="min-width:0;">
                    <div style="display:flex; align-items:center; gap:6px;">
                      <span style="width:7px; height:7px; border-radius:50%; background:${online ? '#4ade80' : '#64748b'}; flex-shrink:0;"></span>
                      <span style="font-size:12px; font-weight:800; color:#f8fafc; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(f.username || 'Player')}</span>
                    </div>
                    <div style="font-size:10px; color:${online ? '#7dd3fc' : '#64748b'}; margin-left:13px;">${sub}</div>
                  </div>
                  <button type="button" class="acct-friend-remove" data-id="${escapeHtml(f.accountId || f.username || '')}" style="padding:3px 7px; border-radius:4px; border:1px solid #475569; background:#1e293b; color:#fca5a5; font-family:inherit; font-size:10px; font-weight:700; cursor:pointer; flex-shrink:0;">Remove</button>
                </div>`;
              })
              .join('')}
          </div>`;

    const quickAddHtml =
      quickAddPlayers.length === 0
        ? ''
        : `
        <div style="padding:7px 9px; border-radius:7px; background:#0f172a; border:1px solid #334155;">
          <div style="font-size:10px; font-weight:800; color:#94a3b8; margin-bottom:5px;">PLAYERS IN THIS SERVER</div>
          <div style="display:flex; flex-wrap:wrap; gap:5px; max-height:72px; overflow-y:auto;">
            ${quickAddPlayers
              .slice(0, 12)
              .map(
                (p) => `
              <button type="button" class="acct-quick-add" data-username="${escapeHtml(p.username)}" style="padding:3px 7px; border-radius:999px; border:1px solid #38bdf8; background:#1e293b; color:#bae6fd; font-family:inherit; font-size:10.5px; font-weight:700; cursor:pointer;">
                + ${escapeHtml(p.username)}
              </button>`
              )
              .join('')}
          </div>
        </div>`;

    friendsSectionEl.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
        <button
          type="button"
          id="account-friends-back-btn"
          style="padding:5px 9px; border-radius:6px; border:1px solid #475569; background:#1e293b; color:#e2e8f0; font-family:inherit; font-size:11px; font-weight:700; cursor:pointer;"
        >
          ← Back to Account
        </button>
        <span style="font-size:11.5px; font-weight:800; color:#7dd3fc;">
          ${friendsList.length} Friend${friendsList.length === 1 ? '' : 's'}
        </span>
      </div>

      <!-- Send Friend Request Bar -->
      <div style="display:flex; gap:6px;">
        <input
          id="account-friend-req-input"
          type="text"
          maxlength="24"
          placeholder="Enter username to add..."
          style="flex:1; min-width:0; padding:7px 9px; border-radius:6px; border:1px solid #475569; background:#0f172a; color:#f8fafc; font-family:inherit; font-size:12px; user-select:text; -webkit-user-select:text;"
        />
        <button
          type="button"
          id="account-friend-req-send-btn"
          style="padding:7px 11px; border-radius:6px; border:1.5px solid #38bdf8; background:#0284c7; color:#ffffff; font-family:inherit; font-size:11.5px; font-weight:800; cursor:pointer; flex-shrink:0;"
        >
          + Add
        </button>
      </div>

      ${reqRowsHtml}
      ${friendsRowsHtml}
      ${quickAddHtml}
    `;

    const backBtn = document.getElementById('account-friends-back-btn');
    backBtn?.addEventListener('click', () => {
      friendsViewOpen = false;
      setStatus('');
      syncUI();
    });

    const reqInput = document.getElementById('account-friend-req-input');
    const reqSendBtn = document.getElementById('account-friend-req-send-btn');

    const submitFriendRequest = (rawName) => {
      const targetName = String(rawName || '').trim();
      if (targetName.length < 2) {
        setStatus('Enter a valid username (2+ chars).', true);
        reqInput?.focus();
        return;
      }
      const myName = String(getProfile()?.username || '').trim().toLowerCase();
      if (myName && targetName.toLowerCase() === myName) {
        setStatus('You cannot send a friend request to yourself.', true);
        return;
      }
      const res = onSendFriendRequest?.(targetName);
      if (res === false) {
        setStatus('Not connected to server.', true);
      } else {
        if (reqInput) reqInput.value = '';
        setStatus(`Friend request sent to ${targetName}!`, false);
      }
    };

    reqSendBtn?.addEventListener('click', () => submitFriendRequest(reqInput?.value));
    reqInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submitFriendRequest(reqInput.value);
      }
    });

    friendsSectionEl.querySelectorAll('.acct-quick-add').forEach((btn) => {
      btn.addEventListener('click', () => submitFriendRequest(btn.dataset.username));
    });
    friendsSectionEl.querySelectorAll('.acct-req-accept').forEach((btn) => {
      btn.addEventListener('click', () => {
        onAcceptFriendRequest?.(btn.dataset.id);
        setStatus('Friend request accepted!', false);
      });
    });
    friendsSectionEl.querySelectorAll('.acct-req-decline').forEach((btn) => {
      btn.addEventListener('click', () => {
        onDeclineFriendRequest?.(btn.dataset.id);
        setStatus('Friend request declined.', false);
      });
    });
    friendsSectionEl.querySelectorAll('.acct-friend-remove').forEach((btn) => {
      btn.addEventListener('click', () => {
        onRemoveFriend?.(btn.dataset.id);
        setStatus('Friend removed.', false);
      });
    });
  }

  function startPasswordResetFlow() {
    const activeAcct = isLoggedIn() ? getProfile() : pendingGoogleAccount;
    if (!activeAcct?.credentialsReady) return;
    pendingGoogleAccount = { ...activeAcct };
    friendsViewOpen = false;
    setStatus('');
    if (freshGoogleVerified) {
      resetPasswordMode = true;
      needGoogleReverifyForReset = false;
      passwordInputEl.value = '';
      confirmPasswordInputEl.value = '';
      syncUI();
      passwordInputEl.focus();
    } else {
      needGoogleReverifyForReset = true;
      resetPasswordMode = false;
      syncUI();
      requestAnimationFrame(() => renderGoogleButton());
    }
  }

  function cancelPasswordResetFlow() {
    resetPasswordMode = false;
    needGoogleReverifyForReset = false;
    passwordInputEl.value = '';
    confirmPasswordInputEl.value = '';
    setStatus('');
    syncUI();
  }

  function syncUI() {
    const loggedIn = isLoggedIn();
    const inReset = isInResetFlow();
    const showFriends = loggedIn && !inReset && friendsViewOpen;
    const showOverview = loggedIn && !inReset && !friendsViewOpen;
    const showGoogleBtn = shouldShowGoogleButton();
    const showCreds = !showOverview && !showFriends && !showGoogleBtn && Boolean(pendingGoogleAccount?.googleVerified);
    const isReturning = Boolean(pendingGoogleAccount?.googleVerified && pendingGoogleAccount?.credentialsReady);
    const masked = redactEmail(pendingGoogleAccount?.email || getProfile()?.email || '');

    if (!showOverview) stopCharacterPreview();

    overviewSectionEl?.classList.toggle('hidden', !showOverview);
    friendsSectionEl?.classList.toggle('hidden', !showFriends);
    googleBtnWrapEl.classList.toggle('hidden', !showGoogleBtn);
    if (!showGoogleBtn) {
      googleFallbackBtn.classList.add('hidden');
    }
    reverifyCancelBtn?.classList.toggle('hidden', !needGoogleReverifyForReset);
    credentialsSectionEl.classList.toggle('hidden', !showCreds);

    if (showFriends) {
      authTitleEl.textContent = 'Friends';
      authSubtitleEl.textContent = 'View friends or send a friend request.';
      renderFriendsView();
    } else if (showOverview) {
      authTitleEl.textContent = 'Account & Player Stats';
      authSubtitleEl.textContent = 'Your signed-in adventurer profile.';
      renderAccountOverview();
    } else if (showGoogleBtn) {
      forgotPasswordBtn.classList.add('hidden');
      cancelResetBtn.classList.add('hidden');
      authTitleEl.textContent = needGoogleReverifyForReset ? 'Verify Your Google Account' : 'Player Sign In';
      authSubtitleEl.textContent = needGoogleReverifyForReset
        ? `Verify ${masked} with Google to reset your password.`
        : 'Sign in with Google first to continue.';
    } else if (isReturning && resetPasswordMode) {
      authTitleEl.textContent = 'Reset Password';
      authSubtitleEl.textContent = `Google verified (${masked}). Set a new password for ${pendingGoogleAccount.username}.`;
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
      credentialsSubmitBtn.textContent = loggedIn ? 'Save New Password' : 'Save New Password & Enter Town';
    } else if (isReturning) {
      authTitleEl.textContent = 'Welcome Back';
      authSubtitleEl.textContent = `Google verified (${masked}). Enter your password.`;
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
      authSubtitleEl.textContent = `Google verified (${masked}). Create your username & password.`;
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

    switchAccountBtn.textContent = loggedIn ? 'Sign Out / Switch' : 'Switch Account';
    switchAccountBtn.classList.toggle('hidden', !loggedIn && !pendingGoogleAccount?.googleVerified && !needGoogleReverifyForReset);
    // Strict Close button rule: hidden when logged out OR inside Forgot/Reset Password!
    closeAuthBtn.classList.toggle('hidden', !canCloseModal());
  }

  function setOpen(open) {
    if (open && isBlockedFromOpening?.()) {
      onBlockedPopup?.('LEAVE DUEL / SPECTATOR FIRST');
      return;
    }
    const wantOpen = Boolean(open || !isLoggedIn());
    if (!wantOpen && !canCloseModal()) {
      return;
    }

    authOpen = wantOpen;
    authMenuEl.classList.toggle('hidden', !authOpen);

    if (authOpen) {
      if (isLoggedIn() && getProfile()) {
        pendingGoogleAccount = { ...getProfile() };
      }
      resetPasswordMode = false;
      needGoogleReverifyForReset = false;
      friendsViewOpen = false;
      setStatus('');
      syncUI();

      usernameInputEl.value = pendingGoogleAccount?.username || getProfile()?.username || '';
      passwordInputEl.value = '';
      confirmPasswordInputEl.value = '';
      passwordInputEl.type = 'password';
      confirmPasswordInputEl.type = 'password';
      togglePasswordBtn.innerHTML = EYE_OPEN_SVG;
      toggleConfirmPasswordBtn.innerHTML = EYE_OPEN_SVG;

      if (!isLoggedIn()) {
        const lock = getLockoutState();
        if (lock.lockedUntil > Date.now()) {
          setStatus(`Too many attempts. Try again in ${formatDuration(lock.lockedUntil - Date.now())}.`, true);
        }
      }
      if (shouldShowGoogleButton()) requestAnimationFrame(() => renderGoogleButton());
    } else {
      stopCharacterPreview();
      needGoogleReverifyForReset = false;
      resetPasswordMode = false;
      friendsViewOpen = false;
      setStatus('');
    }
    onOpenChange?.(authOpen);
  }

  function decodeJwtPayload(token) {
    const parts = String(token || '').split('.');
    if (parts.length < 2) throw new Error('Invalid Google ID token');
    let base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4 !== 0) base64 += '=';
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))));
  }

  function handleGoogleCredentialResponse(response) {
    try {
      const info = decodeJwtPayload(response?.credential);
      if (!info?.sub) {
        setStatus('Google token missing account ID.', true);
        return;
      }
      const googleAccountId = `google_${info.sub}`;
      const existing = loadAccounts()[googleAccountId];
      freshGoogleVerified = true;
      const wasReverifying = needGoogleReverifyForReset;

      if (wasReverifying && isLoggedIn() && getProfile()?.accountId && getProfile().accountId !== googleAccountId) {
        setStatus('Please verify using the same Google account you are signed into.', true);
        return;
      }

      needGoogleReverifyForReset = false;
      const starter = createStarterInventory(existing?.classId || 'basic_swordsman');
      const qClean = sanitizeQuests(existing?.activeQuest, existing?.completedQuests, existing?.completedDayUTC);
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
        archerUnlocked: Boolean(existing?.archerUnlocked),
        wizardUnlocked: Boolean(existing?.wizardUnlocked),
        tamerUnlocked: Boolean(existing?.tamerUnlocked),
        paladinUnlocked: Boolean(existing?.paladinUnlocked),
        assassinUnlocked: Boolean(existing?.assassinUnlocked),
        unlockedWeapons: Array.isArray(existing?.unlockedWeapons) ? existing.unlockedWeapons : [],
        defeatedGuardians: Array.isArray(existing?.defeatedGuardians) ? existing.defeatedGuardians : [],
        pets: Array.isArray(existing?.pets) ? existing.pets.slice(0, MAX_PETS) : [],
        level: existing?.level || 1,
        xp: existing?.xp || 0,
        xpToNext: getXpToNext(existing?.level || 1),
        coins: ceilCoins(existing?.coins),
        inventory: Array.isArray(existing?.inventory) ? existing.inventory : starter.inventory,
        equipped: existing?.equipped || starter.equipped,
        hotbar: Array.isArray(existing?.hotbar) ? existing.hotbar : Array(HOTBAR_SLOTS).fill(null),
        ...qClean,
      };
      resetPasswordMode = Boolean(wasReverifying && pendingGoogleAccount.credentialsReady);
      usernameInputEl.value = pendingGoogleAccount.username;
      passwordInputEl.value = '';
      confirmPasswordInputEl.value = '';
      setStatus('');
      authOpen = true;
      authMenuEl.classList.remove('hidden');
      syncUI();
      if (resetPasswordMode) passwordInputEl.focus();
    } catch (err) {
      console.error('Google sign-in error:', err);
      setStatus('Could not process Google sign-in.', true);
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
      if (shouldShowGoogleButton()) googleFallbackBtn.classList.remove('hidden');
    };
    document.head.appendChild(script);
  }

  function renderGoogleButton() {
    if (!authOpen || !shouldShowGoogleButton()) {
      googleFallbackBtn.classList.add('hidden');
      return;
    }
    if (!googleClientId || !window.google?.accounts?.id) {
      googleFallbackBtn.classList.remove('hidden');
      return;
    }
    try {
      if (!googleInitialized) {
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: handleGoogleCredentialResponse,
          ux_mode: 'popup',
          auto_select: false,
        });
        googleInitialized = true;
      }
      const measuredW = Math.floor(googleBtnWrapEl.getBoundingClientRect().width || 280);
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
    } catch {
      googleFallbackBtn.classList.remove('hidden');
    }
  }

  function initGoogle(attempts = 0) {
    if (googleRenderRetryTimer) {
      clearTimeout(googleRenderRetryTimer);
      googleRenderRetryTimer = null;
    }
    if (!googleClientId) {
      googleBtnWrapEl.classList.add('hidden');
      if (shouldShowGoogleButton()) googleFallbackBtn.classList.remove('hidden');
      return;
    }
    if (!window.google?.accounts?.id) {
      if (attempts < 60 && !googleScriptFailed) {
        googleRenderRetryTimer = setTimeout(() => initGoogle(attempts + 1), 200);
      } else if (shouldShowGoogleButton()) {
        googleFallbackBtn.classList.remove('hidden');
      }
      return;
    }
    renderGoogleButton();
  }

  // --- Event Listeners ---
  googleFallbackBtn.addEventListener('click', () => {
    ensureGoogleScriptLoaded();
    initGoogle(0);
  });

  window.addEventListener('resize', () => {
    if (!authOpen || !shouldShowGoogleButton() || !googleInitialized) return;
    clearTimeout(googleResizeDebounceTimer);
    googleResizeDebounceTimer = setTimeout(renderGoogleButton, 150);
  });

  [usernameInputEl, passwordInputEl, confirmPasswordInputEl].forEach((el) =>
    el?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        credentialsSubmitBtn.click();
      }
    })
  );

  forgotPasswordBtn.addEventListener('click', startPasswordResetFlow);
  cancelResetBtn.addEventListener('click', cancelPasswordResetFlow);
  reverifyCancelBtn?.addEventListener('click', cancelPasswordResetFlow);

  credentialsSubmitBtn.addEventListener('click', async () => {
    if (isSubmitting) return;
    isSubmitting = true;
    try {
      const accounts = loadAccounts();
      const existing = pendingGoogleAccount ? accounts[pendingGoogleAccount.accountId] : null;
      const isReturning = Boolean(existing?.passwordHash && existing?.username);

      if (!pendingGoogleAccount?.googleVerified || needGoogleReverifyForReset) {
        setStatus('Sign in with Google first.', true);
        return;
      }

      // 1. Reset Password Submission
      if (isReturning && resetPasswordMode) {
        if (!freshGoogleVerified) {
          needGoogleReverifyForReset = true;
          resetPasswordMode = false;
          syncUI();
          requestAnimationFrame(() => renderGoogleButton());
          return;
        }
        const np = passwordInputEl.value;
        const cp = confirmPasswordInputEl.value;
        if (!np || np.length < 6) {
          setStatus('New password must be at least 6 characters.', true);
          return;
        }
        if (np !== cp) {
          setStatus('New passwords do not match.', true);
          return;
        }
        const salt = crypto.randomUUID().slice(0, 12);
        const updated = sanitizeAccount({
          ...existing,
          googleVerified: true,
          credentialsReady: true,
          passwordSalt: salt,
          passwordHash: await hashPassword(np, salt),
        });
        clearLockoutState();
        persistAccount(updated);
        resetPasswordMode = false;
        needGoogleReverifyForReset = false;
        passwordInputEl.value = '';
        confirmPasswordInputEl.value = '';

        if (isLoggedIn()) {
          pendingGoogleAccount = { ...updated };
          onPasswordChanged?.(updated);
          syncUI();
          setStatus('Password updated successfully!', false);
        } else {
          onLoginSuccess?.(updated, 'PASSWORD UPDATED');
        }
        return;
      }

      // 2. Returning User Login
      const lock = getLockoutState();
      if (lock.lockedUntil > Date.now()) {
        setStatus(`Too many attempts. Try again in ${formatDuration(lock.lockedUntil - Date.now())}.`, true);
        return;
      }

      const password = passwordInputEl.value;
      if (isReturning) {
        // Blank password NEVER burns a login attempt or locks the account
        if (!password.trim()) {
          setStatus('Please enter your password.', true);
          passwordInputEl.focus();
          return;
        }
        if ((await hashPassword(password, existing.passwordSalt)) !== existing.passwordHash) {
          const nl = recordFailedAttempt();
          setStatus(
            nl.lockedUntil
              ? `Locked for ${formatDuration(nl.lockedUntil - Date.now())}.`
              : `Incorrect password (${Math.max(0, MAX_LOGIN_ATTEMPTS - nl.attempts)} attempts left).`,
            true
          );
          return;
        }
        clearLockoutState();
        const refreshed = sanitizeAccount({ ...existing, googleVerified: true, credentialsReady: true });
        persistAccount(refreshed);
        onLoginSuccess?.(refreshed, 'WELCOME BACK');
        return;
      }

      // 3. New Account Setup
      const cleanedName = usernameInputEl.value.trim().replace(/\s+/g, ' ');
      if (cleanedName.length < 2) {
        setStatus('Username must be at least 2 characters.', true);
        return;
      }
      if (password.length < 6 || password !== confirmPasswordInputEl.value) {
        setStatus('Passwords must match and be at least 6 characters.', true);
        return;
      }
      const key = normalizeUsername(cleanedName);
      const registry = loadTakenUsernames();
      if (registry[key] && registry[key] !== pendingGoogleAccount.accountId) {
        setStatus(`Username "${cleanedName}" is taken.`, true);
        return;
      }
      const salt = crypto.randomUUID().slice(0, 12);
      for (const [k, owner] of Object.entries(registry)) {
        if (owner === pendingGoogleAccount.accountId && k !== key) delete registry[k];
      }
      registry[key] = pendingGoogleAccount.accountId;
      saveTakenUsernames(registry);
      const starter = createStarterInventory('basic_swordsman');
      onLoginSuccess?.(
        {
          ...pendingGoogleAccount,
          username: cleanedName,
          passwordSalt: salt,
          passwordHash: await hashPassword(password, salt),
          credentialsReady: true,
          classId: 'basic_swordsman',
          hasChosenClass: false,
          archerUnlocked: false,
          wizardUnlocked: false,
          tamerUnlocked: false,
          paladinUnlocked: false,
          assassinUnlocked: false,
          unlockedWeapons: [],
          defeatedGuardians: [],
          pets: [],
          level: 1,
          xp: 0,
          xpToNext: getXpToNext(1),
          coins: 0,
          inventory: starter.inventory,
          equipped: starter.equipped,
          hotbar: Array(HOTBAR_SLOTS).fill(null),
          activeQuest: null,
          completedQuests: [],
          completedDayUTC: getQuestSlot(),
        },
        'WELCOME TO TOWN'
      );
    } finally {
      isSubmitting = false;
    }
  });

  switchAccountBtn.addEventListener('click', () => {
    stopCharacterPreview();
    window.google?.accounts?.id?.disableAutoSelect?.();
    pendingGoogleAccount = null;
    freshGoogleVerified = false;
    resetPasswordMode = false;
    needGoogleReverifyForReset = false;
    friendsViewOpen = false;
    onSignOut?.();
    setOpen(true);
    setStatus('Signed out.', false);
  });

  closeAuthBtn.addEventListener('click', () => {
    if (canCloseModal()) {
      setOpen(false);
    }
  });

  return {
    isOpen: () => authOpen,
    canClose: canCloseModal,
    setOpen,
    tryClose: () => {
      if (friendsViewOpen) {
        friendsViewOpen = false;
        setStatus('');
        syncUI();
        return;
      }
      if (canCloseModal()) setOpen(false);
    },
    refresh: () => {
      if (authOpen) syncUI();
    },
    setError: (msg) => setStatus(msg, true),
    syncUI,
    initGoogle,
    clearPendingAfterAuth: (acct) => {
      pendingGoogleAccount = acct ? { ...acct } : null;
      resetPasswordMode = false;
      needGoogleReverifyForReset = false;
      friendsViewOpen = false;
    },
  };
}
