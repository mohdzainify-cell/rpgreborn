import { ITEM_DEFS, RARITY_META, ceilCoins, getItemSvg, isItemTradable } from './gameData.js';

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function createTradeUIController(opts) {
  const {
    sendWs,
    getClientId,
    getMyProfile,
    getInventory,
    getPlayerCoins,
    isInSafeZone,
    pushToast,
    onModalChange,
  } = opts;

  let tradeOpen = false;
  let tradeState = null;

  let marketOpen = false;
  let marketTab = 'browse'; // browse | sell | stall
  let marketListings = [];
  let pendingEarnings = 0;
  let marketSearch = '';
  let marketRarity = 'all';
  let marketSort = 'lowest';

  let stallViewerOpen = false;
  let viewedStallSellerId = '';
  let activeStalls = [];
  let draftStallTitle = '';
  const draftStallItems = new Map(); // uid -> price

  let msgTimer = null;

  // --- Mount Trade, Marketplace & Player Stall Modals ---
  const root = document.createElement('div');
  root.id = 'trade-ui-root';
  root.innerHTML = `
    <!-- 2-Player Direct Trade Modal (6-Step Double-Confirm Anti-Scam) -->
    <div id="direct-trade-menu" class="modal-backdrop hidden">
      <div class="modal-card trade-modal">
        <div class="inv-header">
          <div>
            <h2>Player Trade</h2>
            <p id="trade-stage-subtitle" class="inv-subtitle">Add items &amp; coins, press Ready, then confirm on the final screen. Any change resets Ready.</p>
          </div>
          <button type="button" id="trade-cancel-btn" class="hud-btn" style="flex:0 0 auto;">Cancel</button>
        </div>

        <div id="trade-confirm-banner" class="trade-confirm-banner hidden">
          FINAL CONFIRMATION — Review both sides carefully before confirming!
        </div>

        <div class="trade-columns">
          <div class="trade-side-card my-side">
            <div class="trade-side-head">
              <strong id="trade-my-name">Your Offer</strong>
              <span id="trade-my-status" class="duel-ready-pill">OFFERING</span>
            </div>
            <div id="trade-my-items" class="trade-offer-grid"></div>
            <div class="trade-coin-display">Coins Offered: <strong id="trade-my-coins">0</strong></div>
            <div id="trade-my-controls" class="trade-my-controls">
              <div class="trade-coin-input-row">
                <input id="trade-coin-input" type="number" min="0" step="1" placeholder="Coins..." />
                <button type="button" id="trade-coin-set-btn" class="hud-btn">Set Coins</button>
              </div>
              <div class="inv-section-label" style="margin:6px 0 4px;">Click Tradable Bag Items to Add/Remove</div>
              <div id="trade-bag-picker" class="trade-bag-picker"></div>
            </div>
          </div>

          <div class="trade-side-card their-side">
            <div class="trade-side-head">
              <strong id="trade-their-name">Their Offer</strong>
              <span id="trade-their-status" class="duel-ready-pill">OFFERING</span>
            </div>
            <div id="trade-their-items" class="trade-offer-grid"></div>
            <div class="trade-coin-display">Coins Offered: <strong id="trade-their-coins">0</strong></div>
          </div>
        </div>

        <p id="trade-msg" class="inv-msg"></p>
        <div class="hud-row">
          <button type="button" id="trade-ready-btn" class="hud-btn primary">Ready</button>
          <button type="button" id="trade-confirm-btn" class="hud-btn unready hidden">Confirm Trade</button>
        </div>
      </div>
    </div>

    <!-- Global Marketplace & Safe Town Stall Manager Modal -->
    <div id="marketplace-menu" class="modal-backdrop hidden">
      <div class="modal-card market-modal">
        <div class="inv-header">
          <div>
            <h2>Marketplace &amp; Stalls</h2>
            <p class="inv-subtitle">Buy/sell cross-server (5% fee) or run a 5-item Player Stall in Safe Town. Traded gear works immediately for the right class!</p>
          </div>
          <div style="display:flex; gap:6px; align-items:center;">
            <span id="market-coins-pill" class="inv-count-pill coin-pill">Coins: 0</span>
            <button type="button" id="close-market-btn" class="hud-btn" style="flex:0 0 auto;">Close</button>
          </div>
        </div>

        <div class="social-tabs" id="market-tabs">
          <button type="button" class="social-tab active" data-mtab="browse">Browse Market</button>
          <button type="button" class="social-tab" data-mtab="sell">List Item</button>
          <button type="button" class="social-tab" data-mtab="stall">My Town Stall</button>
        </div>

        <div id="market-earnings-bar" class="market-earnings-bar hidden">
          <span>Unclaimed Sales: <strong id="market-earnings-amt">0</strong> Coins</span>
          <button type="button" id="market-claim-btn" class="inv-action-btn use">Collect Coins</button>
        </div>

        <p id="market-msg" class="inv-msg"></p>
        <div id="market-content" class="market-content"></div>
      </div>
    </div>

    <!-- View & Buy From Another Player's Safe Town Stall -->
    <div id="stall-viewer-menu" class="modal-backdrop hidden">
      <div class="modal-card stall-viewer-modal">
        <div class="inv-header">
          <div>
            <h2 id="stall-viewer-title">Player Stall</h2>
            <p id="stall-viewer-sub" class="inv-subtitle">Browse items directly from this player's stall.</p>
          </div>
          <button type="button" id="close-stall-viewer-btn" class="hud-btn" style="flex:0 0 auto;">Close</button>
        </div>
        <p id="stall-viewer-msg" class="inv-msg"></p>
        <div id="stall-viewer-list" class="market-list"></div>
      </div>
    </div>
  `;
  document.body.appendChild(root);

  const tradeMenuEl = document.getElementById('direct-trade-menu');
  const tradeStageSubEl = document.getElementById('trade-stage-subtitle');
  const tradeConfirmBannerEl = document.getElementById('trade-confirm-banner');
  const tradeMyNameEl = document.getElementById('trade-my-name');
  const tradeMyStatusEl = document.getElementById('trade-my-status');
  const tradeMyItemsEl = document.getElementById('trade-my-items');
  const tradeMyCoinsEl = document.getElementById('trade-my-coins');
  const tradeMyControlsEl = document.getElementById('trade-my-controls');
  const tradeCoinInputEl = document.getElementById('trade-coin-input');
  const tradeCoinSetBtn = document.getElementById('trade-coin-set-btn');
  const tradeBagPickerEl = document.getElementById('trade-bag-picker');
  const tradeTheirNameEl = document.getElementById('trade-their-name');
  const tradeTheirStatusEl = document.getElementById('trade-their-status');
  const tradeTheirItemsEl = document.getElementById('trade-their-items');
  const tradeTheirCoinsEl = document.getElementById('trade-their-coins');
  const tradeReadyBtn = document.getElementById('trade-ready-btn');
  const tradeConfirmBtn = document.getElementById('trade-confirm-btn');
  const tradeCancelBtn = document.getElementById('trade-cancel-btn');
  const tradeMsgEl = document.getElementById('trade-msg');

  const marketMenuEl = document.getElementById('marketplace-menu');
  const marketCoinsPillEl = document.getElementById('market-coins-pill');
  const marketEarningsBarEl = document.getElementById('market-earnings-bar');
  const marketEarningsAmtEl = document.getElementById('market-earnings-amt');
  const marketClaimBtn = document.getElementById('market-claim-btn');
  const marketMsgEl = document.getElementById('market-msg');
  const marketContentEl = document.getElementById('market-content');
  const closeMarketBtn = document.getElementById('close-market-btn');

  const stallViewerMenuEl = document.getElementById('stall-viewer-menu');
  const stallViewerTitleEl = document.getElementById('stall-viewer-title');
  const stallViewerSubEl = document.getElementById('stall-viewer-sub');
  const stallViewerMsgEl = document.getElementById('stall-viewer-msg');
  const stallViewerListEl = document.getElementById('stall-viewer-list');
  const closeStallViewerBtn = document.getElementById('close-stall-viewer-btn');

  function showMsg(text, isError = false) {
    for (const el of [tradeMsgEl, marketMsgEl, stallViewerMsgEl]) {
      if (!el) continue;
      el.textContent = text;
      el.classList.toggle('error', Boolean(isError));
    }
    if (msgTimer) clearTimeout(msgTimer);
    if (text) {
      msgTimer = setTimeout(() => {
        for (const el of [tradeMsgEl, marketMsgEl, stallViewerMsgEl]) {
          if (el) { el.textContent = ''; el.classList.remove('error'); }
        }
      }, 3200);
    }
  }

  // --- Direct Trade Rendering ---
  function renderOfferSlotList(container, items, clickableRemove = false) {
    container.innerHTML = '';
    if (!items || items.length === 0) {
      container.innerHTML = '<div class="trade-empty-slot">No items offered</div>';
      return;
    }
    for (const it of items) {
      const def = ITEM_DEFS[it.itemId];
      const rar = RARITY_META[it.rarity || def?.rarity || 'common'] || RARITY_META.common;
      const chip = document.createElement('div');
      chip.className = `trade-offer-item${clickableRemove ? ' clickable' : ''}`;
      chip.style.borderColor = rar.color;
      chip.innerHTML =
        `${getItemSvg(it.itemId, 26)}` +
        `<div class="trade-offer-meta">` +
        `<strong style="color:${rar.color};">${escapeHtml(def?.name || it.itemId)}${(it.qty || 1) > 1 ? ` x${it.qty}` : ''}</strong>` +
        `<span>${escapeHtml(rar.label)}${it.source ? ` · ${escapeHtml(it.source)}` : ''}</span>` +
        `</div>`;
      if (clickableRemove) {
        chip.title = 'Click to remove from offer';
        chip.onclick = () => sendWs({ type: 'trade_offer', action: 'toggle_item', uid: it.uid });
      }
      container.appendChild(chip);
    }
  }

  function renderDirectTrade() {
    if (!tradeOpen || !tradeState) return;
    const myId = getClientId();
    const isMeA = tradeState.a?.id === myId;
    const me = isMeA ? tradeState.a : tradeState.b;
    const them = isMeA ? tradeState.b : tradeState.a;
    const isConfirmStage = tradeState.stage === 'confirm';

    tradeConfirmBannerEl.classList.toggle('hidden', !isConfirmStage);
    tradeMyControlsEl.classList.toggle('hidden', isConfirmStage);
    tradeStageSubEl.textContent = isConfirmStage
      ? 'Both players are Ready! Review the exchange and click Confirm Trade to complete.'
      : 'Offer items & coins below. Changing anything automatically resets both Ready checks.';

    tradeMyNameEl.textContent = `${me.username} (You)`;
    tradeTheirNameEl.textContent = them.username;
    tradeMyCoinsEl.textContent = `${me.offer.coins}c`;
    tradeTheirCoinsEl.textContent = `${them.offer.coins}c`;

    const myPillText = isConfirmStage ? (me.confirmed ? 'CONFIRMED' : 'AWAITING CONFIRM') : (me.ready ? 'READY' : 'OFFERING');
    const theirPillText = isConfirmStage ? (them.confirmed ? 'CONFIRMED' : 'AWAITING CONFIRM') : (them.ready ? 'READY' : 'OFFERING');
    tradeMyStatusEl.textContent = myPillText;
    tradeMyStatusEl.classList.toggle('ready', isConfirmStage ? me.confirmed : me.ready);
    tradeTheirStatusEl.textContent = theirPillText;
    tradeTheirStatusEl.classList.toggle('ready', isConfirmStage ? them.confirmed : them.ready);

    renderOfferSlotList(tradeMyItemsEl, me.offer.items, !isConfirmStage);
    renderOfferSlotList(tradeTheirItemsEl, them.offer.items, false);

    if (!isConfirmStage) {
      const offeredSet = new Set(me.offer.items.map((x) => x.uid));
      const inv = getInventory ? getInventory() : [];
      const tradables = inv.filter((e) => isItemTradable(e));
      tradeBagPickerEl.innerHTML = '';
      if (tradables.length === 0) {
        tradeBagPickerEl.innerHTML = '<div class="trade-empty-slot">No tradable items in bag (starter &amp; guardian gems are bound).</div>';
      } else {
        for (const entry of tradables) {
          const def = ITEM_DEFS[entry.itemId];
          const rar = RARITY_META[def?.rarity || 'common'] || RARITY_META.common;
          const isAdded = offeredSet.has(entry.uid);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `trade-pick-chip${isAdded ? ' active' : ''}`;
          btn.style.borderColor = isAdded ? '#4ade80' : rar.color;
          btn.innerHTML = `${getItemSvg(entry.itemId, 20)}<span>${escapeHtml(def?.shortName || entry.itemId)}${(entry.qty || 1) > 1 ? ` x${entry.qty}` : ''}</span>`;
          btn.onclick = () => sendWs({ type: 'trade_offer', action: 'toggle_item', uid: entry.uid });
          tradeBagPickerEl.appendChild(btn);
        }
      }
    }

    tradeReadyBtn.classList.toggle('hidden', isConfirmStage);
    tradeReadyBtn.textContent = me.ready ? 'Cancel Ready' : 'Ready';
    tradeReadyBtn.classList.toggle('unready', Boolean(me.ready));
    tradeReadyBtn.classList.toggle('primary', !me.ready);

    tradeConfirmBtn.classList.toggle('hidden', !isConfirmStage);
    tradeConfirmBtn.disabled = Boolean(me.confirmed);
    tradeConfirmBtn.textContent = me.confirmed ? 'Waiting for Partner...' : 'Confirm Final Trade';
  }

  tradeCoinSetBtn.addEventListener('click', () => {
    const val = Math.max(0, Math.floor(Number(tradeCoinInputEl.value) || 0));
    sendWs({ type: 'trade_offer', action: 'set_coins', coins: val });
  });
  tradeReadyBtn.addEventListener('click', () => {
    if (!tradeState) return;
    const isMeA = tradeState.a?.id === getClientId();
    const me = isMeA ? tradeState.a : tradeState.b;
    sendWs({ type: 'trade_ready', ready: !me.ready });
  });
  tradeConfirmBtn.addEventListener('click', () => sendWs({ type: 'trade_confirm' }));
  tradeCancelBtn.addEventListener('click', () => sendWs({ type: 'trade_cancel' }));

  // --- Global Marketplace & Town Stall Manager Rendering ---
  function requestMarketList() {
    sendWs({
      type: 'marketplace_action',
      action: 'list',
      search: marketSearch,
      rarity: marketRarity,
      sort: marketSort,
    });
  }

  function renderMarketplace() {
    if (!marketOpen) return;
    const coins = ceilCoins(getPlayerCoins ? getPlayerCoins() : 0);
    const myAcc = getMyProfile()?.accountId || '';
    const myId = getClientId();

    marketCoinsPillEl.textContent = `Coins: ${coins}`;
    marketEarningsBarEl.classList.toggle('hidden', pendingEarnings <= 0);
    marketEarningsAmtEl.textContent = String(pendingEarnings);

    document.querySelectorAll('#market-tabs .social-tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.mtab === marketTab);
    });
    marketContentEl.innerHTML = '';

    if (marketTab === 'browse') {
      const filters = document.createElement('div');
      filters.className = 'social-controls-row';
      filters.innerHTML =
        `<input id="mkt-search" type="text" placeholder="Search item or seller..." value="${escapeHtml(marketSearch)}" />` +
        `<select id="mkt-rarity" class="social-select">` +
        `<option value="all"${marketRarity === 'all' ? ' selected' : ''}>All Rarities</option>` +
        `<option value="common"${marketRarity === 'common' ? ' selected' : ''}>Common</option>` +
        `<option value="uncommon"${marketRarity === 'uncommon' ? ' selected' : ''}>Uncommon</option>` +
        `<option value="rare"${marketRarity === 'rare' ? ' selected' : ''}>Rare</option>` +
        `<option value="epic"${marketRarity === 'epic' ? ' selected' : ''}>Epic</option>` +
        `<option value="legendary"${marketRarity === 'legendary' ? ' selected' : ''}>Legendary</option>` +
        `</select>` +
        `<select id="mkt-sort" class="social-select">` +
        `<option value="lowest"${marketSort === 'lowest' ? ' selected' : ''}>Lowest Price</option>` +
        `<option value="highest"${marketSort === 'highest' ? ' selected' : ''}>Highest Price</option>` +
        `<option value="newest"${marketSort === 'newest' ? ' selected' : ''}>Newest</option>` +
        `</select>` +
        `<button type="button" id="mkt-go-btn" class="hud-btn primary" style="flex:0 0 auto;">Search</button>`;
      marketContentEl.appendChild(filters);

      const applySearch = () => {
        marketSearch = filters.querySelector('#mkt-search').value.trim();
        marketRarity = filters.querySelector('#mkt-rarity').value;
        marketSort = filters.querySelector('#mkt-sort').value;
        requestMarketList();
      };
      filters.querySelector('#mkt-go-btn').onclick = applySearch;
      filters.querySelector('#mkt-rarity').onchange = applySearch;
      filters.querySelector('#mkt-sort').onchange = applySearch;
      filters.querySelector('#mkt-search').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); applySearch(); }
      });

      const listWrap = document.createElement('div');
      listWrap.className = 'market-list';
      if (!marketListings.length) {
        listWrap.innerHTML = '<p class="inv-detail-empty">No marketplace listings match your filter. Try listing an item!</p>';
      } else {
        for (const l of marketListings) {
          const def = ITEM_DEFS[l.itemId];
          const rar = RARITY_META[l.rarity || def?.rarity || 'common'] || RARITY_META.common;
          const isMine = l.sellerId === myAcc;
          const row = document.createElement('div');
          row.className = 'market-row';
          row.style.borderLeft = `3px solid ${rar.color}`;
          row.innerHTML =
            `<div class="market-row-left">` +
            `${getItemSvg(l.itemId, 28)}` +
            `<div>` +
            `<strong style="color:${rar.color};">${escapeHtml(def?.name || l.itemName)}${(l.qty || 1) > 1 ? ` x${l.qty}` : ''}</strong>` +
            `<div class="social-meta">${escapeHtml(rar.label)} · Seller: ${escapeHtml(l.sellerName)}${l.source ? ` · ${escapeHtml(l.source)}` : ''}</div>` +
            `</div></div>`;
          const right = document.createElement('div');
          right.className = 'market-row-right';
          right.innerHTML = `<span class="market-price">${l.price}c</span>`;
          const btn = document.createElement('button');
          btn.type = 'button';
          if (isMine) {
            btn.className = 'inv-action-btn drop';
            btn.textContent = 'Cancel';
            btn.onclick = () => {
              sendWs({ type: 'marketplace_action', action: 'cancel', listingId: l.id });
              setTimeout(requestMarketList, 250);
            };
          } else {
            btn.className = 'inv-action-btn use';
            btn.disabled = coins < l.price;
            btn.textContent = coins < l.price ? 'Too Expensive' : 'Buy';
            btn.onclick = () => {
              sendWs({ type: 'marketplace_action', action: 'buy', listingId: l.id });
              setTimeout(requestMarketList, 250);
            };
          }
          right.appendChild(btn);
          row.appendChild(right);
          listWrap.appendChild(row);
        }
      }
      marketContentEl.appendChild(listWrap);
    } else if (marketTab === 'sell') {
      const inv = getInventory ? getInventory() : [];
      const tradables = inv.filter((e) => isItemTradable(e));
      if (!tradables.length) {
        marketContentEl.innerHTML = '<p class="inv-detail-empty">No tradable items in your bag. Starter gear &amp; Guardian Gems are character-bound.</p>';
        return;
      }
      const listWrap = document.createElement('div');
      listWrap.className = 'market-list';
      for (const entry of tradables) {
        const def = ITEM_DEFS[entry.itemId];
        const rar = RARITY_META[def?.rarity || 'common'] || RARITY_META.common;
        const row = document.createElement('div');
        row.className = 'market-row';
        row.style.borderLeft = `3px solid ${rar.color}`;
        row.innerHTML =
          `<div class="market-row-left">` +
          `${getItemSvg(entry.itemId, 28)}` +
          `<div>` +
          `<strong style="color:${rar.color};">${escapeHtml(def?.name || entry.itemId)}${(entry.qty || 1) > 1 ? ` x${entry.qty}` : ''}</strong>` +
          `<div class="social-meta">${escapeHtml(rar.label)} · 5% fee on sale</div>` +
          `</div></div>`;
        const right = document.createElement('div');
        right.className = 'market-row-right';
        const priceIn = document.createElement('input');
        priceIn.type = 'number'; priceIn.min = '1'; priceIn.step = '1';
        priceIn.placeholder = 'Price (c)';
        priceIn.className = 'market-price-input';
        priceIn.value = String(Math.max(10, def?.price || 50));
        const listBtn = document.createElement('button');
        listBtn.type = 'button';
        listBtn.className = 'inv-action-btn equip';
        listBtn.textContent = 'List';
        listBtn.onclick = () => {
          const price = Math.max(1, Math.floor(Number(priceIn.value) || 0));
          sendWs({ type: 'marketplace_action', action: 'create', uid: entry.uid, itemName: def?.name || entry.itemId, price });
        };
        right.append(priceIn, listBtn);
        row.appendChild(right);
        listWrap.appendChild(row);
      }
      marketContentEl.appendChild(listWrap);
    } else if (marketTab === 'stall') {
      const myStall = activeStalls.find((s) => s.sellerId === myId);
      const inSafe = isInSafeZone ? isInSafeZone() : false;

      if (myStall) {
        const activeBox = document.createElement('div');
        activeBox.className = 'guild-header-card';
        activeBox.innerHTML =
          `<strong>🏪 Your Stall is LIVE: ${escapeHtml(myStall.title)}</strong>` +
          `<p class="inv-subtitle">Displaying ${myStall.items.length} item(s) in Safe Town. Walking away automatically closes your stall.</p>`;
        const closeBtn = document.createElement('button');
        closeBtn.className = 'hud-btn danger-primary';
        closeBtn.style.marginTop = '8px';
        closeBtn.textContent = 'Close My Stall';
        closeBtn.onclick = () => sendWs({ type: 'stall_close' });
        activeBox.appendChild(closeBtn);
        marketContentEl.appendChild(activeBox);
        return;
      }

      if (!inSafe) {
        marketContentEl.innerHTML = '<p class="inv-detail-empty">Walk inside <strong>Safe Town</strong> to set up a 5-item Player Stall!</p>';
        return;
      }

      const titleRow = document.createElement('div');
      titleRow.className = 'social-controls-row';
      titleRow.innerHTML =
        `<input id="stall-title-in" type="text" maxlength="26" placeholder="Stall Title (e.g. Rare Blades Shop)" value="${escapeHtml(draftStallTitle || `${getMyProfile()?.username || 'Player'}'s Stall`)}" />` +
        `<button type="button" id="stall-open-btn" class="hud-btn unready" style="flex:0 0 auto;">Open Stall (${draftStallItems.size}/5)</button>`;
      marketContentEl.appendChild(titleRow);

      titleRow.querySelector('#stall-title-in').oninput = (e) => { draftStallTitle = e.target.value; };
      titleRow.querySelector('#stall-open-btn').onclick = () => {
        const items = [...draftStallItems.entries()].map(([uid, price]) => ({ uid, price }));
        if (items.length === 0) { showMsg('Select at least 1 item below.', true); return; }
        sendWs({ type: 'stall_open', title: draftStallTitle || `${getMyProfile()?.username}'s Stall`, items });
        draftStallItems.clear();
        closeMarketplace();
      };

      const inv = getInventory ? getInventory() : [];
      const tradables = inv.filter((e) => isItemTradable(e));
      const listWrap = document.createElement('div');
      listWrap.className = 'market-list';
      if (!tradables.length) {
        listWrap.innerHTML = '<p class="inv-detail-empty">No tradable items in your bag to display.</p>';
      } else {
        for (const entry of tradables) {
          const def = ITEM_DEFS[entry.itemId];
          const rar = RARITY_META[def?.rarity || 'common'] || RARITY_META.common;
          const selected = draftStallItems.has(entry.uid);
          const row = document.createElement('div');
          row.className = 'market-row';
          row.style.borderLeft = `3px solid ${selected ? '#4ade80' : rar.color}`;
          row.innerHTML =
            `<div class="market-row-left">${getItemSvg(entry.itemId, 26)}` +
            `<div><strong style="color:${rar.color};">${escapeHtml(def?.name || entry.itemId)}</strong><div class="social-meta">${escapeHtml(rar.label)}</div></div></div>`;
          const right = document.createElement('div');
          right.className = 'market-row-right';
          const priceIn = document.createElement('input');
          priceIn.type = 'number'; priceIn.min = '1'; priceIn.className = 'market-price-input';
          priceIn.value = String(draftStallItems.get(entry.uid) || Math.max(10, def?.price || 50));
          priceIn.oninput = () => {
            if (draftStallItems.has(entry.uid)) draftStallItems.set(entry.uid, Math.max(1, Math.floor(Number(priceIn.value) || 1)));
          };
          const toggleBtn = document.createElement('button');
          toggleBtn.type = 'button';
          toggleBtn.className = selected ? 'inv-action-btn drop' : 'inv-action-btn use';
          toggleBtn.textContent = selected ? 'Remove' : 'Add';
          toggleBtn.onclick = () => {
            if (draftStallItems.has(entry.uid)) draftStallItems.delete(entry.uid);
            else if (draftStallItems.size < 5) draftStallItems.set(entry.uid, Math.max(1, Math.floor(Number(priceIn.value) || 10)));
            else showMsg('Maximum 5 items per stall.', true);
            renderMarketplace();
          };
          right.append(priceIn, toggleBtn);
          row.appendChild(right);
          listWrap.appendChild(row);
        }
      }
      marketContentEl.appendChild(listWrap);
    }
  }

  document.querySelectorAll('#market-tabs .social-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      marketTab = btn.dataset.mtab || 'browse';
      if (marketTab === 'browse') requestMarketList();
      renderMarketplace();
    });
  });

  marketClaimBtn.addEventListener('click', () => {
    sendWs({ type: 'marketplace_action', action: 'claim_earnings' });
    pendingEarnings = 0;
    renderMarketplace();
  });

  // --- Player Stall Viewer Rendering ---
  function renderStallViewer() {
    if (!stallViewerOpen) return;
    const stall = activeStalls.find((s) => s.sellerId === viewedStallSellerId);
    if (!stall) { closeStallViewer(); return; }
    const coins = ceilCoins(getPlayerCoins ? getPlayerCoins() : 0);
    const isMine = stall.sellerId === getClientId();

    stallViewerTitleEl.textContent = `🏪 ${stall.title}`;
    stallViewerSubEl.textContent = `Owner: ${stall.sellerName} · Your Coins: ${coins}c`;
    stallViewerListEl.innerHTML = '';

    for (const it of stall.items) {
      const def = ITEM_DEFS[it.itemId];
      const rar = RARITY_META[it.rarity || def?.rarity || 'common'] || RARITY_META.common;
      const row = document.createElement('div');
      row.className = 'market-row';
      row.style.borderLeft = `3px solid ${rar.color}`;
      row.innerHTML =
        `<div class="market-row-left">${getItemSvg(it.itemId, 28)}` +
        `<div><strong style="color:${rar.color};">${escapeHtml(def?.name || it.itemId)}${(it.qty || 1) > 1 ? ` x${it.qty}` : ''}</strong>` +
        `<div class="social-meta">${escapeHtml(rar.label)}${it.source ? ` · ${escapeHtml(it.source)}` : ''}</div></div></div>`;
      const right = document.createElement('div');
      right.className = 'market-row-right';
      right.innerHTML = `<span class="market-price">${it.price}c</span>`;
      if (!isMine) {
        const buyBtn = document.createElement('button');
        buyBtn.className = 'inv-action-btn use';
        buyBtn.disabled = coins < it.price;
        buyBtn.textContent = coins < it.price ? 'Need Coins' : 'Buy';
        buyBtn.onclick = () => sendWs({ type: 'stall_buy', sellerId: stall.sellerId, uid: it.uid });
        right.appendChild(buyBtn);
      }
      row.appendChild(right);
      stallViewerListEl.appendChild(row);
    }
  }

  function openMarketplace(tab = 'browse') {
    marketTab = tab;
    marketOpen = true;
    marketMenuEl.classList.remove('hidden');
    showMsg('');
    requestMarketList();
    renderMarketplace();
    onModalChange?.();
  }

  function closeMarketplace() {
    marketOpen = false;
    marketMenuEl.classList.add('hidden');
    onModalChange?.();
  }

  function openStallViewer(stall) {
    if (!stall) return;
    viewedStallSellerId = stall.sellerId;
    stallViewerOpen = true;
    stallViewerMenuEl.classList.remove('hidden');
    showMsg('');
    renderStallViewer();
    onModalChange?.();
  }

  function closeStallViewer() {
    stallViewerOpen = false;
    viewedStallSellerId = '';
    stallViewerMenuEl.classList.add('hidden');
    onModalChange?.();
  }

  closeMarketBtn.addEventListener('click', closeMarketplace);
  closeStallViewerBtn.addEventListener('click', closeStallViewer);

  function handleServerMessage(msg) {
    if (!msg?.type) return false;

    if (msg.type === 'social_init' && Number.isFinite(Number(msg.pendingEarnings))) {
      pendingEarnings = ceilCoins(msg.pendingEarnings);
      if (marketOpen) renderMarketplace();
      return false; // let socialUI handle the rest of social_init
    }
    if (msg.type === 'trade_request') {
      const t = pushToast?.(
        `<strong>Trade Request</strong> from <strong>${escapeHtml(msg.fromName)}</strong>` +
        `<div class="toast-btn-row"><button class="inv-action-btn use t-acc">Accept</button><button class="inv-action-btn drop t-dec">Decline</button></div>`,
        '#4ade80',
        16000
      );
      if (t) {
        t.el.querySelector('.t-acc').onclick = () => { sendWs({ type: 'trade_respond', reqId: msg.reqId, accept: true }); t.remove(); };
        t.el.querySelector('.t-dec').onclick = () => { sendWs({ type: 'trade_respond', reqId: msg.reqId, accept: false }); t.remove(); };
      }
      return true;
    }
    if (msg.type === 'trade_state') {
      tradeState = msg;
      if (!tradeOpen) {
        tradeOpen = true;
        tradeMenuEl.classList.remove('hidden');
        tradeCoinInputEl.value = '';
        onModalChange?.();
      }
      renderDirectTrade();
      return true;
    }
    if (msg.type === 'trade_closed') {
      tradeOpen = false;
      tradeState = null;
      tradeMenuEl.classList.add('hidden');
      onModalChange?.();
      if (msg.reason) pushToast?.(escapeHtml(msg.reason), msg.completed ? '#4ade80' : '#fbbf24', 5000);
      return true;
    }
    if (msg.type === 'trade_error') {
      showMsg(msg.message || 'Trade action failed.', true);
      if (!tradeOpen && !marketOpen && !stallViewerOpen) pushToast?.(escapeHtml(msg.message || 'Trade failed.'), '#f87171', 4500);
      return true;
    }
    if (msg.type === 'trade_notice') {
      showMsg(msg.message || '', false);
      if (!tradeOpen && !marketOpen && !stallViewerOpen) pushToast?.(escapeHtml(msg.message || ''), '#4ade80', 4500);
      return true;
    }
    if (msg.type === 'marketplace_sync') {
      if (Array.isArray(msg.listings)) marketListings = msg.listings;
      if (Number.isFinite(Number(msg.pendingEarnings))) pendingEarnings = ceilCoins(msg.pendingEarnings);
      if (marketOpen) renderMarketplace();
      return true;
    }
    if (msg.type === 'market_sold') {
      pendingEarnings = ceilCoins(msg.pendingEarnings || pendingEarnings + (msg.net || 0));
      pushToast?.(
        `💰 Sold <strong>${escapeHtml(msg.itemName)}</strong> for ${msg.price}c (+${msg.net}c after 5% fee)! Open Market to collect.`,
        '#facc15',
        7500
      );
      if (marketOpen) renderMarketplace();
      return true;
    }
    if (msg.type === 'stalls_sync') {
      activeStalls = Array.isArray(msg.stalls) ? msg.stalls : [];
      if (marketOpen && marketTab === 'stall') renderMarketplace();
      if (stallViewerOpen) renderStallViewer();
      return true;
    }
    return false;
  }

  return {
    openMarketplace,
    closeMarketplace,
    openStallViewer,
    closeStallViewer,
    sendTradeRequest: (targetId) => sendWs({ type: 'trade_request', targetId }),
    handleServerMessage,
    updateStalls: (stalls) => {
      activeStalls = Array.isArray(stalls) ? stalls : [];
      if (stallViewerOpen) renderStallViewer();
    },
    syncInventory: () => {
      if (tradeOpen) renderDirectTrade();
      if (marketOpen) renderMarketplace();
      if (stallViewerOpen) renderStallViewer();
    },
    getStalls: () => activeStalls,
    isModalOpen: () => tradeOpen || marketOpen || stallViewerOpen,
    closeAll: () => {
      if (tradeOpen) sendWs({ type: 'trade_cancel' });
      closeMarketplace();
      closeStallViewer();
    },
  };
}
