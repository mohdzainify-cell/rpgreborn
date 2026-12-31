import { rectContains } from '../gameData.js';
import { getSafeTownBenches } from '../worldRender/safeTown.js';

export function createBenchSystem() {
  const benches = getSafeTownBenches();
  let activeBench = null;
  let activeSeat = null;
  let sitX = 0;
  let sitY = 0;
  let preSitX = 0;
  let preSitY = 0;

  function findBenchAtPlayer(player) {
    const px = player.x + (player.w || 32) / 2;
    const py = player.y + 30;
    for (const bench of benches) {
      if (rectContains(bench.seatHitbox, px, py, 2)) {
        return bench;
      }
    }
    return null;
  }

  function sitOnBench(bench, player) {
    if (!bench || !bench.seats?.length) return false;
    const px = player.x + (player.w || 32) / 2;
    const py = player.y + 30;

    let bestSeat = bench.seats[0];
    let bestDist = Infinity;
    for (const seat of bench.seats) {
      const d = Math.hypot(px - seat.x, py - seat.y);
      if (d < bestDist) {
        bestDist = d;
        bestSeat = seat;
      }
    }

    preSitX = player.x;
    preSitY = player.y;
    activeBench = bench;
    activeSeat = bestSeat;

    // Position player cleanly onto the seat planks, clear of the backrest collider
    sitX = Math.round(bestSeat.x - (player.w || 32) / 2);
    sitY = bench.facing === 'down' ? Math.round(bench.y - 24) : Math.round(bench.y - 32);

    player.x = sitX;
    player.y = sitY;
    player.vx = 0;
    player.vy = 0;
    player.walkPhase = 0;
    player.facing = bestSeat.facing || bench.facing || 'down';
    return true;
  }

  function unsit(player, nudgeOut = true) {
    if (!activeBench) return false;
    const facing = activeBench.facing;
    activeBench = null;
    activeSeat = null;

    if (nudgeOut && player) {
      // Nudge slightly toward the open front side of the bench so the player never clips the backrest
      player.y += facing === 'down' ? 6 : -6;
    }
    return true;
  }

  return {
    isSitting: () => Boolean(activeBench),
    getActiveBench: () => activeBench,
    getActiveSeat: () => activeSeat,
    findBenchAtPlayer,
    sitOnBench,
    unsit,
    keepSeatedPosition(player) {
      if (!activeBench) return;
      player.x = sitX;
      player.y = sitY;
      player.vx = 0;
      player.vy = 0;
      player.walkPhase = 0;
    },
    forceReset() {
      activeBench = null;
      activeSeat = null;
      preSitX = 0;
      preSitY = 0;
    },
    getPreSitPos: () => ({ x: preSitX, y: preSitY }),
  };
}
