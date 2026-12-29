import { CLASSES, ITEM_DEFS } from './gameData.js';
import { drawPlayerPixel } from './renderEntities.js';

// Offscreen native-pixel canvas so both fighter previews render razor-sharp 16-bit sprites
const previewOff = document.createElement('canvas');
previewOff.width = 64;
previewOff.height = 64;
const pctx = previewOff.getContext('2d');
pctx.imageSmoothingEnabled = false;

function drawFighterPreview(targetCanvas, fighter, facing, timeSec) {
  if (!targetCanvas || !fighter) return;
  const ctx = targetCanvas.getContext('2d');
  if (!ctx) return;

  const cls = CLASSES[fighter.classId] || CLASSES.basic_swordsman;

  pctx.imageSmoothingEnabled = false;
  pctx.clearRect(0, 0, 64, 64);

  // Subtle arena floor pedestal underneath character
  pctx.fillStyle = '#1e293b';
  pctx.fillRect(10, 48, 44, 10);
  pctx.fillStyle = '#334155';
  pctx.fillRect(12, 49, 40, 7);
  pctx.fillStyle = fighter.ready ? '#4ade80' : '#facc15';
  pctx.fillRect(12, 48, 40, 1);

  drawPlayerPixel(
    pctx,
    {
      x: 16,
      y: 12,
      w: 32,
      h: 40,
      facing,
      aimAngle: facing === 'left' ? Math.PI : 0,
      useAimAngle: false,
      walkPhase: fighter.ready ? timeSec * 7 : 0,
      swingTimer: 0,
      chargeSec: 0,
      cooldownTimer: 0,
    },
    {
      classObj: cls,
      weaponId: fighter.weaponId ?? cls.starterWeapon,
      armorId: fighter.armorId ?? cls.starterArmor,
      blocking: false,
      shielded: false,
      speedBoosted: false,
      poisoned: false,
      fallProgress: 0,
    },
    timeSec
  );

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
  ctx.drawImage(previewOff, 0, 0, 64, 64, 0, 0, targetCanvas.width, targetCanvas.height);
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
  let localId = '';

  function getMySlot() {
    if (!duelState || !localId) return null;
    if (duelState.p1?.id === localId) return 'p1';
    if (duelState.p2?.id === localId) return 'p2';
    return null;
  }

  function populateCard(cardEl, nameEl, tagEl, metaEl, gearEl, coinsEl, statusEl, fighter, isMe) {
    if (!fighter) return;
    const cls = CLASSES[fighter.classId] || CLASSES.basic_swordsman;
    const wDef = fighter.weaponId ? ITEM_DEFS[fighter.weaponId] : null;
    const aDef = fighter.armorId ? ITEM_DEFS[fighter.armorId] : null;

    cardEl?.classList.toggle('is-me', isMe);
    cardEl?.classList.toggle('is-ready', Boolean(fighter.ready));

    if (nameEl) nameEl.textContent = fighter.username || 'Player';
    if (tagEl) {
      tagEl.textContent = isMe ? 'YOU' : 'OPPONENT';
      tagEl.className = `duel-role-tag${isMe ? ' me' : ' opp'}`;
    }
    if (metaEl) {
      const petStr = fighter.petCount > 0 ? ` · ${fighter.petCount} Pet${fighter.petCount > 1 ? 's' : ''}` : '';
      metaEl.textContent = `${cls.shortName} · LVL ${fighter.level} · ${fighter.maxHp} HP${petStr}`;
    }
    if (gearEl) {
      const wName = wDef ? wDef.name : 'Fists';
      const aName = aDef ? aDef.name : 'No Armor';
      gearEl.textContent = `${wName} | ${aName}`;
    }
    if (coinsEl) coinsEl.textContent = `Coins: ${fighter.coins}`;
    if (statusEl) {
      statusEl.textContent = fighter.ready ? 'READY' : 'NOT READY';
      statusEl.className = `duel-ready-pill${fighter.ready ? ' ready' : ''}`;
    }
  }

  function syncUI() {
    if (!open || !duelState) return;
    const mySlot = getMySlot();
    const me = mySlot === 'p1' ? duelState.p1 : duelState.p2;
    const opp = mySlot === 'p1' ? duelState.p2 : duelState.p1;
    const p1IsMe = duelState.p1?.id === localId;

    populateCard(p1CardEl, p1NameEl, p1TagEl, p1MetaEl, p1GearEl, p1CoinsEl, p1StatusEl, duelState.p1, p1IsMe);
    populateCard(p2CardEl, p2NameEl, p2TagEl, p2MetaEl, p2GearEl, p2CoinsEl, p2StatusEl, duelState.p2, !p1IsMe);

    const maxBet = Math.max(0, Math.floor(Number(duelState.maxBet) || 0));
    const betEnabled = Boolean(duelState.betEnabled);
    const betAmount = Math.max(0, Math.floor(Number(duelState.betAmount) || 0));

    if (betToggleBtn) {
      betToggleBtn.classList.toggle('active', betEnabled);
      betToggleBtn.textContent = betEnabled ? 'Betting Mode: ON' : 'Betting Mode: OFF (Click to Bet)';
    }
    betControlsEl?.classList.toggle('hidden', !betEnabled);

    if (betInputEl) {
      betInputEl.max = String(maxBet);
      if (document.activeElement !== betInputEl) {
        betInputEl.value = String(betAmount);
      }
    }

    if (betPresetWrapEl) {
      betPresetWrapEl.innerHTML = '';
      const presets = [10, 25, 50, 100, maxBet];
      const seen = new Set();
      for (const val of presets) {
        const clamped = Math.min(maxBet, val);
        if (clamped <= 0 || seen.has(clamped)) continue;
        seen.add(clamped);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `duel-chip-btn${betAmount === clamped ? ' active' : ''}`;
        btn.textContent = val === maxBet ? `MAX (${clamped})` : `${clamped}c`;
        btn.onclick = () => onSetBet?.(clamped);
        betPresetWrapEl.appendChild(btn);
      }
      if (maxBet <= 0) {
        const note = document.createElement('span');
        note.className = 'duel-bet-note';
        note.textContent = 'One player has 0 coins — max wager is 0.';
        betPresetWrapEl.appendChild(note);
      }
    }

    if (betSummaryEl) {
      if (betEnabled && betAmount > 0) {
        betSummaryEl.innerHTML =
          `Wager: <strong>${betAmount} Coins</strong> each (Winner takes <strong>${betAmount * 2} Coins</strong>) · Loser keeps all gear, potions, XP &amp; pets!`;
      } else if (betEnabled) {
        betSummaryEl.textContent = `Pick a coin wager (up to ${maxBet} Coins) that both players agree on.`;
      } else {
        betSummaryEl.textContent = 'Friendly Duel (0 Coins) · Winner gets glory, loser keeps all items & XP!';
      }
    }

    if (readyBtnEl && me) {
      readyBtnEl.classList.toggle('primary', !me.ready);
      readyBtnEl.classList.toggle('unready', Boolean(me.ready));
      readyBtnEl.textContent = me.ready ? 'Cancel Ready' : 'Ready to Fight';
    }

    if (msgEl) {
      if (duelState.state === 'countdown') {
        msgEl.textContent = 'Both fighters ready! Entering the Arena...';
        msgEl.classList.remove('error');
      } else if (me?.ready && !opp?.ready) {
        msgEl.textContent = `Waiting for ${opp?.username || 'opponent'} to click Ready...`;
        msgEl.classList.remove('error');
      } else if (!me?.ready && opp?.ready) {
        msgEl.textContent = `${opp?.username || 'Opponent'} is READY! Click Ready to start.`;
        msgEl.classList.remove('error');
      } else {
        msgEl.textContent = 'Changing the bet resets Ready for both players.';
        msgEl.classList.remove('error');
      }
    }
  }

  function updateState(nextState, myClientId) {
    localId = myClientId || localId;
    duelState = nextState;
    open = true;
    modalEl?.classList.remove('hidden');
    syncUI();
  }

  function close(silent = false) {
    if (!open) return;
    open = false;
    duelState = null;
    modalEl?.classList.add('hidden');
    if (!silent && onClose) onClose();
  }

  function renderAndTick(nowMs) {
    if (!open || !duelState) return;
    const timeSec = nowMs / 1000;

    drawFighterPreview(p1CanvasEl, duelState.p1, 'right', timeSec);
    drawFighterPreview(p2CanvasEl, duelState.p2, 'left', timeSec);

    if (bannerEl) {
      if (duelState.state === 'countdown' && duelState.countdownEndAt) {
        const rem = Math.max(1, Math.ceil((duelState.countdownEndAt - Date.now()) / 1000));
        bannerEl.textContent = `FIGHT STARTS IN ${rem}...`;
        bannerEl.classList.add('countdown');
      } else {
        bannerEl.textContent = duelState.betEnabled && duelState.betAmount > 0
          ? `WAGER DUEL · ${duelState.betAmount} COINS EACH`
          : 'DUEL CHALLENGE';
        bannerEl.classList.remove('countdown');
      }
    }
  }

  betToggleBtn?.addEventListener('click', () => {
    if (!open || !duelState) return;
    onToggleBet?.(!duelState.betEnabled);
  });

  betApplyBtn?.addEventListener('click', () => {
    if (!open || !duelState || !betInputEl) return;
    const val = Math.max(0, Math.floor(Number(betInputEl.value) || 0));
    onSetBet?.(val);
  });

  betInputEl?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      betApplyBtn?.click();
    }
  });

  readyBtnEl?.addEventListener('click', () => {
    if (!open || !duelState) return;
    const mySlot = getMySlot();
    const me = mySlot === 'p1' ? duelState.p1 : duelState.p2;
    if (!me) return;
    onToggleReady?.(!me.ready);
  });

  leaveBtnEl?.addEventListener('click', () => {
    if (!open) return;
    onLeave?.();
  });

  return {
    updateState,
    close,
    isOpen: () => open,
    renderAndTick,
  };
}
