import {
  ANCIENT_SEAL_ALTAR,
  ARENA_ZONE,
  BRIDGES,
  GUARDIAN_VISUALS,
  HOLLOW_THRONE,
  MAINLAND_RECT,
  REGIONS,
  SAFE_ZONE,
  WORLD_H,
  WORLD_W,
} from './worldRegions.js';

function drawIllustrativeBase(ctx, w, h, state, nowMs, isFullscreen) {
  const sx = w / WORLD_W;
  const sy = h / WORLD_H;
  const timeSec = nowMs / 1000;

  // Deep ocean / abyssal backdrop with subtle cartography grid
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.1, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  bg.addColorStop(0, '#0f2234');
  bg.addColorStop(0.7, '#091521');
  bg.addColorStop(1, '#040911');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  if (isFullscreen) {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    const step = Math.max(40, Math.round(w / 14));
    for (let gx = step; gx < w; gx += step) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
    }
    for (let gy = step; gy < h; gy += step) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
    }
  }

  // Draw the 5 Lost Regions with illustrative terrain tint & decorative landmarks
  const regionStates = state.worldBosses?.regions || {};
  for (const reg of Object.values(REGIONS)) {
    const rState = regionStates[reg.id];
    for (const b of reg.bounds) {
      const rx = b.x * sx, ry = b.y * sy, rw = b.w * sx, rh = b.h * sy;
      ctx.fillStyle = reg.groundBase;
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeStyle = reg.themeColor;
      ctx.lineWidth = isFullscreen ? 2 : 1;
      ctx.strokeRect(rx, ry, rw, rh);

      // Illustrative biome motifs (mountains, trees, mist rings, snow peaks, lava cracks)
      if (isFullscreen) {
        ctx.save();
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = reg.accentColor;
        if (reg.id === 'shattered_highlands') {
          for (let k = 0; k < 6; k += 1) {
            const mx = rx + rw * (0.2 + (k % 3) * 0.28);
            const my = ry + rh * (0.18 + Math.floor(k / 3) * 0.56);
            ctx.beginPath(); ctx.moveTo(mx, my - 18); ctx.lineTo(mx - 18, my + 14); ctx.lineTo(mx + 18, my + 14); ctx.closePath(); ctx.fill();
          }
        } else if (reg.id === 'venomwood') {
          for (let k = 0; k < 8; k += 1) {
            const tx = rx + rw * (0.12 + k * 0.105);
            const ty = ry + rh * (0.3 + (k % 2) * 0.42);
            ctx.beginPath(); ctx.arc(tx, ty, 13, 0, Math.PI * 2); ctx.fill();
          }
        } else if (reg.id === 'hollow_mire') {
          for (let k = 0; k < 5; k += 1) {
            const sxp = rx + rw * (0.2 + k * 0.16);
            const syp = ry + rh * (0.32 + (k % 2) * 0.36);
            ctx.beginPath(); ctx.ellipse(sxp, syp, 26, 12, 0, 0, Math.PI * 2); ctx.fill();
          }
        } else if (reg.id === 'frozen_kingdom') {
          for (let k = 0; k < 6; k += 1) {
            const fx = rx + rw * (0.18 + k * 0.13);
            const fy = ry + rh * (0.28 + (k % 2) * 0.44);
            ctx.beginPath(); ctx.moveTo(fx, fy - 14); ctx.lineTo(fx + 10, fy); ctx.lineTo(fx, fy + 14); ctx.lineTo(fx - 10, fy); ctx.closePath(); ctx.fill();
          }
        } else if (reg.id === 'ashen_wastes') {
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(rx + rw * 0.15, ry + rh * 0.25);
          ctx.lineTo(rx + rw * 0.45, ry + rh * 0.55);
          ctx.lineTo(rx + rw * 0.85, ry + rh * 0.78);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // Guardian Arena chamber tint
    const ar = reg.arena;
    ctx.fillStyle = rState?.gateOpen ? 'rgba(250, 204, 21, 0.16)' : 'rgba(15, 23, 42, 0.55)';
    ctx.fillRect(ar.x * sx, ar.y * sy, ar.w * sx, ar.h * sy);
    ctx.strokeStyle = rState?.gateOpen ? '#4ade80' : '#ef4444';
    ctx.lineWidth = isFullscreen ? 2 : 1;
    ctx.strokeRect(ar.x * sx, ar.y * sy, ar.w * sx, ar.h * sy);

    // Objective markers on fullscreen map
    if (isFullscreen && rState?.objectives) {
      for (const obj of rState.objectives) {
        const ox = obj.x * sx, oy = obj.y * sy;
        ctx.fillStyle = obj.completed ? '#4ade80' : '#facc15';
        ctx.beginPath();
        ctx.arc(ox, oy, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  }

  // Hollow Throne Chamber (Beyond the Ashen Wastes — revealed clearly when opened or all 5 guardians defeated)
  const altarState = state.worldBosses?.altar || { socketedGems: [], throneOpen: false, portalOpen: false };
  const ht = HOLLOW_THRONE.arena;
  ctx.fillStyle = altarState.throneOpen ? 'rgba(159, 18, 57, 0.42)' : 'rgba(30, 15, 45, 0.65)';
  ctx.fillRect(ht.x * sx, ht.y * sy, ht.w * sx, ht.h * sy);
  ctx.strokeStyle = altarState.throneOpen ? '#f43f5e' : '#a855f7';
  ctx.lineWidth = isFullscreen ? 2.2 : 1;
  ctx.strokeRect(ht.x * sx, ht.y * sy, ht.w * sx, ht.h * sy);

  // Ancient Seal Altar star marker
  const alX = ANCIENT_SEAL_ALTAR.x * sx, alY = ANCIENT_SEAL_ALTAR.y * sy;
  ctx.fillStyle = altarState.throneOpen ? '#4ade80' : '#facc15';
  ctx.beginPath();
  ctx.arc(alX, alY, isFullscreen ? 6 : 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Central Mainland Continent
  const mx = MAINLAND_RECT.x * sx, my = MAINLAND_RECT.y * sy, mw = MAINLAND_RECT.w * sx, mh = MAINLAND_RECT.h * sy;
  ctx.fillStyle = '#1b472d';
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = '#4ade80';
  ctx.lineWidth = isFullscreen ? 2 : 1;
  ctx.strokeRect(mx, my, mw, mh);

  // Safe Town & Duel Arena inside Mainland
  ctx.fillStyle = 'rgba(74, 222, 128, 0.34)';
  ctx.fillRect(SAFE_ZONE.x * sx, SAFE_ZONE.y * sy, SAFE_ZONE.w * sx, SAFE_ZONE.h * sy);
  ctx.fillStyle = state.arenaBusy ? 'rgba(239, 68, 68, 0.85)' : 'rgba(217, 119, 6, 0.72)';
  ctx.fillRect(ARENA_ZONE.x * sx, ARENA_ZONE.y * sy, Math.max(3, ARENA_ZONE.w * sx), Math.max(3, ARENA_ZONE.h * sy));

  // 5 Bridges connecting Mainland to the 5 Lost Regions
  for (const br of BRIDGES) {
    ctx.fillStyle = br.deck;
    ctx.fillRect(br.x * sx, br.y * sy, Math.max(3, br.w * sx), Math.max(3, br.h * sy));
    ctx.strokeStyle = br.trim;
    ctx.lineWidth = isFullscreen ? 1.6 : 1;
    ctx.strokeRect(br.x * sx, br.y * sy, Math.max(3, br.w * sx), Math.max(3, br.h * sy));
  }

  // Labels on Fullscreen Map
  if (isFullscreen) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillStyle = '#bbf7d0';
    ctx.fillText('CENTRAL MAINLAND · SAFE TOWN', (SAFE_ZONE.x + SAFE_ZONE.w / 2) * sx, (SAFE_ZONE.y + SAFE_ZONE.h / 2 + 4) * sy);

    for (const reg of Object.values(REGIONS)) {
      const rState = regionStates[reg.id];
      const lp = reg.mapLabelPos;
      const done = rState?.objectives ? rState.objectives.filter((o) => o.completed).length : 0;
      const total = rState?.objectives ? rState.objectives.length : reg.objectives.length;
      ctx.font = 'bold 12.5px "Courier New", monospace';
      ctx.fillStyle = '#0f172a';
      ctx.fillText(reg.name.toUpperCase(), lp.x * sx + 1, lp.y * sy + 1);
      ctx.fillStyle = reg.accentColor;
      ctx.fillText(reg.name.toUpperCase(), lp.x * sx, lp.y * sy);

      ctx.font = 'bold 10px "Courier New", monospace';
      ctx.fillStyle = rState?.gateOpen ? '#4ade80' : '#e2e8f0';
      const sub = rState?.gateOpen ? `GATE OPEN · THREAT ${rState.threatLevel}/5` : `OBJECTIVES ${done}/${total} · THREAT ${rState?.threatLevel || 1}/5`;
      ctx.fillText(sub, lp.x * sx, lp.y * sy + 14);
    }

    ctx.font = 'bold 11.5px "Courier New", monospace';
    ctx.fillStyle = altarState.throneOpen ? '#fda4af' : '#e9d5ff';
    ctx.fillText(
      altarState.throneOpen ? 'THE HOLLOW THRONE (OPEN!)' : `ANCIENT SEAL (${altarState.socketedGems.length}/5 GEMS)`,
      (ht.x + ht.w / 2) * sx,
      (ht.y + 180) * sy
    );
  }

  // --- ONLY Guardians & Players are drawn (NO regular mobs on minimap or world map!) ---
  const guardians = state.worldBosses?.guardians || [];
  for (const g of guardians) {
    if (!g.alive && !isFullscreen) continue;
    const vis = GUARDIAN_VISUALS[g.id] || { color: '#ef4444', name: g.name };
    const gx = g.x * sx, gy = g.y * sy;
    const pulse = g.alive && !g.sealed ? 1 + Math.sin(timeSec * 5) * 0.2 : 1;
    const rad = (isFullscreen ? (g.id === 'primordial_king' ? 10 : 7.5) : (g.id === 'primordial_king' ? 4 : 3)) * pulse;

    ctx.save();
    ctx.fillStyle = !g.alive ? '#475569' : g.sealed ? '#64748b' : vis.color;
    ctx.beginPath();
    ctx.arc(gx, gy, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = !g.alive ? '#94a3b8' : g.sealed ? '#cbd5e1' : '#fef08a';
    ctx.lineWidth = isFullscreen ? 2 : 1;
    ctx.stroke();
    ctx.restore();

    if (isFullscreen) {
      ctx.font = 'bold 10px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0f172a';
      const statusTxt = !g.alive
        ? `${vis.name} (${Math.ceil((g.respawnInSec || 0) / 60)}m)`
        : g.sealed
          ? `${vis.name} [SEALED]`
          : `${vis.name} (${Math.round((g.hp / Math.max(1, g.maxHp)) * 100)}%)`;
      ctx.fillText(statusTxt, gx + 1, gy - rad - 4);
      ctx.fillStyle = !g.alive ? '#94a3b8' : g.sealed ? '#cbd5e1' : '#fef08a';
      ctx.fillText(statusTxt, gx, gy - rad - 5);
    }
  }

  // Party member accounts set for distinct green/cyan highlights
  const partyAccSet = new Set((state.party?.members || []).map((m) => m.accountId));

  // Remote Players
  for (const rp of state.remotePlayers.values()) {
    if (rp.dead || rp.invisible || rp.shadowStepped) continue;
    const rx = ((rp.renderX ?? rp.x) + 16) * sx;
    const ry = ((rp.renderY ?? rp.y) + 20) * sy;
    const isParty = partyAccSet.has(rp.accountId);
    ctx.fillStyle = isParty ? '#4ade80' : rp.inDuel ? '#facc15' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(rx, ry, isFullscreen ? (isParty ? 5.5 : 4) : (isParty ? 2.6 : 2), 0, Math.PI * 2);
    ctx.fill();
    if (isFullscreen && isParty) {
      ctx.font = 'bold 9.5px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#bbf7d0';
      ctx.fillText(rp.username || 'Party', rx, ry - 8);
    }
  }

  // Local Player (Bright White / Gold Beacon)
  if (state.isLoggedIn && !state.isDead) {
    const px = (state.player.x + 16) * sx;
    const py = (state.player.y + 20) * sy;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px, py, isFullscreen ? 6 : 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = isFullscreen ? 2 : 1;
    ctx.stroke();
    if (isFullscreen) {
      ctx.font = 'bold 10.5px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('YOU', px, py - 9);
    }
  }
}

export function renderIllustrativeMinimap(mctx, mCanvas, state, nowMs) {
  if (!mctx || !mCanvas) return;
  drawIllustrativeBase(mctx, mCanvas.width, mCanvas.height, state, nowMs, false);
}

export function renderFullscreenWorldMap(fctx, fCanvas, state, nowMs) {
  if (!fctx || !fCanvas) return;
  const rect = fCanvas.getBoundingClientRect();
  const w = Math.max(320, Math.round(rect.width || 840));
  const h = Math.max(220, Math.round(rect.height || 580));
  if (fCanvas.width !== w || fCanvas.height !== h) {
    fCanvas.width = w;
    fCanvas.height = h;
  }
  drawIllustrativeBase(fctx, w, h, state, nowMs, true);
}
