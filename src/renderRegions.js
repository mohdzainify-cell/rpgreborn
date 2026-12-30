import {
  ANCIENT_SEAL_ALTAR,
  BRIDGES,
  GUARDIAN_VISUALS,
  HOLLOW_THRONE,
  REGIONS,
  getRegionAt,
  rectContains,
} from './worldRegions.js';
import { getHpBarColor } from './gameData.js';
import { hash2D, px } from './renderWorldObjects.js';

// Draws the 5 Lost Regions' custom terrain & the 5 Grand Bridges
export function drawLostRegionsTerrain(c, minX, minY, maxX, maxY, state, timeSec) {
  // 1. Render visible biome chunks for all 5 Lost Regions
  for (const reg of Object.values(REGIONS)) {
    for (const b of reg.bounds) {
      if (b.x + b.w < minX || b.x > maxX || b.y + b.h < minY || b.y > maxY) continue;
      const vx0 = Math.max(b.x, Math.floor(minX));
      const vy0 = Math.max(b.y, Math.floor(minY));
      const vx1 = Math.min(b.x + b.w, Math.ceil(maxX));
      const vy1 = Math.min(b.y + b.h, Math.ceil(maxY));
      px(c, vx0, vy0, vx1 - vx0, vy1 - vy0, reg.groundBase);

      // Biome border cliff/edge trim
      px(c, b.x, b.y, b.w, 6, reg.themeColor);
      px(c, b.x, b.y + b.h - 6, b.w, 6, reg.themeColor);
      px(c, b.x, b.y, 6, b.h, reg.themeColor);
      px(c, b.x + b.w - 6, b.y, 6, b.h, reg.themeColor);

      // Textured terrain patches & biome landmarks
      const cell = 128;
      const cx0 = Math.max(Math.floor(b.x / cell), Math.floor(vx0 / cell));
      const cy0 = Math.max(Math.floor(b.y / cell), Math.floor(vy0 / cell));
      const cx1 = Math.min(Math.floor((b.x + b.w) / cell), Math.ceil(vx1 / cell));
      const cy1 = Math.min(Math.floor((b.y + b.h) / cell), Math.ceil(vy1 / cell));

      for (let cy = cy0; cy <= cy1; cy += 1) {
        for (let cx = cx0; cx <= cx1; cx += 1) {
          const seed = hash2D(cx * 4.3, cy * 5.7);
          const wx = cx * cell + Math.floor(hash2D(cx + 3, cy) * 60) + 20;
          const wy = cy * cell + Math.floor(hash2D(cx, cy + 7) * 60) + 20;
          const col = reg.groundPal[Math.floor(seed * reg.groundPal.length) % reg.groundPal.length];
          px(c, wx - 28, wy - 20, 56, 40, col);

          if (reg.id === 'shattered_highlands' && seed > 0.58) {
            // Glowing orange crystals & cracked rock pathways
            px(c, wx - 6, wy - 10, 12, 14, '#7c2d12');
            px(c, wx - 4, wy - 12, 8, 12, '#f97316');
            px(c, wx - 1, wy - 10, 3, 6, '#fed7aa');
          } else if (reg.id === 'venomwood' && seed > 0.54) {
            // Giant spider webs & glowing toxic puddles
            px(c, wx - 14, wy - 8, 28, 16, '#14532d');
            px(c, wx - 10, wy - 5, 20, 10, '#22c55e');
            if (seed > 0.78) {
              px(c, wx - 18, wy - 16, 36, 2, 'rgba(226,232,240,0.45)');
              px(c, wx - 2, wy - 26, 2, 26, 'rgba(226,232,240,0.45)');
            }
          } else if (reg.id === 'hollow_mire' && seed > 0.56) {
            // Purple mist pools & ruined shrine tiles
            px(c, wx - 16, wy - 10, 32, 20, '#3b0764');
            px(c, wx - 10, wy - 6, 20, 12, 'rgba(192,132,252,0.35)');
          } else if (reg.id === 'frozen_kingdom' && seed > 0.52) {
            // Frozen lake ice sheets & snow drifts
            px(c, wx - 22, wy - 14, 44, 28, '#38bdf8');
            px(c, wx - 18, wy - 10, 36, 20, '#7dd3fc');
            px(c, wx - 12, wy - 8, 14, 4, '#e0f2fe');
          } else if (reg.id === 'ashen_wastes' && seed > 0.55) {
            // Volcanic lava cracks & red crystals
            px(c, wx - 18, wy - 3, 36, 6, '#7f1d1d');
            px(c, wx - 14, wy - 1, 28, 2, Math.sin(timeSec * 4 + wx) > 0 ? '#facc15' : '#ef4444');
          }
        }
      }

      // Guardian Arena Floor
      const ar = reg.arena;
      if (ar.x + ar.w >= minX && ar.x <= maxX && ar.y + ar.h >= minY && ar.y <= maxY) {
        px(c, ar.x, ar.y, ar.w, ar.h, 'rgba(15, 23, 42, 0.45)');
        px(c, ar.x, ar.y, ar.w, 6, reg.accentColor);
        px(c, ar.x, ar.y + ar.h - 6, ar.w, 6, reg.accentColor);
        px(c, ar.x, ar.y, 6, ar.h, reg.accentColor);
        px(c, ar.x + ar.w - 6, ar.y, 6, ar.h, reg.accentColor);
      }
    }
  }

  // 2. Render the 5 Grand Bridges linking the Mainland to the 5 Lost Regions
  for (const br of BRIDGES) {
    if (br.x + br.w < minX || br.x > maxX || br.y + br.h < minY || br.y > maxY) continue;
    px(c, br.x - 4, br.y - 4, br.w + 8, br.h + 8, '#0f172a');
    px(c, br.x, br.y, br.w, br.h, br.deck);

    if (br.dir === 'horizontal') {
      px(c, br.x, br.y, br.w, 12, br.trim);
      px(c, br.x, br.y + br.h - 12, br.w, 12, br.trim);
      for (let x = br.x + 14; x < br.x + br.w - 10; x += 24) {
        px(c, x, br.y + 14, 4, br.h - 28, 'rgba(15, 23, 42, 0.35)');
      }
    } else {
      px(c, br.x, br.y, 12, br.h, br.trim);
      px(c, br.x + br.w - 12, br.y, 12, br.h, br.trim);
      for (let y = br.y + 14; y < br.y + br.h - 10; y += 24) {
        px(c, br.x + 14, y, br.w - 28, 4, 'rgba(15, 23, 42, 0.35)');
      }
    }
    // Glowing bridge torches on all 4 corners
    const glow = Math.sin(timeSec * 8) > 0 ? '#fef08a' : br.color;
    for (const [tx, ty] of [
      [br.x + 8, br.y + 8],
      [br.x + br.w - 16, br.y + 8],
      [br.x + 8, br.y + br.h - 16],
      [br.x + br.w - 16, br.y + br.h - 16],
    ]) {
      px(c, tx, ty, 8, 8, '#1e293b');
      px(c, tx + 2, ty + 2, 4, 4, glow);
    }
  }
}

// Draws locked progression gates & biome objectives (Watchtowers, Web Nests, Shrines, Frozen Gates, Obelisks)
export function drawRegionGatesAndObjectives(c, minX, minY, maxX, maxY, state, timeSec) {
  const regionStates = state.worldBosses?.regions || {};
  for (const reg of Object.values(REGIONS)) {
    const rState = regionStates[reg.id];
    const gateOpen = Boolean(rState?.gateOpen);

    // Draw Locked Gate Barrier
    const g = reg.gate;
    if (!gateOpen && g.x + g.w >= minX && g.x <= maxX && g.y + g.h >= minY && g.y <= maxY) {
      const pulse = 0.72 + Math.sin(timeSec * 5) * 0.2;
      c.save();
      c.globalAlpha = pulse;
      px(c, g.x, g.y, g.w, g.h, '#991b1b');
      px(c, g.x + 6, g.y + 6, Math.max(4, g.w - 12), Math.max(4, g.h - 12), reg.themeColor);
      c.restore();
    }

    // Draw Biome Objectives
    const objs = rState?.objectives || reg.objectives;
    for (const obj of objs) {
      if (obj.x < minX - 60 || obj.x > maxX + 60 || obj.y < minY - 60 || obj.y > maxY + 60) continue;
      const done = Boolean(obj.completed);
      const col = done ? '#4ade80' : reg.themeColor;
      px(c, obj.x - 22, obj.y - 26, 44, 52, '#0f172a');
      px(c, obj.x - 18, obj.y - 22, 36, 44, '#334155');
      px(c, obj.x - 10, obj.y - 14, 20, 20, col);
      px(c, obj.x - 5, obj.y - 9, 10, 10, done ? '#dcfce7' : '#fef08a');
    }
  }
}

// Draws Ancient Seal Altar (5 Gem Sockets) + The Hollow Throne (Abyss, 5 Colored Pillars, Phase Cracks, Portal)
export function drawAncientAltarAndThrone(c, minX, minY, maxX, maxY, state, timeSec) {
  const altarState = state.worldBosses?.altar || { socketedGems: [], throneOpen: false, portalOpen: false };
  const king = (state.worldBosses?.guardians || []).find((g) => g.id === 'primordial_king');
  const phase = king?.phase || 1;

  // 1. Ancient Seal Altar
  const ax = ANCIENT_SEAL_ALTAR.x, ay = ANCIENT_SEAL_ALTAR.y;
  if (ax >= minX - 180 && ax <= maxX + 180 && ay >= minY - 180 && ay <= maxY + 180) {
    c.save();
    c.fillStyle = '#1e1b4b';
    c.beginPath(); c.arc(ax, ay, 72, 0, Math.PI * 2); c.fill();
    c.strokeStyle = altarState.throneOpen ? '#4ade80' : '#facc15';
    c.lineWidth = 4;
    c.stroke();

    // 5 Gem Sockets + Glowing Pathways
    ANCIENT_SEAL_ALTAR.gemOrder.forEach((gemId, idx) => {
      const ang = -Math.PI / 2 + (idx / 5) * Math.PI * 2;
      const gx = ax + Math.cos(ang) * 44;
      const gy = ay + Math.sin(ang) * 44;
      const lit = altarState.socketedGems.includes(gemId) || altarState.throneOpen;
      const col = ANCIENT_SEAL_ALTAR.gemColors[gemId];
      if (lit) {
        c.strokeStyle = col;
        c.lineWidth = 3;
        c.beginPath(); c.moveTo(gx, gy); c.lineTo(ax, ay); c.stroke();
      }
      c.fillStyle = lit ? col : '#0f172a';
      c.beginPath(); c.arc(gx, gy, 11, 0, Math.PI * 2); c.fill();
      c.strokeStyle = col;
      c.lineWidth = 2;
      c.stroke();
    });
    c.restore();
  }

  // 2. Sealed Door to The Hollow Throne
  const hg = HOLLOW_THRONE.gate;
  if (!altarState.throneOpen && hg.x + hg.w >= minX && hg.x <= maxX && hg.y + hg.h >= minY && hg.y <= maxY) {
    px(c, hg.x, hg.y, hg.w, hg.h, '#1e1b4b');
    px(c, hg.x + 8, hg.y + 8, hg.w - 16, hg.h - 16, '#7e22ce');
    px(c, hg.x + 12, hg.y + 15, hg.w - 24, 6, '#facc15');
  }

  // 3. The Hollow Throne Arena (Gigantic Circular Abyss Platform + 5 Colored Broken Pillars)
  const ht = HOLLOW_THRONE.arena;
  if (ht.x + ht.w >= minX && ht.x <= maxX && ht.y + ht.h >= minY && ht.y <= maxY) {
    px(c, ht.x, ht.y, ht.w, ht.h, '#05040a');
    const crackCol = phase === 3 ? '#ef4444' : phase === 2 ? '#a855f7' : '#f97316';

    c.save();
    // Outer ring platform
    c.fillStyle = '#18181b';
    c.beginPath(); c.arc(ht.cx, ht.cy, ht.radius, 0, Math.PI * 2); c.fill();
    c.strokeStyle = crackCol;
    c.lineWidth = 6;
    c.stroke();

    // Raised inner throne platform
    c.fillStyle = '#27272a';
    c.beginPath(); c.arc(ht.cx, ht.cy, 210, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#facc15';
    c.lineWidth = 3;
    c.stroke();

    // 5 Broken Pillars decorated with each Guardian Gem's color
    const pillarColors = ['#f97316', '#22c55e', '#a855f7', '#38bdf8', '#ef4444'];
    for (let i = 0; i < 5; i += 1) {
      const ang = -Math.PI / 2 + (i / 5) * Math.PI * 2;
      const pxPos = ht.cx + Math.cos(ang) * 440;
      const pyPos = ht.cy + Math.sin(ang) * 440;
      // Glowing floor crack radiating to pillar
      c.strokeStyle = phase >= 2 ? pillarColors[i] : crackCol;
      c.lineWidth = 3;
      c.beginPath(); c.moveTo(ht.cx, ht.cy); c.lineTo(pxPos, pyPos); c.stroke();
      px(c, pxPos - 26, pyPos - 38, 52, 68, '#0f172a');
      px(c, pxPos - 22, pyPos - 34, 44, 60, '#3f3f46');
      px(c, pxPos - 10, pyPos - 24, 20, 20, pillarColors[i]);
    }
    c.restore();

    // Giant Portal to The Forgotten Continent after defeating The Primordial King!
    if (altarState.portalOpen) {
      const pt = HOLLOW_THRONE.portal;
      const r = pt.radius + Math.sin(timeSec * 6) * 6;
      c.save();
      const grad = c.createRadialGradient(pt.x, pt.y, 10, pt.x, pt.y, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.45, '#38bdf8');
      grad.addColorStop(0.8, '#a855f7');
      grad.addColorStop(1, 'rgba(244,63,94,0)');
      c.fillStyle = grad;
      c.beginPath(); c.arc(pt.x, pt.y, r, 0, Math.PI * 2); c.fill();
      c.restore();
    }
  }
}

export function drawBiomeHazards(c, minX, minY, maxX, maxY, state, timeSec) {
  const hazards = state.worldBosses?.hazards || [];
  for (const h of hazards) {
    if (h.x + h.radius < minX || h.x - h.radius > maxX || h.y + h.radius < minY || h.y - h.radius > maxY) continue;
    c.save();
    c.fillStyle = h.active ? `${h.color}55` : `${h.color}22`;
    c.beginPath(); c.arc(h.x, h.y, h.radius, 0, Math.PI * 2); c.fill();
    c.strokeStyle = h.active ? h.color : '#fef08a';
    c.lineWidth = h.active ? 3 : 2;
    if (!h.active) c.setLineDash([6, 6]);
    c.stroke();
    if (h.active && Math.sin(timeSec * 12 + h.x) > 0) {
      px(c, h.x - 4, h.y - 4, 8, 8, '#ffffff');
    }
    c.restore();
  }
}

// Draws the 5 Boss Guardians & The 3-Phase Primordial King
export function drawGuardianPixel(c, g, timeSec) {
  if (!g.alive) return;
  const vis = GUARDIAN_VISUALS[g.id] || { color: '#ef4444', accent: '#facc15', radius: 36 };
  const x = Math.round(g.x);
  const y = Math.round(g.y);
  const bob = Math.round(Math.sin(timeSec * 3.5) * 3);

  c.save();
  if (g.sealed) c.globalAlpha = 0.45;

  // Ground shadow
  c.fillStyle = 'rgba(0,0,0,0.45)';
  c.beginPath(); c.ellipse(x, y + vis.radius - 4, vis.radius * 0.9, vis.radius * 0.4, 0, 0, Math.PI * 2); c.fill();

  if (g.id === 'primordial_king') {
    // 3x Player Height — Obsidian Armour, 5 Chest Gems, Floating Stone Crown, Glowing White Eyes
    const auraCol = g.phase === 3 ? 'rgba(239,68,68,0.34)' : 'rgba(147,51,234,0.28)';
    c.fillStyle = auraCol;
    c.beginPath(); c.arc(x, y - 10, 68 + Math.sin(timeSec * 6) * 5, 0, Math.PI * 2); c.fill();

    // Long cracked arms
    px(c, x - 56, y - 24 + bob, 18, 56, '#090d16');
    px(c, x + 38, y - 24 + bob, 18, 56, '#090d16');
    px(c, x - 50, y - 18 + bob, 4, 44, g.phase === 3 ? '#ef4444' : '#a855f7');
    px(c, x + 46, y - 18 + bob, 4, 44, g.phase === 3 ? '#ef4444' : '#a855f7');

    // Massive obsidian torso
    px(c, x - 38, y - 42 + bob, 76, 82, '#090d16');
    px(c, x - 34, y - 38 + bob, 68, 74, '#18181b');
    // 5 Colored Crystals embedded in chest
    const gemCols = ['#f97316', '#22c55e', '#a855f7', '#38bdf8', '#ef4444'];
    gemCols.forEach((col, i) => {
      const active = i === 0 || g.phase >= 2;
      px(c, x - 24 + i * 11, y - 14 + bob, 8, 12, active ? col : '#334155');
    });

    // Head & Bright White Eyes
    px(c, x - 20, y - 70 + bob, 40, 30, '#090d16');
    px(c, x - 12, y - 58 + bob, 8, 5, '#ffffff');
    px(c, x + 4, y - 58 + bob, 8, 5, '#ffffff');

    // Floating Crown (shatters & orbits in Phase 3!)
    const crownSpread = g.phase === 3 ? 18 : 0;
    for (let i = -2; i <= 2; i += 1) {
      const cxOff = i * (9 + crownSpread * 0.4) + (g.phase === 3 ? Math.cos(timeSec * 5 + i) * 6 : 0);
      const cyOff = -82 + bob - Math.abs(i) * 2 + Math.sin(timeSec * 4 + i) * 4;
      px(c, x + cxOff - 3, y + cyOff, 6, 10, '#52525b');
      px(c, x + cxOff - 2, y + cyOff, 4, 4, '#facc15');
    }
  } else if (g.id === 'guardian_stone_golem') {
    px(c, x - 34, y - 34 + bob, 68, 68, g.stoneSkin ? '#94a3b8' : '#44403c');
    px(c, x - 28, y - 28 + bob, 56, 56, '#57534e');
    px(c, x - 14, y - 14 + bob, 28, 28, g.coreExposed ? '#fef08a' : '#a855f7');
    px(c, x - 24, y - 36 + bob, 10, 14, '#a855f7');
    px(c, x + 16, y - 32 + bob, 10, 14, '#f97316');
  } else if (g.id === 'guardian_venomfang') {
    for (let l = -1; l <= 1; l += 1) {
      px(c, x - 44, y + l * 12, 88, 5, '#1e1b4b');
    }
    px(c, x - 26, y - 24 + bob, 52, 46, '#3b0764');
    px(c, x - 18, y - 16 + bob, 36, 30, '#15803d');
    px(c, x - 10, y - 10 + bob, 6, 6, '#bef264');
    px(c, x + 4, y - 10 + bob, 6, 6, '#bef264');
  } else if (g.id === 'guardian_marsh_witch') {
    c.fillStyle = 'rgba(168,85,247,0.28)';
    c.beginPath(); c.arc(x, y, 42, 0, Math.PI * 2); c.fill();
    px(c, x - 18, y - 24 + bob, 36, 48, '#2e1065');
    px(c, x - 22, y - 28 + bob, 44, 8, '#581c87');
    px(c, x - 12, y - 48 + bob, 24, 22, '#4c1d95');
    px(c, x - 8, y - 12 + bob, 5, 4, '#e879f9');
    px(c, x + 3, y - 12 + bob, 5, 4, '#e879f9');
    // Draw illusions (Shadow Clones)
    for (const cl of g.clones || []) {
      c.save(); c.globalAlpha = 0.55;
      px(c, cl.x - 16, cl.y - 22, 32, 44, '#581c87');
      px(c, cl.x - 6, cl.y - 10, 4, 4, '#e879f9');
      px(c, cl.x + 2, cl.y - 10, 4, 4, '#e879f9');
      c.restore();
    }
  } else if (g.id === 'guardian_forgotten_knight') {
    px(c, x - 26, y - 34 + bob, 52, 66, '#0c4a6e');
    px(c, x - 20, y - 28 + bob, 40, 54, '#38bdf8');
    px(c, x - 12, y - 22 + bob, 24, 6, '#e0f2fe');
    if (g.shieldUp) {
      px(c, x - 36, y - 24 + bob, 14, 48, '#bae6fd');
    }
    px(c, x + 24, y - 38 + bob, 8, 66, '#e2e8f0');
  } else if (g.id === 'guardian_marsh_devourer') {
    if (g.enraged) {
      c.fillStyle = 'rgba(239,68,68,0.34)';
      c.beginPath(); c.arc(x, y, 56, 0, Math.PI * 2); c.fill();
    }
    px(c, x - 38, y - 36 + bob, 76, 72, '#18181b');
    px(c, x - 30, y - 28 + bob, 60, 56, '#450a0a');
    px(c, x - 16, y - 16 + bob, 9, 7, '#ef4444');
    px(c, x + 7, y - 16 + bob, 9, 7, '#ef4444');
    px(c, x - 24, y + 6 + bob, 48, 12, '#dc2626');
  }
  c.restore();
}

// Draws an online Player Stall behind a Safe Town counter
export function drawPlayerStallPixel(c, stall, timeSec) {
  const x = Math.round(stall.x);
  const y = Math.round(stall.y);
  px(c, x - 32, y + 8, 64, 22, '#3b2416');
  px(c, x - 30, y + 10, 60, 6, '#ca8a04');
  // Striped stall awning
  for (let i = 0; i < 6; i += 1) {
    px(c, x - 30 + i * 10, y - 36, 10, 10, i % 2 === 0 ? '#0284c7' : '#e0f2fe');
  }
  px(c, x - 30, y - 26, 4, 34, '#78350f');
  px(c, x + 26, y - 26, 4, 34, '#78350f');
  // Display item glints on counter
  const count = Math.min(5, stall.items?.length || 0);
  for (let i = 0; i < count; i += 1) {
    const ix = x - 22 + i * 11;
    px(c, ix, y + 12, 6, 6, Math.sin(timeSec * 5 + i) > 0 ? '#fef08a' : '#38bdf8');
  }
}

// Screen-space labels, Guardian Boss HP bars, Altar prompt, Stall signs & Emote bubbles
export function drawRegionOverlaysAndSigns(ctx, toScreenX, toScreenY, cssW, cssH, state, nowMs) {
  // 1. Guardian & Primordial King overhead HP bars + trait tags
  for (const g of state.worldBosses?.guardians || []) {
    if (!g.alive) continue;
    const vis = GUARDIAN_VISUALS[g.id] || { radius: 36, name: g.name };
    const sx = toScreenX(g.x);
    const sy = toScreenY(g.y - vis.radius - 26);
    if (sx < -160 || sx > cssW + 160 || sy < -80 || sy > cssH + 80) continue;

    const barW = g.id === 'primordial_king' ? 140 : 96;
    const ratio = Math.max(0, Math.min(1, g.hp / Math.max(1, g.maxHp)));
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.fillRect(sx - barW / 2 - 2, sy - 2, barW + 4, 11);
    ctx.fillStyle = g.sealed ? '#64748b' : g.id === 'primordial_king' ? '#f43f5e' : getHpBarColor(ratio);
    ctx.fillRect(sx - barW / 2, sy, barW * ratio, 7);

    ctx.font = 'bold 12px "Courier New", monospace';
    ctx.textAlign = 'center';
    const tag = g.sealed
      ? `${vis.name} [SEALED]`
      : g.id === 'primordial_king'
        ? `${vis.name} · PHASE ${g.phase} (${g.hp}/${g.maxHp})`
        : `${vis.name} (${g.hp}/${g.maxHp})`;
    ctx.fillStyle = '#000';
    ctx.fillText(tag, sx + 1, sy - 6);
    ctx.fillStyle = g.sealed ? '#94a3b8' : g.id === 'primordial_king' ? '#fda4af' : '#fef08a';
    ctx.fillText(tag, sx, sy - 7);

    const status = g.coreExposed ? 'CORE EXPOSED (+55% DMG!)' : g.stoneSkin ? 'STONE SKIN (-60%)' : g.shieldUp ? 'IRON FORTRESS' : g.enraged ? 'ENRAGED!' : '';
    if (status) {
      ctx.font = 'bold 10px "Courier New", monospace';
      ctx.fillStyle = g.coreExposed ? '#4ade80' : '#fca5a5';
      ctx.fillText(status, sx, sy - 20);
    }
  }

  // 2. Ancient Seal Altar floating sign
  const altar = state.worldBosses?.altar || { socketedGems: [], throneOpen: false, portalOpen: false };
  const alX = toScreenX(ANCIENT_SEAL_ALTAR.x);
  const alY = toScreenY(ANCIENT_SEAL_ALTAR.y - 84);
  if (alX >= -140 && alX <= cssW + 140 && alY >= -40 && alY <= cssH + 40) {
    ctx.font = 'bold 11.5px "Courier New", monospace';
    ctx.textAlign = 'center';
    const txt = altar.throneOpen
      ? 'ANCIENT SEAL BROKEN · ENTER THE HOLLOW THRONE'
      : `ANCIENT SEAL ALTAR (${altar.socketedGems.length}/5 GEMS) · PRESS E`;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    const w = ctx.measureText(txt).width + 16;
    ctx.fillRect(alX - w / 2, alY - 14, w, 19);
    ctx.strokeStyle = altar.throneOpen ? '#4ade80' : '#facc15';
    ctx.strokeRect(alX - w / 2, alY - 14, w, 19);
    ctx.fillStyle = altar.throneOpen ? '#bbf7d0' : '#fef08a';
    ctx.fillText(txt, alX, alY - 1);
  }

  // 3. Portal to The Forgotten Continent sign
  if (altar.portalOpen) {
    const pxPos = toScreenX(HOLLOW_THRONE.portal.x);
    const pyPos = toScreenY(HOLLOW_THRONE.portal.y - 82);
    if (pxPos >= -140 && pxPos <= cssW + 140 && pyPos >= -40 && pyPos <= cssH + 40) {
      ctx.font = 'bold 12px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#bae6fd';
      ctx.fillText('PORTAL: THE FORGOTTEN CONTINENT (ACT II)', pxPos, pyPos);
    }
  }

  // 4. Safe Town Player Stall signs
  for (const stall of state.stalls || []) {
    const sx = toScreenX(stall.x);
    const sy = toScreenY(stall.y - 44);
    if (sx < -120 || sx > cssW + 120 || sy < -40 || sy > cssH + 40) continue;
    const label = `🏪 ${stall.title} (${stall.items.length})`;
    ctx.font = 'bold 10.5px "Courier New", monospace';
    ctx.textAlign = 'center';
    const w = ctx.measureText(label).width + 12;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fillRect(sx - w / 2, sy - 13, w, 17);
    ctx.strokeStyle = '#38bdf8';
    ctx.strokeRect(sx - w / 2, sy - 13, w, 17);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText(label, sx, sy - 1);
  }

  // 5. Bridge signs
  for (const br of BRIDGES) {
    const bx = toScreenX(br.x + br.w / 2);
    const by = toScreenY(br.y - 12);
    if (bx < -120 || bx > cssW + 120 || by < -40 || by > cssH + 40) continue;
    ctx.font = 'bold 10.5px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = br.trim;
    ctx.fillText(br.name.toUpperCase(), bx, by);
  }

  // 6. Emote bubbles above players
  const EMOTE_ICON = { wave: '👋 Wave!', dance: '💃 Dance!', cheer: '🎉 Cheer!', sit: '🪑 Sitting', laugh: '😂 Haha!' };
  const drawEmote = (wx, wy, emoteKey) => {
    if (!emoteKey || !EMOTE_ICON[emoteKey]) return;
    const sx = toScreenX(wx);
    const sy = toScreenY(wy - 48) + Math.sin(nowMs / 220) * 3;
    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.textAlign = 'center';
    const txt = EMOTE_ICON[emoteKey];
    const w = ctx.measureText(txt).width + 12;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fillRect(sx - w / 2, sy - 13, w, 17);
    ctx.strokeStyle = '#facc15';
    ctx.strokeRect(sx - w / 2, sy - 13, w, 17);
    ctx.fillStyle = '#fef08a';
    ctx.fillText(txt, sx, sy - 1);
  };
  if (state.localEmote) drawEmote(state.player.x + 16, state.player.y, state.localEmote);
  for (const rp of state.remotePlayers.values()) {
    if (rp.emote && !rp.dead && !rp.invisible) drawEmote((rp.renderX ?? rp.x) + 16, rp.renderY ?? rp.y, rp.emote);
  }
}

// Biome atmospheric overlays: Hollow Mire magical fog (visibility reduction) & Frozen Kingdom frost edge
export function drawHollowMireFogVignette(ctx, cssW, cssH, state, timeSec) {
  if (!state.isLoggedIn || state.isDead || state.isDying || state.inActiveDuel) return;
  const regId = getRegionAt(state.player.x + 16, state.player.y + 20);
  if (regId === 'hollow_mire') {
    const fogStrength = 0.68 + Math.sin(timeSec * 0.9) * 0.14;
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
