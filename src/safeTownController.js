import { ITEM_DEFS, PLAZA_FOUNTAIN, rectContains } from './gameData.js';
import { createFountainUIController } from './fountainUI.js';
import { FOUNTAIN_MOSAIC_RADIUS, getSafeTownBenches } from './worldRender/safeTown.js';

export function buildShopBuyPayload(itemId) {
  const def = ITEM_DEFS[itemId];
  if (!def) return { type: 'buy_item', itemId };
  return {
    type: 'buy_item',
    itemId,
    itemMeta: {
      type: def.type,
      classReq: def.classReq || undefined,
      price: def.price || 0,
      unlockLevel: def.unlockLevel || 1,
      bonusHp: def.bonusHp || 0,
      effect: def.effect || undefined,
      healAmount: def.healAmount || 0,
      durationSec: def.durationSec || 0,
      maxStack: def.maxStack || 1,
    },
  };
}

export function createSafeTownController({
  sendWs,
  getMyProfile,
  getPlayerCoins,
  onOpenChange,
  onPopup,
  onStateChanged,
}) {
  let sitting = false;
  let sittingBench = null;
  let waitForMoveRelease = false;
  let sitStartedAt = 0;
  let sitEntryDir = { dx: 0, dy: 0 };
  let sitCooldownUntil = 0;
  const tossedCoins = [];

  const fountainUI = createFountainUIController({
    getMyProfile,
    getPlayerCoins,
    onDonate: (amount) => sendWs({ type: 'fountain_donate', amount }),
    onOpenChange,
  });

  function isPointInFountainCircle(cx, cy) {
    return Math.hypot(cx - PLAZA_FOUNTAIN.x, cy - PLAZA_FOUNTAIN.y) <= FOUNTAIN_MOSAIC_RADIUS + 6;
  }

  function findNearBench(player) {
    const cx = player.x + 16;
    const cy = player.y + 20;
    for (const b of getSafeTownBenches()) {
      if (rectContains(b.seatHitbox, cx, cy, 4)) return b;
    }
    return null;
  }

  function canAutoSit(nowMs = performance.now()) {
    return !sitting && nowMs >= sitCooldownUntil;
  }

  function shouldUnsitOnMove(dx, dy, nowMs = performance.now()) {
    if (!sitting) return false;
    if (dx === 0 && dy === 0) {
      waitForMoveRelease = false;
      return false;
    }
    if (waitForMoveRelease) {
      const changedDir = dx !== sitEntryDir.dx || dy !== sitEntryDir.dy;
      if (changedDir && nowMs - sitStartedAt > 140) {
        waitForMoveRelease = false;
        return true;
      }
      return false;
    }
    return true;
  }

  function sitOnBench(bench, player, remotePlayers, entryDir = null) {
    if (!bench || !player) return false;
    const cx = player.x + 16;
    const cy = player.y + 20;

    const seats = bench.seats || [];
    let chosen = seats[0];
    let bestScore = Infinity;
    for (const s of seats) {
      let occupied = false;
      if (remotePlayers) {
        for (const rp of remotePlayers.values()) {
          if (rp.sitting && Math.hypot((rp.x ?? 0) + 16 - s.x, (rp.y ?? 0) + 20 - s.y) < 22) {
            occupied = true;
            break;
          }
        }
      }
      const dist = Math.hypot(cx - s.x, cy - s.y) + (occupied ? 1000 : 0);
      if (dist < bestScore) {
        bestScore = dist;
        chosen = s;
      }
    }
    if (!chosen) return false;

    // Snap squarely onto the wooden seat planks (in front for down-facing, behind backrest for up-facing)
    player.x = Math.round(chosen.x - 16);
    player.y = bench.facing === 'down' ? Math.round(bench.y - 26) : Math.round(bench.y - 34);
    player.vx = 0;
    player.vy = 0;
    player.walkPhase = 0;
    player.facing = chosen.facing || bench.facing || 'down';

    sitting = true;
    sittingBench = bench;
    sitStartedAt = performance.now();
    if (entryDir && (entryDir.dx !== 0 || entryDir.dy !== 0)) {
      waitForMoveRelease = true;
      sitEntryDir = { dx: entryDir.dx, dy: entryDir.dy };
    } else {
      waitForMoveRelease = false;
      sitEntryDir = { dx: 0, dy: 0 };
    }
    onPopup?.(player.x + 16, player.y - 34, 'SITTING (Move to stand)', '#fde68a');
    onStateChanged?.();
    return true;
  }

  function unsit(silent = false, player = null) {
    if (!sitting) return false;
    const bench = sittingBench;
    sitting = false;
    sittingBench = null;
    waitForMoveRelease = false;
    sitCooldownUntil = performance.now() + 850;
    // Step cleanly off the front of the bench keeping seat X alignment
    if (player && bench?.exitPos) {
      player.y = Math.round(bench.exitPos.y - 20);
    }
    if (!silent) onStateChanged?.();
    return true;
  }

  function openFountainLedger() {
    sendWs({ type: 'fountain_get' });
    fountainUI.open();
  }

  function handleServerMessage(msg, nowMs = performance.now()) {
    if (msg.type === 'snapshot' && msg.fountain) {
      fountainUI.updateStats(msg.fountain);
      return false;
    }

    if (msg.type === 'fountain_sync') {
      fountainUI.updateStats(msg);
      return true;
    }

    if (msg.type === 'fountain_toss') {
      if (msg.stats) fountainUI.updateStats(msg.stats);
      const count = Math.min(5, Math.max(1, Math.ceil(Math.log10((Number(msg.amount) || 1) + 1))));
      for (let i = 0; i < count; i += 1) {
        tossedCoins.push({
          fromX: Number(msg.fromX) || PLAZA_FOUNTAIN.x,
          fromY: Number(msg.fromY) || PLAZA_FOUNTAIN.y + 80,
          toX: (Number(msg.toX) || PLAZA_FOUNTAIN.x) + (i - Math.floor(count / 2)) * 6,
          toY: (Number(msg.toY) || PLAZA_FOUNTAIN.y) + (i % 2 === 0 ? -3 : 3),
          startMs: nowMs + i * 95,
          duration: 0.68,
        });
      }
      const amt = Number(msg.amount) || 1;
      onPopup?.(
        PLAZA_FOUNTAIN.x,
        PLAZA_FOUNTAIN.y - 74,
        `✨ ${msg.username || 'Traveler'} tossed ${amt}c!`,
        '#facc15'
      );
      return true;
    }

    return false;
  }

  function pruneTosses(nowMs) {
    for (let i = tossedCoins.length - 1; i >= 0; i -= 1) {
      if (nowMs - tossedCoins[i].startMs > 1500) tossedCoins.splice(i, 1);
    }
  }

  return {
    isSitting: () => sitting,
    getSittingBenchId: () => sittingBench?.id || null,
    isFountainOpen: () => fountainUI.isOpen(),
    closeFountain: () => fountainUI.close(),
    openFountainLedger,
    refreshFountainWallet: () => fountainUI.refreshWallet(),
    getFountainStats: () => fountainUI.getStats(),
    getTossedCoins: () => tossedCoins,
    isPointInFountainCircle,
    findNearBench,
    canAutoSit,
    shouldUnsitOnMove,
    sitOnBench,
    unsit,
    handleServerMessage,
    pruneTosses,
  };
}
