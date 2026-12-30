import { CLASSES, ITEM_DEFS, isAssassinWeapon, isPaladinWeapon } from './gameData.js';
import { drawPlayerPixel } from './renderEntities.js';
import { px } from './renderWorldObjects.js';

const PRESET_BETS = [10, 25, 50, 100, 250];

const previewOff = document.createElement('canvas');
previewOff.width = 64;
previewOff.height = 64;
const pctx = previewOff.getContext('2d');
pctx.imageSmoothingEnabled = false;

function drawPaladinPreviewWeapon(c, weaponId, facing) {
  const dir = facing === 'left' ? -1 : 1;
  const cx = 32;
  const cy = 36;
  c.save();
  c.translate(cx, cy);
  if (dir < 0) c.scale(-1, 1);
  if (weaponId === 'initiate_mace') {
    px(c, 5, -2, 13, 3, '#78350f');
    px(c, 16, -5, 8, 8, '#ca8a04');
    px(c, 18, -3, 4, 4, '#fef08a');
  } else if (weaponId === 'radiant_hammer') {
    px(c, 4, -2, 15, 3, '#78350f');
    px(c, 16, -7, 7, 13, '#d97706');
    px(c, 18, -5, 3, 9, '#fef08a');
  } else {
    const isSeraph = weaponId === 'seraphim_greatsword';
    px(c, 4, -2, 6, 4, '#f8fafc');
    px(c, 9, isSeraph ? -6 : -5, 3, isSeraph ? 12 : 10, '#facc15');
    px(c, 12, isSeraph ? -3 : -2, isSeraph ? 17 : 15, isSeraph ? 6 : 4, '#eab308');
    px(c, 12, -1, isSeraph ? 16 : 14, 2, '#fef9c3');
  }
  c.restore();
}

function drawAssassinPreviewWeapon(c, weaponId, facing) {
  const dir = facing === 'left' ? -1 : 1;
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

  c.save();
  c.translate(32, 36);
  if (dir < 0) c.scale(-1, 1);

  // Main-hand dagger
  px(c, 5, -5, 4, 3, '#1e293b');
  px(c, 8, -7, 2, 7, guardCol);
  px(c, 10, -5, 11, 3, bladeMain);
  px(c, 10, -4, 10, 1, bladeEdge);
  px(c, 21, -4, 2, 1, bladeEdge);

  // Off-hand dagger
  px(c, 3, 2, 4, 3, '#1e293b');
  px(c, 6, 0, 2, 7, guardCol);
  px(c, 8, 2, 10, 3, bladeMain);
  px(c, 8, 3, 9, 1, bladeEdge);
  px(c, 18, 3, 2, 1, bladeEdge);
  c.restore();
}

function renderFighterPreview(canvasEl, summary, facing, timeSec) {
  if (!canvasEl || !summary) return;
  const ctx = canvasEl.getContext('2d');
  if (!ctx) return;

  const cls = CLASSES[summary.classId] || CLASSES.basic_swordsman;
  const wId = summary.weaponId || null;
  const aId = summary.armorId || null;
  const isPalWep = wId && isPaladinWeapon(ITEM_DEFS[wId]);
  const isAssWep = wId && isAssassinWeapon(ITEM_DEFS[wId]);

  pctx.imageSmoothingEnabled = false;
  pctx.clearRect(0, 0, 64, 64);

  const ent = {
    x: 16,
    y: 14,
    w: 32,
    h: 40,
    facing,
    aimAngle: facing === 'left' ? Math.PI : 0,
    useAimAngle: false,
    walkPhase: Math.sin(timeSec * 2.5) * 0.4,
    swingTimer: 0,
    chargeSec: 0,
    cooldownTimer: 0,
  };

  drawPlayerPixel(
    pctx,
    ent,
    {
      classObj: cls,
      weaponId: isPalWep || isAssWep ? null : wId,
      armorId: aId,
      blocking: false,
      shielded: false,
      speedBoosted: false,
      poisoned: false,
      fallProgress: 0,
    },
    timeSec
  );
  if (isPalWep) drawPaladinPreviewWeapon(pctx, wId, facing);
  else if (isAssWep) drawAssassinPreviewWeapon(pctx, wId, facing);

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
  ctx.drawImage(previewOff, 0, 0, 64, 64, 0, 0, canvasEl.width, canvasEl.height);
}

export function createDuelModalController(opts) {
  const {
    modalEl,
    bannerEl,
    p1CardEl,
    p1CanvasEl,
    p1NameEl,
    p1TagEl,
    p1MetaEl,
    p1GearEl,
    p1CoinsEl,
    p1StatusEl,
    p2CardEl,
    p2CanvasEl,
    p2NameEl,
    p2TagEl,
    p2MetaEl,
    p2GearEl,
    p2CoinsEl,
    p2StatusEl,
    betToggleBtn,
    betControlsEl,
    betInputEl,
    betApplyBtn,
    betPresetWrapEl,
    betSummaryEl,
    readyBtnEl,
    leaveBtnEl,
    msgEl,
    onToggleBet,
    onSetBet,
    onToggleReady,
    onLeave,
    onClose,
  } = opts;

  let open = false;
  let duelState = null;
  let myClientId = '';
  let msgTimer = null;

  function setMsg(text, isError = false) {
    if (!msgEl) return;
    msgEl.textContent = text;
    msgEl.classList.toggle('error', Boolean(isError));
    if (msgTimer) clearTimeout(msgTimer);
    if (text) {
      msgTimer = setTimeout(() => {
        msgEl.textContent = '';
        msgEl.classList.remove('error');
      }, 2800);
    }
  }

  function formatGearLine(summary) {
    const wDef = summary?.weaponId ? ITEM_DEFS[summary.weaponId] : null;
    const aDef = summary?.armorId ? ITEM_DEFS[summary.armorId] : null;
    const wName = wDef ? wDef.shortName : 'Fists';
    const aName = aDef ? aDef.shortName : 'No Armor';
    const petTxt = (summary?.petCount || 0) > 0 ? ` · ${summary.petCount} Pet${summary.petCount > 1 ? 's' : ''}` : '';
    return `${wName} | ${aName}${petTxt}`;
  }

  function syncFighterCard(els, summary, isMe) {
    if (!summary) return;
    const cls = CLASSES[summary.classId] || CLASSES.basic_swordsman;
    els.card?.classList.toggle('is-me', isMe);
    els.card?.classList.toggle('is-ready', Boolean(summary.ready));
    if (els.name) els.name.textContent = summary.username || 'Player';
    if (els.tag) {
      els.tag.textContent = isMe ? 'YOU' : 'OPPONENT';
      els.tag.className = `duel-role-tag ${isMe ? 'me' : 'opp'}`;
    }
    if (els.meta) els.meta.textContent = `${cls.shortName} · LVL ${summary.level || 1} · ${summary.maxHp || 100} HP`;
    if (els.gear) els.gear.textContent = formatGearLine(summary);
    if (els.coins) els.coins.textContent = `Coins: ${summary.coins || 0}`;
    if (els.status) {
      els.status.textContent = summary.ready ? 'READY' : 'NOT READY';
      els.status.classList.toggle('ready', Boolean(summary.ready));
    }
  }

  function renderPresetChips() {
    if (!betPresetWrapEl || !duelState) return;
    betPresetWrapEl.innerHTML = '';
    const maxBet = Math.max(0, Math.floor(Number(duelState.maxBet) || 0));
    if (maxBet <= 0) {
      const note = document.createElement('span');
      note.className = 'duel-bet-note';
      note.textContent = 'Both fighters need at least 1 coin to place a wager.';
      betPresetWrapEl.appendChild(note);
      return;
    }

    const values = PRESET_BETS.filter((v) => v <= maxBet);
    if (!values.includes(maxBet)) values.push(maxBet);

    for (const v of values) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `duel-chip-btn${duelState.betAmount === v ? ' active' : ''}`;
      chip.textContent = v === maxBet && !PRESET_BETS.includes(v) ? `Max (${v}c)` : `${v}c`;
      chip.onclick = () => {
        if (betInputEl) betInputEl.value = String(v);
        onSetBet?.(v);
      };
      betPresetWrapEl.appendChild(chip);
    }
  }

  function updateBannerText(nowMs) {
    if (!bannerEl || !duelState) return;
    if (duelState.state === 'countdown') {
      const rem = Math.max(1, Math.ceil(((duelState.countdownEndAt || 0) - nowMs) / 1000));
      bannerEl.textContent = `BOTH READY · STARTING IN ${rem}...`;
      bannerEl.classList.add('countdown');
      bannerEl.style.borderColor = '';
      bannerEl.style.color = '';
      return;
    }

    bannerEl.classList.remove('countdown');
    const timeoutAt = Number(duelState.lobbyTimeoutAt) || 0;
    if (timeoutAt > 0) {
      const remSec = Math.max(0, Math.ceil((timeoutAt - nowMs) / 1000));
      bannerEl.textContent = `DUEL CHALLENGE · AGREE IN ${remSec}s`;
      if (remSec <= 15) {
        bannerEl.style.borderColor = '#f87171';
        bannerEl.style.color = '#fecaca';
      } else {
        bannerEl.style.borderColor = '';
        bannerEl.style.color = '';
      }
    } else {
      bannerEl.textContent = 'DUEL CHALLENGE';
      bannerEl.style.borderColor = '';
      bannerEl.style.color = '';
    }
  }

  function syncUI() {
    if (!open || !duelState) return;
    const isMeP1 = duelState.p1?.id === myClientId;
    const me = isMeP1 ? duelState.p1 : duelState.p2;
    const maxBet = Math.max(0, Math.floor(Number(duelState.maxBet) || 0));
    const betOn = Boolean(duelState.betEnabled);
    const betAmt = Math.max(0, Math.floor(Number(duelState.betAmount) || 0));

    syncFighterCard(
      { card: p1CardEl, name: p1NameEl, tag: p1TagEl, meta: p1MetaEl, gear: p1GearEl, coins: p1CoinsEl, status: p1StatusEl },
      duelState.p1,
      isMeP1
    );
    syncFighterCard(
      { card: p2CardEl, name: p2NameEl, tag: p2TagEl, meta: p2MetaEl, gear: p2GearEl, coins: p2CoinsEl, status: p2StatusEl },
      duelState.p2,
      !isMeP1
    );

    if (betToggleBtn) {
      betToggleBtn.classList.toggle('active', betOn);
      betToggleBtn.textContent = betOn
        ? `Betting Mode: ON · Max ${maxBet}c (Click to Turn OFF)`
        : 'Betting Mode: OFF (Click to Bet Coins)';
    }

    betControlsEl?.classList.toggle('hidden', !betOn);
    if (betInputEl) {
      betInputEl.max = String(maxBet);
      if (document.activeElement !== betInputEl) {
        betInputEl.value = String(betAmt);
      }
    }
    if (betOn) renderPresetChips();

    if (betSummaryEl) {
      if (betOn && betAmt > 0) {
        betSummaryEl.textContent = `Wager: ${betAmt} Coins each (Total Pot: ${betAmt * 2}c) · Winner takes the pot, loser keeps all gear & XP!`;
      } else {
        betSummaryEl.textContent = 'Friendly Duel (0 Coins) · Winner gets glory, loser keeps all items & XP! Agree within 60s or return to spawn.';
      }
    }

    if (readyBtnEl) {
      const amReady = Boolean(me?.ready);
      readyBtnEl.textContent = amReady ? 'Cancel Ready' : 'Ready to Fight';
      readyBtnEl.classList.toggle('unready', amReady);
      readyBtnEl.classList.toggle('primary', !amReady);
    }

    updateBannerText(Date.now());
  }

  function updateState(nextState, clientId) {
    duelState = nextState;
    myClientId = clientId || myClientId;
    if (!open) {
      open = true;
      modalEl?.classList.remove('hidden');
      setMsg('');
    }
    syncUI();
  }

  function close(silent = false) {
    if (!open) return;
    open = false;
    duelState = null;
    modalEl?.classList.add('hidden');
    setMsg('');
    if (!silent) onClose?.();
  }

  function renderAndTick(nowMs) {
    if (!open || !duelState) return;
    const timeSec = nowMs / 1000;
    updateBannerText(Date.now());
    renderFighterPreview(p1CanvasEl, duelState.p1, 'right', timeSec);
    renderFighterPreview(p2CanvasEl, duelState.p2, 'left', timeSec);
  }

  betToggleBtn?.addEventListener('click', () => {
    if (!open || !duelState) return;
    onToggleBet?.(!duelState.betEnabled);
  });

  function submitBetInput() {
    if (!open || !duelState || !betInputEl) return;
    const maxBet = Math.max(0, Math.floor(Number(duelState.maxBet) || 0));
    const parsed = Math.max(0, Math.floor(Number(betInputEl.value) || 0));
    if (parsed > maxBet) {
      setMsg(`Max allowed wager is ${maxBet} Coins (lowest balance).`, true);
      betInputEl.value = String(maxBet);
      onSetBet?.(maxBet);
      return;
    }
    setMsg('');
    onSetBet?.(parsed);
  }

  betApplyBtn?.addEventListener('click', submitBetInput);
  betInputEl?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submitBetInput();
    }
  });

  readyBtnEl?.addEventListener('click', () => {
    if (!open || !duelState) return;
    const isMeP1 = duelState.p1?.id === myClientId;
    const me = isMeP1 ? duelState.p1 : duelState.p2;
    onToggleReady?.(!me?.ready);
  });

  leaveBtnEl?.addEventListener('click', () => {
    if (!open) return;
    onLeave?.();
  });

  return {
    isOpen: () => open,
    updateState,
    close,
    renderAndTick,
    setMessage: setMsg,
  };
}
