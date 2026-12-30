const ADMIN_EMAIL = 'mohdzainify@gmail.com';

export function isAdminAccount(profile) {
  const email = String(profile?.email || '').trim().toLowerCase();
  return email === ADMIN_EMAIL;
}

export function createAdminPanelController({
  onGodModeChange,
  onBypassGatesChange,
  onAddCoins,
  onSetLevel,
} = {}) {
  let isAdmin = false;
  let panelOpen = false;
  let godMode = false;
  let bypassGates = false;

  const root = document.createElement('div');
  root.id = 'admin-ui-root';
  root.innerHTML = `
    <button
      type="button"
      id="admin-toggle-btn"
      class="hidden"
      style="position:fixed; right:12px; bottom:14px; z-index:48; padding:7px 12px; border-radius:8px; border:2px solid #facc15; background:rgba(15,23,42,0.92); color:#fef08a; font-family:inherit; font-size:11.5px; font-weight:800; cursor:pointer; box-shadow:0 6px 20px rgba(0,0,0,0.55);"
    >
      ⚙ ADMIN
    </button>

    <div
      id="admin-status-pills"
      class="hidden"
      style="position:fixed; right:12px; bottom:52px; z-index:47; display:flex; flex-direction:column; align-items:flex-end; gap:4px; pointer-events:none;"
    >
      <div
        id="admin-god-pill"
        class="hidden"
        style="padding:4px 9px; border-radius:6px; border:1.5px solid #4ade80; background:rgba(20,83,45,0.92); color:#bbf7d0; font-family:inherit; font-size:10.5px; font-weight:800; box-shadow:0 4px 14px rgba(0,0,0,0.45);"
      >
        🛡 NO DAMAGE (GOD MODE)
      </div>
      <div
        id="admin-gates-pill"
        class="hidden"
        style="padding:4px 9px; border-radius:6px; border:1.5px solid #38bdf8; background:rgba(12,74,110,0.92); color:#bae6fd; font-family:inherit; font-size:10.5px; font-weight:800; box-shadow:0 4px 14px rgba(0,0,0,0.45);"
      >
        🔓 OBJECTIVES BYPASSED
      </div>
    </div>

    <div
      id="admin-panel-card"
      class="hidden"
      style="position:fixed; right:12px; bottom:54px; z-index:55; width:300px; max-height:78dvh; overflow-y:auto; padding:12px 14px; border-radius:10px; border:2px solid #facc15; background:rgba(15,23,42,0.96); color:#f8fafc; font-family:inherit; box-shadow:0 16px 40px rgba(0,0,0,0.7); backdrop-filter:blur(6px);"
    >
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px; padding-bottom:6px; border-bottom:1px solid #334155;">
        <div>
          <div style="font-size:13px; font-weight:800; color:#fef08a;">⚙ Admin Controls</div>
          <div style="font-size:10px; color:#94a3b8;">mohdzainify@gmail.com</div>
        </div>
        <button
          type="button"
          id="admin-close-btn"
          style="padding:3px 7px; border-radius:5px; border:1px solid #475569; background:#1e293b; color:#e2e8f0; font-family:inherit; font-size:11px; font-weight:800; cursor:pointer;"
        >
          ✕
        </button>
      </div>

      <div style="display:flex; flex-direction:column; gap:8px;">
        <!-- God Mode / Incoming Damage -->
        <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; padding:9px 10px; border-radius:7px; background:#1e293b; border:1px solid #334155;">
          <div>
            <div style="font-size:11.5px; font-weight:800; color:#f8fafc;">Incoming Damage</div>
            <div id="admin-dmg-sub" style="font-size:10px; color:#94a3b8;">Taking normal damage</div>
          </div>
          <button
            type="button"
            id="admin-god-switch"
            style="min-width:96px; padding:6px 10px; border-radius:999px; border:1.5px solid #f87171; background:#7f1d1d; color:#fecaca; font-family:inherit; font-size:10.5px; font-weight:800; cursor:pointer;"
          >
            DAMAGE: ON
          </button>
        </div>

        <!-- Clear Objectives / Unlock Gates -->
        <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; padding:9px 10px; border-radius:7px; background:#1e293b; border:1px solid #334155;">
          <div>
            <div style="font-size:11.5px; font-weight:800; color:#f8fafc;">Clear Objectives</div>
            <div id="admin-gates-sub" style="font-size:10px; color:#94a3b8;">Gates require objectives</div>
          </div>
          <button
            type="button"
            id="admin-gates-switch"
            style="min-width:96px; padding:6px 10px; border-radius:999px; border:1.5px solid #64748b; background:#334155; color:#e2e8f0; font-family:inherit; font-size:10.5px; font-weight:800; cursor:pointer;"
          >
            LOCKED
          </button>
        </div>

        <!-- Give Coins -->
        <div style="display:flex; flex-direction:column; gap:6px; padding:9px 10px; border-radius:7px; background:#1e293b; border:1px solid #334155;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:11.5px; font-weight:800; color:#fde047;">Give Coins</span>
            <span style="font-size:9.5px; color:#94a3b8;">For potions &amp; unlocks</span>
          </div>
          <div style="display:flex; gap:5px;">
            <button type="button" class="admin-coin-preset" data-coins="500" style="flex:1; padding:4px 0; border-radius:5px; border:1px solid #ca8a04; background:#0f172a; color:#fef08a; font-family:inherit; font-size:10.5px; font-weight:800; cursor:pointer;">+500</button>
            <button type="button" class="admin-coin-preset" data-coins="2500" style="flex:1; padding:4px 0; border-radius:5px; border:1px solid #ca8a04; background:#0f172a; color:#fef08a; font-family:inherit; font-size:10.5px; font-weight:800; cursor:pointer;">+2.5k</button>
            <button type="button" class="admin-coin-preset" data-coins="10000" style="flex:1; padding:4px 0; border-radius:5px; border:1px solid #ca8a04; background:#0f172a; color:#fef08a; font-family:inherit; font-size:10.5px; font-weight:800; cursor:pointer;">+10k</button>
          </div>
          <div style="display:flex; gap:6px;">
            <input
              id="admin-coins-input"
              type="number"
              min="1"
              max="1000000"
              step="100"
              value="1000"
              style="flex:1; min-width:0; padding:5px 8px; border-radius:5px; border:1px solid #475569; background:#0f172a; color:#fef08a; font-family:inherit; font-size:11.5px; font-weight:700; user-select:text; -webkit-user-select:text;"
            />
            <button
              type="button"
              id="admin-coins-add-btn"
              style="padding:5px 11px; border-radius:5px; border:1.5px solid #facc15; background:#a16207; color:#ffffff; font-family:inherit; font-size:11px; font-weight:800; cursor:pointer;"
            >
              + Add
            </button>
          </div>
        </div>

        <!-- Set Level -->
        <div style="display:flex; flex-direction:column; gap:6px; padding:9px 10px; border-radius:7px; background:#1e293b; border:1px solid #334155;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:11.5px; font-weight:800; color:#86efac;">Set Level</span>
            <span style="font-size:9.5px; color:#94a3b8;">Unlocks classes &amp; gear</span>
          </div>
          <div style="display:flex; gap:5px;">
            <button type="button" class="admin-lvl-preset" data-lvl="10" style="flex:1; padding:4px 0; border-radius:5px; border:1px solid #16a34a; background:#0f172a; color:#bbf7d0; font-family:inherit; font-size:10.5px; font-weight:800; cursor:pointer;">LVL 10</button>
            <button type="button" class="admin-lvl-preset" data-lvl="20" style="flex:1; padding:4px 0; border-radius:5px; border:1px solid #16a34a; background:#0f172a; color:#bbf7d0; font-family:inherit; font-size:10.5px; font-weight:800; cursor:pointer;">LVL 20</button>
            <button type="button" class="admin-lvl-preset" data-lvl="50" style="flex:1; padding:4px 0; border-radius:5px; border:1px solid #16a34a; background:#0f172a; color:#bbf7d0; font-family:inherit; font-size:10.5px; font-weight:800; cursor:pointer;">LVL 50</button>
          </div>
          <div style="display:flex; gap:6px;">
            <input
              id="admin-level-input"
              type="number"
              min="1"
              max="999"
              step="1"
              value="25"
              style="flex:1; min-width:0; padding:5px 8px; border-radius:5px; border:1px solid #475569; background:#0f172a; color:#bbf7d0; font-family:inherit; font-size:11.5px; font-weight:700; user-select:text; -webkit-user-select:text;"
            />
            <button
              type="button"
              id="admin-level-set-btn"
              style="padding:5px 11px; border-radius:5px; border:1.5px solid #4ade80; background:#15803d; color:#ffffff; font-family:inherit; font-size:11px; font-weight:800; cursor:pointer;"
            >
              Set LVL
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(root);

  const toggleBtn = document.getElementById('admin-toggle-btn');
  const statusPills = document.getElementById('admin-status-pills');
  const godPill = document.getElementById('admin-god-pill');
  const gatesPill = document.getElementById('admin-gates-pill');
  const panelCard = document.getElementById('admin-panel-card');
  const closeBtn = document.getElementById('admin-close-btn');
  const godSwitch = document.getElementById('admin-god-switch');
  const dmgSub = document.getElementById('admin-dmg-sub');
  const gatesSwitch = document.getElementById('admin-gates-switch');
  const gatesSub = document.getElementById('admin-gates-sub');
  const coinsInput = document.getElementById('admin-coins-input');
  const coinsAddBtn = document.getElementById('admin-coins-add-btn');
  const levelInput = document.getElementById('admin-level-input');
  const levelSetBtn = document.getElementById('admin-level-set-btn');

  function syncUI() {
    toggleBtn.classList.toggle('hidden', !isAdmin);
    panelCard.classList.toggle('hidden', !isAdmin || !panelOpen);
    statusPills.classList.toggle('hidden', !isAdmin || panelOpen || (!godMode && !bypassGates));
    godPill.classList.toggle('hidden', !godMode);
    gatesPill.classList.toggle('hidden', !bypassGates);

    if (godMode) {
      godSwitch.textContent = 'NO DAMAGE';
      godSwitch.style.background = '#15803d';
      godSwitch.style.borderColor = '#4ade80';
      godSwitch.style.color = '#dcfce7';
      dmgSub.textContent = 'Invincible (exploration mode)';
      dmgSub.style.color = '#86efac';
    } else {
      godSwitch.textContent = 'DAMAGE: ON';
      godSwitch.style.background = '#7f1d1d';
      godSwitch.style.borderColor = '#f87171';
      godSwitch.style.color = '#fecaca';
      dmgSub.textContent = 'Taking normal damage';
      dmgSub.style.color = '#94a3b8';
    }

    if (bypassGates) {
      gatesSwitch.textContent = 'CLEARED';
      gatesSwitch.style.background = '#0369a1';
      gatesSwitch.style.borderColor = '#38bdf8';
      gatesSwitch.style.color = '#e0f2fe';
      gatesSub.textContent = 'All gates & regions open';
      gatesSub.style.color = '#7dd3fc';
    } else {
      gatesSwitch.textContent = 'LOCKED';
      gatesSwitch.style.background = '#334155';
      gatesSwitch.style.borderColor = '#64748b';
      gatesSwitch.style.color = '#e2e8f0';
      gatesSub.textContent = 'Gates require objectives';
      gatesSub.style.color = '#94a3b8';
    }
  }

  toggleBtn.addEventListener('click', () => {
    if (!isAdmin) return;
    panelOpen = !panelOpen;
    syncUI();
  });

  closeBtn.addEventListener('click', () => {
    panelOpen = false;
    syncUI();
  });

  godSwitch.addEventListener('click', () => {
    if (!isAdmin) return;
    godMode = !godMode;
    syncUI();
    onGodModeChange?.(godMode);
  });

  gatesSwitch.addEventListener('click', () => {
    if (!isAdmin) return;
    bypassGates = !bypassGates;
    syncUI();
    onBypassGatesChange?.(bypassGates);
  });

  function triggerAddCoins(rawVal) {
    if (!isAdmin) return;
    const amt = Math.max(1, Math.min(1000000, Math.floor(Number(rawVal) || 0)));
    if (amt > 0) onAddCoins?.(amt);
  }

  function triggerSetLevel(rawVal) {
    if (!isAdmin) return;
    const lvl = Math.max(1, Math.min(999, Math.floor(Number(rawVal) || 1)));
    levelInput.value = String(lvl);
    onSetLevel?.(lvl);
  }

  coinsAddBtn.addEventListener('click', () => triggerAddCoins(coinsInput.value));
  coinsInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      triggerAddCoins(coinsInput.value);
    }
  });
  root.querySelectorAll('.admin-coin-preset').forEach((btn) => {
    btn.addEventListener('click', () => triggerAddCoins(btn.dataset.coins));
  });

  levelSetBtn.addEventListener('click', () => triggerSetLevel(levelInput.value));
  levelInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      triggerSetLevel(levelInput.value);
    }
  });
  root.querySelectorAll('.admin-lvl-preset').forEach((btn) => {
    btn.addEventListener('click', () => triggerSetLevel(btn.dataset.lvl));
  });

  return {
    syncProfile(profile, loggedIn) {
      const nextAdmin = Boolean(loggedIn && isAdminAccount(profile));
      if (!nextAdmin) {
        isAdmin = false;
        panelOpen = false;
        godMode = false;
        bypassGates = false;
      } else {
        isAdmin = true;
      }
      syncUI();
    },
    isAdmin: () => isAdmin,
    isGodMode: () => isAdmin && godMode,
    isBypassGates: () => isAdmin && bypassGates,
    isOpen: () => isAdmin && panelOpen,
    close: () => {
      panelOpen = false;
      syncUI();
    },
  };
}
