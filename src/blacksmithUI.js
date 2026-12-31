const MIN_BLACKSMITH_LEVEL = 5;

const SPECIAL_EFFECTS = [
  { id: 'ember_edge', label: 'Ember Edge (+Burn)', cost: 90 },
  { id: 'frost_bite', label: 'Frost Bite (+Slow)', cost: 110 },
  { id: 'vital_ward', label: 'Vital Ward (+Regen)', cost: 120 },
];

function isGearItem(item) {
  if (!item || typeof item !== 'object') return false;
  if (item.type === 'weapon' || item.type === 'armor' || item.slot === 'weapon' || item.slot === 'armor') {
    return true;
  }
  return /sword|bow|staff|mace|dagger|blade|hammer|plate|tunic|robe|cloak|armor|aegis|crown/i.test(
    String(item.itemId || '')
  );
}

export function createBlacksmithController({
  getState,
  sendWs,
  onOpenChange,
  onPopup,
  onStateChanged,
}) {
  let isOpen = false;
  let rootEl = null;
  let selectedUid = null;
  let selectedEffect = 'ember_edge';
  let statusText = 'ANVIL READY';

  function readState() {
    const raw = typeof getState === 'function' ? getState() : {};
    const player = raw?.player || {};
    const inventory = Array.isArray(raw?.inventory)
      ? raw.inventory
      : Array.isArray(player?.inventory)
        ? player.inventory
        : [];
    const coins = Number.isFinite(Number(raw?.coins))
      ? Number(raw.coins)
      : Number(player?.coins || 0);
    return { raw, player, inventory, coins };
  }

  function spendCoins(stateObj, amount) {
    const cost = Math.max(0, Math.floor(Number(amount) || 0));
    if (cost <= 0) return true;
    if (stateObj.coins < cost) {
      statusText = `NEED ${cost} COINS`;
      return false;
    }
    const nextCoins = Math.max(0, stateObj.coins - cost);
    if (typeof stateObj.raw?.setCoins === 'function') {
      stateObj.raw.setCoins(nextCoins);
    } else if (stateObj.raw && 'coins' in stateObj.raw) {
      stateObj.raw.coins = nextCoins;
    }
    if (stateObj.player) stateObj.player.coins = nextCoins;
    return true;
  }

  function ensureDom() {
    if (rootEl && document.body.contains(rootEl)) return rootEl;
    const existing = document.getElementById('blacksmith-fpv-modal');
    if (existing) existing.remove();

    const el = document.createElement('div');
    el.id = 'blacksmith-fpv-modal';
    el.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:200',
      'display:none',
      'align-items:center',
      'justify-content:center',
      'background:radial-gradient(circle at 50% 35%, rgba(251,146,60,0.20), rgba(9,13,22,0.90) 72%)',
      'font-family:monospace',
      'color:#f8fafc',
    ].join(';');

    el.innerHTML = `
      <div id="bs-panel" style="width:min(780px,94vw);border:2px solid #f97316;background:#141821;box-shadow:0 24px 70px rgba(0,0,0,0.82);overflow:hidden;">
        <div style="position:relative;height:164px;background:linear-gradient(180deg,#2a160c 0%,#161922 65%,#0d1016 100%);border-bottom:2px solid #7c2d12;padding:14px 18px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
            <div>
              <div style="font-size:15px;font-weight:700;color:#fdba74;">⚒ BLACKSMITH FORGE · 1ST PERSON VIEW</div>
              <div id="bs-fpv-sub" style="font-size:11px;color:#cbd5e1;margin-top:3px;"></div>
            </div>
            <button type="button" id="bs-close-btn" style="background:#1e293b;color:#f8fafc;border:1px solid #64748b;padding:6px 12px;cursor:pointer;font-family:monospace;">ESC / Close</button>
          </div>
          <div style="position:absolute;left:50%;bottom:0;transform:translateX(-50%);width:230px;height:66px;background:#334155;border-top:6px solid #94a3b8;clip-path:polygon(12% 0,88% 0,100% 42%,76% 52%,82% 100%,18% 100%,24% 52%,0% 42%);display:flex;align-items:center;justify-content:center;">
            <span id="bs-anvil-spark" style="font-size:12px;font-weight:700;color:#fef08a;text-shadow:0 0 10px #f97316;">ANVIL READY</span>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:230px 1fr;gap:14px;padding:16px;">
          <div id="bs-gear-list" style="display:flex;flex-direction:column;gap:6px;max-height:290px;overflow:auto;"></div>
          <div id="bs-inspector" style="background:#0f131b;border:1px solid #334155;padding:14px;display:flex;flex-direction:column;gap:10px;"></div>
        </div>
      </div>
    `;

    el.addEventListener('click', (e) => {
      if (e.target === el) close();
    });
    el.querySelector('#bs-close-btn').addEventListener('click', () => close());

    document.body.appendChild(el);
    rootEl = el;
    return el;
  }

  function render() {
    const el = ensureDom();
    const stateObj = readState();
    const level = Number(stateObj.player?.level || 1);
    const gear = stateObj.inventory.filter(isGearItem);

    if (!selectedUid && gear[0]) selectedUid = gear[0].uid || gear[0].itemId;
    const current =
      gear.find((g) => (g.uid && g.uid === selectedUid) || g.itemId === selectedUid) ||
      gear[0] ||
      null;

    el.querySelector('#bs-fpv-sub').textContent =
      `Level ${level} · Coins: ${stateObj.coins} · Required: Lv.${MIN_BLACKSMITH_LEVEL}`;
    el.querySelector('#bs-anvil-spark').textContent = statusText;

    const listEl = el.querySelector('#bs-gear-list');
    listEl.innerHTML = '';

    if (gear.length === 0) {
      listEl.innerHTML = '<div style="font-size:11px;color:#94a3b8;">No weapons or armor in bag.</div>';
    } else {
      for (const item of gear) {
        const key = item.uid || item.itemId;
        const active = current && (current.uid || current.itemId) === key;
        const tier = Number(item.upgradeLevel || 0);
        const dur = Number(item.durability ?? 100);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.style.cssText = [
          'text-align:left',
          'padding:8px 10px',
          'cursor:pointer',
          'font-family:monospace',
          `border:1px solid ${active ? '#f97316' : '#334155'}`,
          `background:${active ? '#291d16' : '#161b26'}`,
          'color:#f8fafc',
        ].join(';');
        btn.innerHTML = `<div style="font-weight:700;">${item.itemId} ${tier > 0 ? `+${tier}` : ''}</div><div style="font-size:10px;color:#94a3b8;">Dur ${dur}%${item.effect ? ` · ${item.effect}` : ''}</div>`;
        btn.addEventListener('click', () => {
          selectedUid = key;
          render();
        });
        listEl.appendChild(btn);
      }
    }

    const insp = el.querySelector('#bs-inspector');
    if (level < MIN_BLACKSMITH_LEVEL) {
      insp.innerHTML = `<div style="color:#fca5a5;font-size:13px;">Blacksmith Forge locked until Level ${MIN_BLACKSMITH_LEVEL}.</div><div style="color:#94a3b8;font-size:11px;">Reach Lv.${MIN_BLACKSMITH_LEVEL} to upgrade, repair, boost stats, and imbue effects.</div>`;
      return;
    }
    if (!current) {
      insp.innerHTML = '<div style="color:#94a3b8;font-size:12px;">Select a weapon or armor piece to inspect.</div>';
      return;
    }

    const tier = Number(current.upgradeLevel || 0);
    const dur = Number(current.durability ?? 100);
    const statBonus = Number(current.statBonus || 0);
    const upgradeCost = 45 + tier * 35;
    const repairCost = dur >= 100 ? 0 : Math.max(10, Math.round(((100 - dur) / 100) * 30));
    const statCost = 60 + statBonus * 40;
    const fxObj = SPECIAL_EFFECTS.find((f) => f.id === selectedEffect) || SPECIAL_EFFECTS[0];

    insp.innerHTML = `
      <div style="font-size:13px;font-weight:700;color:#fed7aa;">${current.itemId} (+${tier} Tier · +${statBonus} Stats)</div>
      <div style="font-size:11px;color:#cbd5e1;">Durability: ${dur}/100 · Special Effect: ${current.effect || 'none'}</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px;">
        <button type="button" id="bs-act-upgrade" style="padding:7px 11px;background:#c2410c;color:#fff;border:none;cursor:pointer;font-family:monospace;">Upgrade +1 (${upgradeCost}c)</button>
        <button type="button" id="bs-act-repair" style="padding:7px 11px;background:#1d4ed8;color:#fff;border:none;cursor:pointer;font-family:monospace;">Repair 100% (${repairCost}c)</button>
        <button type="button" id="bs-act-stat" style="padding:7px 11px;background:#047857;color:#fff;border:none;cursor:pointer;font-family:monospace;">Improve Stats (${statCost}c)</button>
      </div>
      <div style="display:flex;gap:8px;align-items:center;margin-top:6px;flex-wrap:wrap;">
        <select id="bs-fx-select" style="background:#1e293b;color:#f8fafc;border:1px solid #475569;padding:6px;font-family:monospace;">
          ${SPECIAL_EFFECTS.map((f) => `<option value="${f.id}" ${f.id === selectedEffect ? 'selected' : ''}>${f.label} (${f.cost}c)</option>`).join('')}
        </select>
        <button type="button" id="bs-act-effect" style="padding:7px 11px;background:#7e22ce;color:#fff;border:none;cursor:pointer;font-family:monospace;">Imbue Effect</button>
      </div>
    `;

    insp.querySelector('#bs-fx-select').addEventListener('change', (e) => {
      selectedEffect = e.target.value;
    });

    const emit = (payload) => {
      try {
        if (typeof sendWs === 'function') sendWs(payload);
      } catch {}
      onStateChanged?.(payload);
      render();
    };

    insp.querySelector('#bs-act-upgrade').addEventListener('click', () => {
      const fresh = readState();
      if (!spendCoins(fresh, upgradeCost)) return render();
      current.upgradeLevel = tier + 1;
      current.statBonus = statBonus + 2;
      statusText = `UPGRADED ${current.itemId} +${current.upgradeLevel}`;
      emit({ type: 'blacksmith_action', action: 'upgrade', uid: current.uid, itemId: current.itemId, cost: upgradeCost });
    });

    insp.querySelector('#bs-act-repair').addEventListener('click', () => {
      const fresh = readState();
      if (dur >= 100) {
        statusText = 'ALREADY 100% DURABILITY';
        return render();
      }
      if (!spendCoins(fresh, repairCost)) return render();
      current.durability = 100;
      statusText = `REPAIRED ${current.itemId} TO 100%`;
      emit({ type: 'blacksmith_action', action: 'repair', uid: current.uid, itemId: current.itemId, cost: repairCost });
    });

    insp.querySelector('#bs-act-stat').addEventListener('click', () => {
      const fresh = readState();
      if (!spendCoins(fresh, statCost)) return render();
      current.statBonus = statBonus + 3;
      statusText = `TEMPERED STATS (+${current.statBonus})`;
      emit({ type: 'blacksmith_action', action: 'boost_stats', uid: current.uid, itemId: current.itemId, cost: statCost });
    });

    insp.querySelector('#bs-act-effect').addEventListener('click', () => {
      const fresh = readState();
      if (!spendCoins(fresh, fxObj.cost)) return render();
      current.effect = fxObj.id;
      statusText = `IMBUED ${fxObj.label}`;
      emit({ type: 'blacksmith_action', action: 'imbue_effect', uid: current.uid, itemId: current.itemId, effect: fxObj.id, cost: fxObj.cost });
    });
  }

  function open() {
    const stateObj = readState();
    const level = Number(stateObj.player?.level || 1);
    if (level < MIN_BLACKSMITH_LEVEL) {
      onPopup?.(
        (stateObj.player?.x || 0) + 16,
        (stateObj.player?.y || 0) - 12,
        `Blacksmith requires Level ${MIN_BLACKSMITH_LEVEL}`,
        '#fca5a5'
      );
      return false;
    }
    statusText = 'ANVIL READY';
    const el = ensureDom();
    isOpen = true;
    el.style.display = 'flex';
    render();
    onOpenChange?.(true);
    return true;
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    if (rootEl) rootEl.style.display = 'none';
    onOpenChange?.(false);
  }

  return {
    isOpen: () => isOpen,
    open,
    close,
    render,
    minLevel: MIN_BLACKSMITH_LEVEL,
  };
}
