const ADMIN_EMAIL = 'mohdzainify@gmail.com';

export function isAdminAccount(profile) {
  const email = String(profile?.email || '').trim().toLowerCase();
  return email === ADMIN_EMAIL;
}

export function createAdminPanelController({ onGodModeChange } = {}) {
  let isAdmin = false;
  let panelOpen = false;
  let godMode = false;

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
      id="admin-god-pill"
      class="hidden"
      style="position:fixed; right:12px; bottom:52px; z-index:47; padding:4px 9px; border-radius:6px; border:1.5px solid #4ade80; background:rgba(20,83,45,0.92); color:#bbf7d0; font-family:inherit; font-size:10.5px; font-weight:800; pointer-events:none; box-shadow:0 4px 14px rgba(0,0,0,0.45);"
    >
      🛡 NO DAMAGE (GOD MODE)
    </div>

    <div
      id="admin-panel-card"
      class="hidden"
      style="position:fixed; right:12px; bottom:54px; z-index:55; width:275px; padding:12px 14px; border-radius:10px; border:2px solid #facc15; background:rgba(15,23,42,0.96); color:#f8fafc; font-family:inherit; box-shadow:0 16px 40px rgba(0,0,0,0.7); backdrop-filter:blur(6px);"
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
    </div>
  `;
  document.body.appendChild(root);

  const toggleBtn = document.getElementById('admin-toggle-btn');
  const godPill = document.getElementById('admin-god-pill');
  const panelCard = document.getElementById('admin-panel-card');
  const closeBtn = document.getElementById('admin-close-btn');
  const godSwitch = document.getElementById('admin-god-switch');
  const dmgSub = document.getElementById('admin-dmg-sub');

  function syncUI() {
    toggleBtn.classList.toggle('hidden', !isAdmin);
    panelCard.classList.toggle('hidden', !isAdmin || !panelOpen);
    godPill.classList.toggle('hidden', !isAdmin || !godMode || panelOpen);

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

  return {
    syncProfile(profile, loggedIn) {
      const nextAdmin = Boolean(loggedIn && isAdminAccount(profile));
      if (!nextAdmin) {
        isAdmin = false;
        panelOpen = false;
        godMode = false;
      } else {
        isAdmin = true;
      }
      syncUI();
    },
    isAdmin: () => isAdmin,
    isGodMode: () => isAdmin && godMode,
    isOpen: () => isAdmin && panelOpen,
    close: () => {
      panelOpen = false;
      syncUI();
    },
  };
}
