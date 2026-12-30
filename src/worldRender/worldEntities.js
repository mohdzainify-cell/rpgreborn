import {
  ANCIENT_SEAL_ALTAR,
  BRIDGES,
  GUARDIAN_VISUALS,
  HOLLOW_THRONE,
  getHpBarColor,
  getRegionAt,
} from '../gameData.js';
import { px } from '../renderWorldObjects.js';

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
  const x = Math.round(g.x);
  const y = Math.round(g.y);
  const bob = Math.round(Math.sin(timeSec * 3.5) * 3);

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
    for (const cl of g.clones || []) {
      c.save(); c.globalAlpha = 0.55;
      px(c, cl.x - 16, cl.y - 22, 32, 44, '#581c87');
      px(c, cl.x - 6, cl.y - 10, 4, 4, '#e879f9'); px(c, cl.x + 2, cl.y - 10, 4, 4, '#e879f9');
      c.restore();
    }
  } else if (g.id === 'guardian_forgotten_knight') {
    px(c, x - 26, y - 34 + bob, 52, 66, '#0c4a6e'); px(c, x - 20, y - 28 + bob, 40, 54, '#38bdf8');
    px(c, x - 12, y - 22 + bob, 24, 6, '#e0f2fe');
    if (g.shieldUp) px(c, x - 36, y - 24 + bob, 14, 48, '#bae6fd');
    px(c, x + 24, y - 38 + bob, 8, 66, '#e2e8f0');
  } else if (g.id === 'guardian_marsh_devourer') {
    if (g.enraged) { c.fillStyle = 'rgba(239,68,68,0.34)'; c.beginPath(); c.arc(x, y, 56, 0, Math.PI * 2); c.fill(); }
    px(c, x - 38, y - 36 + bob, 76, 72, '#18181b'); px(c, x - 30, y - 28 + bob, 60, 56, '#450a0a');
    px(c, x - 16, y - 16 + bob, 9, 7, '#ef4444'); px(c, x + 7, y - 16 + bob, 9, 7, '#ef4444');
    px(c, x - 24, y + 6 + bob, 48, 12, '#dc2626');
  }
  c.restore();
}

export function drawPlayerStallPixel(c, stall, timeSec) {
  const x = Math.round(stall.x);
  const y = Math.round(stall.y);
  px(c, x - 32, y + 8, 64, 22, '#3b2416');
  px(c, x - 30, y + 10, 60, 6, '#ca8a04');
  for (let i = 0; i < 6; i += 1) px(c, x - 30 + i * 10, y - 36, 10, 10, i % 2 === 0 ? '#0284c7' : '#e0f2fe');
  px(c, x - 30, y - 26, 4, 34, '#78350f');
  px(c, x + 26, y - 26, 4, 34, '#78350f');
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
    const barW = g.id === 'primordial_king' ? 140 : 96;
    const ratio = Math.max(0, Math.min(1, g.hp / Math.max(1, g.maxHp)));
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
  const alX = toScreenX(ANCIENT_SEAL_ALTAR.x), alY = toScreenY(ANCIENT_SEAL_ALTAR.y - 90);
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

export function drawBiomeAtmosphereVignette(ctx, cssW, cssH, state, timeSec) {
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
  } else if (regId === 'ashen_wastes') {
    const heat = 0.16 + Math.sin(timeSec * 3.5) * 0.04;
    const grad = ctx.createRadialGradient(cssW / 2, cssH / 2, Math.min(cssW, cssH) * 0.36, cssW / 2, cssH / 2, Math.max(cssW, cssH) * 0.74);
    grad.addColorStop(0, 'rgba(239, 68, 68, 0)');
    grad.addColorStop(1, `rgba(153, 27, 27, ${heat.toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cssW, cssH);
  }
}
