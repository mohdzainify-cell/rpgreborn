const MIN_BLACKSMITH_LEVEL = 5;

const SPECIAL_EFFECTS = [
  { id: 'none', label: 'None', cost: 0 },
  { id: 'ember_edge', label: 'Ember Edge (+Burn)', cost: 90 },
  { id: 'frost_bite', label: 'Frost Bite (+Slow)', cost: 110 },
  { id: 'vital_ward', label: 'Vital Ward (+Regen)', cost: 120 },
];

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

  function getGearList() {
    const st = getState();
    const inv = Array.isArray(st.inventory) ? st.inventory : [];
    return inv.filter((it) => it && (it.type === 'weapon' || it.type === 'armor' || it.slot === 'weapon' || it.slot === 'armor' || /sword|bow|staff|mace|dagger|blade|hammer|plate|tunic|robe|cloak|armor|aegis|crown/i.test(it.itemId || '')));
  }

  function ensureDom() {
    if (rootEl) return rootEl;
    const el = document.createElement('div');
    el.id = 'blacksmith-fpv-modal';
    el.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:85',
      'display:none',
      'align-items:center',
      'justify-content:center',
      'background:radial-gradient(circle at 50% 35%, rgba(251,146,60,0.16), rgba(9,13,22,0.88) 70%)',
      'font-family:monospace',
      'color:#f8fafc',
    ].join(';');

    el.innerHTML = `
      <div style="width:min(760px,94vw);border:2px solid #f97316;background:#141821;box-shadow:0 24px 70px rgba(0,0,0,0.75);overflow:hidden;">
        <div style="position:relative;height:170px;background:linear-gradient(180deg,#2a160c 0%,#161922 65%,#0d1016 100%);border-bottom:2px solid #7c2d12;padding:14px 18px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div>
              <div style="font-size:15px;font-weight:700;color:#fdba74;">⚒ BLACKSMITH FORGE · 1ST PERSON VIEW</div>
              <div id="bs-fpv-sub" style="font-size:11px;color:#cbd5e1;margin-top:2px;"></div>
            </div>
            <button id="bs-close-btn" style="background:#1e293b;color:#f8fafc;border:1px solid #64748b;padding:5px 10px;cursor:pointer;font-family:monospace;">ESC / Close</button>
          </div>
          <div style="position:absolute;left:50%;bottom:0;transform:translateX(-50%);width:220px;height:68px;background:#334155;border-top:6px solid #94a3b8;clip-path:polygon(12% 0,88% 0,100% 42%,76% 52%,82% 100%,18% 100%,24% 52%,0% 42%);display:flex;align-items:center;justify-content:center;">
            <span id="bs-anvil-spark" style="font-size:12px;font-weight:700;color:#fef08a;text-shadow:0 0 10px #f97316;">ANVIL READY</span>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:220px 1fr;gap:14px;padding:16px;">
          <div id="bs-gear-list" style="display:flex;flex-direction:column;gap:6px;max-height:280px;overflow:auto;"></div>
          <div id="bs-inspector" style="background:#0f131b;border:1px solid #334155;padding:14px;display:flex;flex-direction:column;gap:10px;"></div>
        </div>
      </div>
    `;

    document.body.appendChild(el);
    el.querySelector('#bs-close-btn').addEventListener('click', () => close());
    rootEl = el;
    return el;
  }

  function render() {
    if (!rootEl) return;
    const st = getState();
    const level = Number(st.player?.level || 1);
    const coins = Number(st.coins || 0);
    const gear = getGearList();

    if (!selectedUid && gear[0]) selectedUid = gear[0].uid;
    const current = gear.find((g) => g.uid === selectedUid) || gear[0] || null;

    rootEl.querySelector('#bs-fpv-sub').textContent =
      `Level ${level} · Coins: ${coins} · Required: Lv.${MIN_BLACKSMITH_LEVEL}`;

    const listEl = rootEl.querySelector('#bs-gear-list');
    listEl.innerHTML = '';
    if (gear.length === 0) {
      listEl.innerHTML = '<div style="font-size:11px;color:#94a3b8;">No weapons or armor in bag.</div>';
    } else {
      for (const item of gear) {
        const active = current && item.uid === current.uid;
        const btn = document.createElement('button');
        const tier = Number(item.upgradeLevel || 0);
        const dur = Number(item.durability ?? 100);
        btn.style.cssText = [
          'text-align:left',
          'padding:8px 10px',
          'cursor:pointer',
          'font-family:monospace',
          `border:1px solid ${active ? '#f97316' : '#334155'}`,
          `background:${active ? '#291d16' : '#161b26'}`,
          'color:#f8fafc',
        ].join(';');
        btn.innerHTML = `<div style="font-weight:700;">${item.itemId} ${tier > 0 ? `+${tier}` : ''}</div><div style="font-size:10px;color:#94a3b8;">Durability ${dur}%${item.effect && item.effect !== 'none' ? ` · ${item.effect}` : ''}</div>`;
        btn.addEventListener('click', () => {
          selectedUid = item.uid;
          render();
        });
        listEl.appendChild(btn);
      }
    }

    const insp = rootEl.querySelector('#bs-inspector');
    if (level < MIN_BLACKSMITH_LEVEL) {
      insp.innerHTML = `<div style="color:#fca5a5;font-size:13px;">Blacksmith Forge locked until Level ${MIN_BLACKSMITH_LEVEL}.</div><div style="color:#94a3b8;font-size:11px;">Reach Lv.${MIN_BLACKSMITH_LEVEL} to upgrade stats, repair durability, and temper special effects.</div>`;
      return;
    }
    if (!current) {
      insp.innerHTML = '<div style="color:#94a3b8;font-size:12px;">Select a weapon or armor piece to inspect.</div>';
      return;
    }

    const tier = Number(current.upgradeLevel || 0);
    const dur = Number(current.durability ?? 100);
    const upgradeCost = 45 + tier * 35;
    const repairCost = Math.max(10, Math.round(((100 - dur) / 100) * 30));
    const statCost = 60 + Number(current.statBonus || 0) * 40;
    const fxObj = SPECIAL_EFFECTS.find((f) => f.id === selectedEffect) || SPECIAL_EFFECTS[1];

    insp.innerHTML = `
      <div style="font-size:13px;font-weight:700;color:#fed7aa;">${current.itemId} (+${tier} Tier · +${Number(current.statBonus || 0)} Stats)</div>
      <div style="font-size:11px;color:#cbd5e1;">Durability: ${dur}/100 · Special Effect: ${current.effect || 'none'}</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px;">
        <button id="bs-act-upgrade" style="padding:7px 11px;background:#c2410c;color:#fff;border:none;cursor:pointer;font-family:monospace;">Upgrade +1 (${upgradeCost}c)</button>
        <button id="bs-act-repair" style="padding:7px 11px;background:#1d4ed8;color:#fff;border:none;cursor:pointer;font-family:monospace;">Repair 100% (${repairCost}c)</button>
        <button id="bs-act-stat" style="padding:7px 11px;background:#047857;color:#fff;border:none;cursor:pointer;font-family:monospace;">Improve Stats (${statCost}c)</button>
      </div>
      <div style="display:flex;gap:8px;align-items:center;margin-top:6px;">
        <select id="bs-fx-select" style="background:#1e293b;color:#f8fafc;border:1px solid #475569;padding:6px;font-family:monospace;">
          ${SPECIAL_EFFECTS.filter((f) => f.id !== 'none').map((f) => `<option value="${f.id}" ${f.id === selectedEffect ? 'selected' : ''}>${f.label} (${f.cost}c)</option>`).join('')}
        </select>
        <button id="bs-act-effect" style="padding:7px 11px;background:#7e22ce;color:#fff;border:none;cursor:pointer;font-family:monospace;">Imbue Effect</button>
      </div>
    `;

    const pulse = (msg) => {
      const spark = rootEl.querySelector('#bs-anvil-spark');
      if (spark) spark.textContent = msg;
    };

    insp.querySelector('#bs-fx-select').addEventListener('change', (e) => {
      selectedEffect = e.target.value;
    });

    insp.querySelector('#bs-act-upgrade').addEventListener('click', () => {
      current.upgradeLevel = tier + 1;
      current.statBonus = Number(current.statBonus || 0) + 2;
      sendWs({ type: 'blacksmith_action', action: 'upgrade', uid: current.uid, cost: upgradeCost });
      pulse(`CLANG! ${current.itemId} +${current.upgradeLevel}`);
      onStateChanged?.();
      render();
    });

    insp.querySelector('#bs-act-repair').addEventListener('click', () => {
      current.durability = 100;
      sendWs({ type: 'blacksmith_action', action: 'repair', uid: current.uid, cost: repairCost });
      pulse('REPAIRED 100%');
      onStateChanged?.();
      render();
    });

    insp.querySelector('#bs-act-stat').addEventListener('click', () => {
      current.statBonus = Number(current.statBonus || 0) + 3;
      sendWs({ type: 'blacksmith_action', action: 'boost_stats', uid: current.uid, cost: statCost });
      pulse('STATS TEMPERED');
      onStateChanged?.();
      render();
    });

    insp.querySelector('#bs-act-effect').addEventListener('click', () => {
      current.effect = fxObj.id;
      sendWs({ type: 'blacksmith_action', action: 'imbue_effect', uid: current.uid, effect: fxObj.id, cost: fxObj.cost });
      pulse(`IMBUED: ${fxObj.label}`);
      onStateChanged?.();
      render();
    });
  }

  function open() {
    const st = getState();
    const level = Number(st.player?.level || 1);
    if (level < MIN_BLACKSMITH_LEVEL) {
      onPopup?.(
        st.player.x + 16,
        st.player.y - 12,
        `Blacksmith requires Level ${MIN_BLACKSMITH_LEVEL}`,
        '#fca5a5'
      );
      return false;
    }
    const el = ensureDom();
    isOpen = true;
    el.style.display = 'flex';
    render();
    onOpenChange?.(true);
    return true;
  }

  function close() {
    if (!isOpen || !rootEl) return;
    isOpen = false;
    rootEl.style.display = 'none';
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
