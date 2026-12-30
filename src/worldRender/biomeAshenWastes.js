import { ANCIENT_SEAL_ALTAR, HOLLOW_THRONE, REGIONS } from '../gameData.js';
import { hash2D, px } from '../renderWorldObjects.js';
import { drawCliffPlateauEdges } from './wilderness.js';

function drawObsidianRoad(c, x1, y1, x2, y2, width, minX, minY, maxX, maxY, timeSec) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(dist / 28));
  const half = width / 2;

  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const rx = Math.round(x1 + dx * t);
    const ry = Math.round(y1 + dy * t);
    if (rx + half < minX || rx - half > maxX || ry + half < minY || ry - half > maxY) continue;

    px(c, rx - half - 4, ry - half - 4, width + 8, width + 8, '#090707');
    px(c, rx - half, ry - half, width, width, '#291c1c');
    px(c, rx - half + 6, ry - half + 6, width - 12, width - 12, '#3b2626');
    if (i % 3 === 0) {
      const ember = Math.sin(timeSec * 4 + i) > 0 ? '#f97316' : '#dc2626';
      px(c, rx - 10, ry - 1, 20, 2, ember);
    }
  }
}

function drawAshenScenery(c, wx, wy, s1, s2, timeSec) {
  if (s1 > 0.78) {
    // Pulsing Volcanic Magma Fissure with Molten Crust & Rising Sparks
    px(c, wx - 32, wy - 9, 64, 18, '#140808');
    px(c, wx - 28, wy - 6, 56, 12, '#7f1d1d');
    const hot = Math.sin(timeSec * 5 + wx * 0.08) > 0;
    px(c, wx - 22, wy - 3, 44, 6, hot ? '#ef4444' : '#dc2626');
    px(c, wx - 14, wy - 1, 28, 3, hot ? '#facc15' : '#f97316');
    if (hot) px(c, wx - 6, wy - 1, 10, 2, '#fef9c3');
    const sparkY = wy - 8 - Math.round((timeSec * 22 + wx) % 16);
    px(c, wx + 4, sparkY, 2, 2, '#fef08a');
  } else if (s1 > 0.58) {
    // Jagged Obsidian Volcanic Spire with Glowing Crimson Vein
    px(c, wx - 16, wy + 8, 32, 10, 'rgba(0, 0, 0, 0.45)');
    px(c, wx - 14, wy - 20, 28, 32, '#09070a');
    px(c, wx - 11, wy - 28, 22, 36, '#18181b');
    px(c, wx - 8, wy - 32, 14, 12, '#27272a');
    px(c, wx - 6, wy - 26, 4, 24, '#3f3f46');
    // Glowing crimson corruption vein
    const pulse = Math.sin(timeSec * 4.2 + wy * 0.05) > 0;
    px(c, wx - 2, wy - 22, 4, 18, '#dc2626');
    px(c, wx - 1, wy - 18, 2, 10, pulse ? '#fca5a5' : '#f97316');
  } else if (s1 > 0.36) {
    // Scorched Basalt Ruin Slabs & Charred Ribcage / Ash Mound
    px(c, wx - 20, wy - 10, 40, 20, '#1c1515');
    px(c, wx - 17, wy - 8, 16, 9, '#332929');
    px(c, wx + 2, wy - 6, 15, 10, '#292020');
    px(c, wx - 15, wy - 8, 14, 2, '#524343');
    if (s2 > 0.55) {
      // Bleached charred rib bones sticking out of the ash
      px(c, wx - 8, wy - 12, 3, 10, '#a8a29e');
      px(c, wx - 2, wy - 14, 3, 12, '#d6d3d1');
      px(c, wx + 4, wy - 11, 3, 9, '#a8a29e');
    }
  } else if (s1 > 0.18) {
    // Cracked Volcanic Crust with Smoldering Vent
    px(c, wx - 10, wy - 5, 20, 10, '#261818');
    px(c, wx - 4, wy - 2, 8, 4, '#991b1b');
    px(c, wx - 2, wy - 1, 4, 2, '#f97316');
  } else {
    // Drifting glowing ash ember
    const ey = wy - Math.round((timeSec * 16 + wx) % 20);
    px(c, wx, ey, 3, 3, '#fb923c');
    px(c, wx + 1, ey, 1, 1, '#fef08a');
  }
}

function drawCorruptedObeliskObjective(c, obj, completed, timeSec) {
  const x = Math.round(obj.x);
  const y = Math.round(obj.y);
  const col = completed ? '#4ade80' : '#ef4444';
  const hi = completed ? '#dcfce7' : '#fef08a';

  // Glowing volcanic summoning base
  c.save();
  c.fillStyle = `${col}2a`;
  c.beginPath(); c.arc(x, y, 56, 0, Math.PI * 2); c.fill();
  c.strokeStyle = col;
  c.lineWidth = 2.5;
  c.beginPath(); c.arc(x, y, 48, 0, Math.PI * 2); c.stroke();
  c.restore();

  px(c, x - 30, y - 12, 60, 34, '#09070a');
  px(c, x - 26, y - 8, 52, 26, '#27272a');
  px(c, x - 24, y - 8, 48, 3, '#52525b');

  // Towering Obsidian Monolith Obelisk
  px(c, x - 14, y - 58, 28, 66, '#09070a');
  px(c, x - 11, y - 55, 22, 60, '#18181b');
  px(c, x - 8, y - 64, 16, 10, '#27272a');
  px(c, x - 4, y - 68, 8, 6, '#3f3f46');

  // Glowing Runic Spine
  const pulse = Math.sin(timeSec * 5 + x) > 0;
  px(c, x - 4, y - 48, 8, 38, col);
  px(c, x - 2, y - 44, 4, 30, pulse ? hi : col);

  // Orbiting Obsidian Shards
  for (let i = 0; i < 2; i += 1) {
    const a = timeSec * 2.5 + i * Math.PI;
    const sx = x + Math.round(Math.cos(a) * 26);
    const sy = y - 34 + Math.round(Math.sin(a) * 10);
    px(c, sx - 3, sy - 5, 6, 10, '#18181b');
    px(c, sx - 1, sy - 3, 2, 6, col);
  }
}

export function drawAshenWastesBiome(c, minX, minY, maxX, maxY, state, timeSec) {
  const reg = REGIONS.ashen_wastes;
  const ar = reg.arena;
  const ht = HOLLOW_THRONE.arena;

  // Render both L-shaped volcanic landmass bounds
  for (const b of reg.bounds) {
    if (b.x + b.w < minX - 80 || b.x > maxX + 80 || b.y + b.h < minY - 80 || b.y > maxY + 80) continue;

    const vx0 = Math.max(b.x, Math.floor(minX));
    const vy0 = Math.max(b.y, Math.floor(minY));
    const vx1 = Math.min(b.x + b.w, Math.ceil(maxX));
    const vy1 = Math.min(b.y + b.h, Math.ceil(maxY));
    px(c, vx0, vy0, vx1 - vx0, vy1 - vy0, reg.groundBase);

    const cell = 94;
    const cx0 = Math.max(Math.floor(b.x / cell), Math.floor(vx0 / cell) - 1);
    const cy0 = Math.max(Math.floor(b.y / cell), Math.floor(vy0 / cell) - 1);
    const cx1 = Math.min(Math.floor((b.x + b.w) / cell), Math.ceil(vx1 / cell) + 1);
    const cy1 = Math.min(Math.floor((b.y + b.h) / cell), Math.ceil(vy1 / cell) + 1);

    for (let cy = cy0; cy <= cy1; cy += 1) {
      for (let cx = cx0; cx <= cx1; cx += 1) {
        const s1 = hash2D(cx * 3.7, cy * 5.3);
        const s2 = hash2D(cx * 6.9 + 5, cy * 2.3 + 9);
        const wx = cx * cell + 18 + Math.floor(hash2D(cx + 9, cy) * 56);
        const wy = cy * cell + 18 + Math.floor(hash2D(cx, cy + 13) * 56);
        if (wx < b.x + 28 || wx > b.x + b.w - 28 || wy < b.y + 28 || wy > b.y + b.h - 28) continue;

        const col = reg.groundPal[Math.floor(s1 * reg.groundPal.length) % reg.groundPal.length];
        px(c, wx - 36, wy - 24, 72, 48, col);
        px(c, wx - 24, wy - 30, 48, 60, col);

        // Keep Boss Arenas & Altar clear
        if (wx >= ar.x - 16 && wx <= ar.x + ar.w + 16 && wy >= ar.y - 16 && wy <= ar.y + ar.h + 16) continue;
        if (wx >= ht.x - 16 && wx <= ht.x + ht.w + 16 && wy >= ht.y - 16 && wy <= ht.y + ht.h + 16) continue;
        if (Math.hypot(wx - ANCIENT_SEAL_ALTAR.x, wy - ANCIENT_SEAL_ALTAR.y) < 130) continue;

        drawAshenScenery(c, wx, wy, s1, s2, timeSec);
      }
    }

    // Volcanic Basalt Cliff Plateau Edges
    drawCliffPlateauEdges(
      c,
      b,
      minX,
      minY,
      maxX,
      maxY,
      {
        lipLight: '#ef4444',
        lipMid: '#450a0a',
        rimHighlight: '#fca5a5',
        rockTop: '#3f2e2e',
        rockMid: '#261a1a',
        rockDark: '#171010',
        rockDeep: '#0a0707',
        crackCol: '#7f1d1d',
        vineCol: '#991b1b',
      },
      timeSec
    );
  }

  // Obsidian Highways connecting Bridge -> Obelisks -> Altar & Devourer Gate
  drawObsidianRoad(c, 11060, 5000, 12050, 5520, 58, minX, minY, maxX, maxY, timeSec);
  drawObsidianRoad(c, 12050, 5520, 12440, 4480, 56, minX, minY, maxX, maxY, timeSec);
  drawObsidianRoad(c, 12050, 5520, 12950, 6680, 52, minX, minY, maxX, maxY, timeSec);
  drawObsidianRoad(c, 12950, 6680, 12450, 7940, 56, minX, minY, maxX, maxY, timeSec);
  drawObsidianRoad(c, 8650, 8780, 10350, 8650, 52, minX, minY, maxX, maxY, timeSec);

  // Marsh Devourer's Volcanic Caldera Arena
  if (ar.x + ar.w >= minX - 40 && ar.x <= maxX + 40 && ar.y + ar.h >= minY - 40 && ar.y <= maxY + 40) {
    px(c, ar.x - 8, ar.y - 8, ar.w + 16, ar.h + 16, '#090707');
    px(c, ar.x, ar.y, ar.w, ar.h, '#1c1010');
    c.save();
    // Glowing outer magma moat ring
    c.strokeStyle = '#991b1b';
    c.lineWidth = 14;
    c.beginPath(); c.arc(ar.spawnX, ar.spawnY, 540, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = Math.sin(timeSec * 4) > 0 ? '#f97316' : '#ef4444';
    c.lineWidth = 5;
    c.beginPath(); c.arc(ar.spawnX, ar.spawnY, 540, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#ef4444';
    c.lineWidth = 3;
    c.beginPath(); c.arc(ar.spawnX, ar.spawnY, 220, 0, Math.PI * 2); c.stroke();
    c.restore();
  }

  // 4 Corrupted Obelisk Objectives & Devourer Gate
  const rState = state.worldBosses?.regions?.ashen_wastes;
  const objs = rState?.objectives || reg.objectives;
  for (const obj of objs) {
    if (obj.x >= minX - 90 && obj.x <= maxX + 90 && obj.y >= minY - 90 && obj.y <= maxY + 90) {
      drawCorruptedObeliskObjective(c, obj, Boolean(obj.completed), timeSec);
    }
  }

  const g = reg.gate;
  if (!rState?.gateOpen && g.x + g.w >= minX - 30 && g.x <= maxX + 30 && g.y + g.h >= minY - 30 && g.y <= maxY + 30) {
    const pulse = 0.72 + Math.sin(timeSec * 6) * 0.2;
    c.save();
    c.globalAlpha = pulse;
    px(c, g.x, g.y, g.w, g.h, '#7f1d1d');
    px(c, g.x, g.y + 6, g.w, g.h - 12, '#ef4444');
    px(c, g.x, g.y + 13, g.w, g.h - 26, '#fef08a');
    c.restore();
  }

  // Ancient Seal Altar & The Hollow Throne (Final Boss Chamber)
  drawAncientAltarAndThrone(c, minX, minY, maxX, maxY, state, timeSec);
}

function drawAncientAltarAndThrone(c, minX, minY, maxX, maxY, state, timeSec) {
  const altarState = state.worldBosses?.altar || { socketedGems: [], throneOpen: false, portalOpen: false };
  const king = (state.worldBosses?.guardians || []).find((g) => g.id === 'primordial_king');
  const phase = king?.phase || 1;

  // 1. Ancient Seal Altar (5 Elemental Gem Sockets + Glowing Conduits)
  const ax = ANCIENT_SEAL_ALTAR.x;
  const ay = ANCIENT_SEAL_ALTAR.y;
  if (ax >= minX - 180 && ax <= maxX + 180 && ay >= minY - 180 && ay <= maxY + 180) {
    c.save();
    c.fillStyle = '#09070f';
    c.beginPath(); c.arc(ax, ay, 88, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1e1b4b';
    c.beginPath(); c.arc(ax, ay, 76, 0, Math.PI * 2); c.fill();
    c.strokeStyle = altarState.throneOpen ? '#4ade80' : '#facc15';
    c.lineWidth = 4;
    c.stroke();

    ANCIENT_SEAL_ALTAR.gemOrder.forEach((gemId, idx) => {
      const ang = -Math.PI / 2 + (idx / 5) * Math.PI * 2;
      const gx = ax + Math.cos(ang) * 48;
      const gy = ay + Math.sin(ang) * 48;
      const lit = altarState.socketedGems.includes(gemId) || altarState.throneOpen;
      const col = ANCIENT_SEAL_ALTAR.gemColors[gemId];
      if (lit) {
        c.strokeStyle = col;
        c.lineWidth = 4;
        c.beginPath(); c.moveTo(gx, gy); c.lineTo(ax, ay); c.stroke();
      }
      c.fillStyle = lit ? col : '#0f172a';
      c.beginPath(); c.arc(gx, gy, 13, 0, Math.PI * 2); c.fill();
      c.strokeStyle = col;
      c.lineWidth = 2.5;
      c.stroke();
      if (lit) px(c, gx - 3, gy - 3, 6, 6, '#ffffff');
    });
    c.restore();
  }

  // 2. Sealed Door to The Hollow Throne
  const hg = HOLLOW_THRONE.gate;
  if (!altarState.throneOpen && hg.x + hg.w >= minX && hg.x <= maxX && hg.y + hg.h >= minY && hg.y <= maxY) {
    px(c, hg.x, hg.y, hg.w, hg.h, '#09070f');
    px(c, hg.x + 8, hg.y + 8, hg.w - 16, hg.h - 16, '#581c87');
    px(c, hg.x + 14, hg.y + 15, hg.w - 28, 8, '#facc15');
  }

  // 3. The Hollow Throne Arena (Gigantic Circular Abyss Platform + 5 Elemental Pillars)
  const ht = HOLLOW_THRONE.arena;
  if (ht.x + ht.w >= minX && ht.x <= maxX && ht.y + ht.h >= minY && ht.y <= maxY) {
    px(c, ht.x, ht.y, ht.w, ht.h, '#040308');
    const crackCol = phase === 3 ? '#ef4444' : phase === 2 ? '#a855f7' : '#f97316';

    for (let i = 0; i < 20; i += 1) {
      const fx = ht.x + 80 + ((i * 211) % (ht.w - 160));
      const fy = ht.y + 80 + ((i * 173) % (ht.h - 160)) + Math.round(Math.sin(timeSec * 1.5 + i) * 6);
      px(c, fx, fy, 20, 12, '#1e1b2e');
      px(c, fx + 3, fy + 2, 12, 4, '#312e4a');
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
