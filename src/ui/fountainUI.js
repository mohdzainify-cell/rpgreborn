import { ceilCoins, getItemSvg } from '../gameData.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function createFountainUIController({
  getMyProfile,
  getPlayerCoins,
  onDonate,
  onOpenChange,
} = {}) {
  let open = false;
  let stats = {
    totalCoins: 0,
    topDonors: [],
    myDonated: 0,
  };

  const overlay = document.createElement('div');
  overlay.id = 'fountain-modal';
  overlay.className = 'hidden';
  overlay.style.cssText =
    'position:fixed; inset:0; z-index:62; display:flex; align-items:center; justify-content:center; padding:14px; background:rgba(4,9,20,0.72); backdrop-filter:blur(4px);';

  overlay.innerHTML = `
    <div
      id="fountain-card"
      style="width:100%; max-width:440px; max-height:88dvh; overflow-y:auto; padding:16px 18px; border-radius:12px; border:2px solid #f59e0b; background:linear-gradient(180deg,#0f172a,#090f1d); color:#f8fafc; font-family:inherit; box-shadow:0 24px 60px rgba(0,0,0,0.78);"
    >
      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; padding-bottom:10px; border-bottom:1px solid #1e293b; margin-bottom:12px;">
        <div>
          <div style="font-size:16px; font-weight:800; color:#fef08a; letter-spacing:0.4px;">
            ⛲ Grand Wishing Fountain
          </div>
          <div style="font-size:11px; color:#94a3b8; margin-top:2px;">
            Toss coins onto the mosaic circle to leave your mark forever.
          </div>
        </div>
        <button
          type="button"
          id="fountain-close-btn"
          style="padding:5px 10px; border-radius:6px; border:1px solid #475569; background:#1e293b; color:#e2e8f0; font-family:inherit; font-size:12px; font-weight:800; cursor:pointer;"
        >
          ✕
        </button>
      </div>

      <!-- Lifetime Coins Banner -->
      <div style="padding:12px 14px; border-radius:9px; background:linear-gradient(135deg,rgba(120,53,15,0.45),rgba(15,23,42,0.92)); border:1.5px solid #ca8a04; display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:12px;">
        <div>
          <div style="font-size:10.5px; font-weight:800; color:#fde68a; letter-spacing:0.6px;">
            LIFETIME COINS RECEIVED
          </div>
          <div id="fountain-lifetime-total" style="font-size:24px; font-weight:900; color:#facc15; margin-top:2px; text-shadow:0 2px 10px rgba(250,204,21,0.35);">
            0
          </div>
          <div id="fountain-my-total" style="font-size:11px; color:#bae6fd; margin-top:2px;">
            Your lifetime wishes: <strong>0 c</strong>
          </div>
        </div>
        <div style="flex-shrink:0;">${getItemSvg('coin', 40)}</div>
      </div>

      <!-- Quick Coin Toss Controls -->
      <div style="padding:10px 12px; border-radius:8px; background:#0f172a; border:1px solid #334155; margin-bottom:12px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:7px;">
          <span style="font-size:11.5px; font-weight:800; color:#e0f2fe;">Make a Wish</span>
          <span id="fountain-wallet-label" style="font-size:11px; color:#fde047; font-weight:700;">Wallet: 0 c</span>
        </div>
        <div style="display:flex; gap:6px; margin-bottom:6px;">
          <button type="button" class="fountain-toss-preset" data-amt="1" style="flex:1; padding:6px 0; border-radius:6px; border:1px solid #ca8a04; background:#1e293b; color:#fef08a; font-family:inherit; font-size:11px; font-weight:800; cursor:pointer;">Toss 1c</button>
          <button type="button" class="fountain-toss-preset" data-amt="10" style="flex:1; padding:6px 0; border-radius:6px; border:1px solid #ca8a04; background:#1e293b; color:#fef08a; font-family:inherit; font-size:11px; font-weight:800; cursor:pointer;">Toss 10c</button>
          <button type="button" class="fountain-toss-preset" data-amt="50" style="flex:1; padding:6px 0; border-radius:6px; border:1px solid #ca8a04; background:#1e293b; color:#fef08a; font-family:inherit; font-size:11px; font-weight:800; cursor:pointer;">Toss 50c</button>
        </div>
        <div style="display:flex; gap:6px;">
          <input
            id="fountain-custom-amt"
            type="number"
            min="1"
            max="1000000"
            value="5"
            style="flex:1; min-width:0; padding:6px 9px; border-radius:6px; border:1px solid #475569; background:#020617; color:#fef08a; font-family:inherit; font-size:12px; font-weight:700; user-select:text; -webkit-user-select:text;"
          />
          <button
            type="button"
            id="fountain-toss-custom-btn"
            style="padding:6px 12px; border-radius:6px; border:1.5px solid #facc15; background:#b45309; color:#ffffff; font-family:inherit; font-size:11.5px; font-weight:800; cursor:pointer;"
          >
            ✨ Toss Coins
          </button>
        </div>
        <div style="font-size:10px; color:#94a3b8; margin-top:6px;">
          Tip: Dropping coins from your Inventory while standing on the mosaic circle also tosses them straight into the fountain!
        </div>
        <div id="fountain-msg" style="font-size:11px; font-weight:700; margin-top:5px; min-height:14px;"></div>
      </div>

      <!-- Top 10 Donors Leaderboard -->
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
          <span style="font-size:12px; font-weight:800; color:#fef08a; letter-spacing:0.4px;">
            🏆 TOP 10 DONORS (ALL-TIME)
          </span>
          <span style="font-size:10px; color:#94a3b8;">Global Ledger</span>
        </div>
        <div id="fountain-donors-list" style="display:flex; flex-direction:column; gap:5px;"></div>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  const closeBtn = document.getElementById('fountain-close-btn');
  const lifetimeEl = document.getElementById('fountain-lifetime-total');
  const myTotalEl = document.getElementById('fountain-my-total');
  const walletEl = document.getElementById('fountain-wallet-label');
  const customInput = document.getElementById('fountain-custom-amt');
  const customBtn = document.getElementById('fountain-toss-custom-btn');
  const msgEl = document.getElementById('fountain-msg');
  const donorsListEl = document.getElementById('fountain-donors-list');

  let msgTimer = null;
  function setMsg(text, isError = false) {
    msgEl.textContent = text || '';
    msgEl.style.color = isError ? '#f87171' : '#4ade80';
    if (msgTimer) clearTimeout(msgTimer);
    if (text) msgTimer = setTimeout(() => { msgEl.textContent = ''; }, 3000);
  }

  function render() {
    const myAccId = getMyProfile?.()?.accountId || '';
    const myName = String(getMyProfile?.()?.username || '').toLowerCase();
    const wallet = ceilCoins(getPlayerCoins?.() || 0);

    lifetimeEl.textContent = `${ceilCoins(stats.totalCoins).toLocaleString()} c`;
    walletEl.textContent = `Wallet: ${wallet.toLocaleString()} c`;

    const myEntry = (stats.topDonors || []).find(
      (d) => (myAccId && d.accountId === myAccId) || (myName && String(d.username || '').toLowerCase() === myName)
    );
    const myDonated = ceilCoins(stats.myDonated || myEntry?.total || 0);
    myTotalEl.innerHTML = `Your lifetime wishes: <strong style="color:#fef08a;">${myDonated.toLocaleString()} c</strong>`;

    const donors = Array.isArray(stats.topDonors) ? stats.topDonors.slice(0, 10) : [];
    if (donors.length === 0) {
      donorsListEl.innerHTML = `
        <div style="padding:14px; text-align:center; font-size:11.5px; color:#94a3b8; border-radius:7px; background:#0f172a; border:1px dashed #334155;">
          No wishes yet — be the first traveler to toss a coin into the Grand Fountain!
        </div>
      `;
      return;
    }

    const medals = ['👑 #1', '🥈 #2', '🥉 #3'];
    donorsListEl.innerHTML = donors
      .map((d, idx) => {
        const isMe = (myAccId && d.accountId === myAccId) || (myName && String(d.username || '').toLowerCase() === myName);
        const rankLabel = idx < 3 ? medals[idx] : `#${idx + 1}`;
        const rankColor = idx === 0 ? '#facc15' : idx === 1 ? '#e2e8f0' : idx === 2 ? '#fb923c' : '#94a3b8';
        const borderCol = isMe ? '#38bdf8' : idx === 0 ? '#ca8a04' : '#1e293b';
        const bgCol = isMe ? 'rgba(14,116,144,0.28)' : idx === 0 ? 'rgba(120,53,15,0.24)' : '#0f172a';
        return `
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:7px 10px; border-radius:7px; background:${bgCol}; border:1px solid ${borderCol};">
            <div style="display:flex; align-items:center; gap:9px; min-width:0;">
              <span style="min-width:42px; font-size:11.5px; font-weight:800; color:${rankColor};">${rankLabel}</span>
              <span style="font-size:12px; font-weight:800; color:${isMe ? '#7dd3fc' : '#f8fafc'}; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                ${escapeHtml(d.username || 'Traveler')}${isMe ? ' (You)' : ''}
              </span>
            </div>
            <span style="font-size:12px; font-weight:800; color:#facc15; flex-shrink:0;">
              ${ceilCoins(d.total).toLocaleString()} c
            </span>
          </div>
        `;
      })
      .join('');
  }

  function tryDonate(rawAmt) {
    const amt = Math.max(1, Math.floor(Number(rawAmt) || 0));
    const wallet = ceilCoins(getPlayerCoins?.() || 0);
    if (amt <= 0) {
      setMsg('Enter at least 1 coin.', true);
      return;
    }
    if (amt > wallet) {
      setMsg(`Not enough coins (Wallet: ${wallet} c).`, true);
      return;
    }
    const ok = onDonate?.(amt);
    if (ok === false) {
      setMsg('Not connected to server.', true);
    } else {
      setMsg(`Tossed ${amt.toLocaleString()} coin${amt > 1 ? 's' : ''} into the fountain!`, false);
    }
  }

  function setOpen(next) {
    open = Boolean(next);
    overlay.classList.toggle('hidden', !open);
    if (open) render();
    onOpenChange?.(open);
  }

  closeBtn.addEventListener('click', () => setOpen(false));
  overlay.addEventListener('mousedown', (e) => {
    if (e.target === overlay) setOpen(false);
  });

  overlay.querySelectorAll('.fountain-toss-preset').forEach((btn) => {
    btn.addEventListener('click', () => tryDonate(btn.dataset.amt));
  });
  customBtn.addEventListener('click', () => tryDonate(customInput.value));
  customInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      tryDonate(customInput.value);
    }
  });

  return {
    isOpen: () => open,
    open: () => setOpen(true),
    close: () => setOpen(false),
    updateStats(nextStats) {
      if (!nextStats) return;
      stats = {
        totalCoins: ceilCoins(nextStats.totalCoins),
        topDonors: Array.isArray(nextStats.topDonors) ? nextStats.topDonors : [],
        myDonated: Number.isFinite(Number(nextStats.myDonated)) ? ceilCoins(nextStats.myDonated) : stats.myDonated,
      };
      if (open) render();
    },
    getStats: () => stats,
    refreshWallet: () => {
      if (open) render();
    },
  };
}
