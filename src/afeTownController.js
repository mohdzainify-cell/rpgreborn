import { ITEM_DEFS, PLAZA_FOUNTAIN, rectContains } from './gameData.js';
import { createFountainUIController } from './fountainUI.js';
import { FOUNTAIN_MOSAIC_RADIUS, getSafeTownBenches } from './worldRender/safeTown.js';

/**
 * Builds the buy_item payload with itemMeta so the v13.1 server
 * recognizes every single item in Weapon, Armor, and Potion shops.
 */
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
  let sittingBenchId = null;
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
      if (rectContains(b.seatHitbox, cx, cy, 2)) return b;
    }
    return null;
  }

  function sitOnBench(bench, player, remotePlayers) {
    if (!bench || !player) return false;
    const cx = player.x + 16;
    const cy = player.y + 20;

    // Pick closest seat (avoiding a seat already occupied by another sitting player)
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

    // Position feet cleanly on the bench planks & clear of the backrest collider so unsitting never snags
    player.x = Math.round(chosen.x - 16);
    player.y = bench.facing === 'down' ? Math.round(bench.y - 28) : Math.round(bench.y - 34);
    player.vx = 0;
    player.vy = 0;
    player.walkPhase = 0;
    player.facing = chosen.facing || bench.facing || 'down';

    sitting = true;
    sittingBenchId = bench.id;
    onPopup?.(player.x + 16, player.y - 34, 'SITTING (Move to stand)', '#fde68a');
    onStateChanged?.();
    return true;
  }

  function unsit(silent = false) {
    if (!sitting) return false;
    sitting = false;
    sittingBenchId = null;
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
      return false; // Let main.js continue processing snapshot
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
    getSittingBenchId: () => sittingBenchId,
    isFountainOpen: () => fountainUI.isOpen(),
    closeFountain: () => fountainUI.close(),
    openFountainLedger,
    refreshFountainWallet: () => fountainUI.refreshWallet(),
    getFountainStats: () => fountainUI.getStats(),
    getTossedCoins: () => tossedCoins,
    isPointInFountainCircle,
    findNearBench,
    sitOnBench,
    unsit,
    handleServerMessage,
    pruneTosses,
  };
}
