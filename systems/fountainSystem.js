import { PLAZA_FOUNTAIN } from '../gameData.js';
import { FOUNTAIN_MOSAIC_RADIUS } from '../worldRender/safeTown.js';

export function createFountainSystem({ fountainUI, onTossPopup } = {}) {
  const tossedCoins = [];

  function isPlayerInCircle(player) {
    if (!player) return false;
    const cx = player.x + (player.w || 32) / 2;
    const cy = player.y + 24;
    return Math.hypot(cx - PLAZA_FOUNTAIN.x, cy - PLAZA_FOUNTAIN.y) <= FOUNTAIN_MOSAIC_RADIUS;
  }

  function addCoinTossArc(fromX, fromY, toX, toY, amount = 1) {
    const nowMs = performance.now();
    // Spawn up to 5 staggered arcing coins for multi-coin donations
    const visualCount = Math.min(5, Math.max(1, Math.ceil(Math.log10(amount + 1) * 2)));
    for (let i = 0; i < visualCount; i += 1) {
      const jitterX = (Math.random() - 0.5) * 18;
      const jitterY = (Math.random() - 0.5) * 12;
      tossedCoins.push({
        fromX,
        fromY,
        toX: toX + jitterX,
        toY: toY + jitterY,
        startMs: nowMs + i * 90,
        duration: 0.62 + Math.random() * 0.14,
      });
    }
    if (tossedCoins.length > 40) {
      tossedCoins.splice(0, tossedCoins.length - 40);
    }
  }

  function pruneExpired(nowMs) {
    for (let i = tossedCoins.length - 1; i >= 0; i -= 1) {
      const t = tossedCoins[i];
      if (nowMs - t.startMs > (t.duration + 0.55) * 1000) {
        tossedCoins.splice(i, 1);
      }
    }
  }

  function handleServerMessage(msg) {
    if (msg.type === 'fountain_sync') {
      fountainUI?.updateStats(msg);
      return true;
    }
    if (msg.type === 'fountain_toss') {
      if (msg.stats) fountainUI?.updateStats(msg.stats);
      addCoinTossArc(
        Number(msg.fromX) || PLAZA_FOUNTAIN.x,
        Number(msg.fromY) || PLAZA_FOUNTAIN.y + 52,
        Number(msg.toX) || PLAZA_FOUNTAIN.x,
        Number(msg.toY) || PLAZA_FOUNTAIN.y,
        Number(msg.amount) || 1
      );
      onTossPopup?.(
        Number(msg.toX) || PLAZA_FOUNTAIN.x,
        (Number(msg.toY) || PLAZA_FOUNTAIN.y) - 30,
        `✨ ${msg.username || 'Traveler'} tossed ${msg.amount || 1}c!`,
        '#fef08a'
      );
      return true;
    }
    return false;
  }

  return {
    isPlayerInCircle,
    addCoinTossArc,
    pruneExpired,
    handleServerMessage,
    getTossedCoins: () => tossedCoins,
  };
}
