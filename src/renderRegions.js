import {
  ANCIENT_SEAL_ALTAR,
  BRIDGES,
  GUARDIAN_VISUALS,
  HOLLOW_THRONE,
  REGIONS,
  getRegionAt,
} from './worldRegions.js';
import { getHpBarColor } from './gameData.js';
import { hash2D, px } from './renderWorldObjects.js';

function drawCliffBorder(c, b, topCol, faceCol, trimCol) {
  // Natural layered cliff edges instead of flat neon lines
  px(c, b.x - 6, b.y + b.h, b.w + 12, 18, '#0b1622');
  px(c, b.x, b.y + b.h - 4, b.w, 12, faceCol);
  px(c, b.x, b.y + b.h - 6, b.w, 4, trimCol);
  px(c, b.x, b.y - 4, b.w, 8, topCol);
  px(c, b.x, b.y + 2, b.w, 3, trimCol);
  px(c, b.x - 4, b.y, 8, b.h, faceCol);
  px(c, b.x + b.w - 4, b.y, 8, b.h, faceCol);
  for (let x = b.x + 12; x < b.x + b.w - 16; x += 28) {
    px(c, x, b.y + b.h - 2, 14, 6, topCol);
    px(c, x + 6, b.y - 2, 12, 4, faceCol);
  }
}

function drawHighlandsProp(c, wx, wy, seed, timeSec) {
  if (seed > 0.78) {
    // Glowing orange & purple crystal cluster on rocky mound
    px(c, wx - 16, wy - 6, 32, 16, '#292524');
    px(c, wx - 12, wy - 10, 24, 14, '#57534e');
    const pulse = Math.sin(timeSec * 4 + wx) > 0;
    px(c, wx - 9, wy - 20, 7, 16, '#9a3412');
    px(c, wx - 8, wy - 22, 5, 14, '#f97316');
    px(c, wx - 6, wy - 19, 2, 7, pulse ? '#fef08a' : '#fed7aa');
    px(c, wx + 1, wy - 16, 7, 14, '#581c87');
    px(c, wx + 2, wy - 18, 5, 12, '#a855f7');
    px(c, wx + 4, wy - 15, 2, 6, '#e9d5ff');
  } else if (seed > 0.56) {
    // Cracked ancient mining flagstones & rubble
    px(c, wx - 20, wy - 12, 40, 24, '#3f352e');
    px(c, wx - 18, wy - 10, 17, 10, '#574a40');
    px(c, wx + 1, wy - 10, 16, 10, '#4f433a');
    px(c, wx - 14, wy + 2, 28, 8, '#574a40');
    px(c, wx - 16, wy - 10, 15, 2, '#78685c');
    px(c, wx - 2, wy - 6, 3, 12, '#1c1917');
  } else if (seed > 0.36) {
    // Jagged highland boulder
    px(c, wx - 12, wy - 6, 24, 14, '#292524');
    px(c, wx - 10, wy - 10, 20, 12, '#57534e');
    px(c, wx - 7, wy - 9, 12, 4, '#78716c');
  } else {
    // Pebbles & cracked dirt detail
    px(c, wx - 6, wy, 4, 3, '#78716c');
    px(c, wx + 5, wy - 4, 3, 3, '#57534e');
    px(c, wx - 2, wy + 6, 6, 2, '#292524');
  }
}

function drawVenomwoodProp(c, wx, wy, seed, timeSec) {
  if (seed > 0.74) {
    // Twisted dark-emerald Venomwood tree with hanging web strands
    px(c, wx - 18, wy + 10, 36, 12, 'rgba(0,0,0,0.34)');
    px(c, wx - 6, wy - 12, 12, 28, '#291f18');
    px(c, wx - 3, wy - 10, 4, 24, '#3f2e21');
    px(c, wx - 24, wy - 32, 48, 26, '#052e16');
    px(c, wx - 20, wy - 36, 40, 24, '#14532d');
    px(c, wx - 14, wy - 34, 26, 14, '#166534');
    px(c, wx - 8, wy - 32, 12, 6, '#22c55e');
    // Hanging spider silk
    px(c, wx + 12, wy - 12, 1, 18, 'rgba(226,232,240,0.6)');
    px(c, wx - 16, wy - 10, 1, 14, 'rgba(226,232,240,0.5)');
  } else if (seed > 0.50) {
    // Bubbling toxic pool
    px(c, wx - 24, wy - 12, 48, 24, '#052e16');
    px(c, wx - 20, wy - 9, 40, 18, '#15803d');
    px(c, wx - 14, wy - 6, 28, 12, '#22c55e');
    const b1 = Math.sin(timeSec * 4.5 + wx) > 0;
    px(c, wx - 8, wy - 3 + (b1 ? -1 : 0), 4, 4, '#bef264');
    px(c, wx + 6, wy + 1 + (b1 ? 0 : -1), 3, 3, '#dcfce7');
  } else if (seed > 0.30) {
    // Ground web patch & glowing venom mushrooms
    c.strokeStyle = 'rgba(226, 232, 240, 0.38)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(wx - 18, wy - 12); c.lineTo(wx + 18, wy + 12);
    c.moveTo(wx + 18, wy - 12); c.lineTo(wx - 18, wy + 12);
    c.moveTo(wx, wy - 16); c.lineTo(wx, wy + 16);
    c.stroke();
    px(c, wx - 10, wy + 2, 4, 6, '#e2e8f0');
    px(c, wx - 13, wy - 2, 10, 5, '#84cc16');
    px(c, wx - 10, wy - 1, 2, 2, '#ecfccb');
  } else {
    px(c, wx - 5, wy, 3, 6, '#15803d');
    px(c, wx + 2, wy - 2, 3, 7, '#22c55e');
  }
}

function drawHollowMireProp(c, wx, wy, seed, timeSec) {
  if (seed > 0.78) {
    // Haunted ruined cottage wall & broken roof beam
    px(c, wx - 22, wy - 18, 44, 30, '#1e1b2e');
    px(c, wx - 20, wy - 16, 40, 26, '#312e4a');
    px(c, wx - 22, wy - 20, 32, 6, '#1f1630');
    px(c, wx - 8, wy - 8, 8, 10, '#090d16');
    px(c, wx + 6, wy - 10, 7, 7, Math.sin(timeSec * 3 + wx) > 0 ? '#a855f7' : '#581c87');
  } else if (seed > 0.54) {
    // Mossy tombstone / cursed shrine pillar + floating purple wisp
    px(c, wx - 8, wy - 16, 16, 22, '#334155');
    px(c, wx - 6, wy - 18, 12, 4, '#475569');
    px(c, wx - 4, wy - 12, 8, 2, '#c084fc');
    const wispY = wy - 24 + Math.round(Math.sin(timeSec * 4 + wx) * 4);
    px(c, wx + 10, wispY, 4, 4, '#e879f9');
    px(c, wx + 11, wispY + 1, 2, 2, '#ffffff');
  } else if (seed > 0.30) {
    // Swirling purple bog puddle
    px(c, wx - 20, wy - 10, 40, 20, '#2e1065');
    px(c, wx - 14, wy - 6, 28, 12, 'rgba(168, 85, 247, 0.35)');
  } else {
    // Dead swamp reeds
    px(c, wx - 4, wy - 8, 2, 12, '#4c1d95');
    px(c, wx + 3, wy - 10, 2, 14, '#6b21a8');
  }
}

function drawFrozenKingdomProp(c, wx, wy, seed, timeSec) {
  if (seed > 0.76) {
    // Snow-laden evergreen pine
    px(c, wx - 14, wy + 10, 28, 10, 'rgba(15,23,42,0.32)');
    px(c, wx - 4, wy + 2, 8, 14, '#451a03');
    px(c, wx - 18, wy - 8, 36, 12, '#0c4a6e');
    px(c, wx - 14, wy - 18, 28, 12, '#0369a1');
    px(c, wx - 9, wy - 28, 18, 12, '#0284c7');
    // Snow caps
    px(c, wx - 16, wy - 8, 32, 4, '#e0f2fe');
    px(c, wx - 12, wy - 18, 24, 4, '#f0f9ff');
    px(c, wx - 7, wy - 28, 14, 4, '#ffffff');
  } else if (seed > 0.50) {
    // Reflective frozen lake patch with ice cracks & glint
    px(c, wx - 28, wy - 14, 56, 28, '#0284c7');
    px(c, wx - 24, wy - 11, 48, 22, '#38bdf8');
    px(c, wx - 18, wy - 8, 36, 16, '#7dd3fc');
    px(c, wx - 14, wy - 5, 16, 3, '#f0f9ff');
    px(c, wx + 4, wy + 2, 12, 2, '#e0f2fe');
  } else if (seed > 0.30) {
    // Ruined snow-covered castle battlement stone
    px(c, wx - 18, wy - 12, 36, 20, '#334155');
    px(c, wx - 16, wy - 10, 32, 16, '#64748b');
    px(c, wx - 18, wy - 14, 10, 5, '#e0f2fe');
    px(c, wx + 8, wy - 14, 10, 5, '#e0f2fe');
  } else {
    // Drifting snow sparkle
    const sx = wx + Math.round(Math.sin(timeSec * 2 + wy) * 6);
    px(c, sx, wy, 3, 3, '#f0f9ff');
    px(c, wx - 8, wy + 5, 8, 3, '#bae6fd');
  }
}

function drawAshenWastesProp(c, wx, wy, seed, timeSec) {
  if (seed > 0.76) {
    // Volcanic magma fissure with pulsing lava core
    px(c, wx - 28, wy - 7, 56, 14, '#290d0d');
    px(c, wx - 24, wy - 4, 48, 8, '#991b1b');
    const hot = Math.sin(timeSec * 5 + wx) > 0;
    px(c, wx - 18, wy - 2, 36, 4, hot ? '#f97316' : '#ef4444');
    px(c, wx - 10, wy - 1, 18, 2, hot ? '#fef08a' : '#fb923c');
  } else if (seed > 0.54) {
    // Jagged obsidian spire & crimson corruption crystal
    px(c, wx - 10, wy - 22, 20, 30, '#090d16');
    px(c, wx - 8, wy - 20, 14, 26, '#18181b');
    px(c, wx - 3, wy - 16, 6, 14, '#dc2626');
    px(c, wx - 1, wy - 14, 2, 8, '#fca5a5');
  } else if (seed > 0.30) {
    // Scorched ruin bricks & ash pile
    px(c, wx - 16, wy - 8, 32, 16, '#27272a');
    px(c, wx - 12, wy - 6, 12, 6, '#3f3f46');
    px(c, wx + 2, wy, 10, 6, '#3f3f46');
  } else {
    // Floating ember spark
    const ey = wy - Math.round((timeSec * 18 + wx) % 18);
    px(c, wx, ey, 3, 3, '#fb923c');
    px(c, wx + 1, ey, 1, 1, '#fef08a');
  }
}

export function drawLostRegionsTerrain(c, minX, minY, maxX, maxY, state, timeSec) {
  // 1. Render all 5 Lost Regions with full layered pixel-art scenery
  for (const reg of Object.values(REGIONS)) {
    for (const b of reg.bounds) {
      if (b.x + b.w < minX - 40 || b.x > maxX + 40 || b.y + b.h < minY - 40 || b.y > maxY + 40) continue;
      const vx0 = Math.max(b.x, Math.floor(minX));
      const vy0 = Math.max(b.y, Math.floor(minY));
      const vx1 = Math.min(b.x + b.w, Math.ceil(maxX));
      const vy1 = Math.min(b.y + b.h, Math.ceil(maxY));
      px(c, vx0, vy0, vx1 - vx0, vy1 - vy0, reg.groundBase);

      // Textured organic ground patches & rich regional props every 96px
      const cell = 96;
      const cx0 = Math.max(Math.floor(b.x / cell), Math.floor(vx0 / cell) - 1);
      const cy0 = Math.max(Math.floor(b.y / cell), Math.floor(vy0 / cell) - 1);
      const cx1 = Math.min(Math.floor((b.x + b.w) / cell), Math.ceil(vx1 / cell) + 1);
      const cy1 = Math.min(Math.floor((b.y + b.h) / cell), Math.ceil(vy1 / cell) + 1);

      for (let cy = cy0; cy <= cy1; cy += 1) {
        for (let cx = cx0; cx <= cx1; cx += 1) {
          const seed = hash2D(cx * 3.7, cy * 5.3);
          const wx = cx * cell + 18 + Math.floor(hash2D(cx + 9, cy) * 60);
          const wy = cy * cell + 18 + Math.floor(hash2D(cx, cy + 13) * 60);
          if (wx < b.x + 24 || wx > b.x + b.w - 24 || wy < b.y + 24 || wy > b.y + b.h - 24) continue;

          // Organic ground variation patch
          const col = reg.groundPal[Math.floor(seed * reg.groundPal.length) % reg.groundPal.length];
          px(c, wx - 32, wy - 20, 64, 40, col);
          px(c, wx - 22, wy - 26, 44, 52, col);

          // Skip dense clutter inside the guardian arena floor
          const ar = reg.arena;
          if (wx >= ar.x + 20 && wx <= ar.x + ar.w - 20 && wy >= ar.y + 20 && wy <= ar.y + ar.h - 20) continue;

          const pSeed = hash2D(cx * 7.1 + 3, cy * 2.9 + 11);
          if (reg.id === 'shattered_highlands') drawHighlandsProp(c, wx, wy, pSeed, timeSec);
          else if (reg.id === 'venomwood') drawVenomwoodProp(c, wx, wy, pSeed, timeSec);
          else if (reg.id === 'hollow_mire') drawHollowMireProp(c, wx, wy, pSeed, timeSec);
          else if (reg.id === 'frozen_kingdom') drawFrozenKingdomProp(c, wx, wy, pSeed, timeSec);
          else if (reg.id === 'ashen_wastes') drawAshenWastesProp(c, wx, wy, pSeed, timeSec);
        }
      }

      // Layered cliff border around each biome landmass
      drawCliffBorder(c, b, reg.groundPal[0], '#1e293b', reg.themeColor);

      // Ornate Guardian Arena Courtyard
      const ar = reg.arena;
      if (ar.x + ar.w >= minX && ar.x <= maxX && ar.y + ar.h >= minY && ar.y <= maxY) {
        px(c, ar.x, ar.y, ar.w, ar.h, 'rgba(10, 14, 24, 0.56)');
        // Stone floor tiles inside arena
        for (let ay = ar.y + 16; ay < ar.y + ar.h - 20; ay += 44) {
          for (let ax = ar.x + 16; ax < ar.x + ar.w - 20; ax += 44) {
            px(c, ax, ay, 38, 38, 'rgba(255, 255, 255, 0.04)');
          }
        }
        // Glowing arena perimeter & center summoning ring
        px(c, ar.x, ar.y, ar.w, 6, reg.accentColor);
        px(c, ar.x, ar.y + ar.h - 6, ar.w, 6, reg.accentColor);
        px(c, ar.x, ar.y, 6, ar.h, reg.accentColor);
        px(c, ar.x + ar.w - 6, ar.y, 6, ar.h, reg.accentColor);
        c.save();
        c.strokeStyle = reg.themeColor;
        c.lineWidth = 3;
        c.beginPath();
        c.arc(ar.spawnX, ar.spawnY, 120, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
    }
  }

  // 2. Render the 5 Ornate Grand Bridges
  for (const br of BRIDGES) {
    if (br.x + br.w < minX - 20 || br.x > maxX + 20 || br.y + br.h < minY - 20 || br.y > maxY + 20) continue;
    // Deep shadow in the water beneath the bridge
    px(c, br.x - 6, br.y + 8, br.w + 12, br.h + 10, 'rgba(0, 0, 0, 0.45)');
    px(c, br.x - 4, br.y - 4, br.w + 8, br.h + 8, '#1e293b');
    px(c, br.x, br.y, br.w, br.h, br.deck);

    if (br.dir === 'horizontal') {
      // Stone/wood planks + beveled railing
      for (let x = br.x + 8; x < br.x + br.w - 8; x += 18) {
        px(c, x, br.y + 14, 14, br.h - 28, 'rgba(255,255,255,0.06)');
        px(c, x + 14, br.y + 14, 4, br.h - 28, 'rgba(0,0,0,0.28)');
      }
      px(c, br.x, br.y, br.w, 14, '#334155');
      px(c, br.x, br.y + 2, br.w, 6, br.trim);
      px(c, br.x, br.y + br.h - 14, br.w, 14, '#334155');
      px(c, br.x, br.y + br.h - 12, br.w, 6, br.trim);
    } else {
      for (let y = br.y + 8; y < br.y + br.h - 8; y += 18) {
        px(c, br.x + 14, y, br.w - 28, 14, 'rgba(255,255,255,0.06)');
        px(c, br.x + 14, y + 14, br.w - 28, 4, 'rgba(0,0,0,0.28)');
      }
      px(c, br.x, br.y, 14, br.h, '#334155');
      px(c, br.x + 2, br.y, 6, br.h, br.trim);
      px(c, br.x + br.w - 14, br.y, 14, br.h, '#334155');
      px(c, br.x + br.w - 12, br.y, 6, br.h, br.trim);
    }

    // Flickering stone braziers on all 4 bridge pillars
    const flame = Math.sin(timeSec * 10 + br.x) > 0;
    for (const [tx, ty] of [
      [br.x + 4, br.y + 4],
      [br.x + br.w - 18, br.y + 4],
      [br.x + 4, br.y + br.h - 18],
      [br.x + br.w - 18, br.y + br.h - 18],
    ]) {
      c.fillStyle = `${br.color}33`;
      c.beginPath(); c.arc(tx + 7, ty + 7, 22, 0, Math.PI * 2); c.fill();
      px(c, tx, ty, 14, 14, '#0f172a');
      px(c, tx + 2, ty + 2, 10, 10, '#475569');
      px(c, tx + 4, ty + 4, 6, 6, br.color);
      px(c, tx + 5, ty + (flame ? 3 : 4), 4, 4, '#fef08a');
    }
  }
}

export function drawRegionGatesAndObjectives(c, minX, minY, maxX, maxY, state, timeSec) {
  const regionStates = state.worldBosses?.regions || {};
  for (const reg of Object.values(REGIONS)) {
    const rState = regionStates[reg.id];
    const gateOpen = Boolean(rState?.gateOpen);

    // Locked progression energy barrier with rune pillars
    const g = reg.gate;
    if (!gateOpen && g.x + g.w >= minX && g.x <= maxX && g.y + g.h >= minY && g.y <= maxY) {
      const pulse = 0.68 + Math.sin(timeSec * 5) * 0.22;
      c.save();
      c.globalAlpha = pulse;
      px(c, g.x, g.y, g.w, g.h, '#7f1d1d');
      px(c, g.x + 6, g.y + 6, Math.max(4, g.w - 12), Math.max(4, g.h - 12), reg.themeColor);
      px(c, g.x + 12, g.y + 12, Math.max(4, g.w - 24), Math.max(4, g.h - 24), '#fef08a');
      c.restore();
    }

    // Objective Structures (Watchtowers, Web Nests, Shrines, Frozen Gates, Obelisks)
    const objs = rState?.objectives || reg.objectives;
    for (const obj of objs) {
      if (obj.x < minX - 80 || obj.x > maxX + 80 || obj.y < minY - 80 || obj.y > maxY + 80) continue;
      const done = Boolean(obj.completed);
      const col = done ? '#4ade80' : reg.themeColor;
      c.fillStyle = `${col}2a`;
      c.beginPath(); c.arc(obj.x, obj.y, 44, 0, Math.PI * 2); c.fill();
      px(c, obj.x - 24, obj.y - 28, 48, 56, '#0f172a');
      px(c, obj.x - 20, obj.y - 24, 40, 48, '#334155');
      px(c, obj.x - 16, obj.y - 20, 32, 40, '#475569');
      px(c, obj.x - 10, obj.y - 14, 20, 22, col);
      px(c, obj.x - 5, obj.y - 9 + Math.round(Math.sin(timeSec * 4) * 2), 10, 10, done ? '#dcfce7' : '#fef08a');
    }
  }
}

export function drawAncientAltarAndThrone(c, minX, minY, maxX, maxY, state, timeSec) {
  const altarState = state.worldBosses?.altar || { socketedGems: [], throneOpen: false, portalOpen: false };
  const king = (state.worldBosses?.guardians || []).find((g) => g.id === 'primordial_king');
  const phase = king?.phase || 1;

  // 1. Ancient Seal Altar (5 Gem Sockets + Glowing Floor Pathways)
  const ax = ANCIENT_SEAL_ALTAR.x, ay = ANCIENT_SEAL_ALTAR.y;
  if (ax >= minX - 180 && ax <= maxX + 180 && ay >= minY - 180 && ay <= maxY + 180) {
    c.save();
    c.fillStyle = '#0f172a';
    c.beginPath(); c.arc(ax, ay, 82, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1e1b4b';
    c.beginPath(); c.arc(ax, ay, 72, 0, Math.PI * 2); c.fill();
    c.strokeStyle = altarState.throneOpen ? '#4ade80' : '#facc15';
    c.lineWidth = 4;
    c.stroke();

    ANCIENT_SEAL_ALTAR.gemOrder.forEach((gemId, idx) => {
      const ang = -Math.PI / 2 + (idx / 5) * Math.PI * 2;
      const gx = ax + Math.cos(ang) * 46;
      const gy = ay + Math.sin(ang) * 46;
      const lit = altarState.socketedGems.includes(gemId) || altarState.throneOpen;
      const col = ANCIENT_SEAL_ALTAR.gemColors[gemId];
      if (lit) {
        c.strokeStyle = col;
        c.lineWidth = 4;
        c.beginPath(); c.moveTo(gx, gy); c.lineTo(ax, ay); c.stroke();
      }
      c.fillStyle = lit ? col : '#0f172a';
      c.beginPath(); c.arc(gx, gy, 12, 0, Math.PI * 2); c.fill();
      c.strokeStyle = col;
      c.lineWidth = 2.5;
      c.stroke();
      if (lit) {
        px(c, gx - 3, gy - 3, 6, 6, '#ffffff');
      }
    });
    c.restore();
  }

  // 2. Sealed Door to The Hollow Throne
  const hg = HOLLOW_THRONE.gate;
  if (!altarState.throneOpen && hg.x + hg.w >= minX && hg.x <= maxX && hg.y + hg.h >= minY && hg.y <= maxY) {
    px(c, hg.x, hg.y, hg.w, hg.h, '#0f172a');
    px(c, hg.x + 8, hg.y + 8, hg.w - 16, hg.h - 16, '#581c87');
    px(c, hg.x + 14, hg.y + 15, hg.w - 28, 8, '#facc15');
  }

  // 3. The Hollow Throne Arena (Gigantic Circular Abyss Platform + 5 Elemental Pillars)
  const ht = HOLLOW_THRONE.arena;
  if (ht.x + ht.w >= minX && ht.x <= maxX && ht.y + ht.h >= minY && ht.y <= maxY) {
    px(c, ht.x, ht.y, ht.w, ht.h, '#040308');
    const crackCol = phase === 3 ? '#ef4444' : phase === 2 ? '#a855f7' : '#f97316';

    // Drifting abyssal particles & floating ruined fragments
    for (let i = 0; i < 18; i += 1) {
      const fx = ht.x + 80 + ((i * 211) % (ht.w - 160));
      const fy = ht.y + 80 + ((i * 173) % (ht.h - 160)) + Math.round(Math.sin(timeSec * 1.5 + i) * 6);
      px(c, fx, fy, 18, 12, '#1e1b2e');
      px(c, fx + 3, fy + 2, 10, 4, '#312e4a');
    }

    c.save();
    c.fillStyle = '#141418';
    c.beginPath(); c.arc(ht.cx, ht.cy, ht.radius, 0, Math.PI * 2); c.fill();
    c.strokeStyle = crackCol;
    c.lineWidth = 7;
    c.stroke();

    c.fillStyle = '#23232a';
    c.beginPath(); c.arc(ht.cx, ht.cy, 215, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#facc15';
    c.lineWidth = 3;
    c.stroke();

    const pillarColors = ['#f97316', '#22c55e', '#a855f7', '#38bdf8', '#ef4444'];
    for (let i = 0; i < 5; i += 1) {
      const ang = -Math.PI / 2 + (i / 5) * Math.PI * 2;
      const pxPos = ht.cx + Math.cos(ang) * 440;
      const pyPos = ht.cy + Math.sin(ang) * 440;
      c.strokeStyle = phase >= 2 ? pillarColors[i] : crackCol;
      c.lineWidth = 3.5;
      c.beginPath(); c.moveTo(ht.cx, ht.cy); c.lineTo(pxPos, pyPos); c.stroke();
      px(c, pxPos - 28, pyPos - 42, 56, 74, '#090d16');
      px(c, pxPos - 24, pyPos - 38, 48, 66, '#3f3f46');
      px(c, pxPos - 20, pyPos - 34, 40, 12, '#52525b');
      px(c, pxPos - 10, pyPos - 22, 20, 22, pillarColors[i]);
      px(c, pxPos - 5, pyPos - 17, 10, 10, '#ffffff');
    }
    c.restore();

    if (altarState.portalOpen) {
      const pt = HOLLOW_THRONE.portal;
      const r = pt.radius + Math.sin(timeSec * 6) * 7;
      c.save();
      const grad = c.createRadialGradient(pt.x, pt.y, 10, pt.x, pt.y, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.4, '#38bdf8');
      grad.addColorStop(0.75, '#a855f7');
      grad.addColorStop(1, 'rgba(244,63,94,0)');
      c.fillStyle = grad;
      c.beginPath(); c.arc(pt.x, pt.y, r, 0, Math.PI * 2); c.fill();
      c.restore();
    }
  }
}

export function drawBiomeHazards(c, minX, minY, maxX, maxY, state, timeSec) {
  for (const h of state.worldBosses?.hazards || []) {
    if (h.x + h.radius < minX || h.x - h.radius > maxX || h.y + h.radius < minY || h.y - h.radius > maxY) continue;
    c.save();
    c.fillStyle = h.active ? `${h.color}55` : `${h.color}22`;
    c.beginPath(); c.arc(h.x, h.y, h.radius, 0, Math.PI * 2); c.fill();
    c.strokeStyle = h.active ? h.color : '#fef08a';
    c.lineWidth = h.active ? 3 : 2;
    if (!h.active) c.setLineDash([6, 6]);
    c.stroke();
    if (h.active && Math.sin(timeSec * 12 + h.x) > 0) px(c, h.x - 4, h.y - 4, 8, 8, '#ffffff');
    c.restore();
  }
}

export function drawGuardianPixel(c, g, timeSec) {
  if (!g.alive) return;
  const vis = GUARDIAN_VISUALS[g.id] || { color: '#ef4444', accent: '#facc15', radius: 36 };
  const x = Math.round(g.x), y = Math.round(g.y), bob = Math.round(Math.sin(timeSec * 3.5) * 3);
  c.save();
  if (g.sealed) c.globalAlpha = 0.45;
  c.fillStyle = 'rgba(0,0,0,0.45)';
  c.beginPath(); c.ellipse(x, y + vis.radius - 4, vis.radius * 0.9, vis.radius * 0.4, 0, 0, Math.PI * 2); c.fill();

  if (g.id === 'primordial_king') {
    c.fillStyle = g.phase === 3 ? 'rgba(239,68,68,0.34)' : 'rgba(147,51,234,0.28)';
    c.beginPath(); c.arc(x, y - 10, 68 + Math.sin(timeSec * 6) * 5, 0, Math.PI * 2); c.fill();
    px(c, x - 56, y - 24 + bob, 18, 56, '#090d16'); px(c, x + 38, y - 24 + bob, 18, 56, '#090d16');
    px(c, x - 50, y - 18 + bob, 4, 44, g.phase === 3 ? '#ef4444' : '#a855f7');
    px(c, x + 46, y - 18 + bob, 4, 44, g.phase === 3 ? '#ef4444' : '#a855f7');
    px(c, x - 38, y - 42 + bob, 76, 82, '#090d16'); px(c, x - 34, y - 38 + bob, 68, 74, '#18181b');
    ['#f97316', '#22c55e', '#a855f7', '#38bdf8', '#ef4444'].forEach((col, i) => {
      px(c, x - 24 + i * 11, y - 14 + bob, 8, 12, i === 0 || g.phase >= 2 ? col : '#334155');
    });
    px(c, x - 20, y - 70 + bob, 40, 30, '#090d16');
    px(c, x - 12, y - 58 + bob, 8, 5, '#ffffff'); px(c, x + 4, y - 58 + bob, 8, 5, '#ffffff');
    const spread = g.phase === 3 ? 18 : 0;
    for (let i = -2; i <= 2; i += 1) {
      const cxOff = i * (9 + spread * 0.4) + (g.phase === 3 ? Math.cos(timeSec * 5 + i) * 6 : 0);
      const cyOff = -82 + bob - Math.abs(i) * 2 + Math.sin(timeSec * 4 + i) * 4;
      px(c, x + cxOff - 3, y + cyOff, 6, 10, '#52525b'); px(c, x + cxOff - 2, y + cyOff, 4, 4, '#facc15');
    }
  } else if (g.id === 'guardian_stone_golem') {
    px(c, x - 34, y - 34 + bob, 68, 68, g.stoneSkin ? '#94a3b8' : '#44403c');
    px(c, x - 28, y - 28 + bob, 56, 56, '#57534e');
    px(c, x - 14, y - 14 + bob, 28, 28, g.coreExposed ? '#fef08a' : '#a855f7');
    px(c, x - 24, y - 36 + bob, 10, 14, '#a855f7'); px(c, x + 16, y - 32 + bob, 10, 14, '#f97316');
  } else if (g.id === 'guardian_venomfang') {
    for (let l = -1; l <= 1; l += 1) px(c, x - 44, y + l * 12, 88, 5, '#1e1b4b');
    px(c, x - 26, y - 24 + bob, 52, 46, '#3b0764'); px(c, x - 18, y - 16 + bob, 36, 30, '#15803d');
    px(c, x - 10, y - 10 + bob, 6, 6, '#bef264'); px(c, x + 4, y - 10 + bob, 6, 6, '#bef264');
  } else if (g.id === 'guardian_marsh_witch') {
    c.fillStyle = 'rgba(168,85,247,0.28)'; c.beginPath(); c.arc(x, y, 42, 0, Math.PI * 2); c.fill();
    px(c, x - 18, y - 24 + bob, 36, 48, '#2e1065'); px(c, x - 22, y - 28 + bob, 44, 8, '#581c87');
    px(c, x - 12, y - 48 + bob, 24, 22, '#4c1d95'); px(c, x - 8, y - 12 + bob, 5, 4, '#e879f9'); px(c, x + 3, y - 12 + bob, 5, 4, '#e879f9');
    for (const cl of g.clones || []) { c.save(); c.globalAlpha = 0.55; px(c, cl.x - 16, cl.y - 22, 32, 44, '#581c87'); px(c, cl.x - 6, cl.y - 10, 4, 4, '#e879f9'); px(c, cl.x + 2, cl.y - 10, 4, 4, '#e879f9'); c.restore(); }
  } else if (g.id === 'guardian_forgotten_knight') {
    px(c, x - 26, y - 34 + bob, 52, 66, '#0c4a6e'); px(c, x - 20, y - 28 + bob, 40, 54, '#38bdf8');
    px(c, x - 12, y - 22 + bob, 24, 6, '#e0f2fe'); if (g.shieldUp) px(c, x - 36, y - 24 + bob, 14, 48, '#bae6fd');
    px(c, x + 24, y - 38 + bob, 8, 66, '#e2e8f0');
  } else if (g.id === 'guardian_marsh_devourer') {
    if (g.enraged) { c.fillStyle = 'rgba(239,68,68,0.34)'; c.beginPath(); c.arc(x, y, 56, 0, Math.PI * 2); c.fill(); }
    px(c, x - 38, y - 36 + bob, 76, 72, '#18181b'); px(c, x - 30, y - 28 + bob, 60, 56, '#450a0a');
    px(c, x - 16, y - 16 + bob, 9, 7, '#ef4444'); px(c, x + 7, y - 16 + bob, 9, 7, '#ef4444'); px(c, x - 24, y + 6 + bob, 48, 12, '#dc2626');
  }
  c.restore();
}

export function drawPlayerStallPixel(c, stall, timeSec) {
  const x = Math.round(stall.x), y = Math.round(stall.y);
  px(c, x - 32, y + 8, 64, 22, '#3b2416'); px(c, x - 30, y + 10, 60, 6, '#ca8a04');
  for (let i = 0; i < 6; i += 1) px(c, x - 30 + i * 10, y - 36, 10, 10, i % 2 === 0 ? '#0284c7' : '#e0f2fe');
  px(c, x - 30, y - 26, 4, 34, '#78350f'); px(c, x + 26, y - 26, 4, 34, '#78350f');
  for (let i = 0; i < Math.min(5, stall.items?.length || 0); i += 1) {
    px(c, x - 22 + i * 11, y + 12, 6, 6, Math.sin(timeSec * 5 + i) > 0 ? '#fef08a' : '#38bdf8');
  }
}

export function drawRegionOverlaysAndSigns(ctx, toScreenX, toScreenY, cssW, cssH, state, nowMs) {
  for (const g of state.worldBosses?.guardians || []) {
    if (!g.alive) continue;
    const vis = GUARDIAN_VISUALS[g.id] || { radius: 36, name: g.name };
    const sx = toScreenX(g.x), sy = toScreenY(g.y - vis.radius - 26);
    if (sx < -160 || sx > cssW + 160 || sy < -80 || sy > cssH + 80) continue;
    const barW = g.id === 'primordial_king' ? 140 : 96, ratio = Math.max(0, Math.min(1, g.hp / Math.max(1, g.maxHp)));
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)'; ctx.fillRect(sx - barW / 2 - 2, sy - 2, barW + 4, 11);
    ctx.fillStyle = g.sealed ? '#64748b' : g.id === 'primordial_king' ? '#f43f5e' : getHpBarColor(ratio);
    ctx.fillRect(sx - barW / 2, sy, barW * ratio, 7);
    ctx.font = 'bold 12px "Courier New", monospace'; ctx.textAlign = 'center';
    const tag = g.sealed ? `${vis.name} [SEALED]` : g.id === 'primordial_king' ? `${vis.name} · PHASE ${g.phase} (${g.hp}/${g.maxHp})` : `${vis.name} (${g.hp}/${g.maxHp})`;
    ctx.fillStyle = '#000'; ctx.fillText(tag, sx + 1, sy - 6);
    ctx.fillStyle = g.sealed ? '#94a3b8' : g.id === 'primordial_king' ? '#fda4af' : '#fef08a'; ctx.fillText(tag, sx, sy - 7);
    const st = g.coreExposed ? 'CORE EXPOSED (+55% DMG!)' : g.stoneSkin ? 'STONE SKIN (-60%)' : g.shieldUp ? 'IRON FORTRESS' : g.enraged ? 'ENRAGED!' : '';
    if (st) { ctx.font = 'bold 10px "Courier New", monospace'; ctx.fillStyle = g.coreExposed ? '#4ade80' : '#fca5a5'; ctx.fillText(st, sx, sy - 20); }
  }

  const altar = state.worldBosses?.altar || { socketedGems: [], throneOpen: false, portalOpen: false };
  const alX = toScreenX(ANCIENT_SEAL_ALTAR.x), alY = toScreenY(ANCIENT_SEAL_ALTAR.y - 84);
  if (alX >= -140 && alX <= cssW + 140 && alY >= -40 && alY <= cssH + 40) {
    ctx.font = 'bold 11.5px "Courier New", monospace'; ctx.textAlign = 'center';
    const txt = altar.throneOpen ? 'ANCIENT SEAL BROKEN · ENTER THE HOLLOW THRONE' : `ANCIENT SEAL ALTAR (${altar.socketedGems.length}/5 GEMS) · PRESS E`;
    const w = ctx.measureText(txt).width + 16;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)'; ctx.fillRect(alX - w / 2, alY - 14, w, 19);
    ctx.strokeStyle = altar.throneOpen ? '#4ade80' : '#facc15'; ctx.strokeRect(alX - w / 2, alY - 14, w, 19);
    ctx.fillStyle = altar.throneOpen ? '#bbf7d0' : '#fef08a'; ctx.fillText(txt, alX, alY - 1);
  }

  if (altar.portalOpen) {
    const pxPos = toScreenX(HOLLOW_THRONE.portal.x), pyPos = toScreenY(HOLLOW_THRONE.portal.y - 82);
    if (pxPos >= -140 && pxPos <= cssW + 140 && pyPos >= -40 && pyPos <= cssH + 40) {
      ctx.font = 'bold 12px "Courier New", monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#bae6fd';
      ctx.fillText('PORTAL: THE FORGOTTEN CONTINENT (ACT II)', pxPos, pyPos);
    }
  }

  for (const stall of state.stalls || []) {
    const sx = toScreenX(stall.x), sy = toScreenY(stall.y - 44);
    if (sx < -120 || sx > cssW + 120 || sy < -40 || sy > cssH + 40) continue;
    const label = `🏪 ${stall.title} (${stall.items.length})`;
    ctx.font = 'bold 10.5px "Courier New", monospace'; ctx.textAlign = 'center';
    const w = ctx.measureText(label).width + 12;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)'; ctx.fillRect(sx - w / 2, sy - 13, w, 17);
    ctx.strokeStyle = '#38bdf8'; ctx.strokeRect(sx - w / 2, sy - 13, w, 17);
    ctx.fillStyle = '#e0f2fe'; ctx.fillText(label, sx, sy - 1);
  }

  for (const br of BRIDGES) {
    const bx = toScreenX(br.x + br.w / 2), by = toScreenY(br.y - 12);
    if (bx < -120 || bx > cssW + 120 || by < -40 || by > cssH + 40) continue;
    ctx.font = 'bold 11px "Courier New", monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = '#0f172a'; ctx.fillText(br.name.toUpperCase(), bx + 1, by + 1);
    ctx.fillStyle = br.trim; ctx.fillText(br.name.toUpperCase(), bx, by);
  }

  const EMOTE_ICON = { wave: '👋 Wave!', dance: '💃 Dance!', cheer: '🎉 Cheer!', sit: '🪑 Sitting', laugh: '😂 Haha!' };
  const drawEmote = (wx, wy, emoteKey) => {
    if (!emoteKey || !EMOTE_ICON[emoteKey]) return;
    const sx = toScreenX(wx), sy = toScreenY(wy - 48) + Math.sin(nowMs / 220) * 3;
    ctx.font = 'bold 11px "Courier New", monospace'; ctx.textAlign = 'center';
    const txt = EMOTE_ICON[emoteKey], w = ctx.measureText(txt).width + 12;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)'; ctx.fillRect(sx - w / 2, sy - 13, w, 17);
    ctx.strokeStyle = '#facc15'; ctx.strokeRect(sx - w / 2, sy - 13, w, 17);
    ctx.fillStyle = '#fef08a'; ctx.fillText(txt, sx, sy - 1);
  };
  if (state.localEmote) drawEmote(state.player.x + 16, state.player.y, state.localEmote);
  for (const rp of state.remotePlayers.values()) if (rp.emote && !rp.dead && !rp.invisible) drawEmote((rp.renderX ?? rp.x) + 16, rp.renderY ?? rp.y, rp.emote);
}

export function drawHollowMireFogVignette(ctx, cssW, cssH, state, timeSec) {
  if (!state.isLoggedIn || state.isDead || state.isDying || state.inActiveDuel) return;
  const regId = getRegionAt(state.player.x + 16, state.player.y + 20);
  if (regId === 'hollow_mire') {
    const fogStrength = 0.65 + Math.sin(timeSec * 0.9) * 0.14;
    const grad = ctx.createRadialGradient(cssW / 2, cssH / 2, Math.min(cssW, cssH) * 0.16, cssW / 2, cssH / 2, Math.max(cssW, cssH) * 0.52);
    grad.addColorStop(0, 'rgba(30, 15, 48, 0)');
    grad.addColorStop(1, `rgba(24, 10, 42, ${fogStrength.toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cssW, cssH);
  } else if (regId === 'frozen_kingdom') {
    const grad = ctx.createRadialGradient(cssW / 2, cssH / 2, Math.min(cssW, cssH) * 0.34, cssW / 2, cssH / 2, Math.max(cssW, cssH) * 0.72);
    grad.addColorStop(0, 'rgba(186, 230, 253, 0)');
    grad.addColorStop(1, 'rgba(125, 211, 252, 0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cssW, cssH);
  }
}
