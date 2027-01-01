import {
  AFK_ZONE,
  ARENA_ZONE,
  CLASSES,
  DEATH_ANIM_SEC,
  DUEL_BOX,
  ITEM_DEFS,
  MOB_VISUALS,
  PLAZA_FOUNTAIN,
  QUEST_MASTER,
  REMOTE_DEATH_ANIM_SEC,
  ROCKS,
  RUIN_PILLARS,
  SHOPS,
  TREES,
  WORLD_H,
  WORLD_W,
  getHpBarColor,
  getSwordsmanAngle,
  isAssassinWeapon,
  isBowWeapon,
  isMeleeWeapon,
  isPaladinWeapon,
  isStaffWeapon,
} from './gameData.js';
import {
  draw25DShop,
  drawCoin,
  drawDroppedItem,
  drawDummy,
  drawQuestMaster,
  drawRock,
  drawRuinPillar,
  drawTree,
  px,
} from './renderWorldObjects.js';
import {
  drawAimLine,
  drawMobPixel,
  drawPlayerPixel,
  drawProjectilePixel,
  drawSpiderWebOverlay,
} from './renderEntities.js';
import {
  drawSafeTownFountain,
  drawSafeTownGround,
  drawSafeTownProp,
  getSafeTownYProps,
} from './worldRender/safeTown.js';
import {
  drawChasmBackdrop,
  drawGrandBridges,
  drawMainlandWildernessGround,
} from './worldRender/wilderness.js';
import { drawHighlandsBiome } from './worldRender/biomeHighlands.js';
import { drawVenomwoodBiome } from './worldRender/biomeVenomwood.js';
import { drawHollowMireBiome } from './worldRender/biomeHollowMire.js';
import { drawFrozenKingdomBiome } from './worldRender/biomeFrozenKingdom.js';
import { drawAshenWastesBiome } from './worldRender/biomeAshenWastes.js';
import {
  drawBiomeAtmosphereVignette,
  drawBiomeHazards,
  drawGuardianPixel,
  drawPlayerStallPixel,
  drawRegionOverlaysAndSigns,
} from './worldRender/worldEntities.js';
import { renderFullscreenWorldMap, renderIllustrativeMinimap } from './worldMap.js';

export { renderFullscreenWorldMap };

const pixelCanvas = document.createElement('canvas');
const pctx = pixelCanvas.getContext('2d');
pctx.imageSmoothingEnabled = false;

function drawArenaRedBorder(c, arena, border, timeSec) {
  if (!border || !border.active || !(border.stage > 0) || !border.safeRect) return;
  const ix = arena.x + 18, iy = arena.y + 18, iw = arena.w - 36, ih = arena.h - 36;
  const ir = ix + iw, ib = iy + ih, sr = border.safeRect;
  const sMinX = Math.max(ix, Math.min(ir, sr.minX));
  const sMaxX = Math.max(sMinX, Math.min(ir, sr.maxX));
  const sMinY = Math.max(iy, Math.min(ib, sr.minY));
  const sMaxY = Math.max(sMinY, Math.min(ib, sr.maxY));
  const pulse = 0.34 + Math.sin(timeSec * 5.2) * 0.06;
  const fillCol = `rgba(220, 38, 38, ${pulse.toFixed(3)})`;
  if (sMinY > iy) px(c, ix, iy, iw, sMinY - iy, fillCol);
  if (ib > sMaxY) px(c, ix, sMaxY, iw, ib - sMaxY, fillCol);
  if (sMinX > ix && sMaxY > sMinY) px(c, ix, sMinY, sMinX - ix, sMaxY - sMinY, fillCol);
  if (ir > sMaxX && sMaxY > sMinY) px(c, sMaxX, sMinY, ir - sMaxX, sMaxY - sMinY, fillCol);
  if (sMaxX > sMinX && sMaxY > sMinY) {
    c.save();
    c.strokeStyle = 'rgba(239, 68, 68, 0.95)';
    c.lineWidth = 3;
    c.strokeRect(Math.round(sMinX), Math.round(sMinY), Math.round(sMaxX - sMinX), Math.round(sMaxY - sMinY));
    c.strokeStyle = 'rgba(254, 202, 202, 0.85)';
    c.lineWidth = 1;
    c.strokeRect(Math.round(sMinX) + 1, Math.round(sMinY) + 1, Math.round(sMaxX - sMinX) - 2, Math.round(sMaxY - sMinY) - 2);
    c.restore();
  }
}

function drawDivineAura(c, cx, cy, timeSec) {
  const pulseR = 20 + Math.sin(timeSec * 7) * 2.2;
  c.save();
  c.fillStyle = 'rgba(250, 204, 21, 0.16)';
  c.beginPath(); c.arc(cx, cy, pulseR, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(254, 240, 138, 0.85)';
  c.lineWidth = 2;
  c.beginPath(); c.arc(cx, cy, pulseR - 2, 0, Math.PI * 2); c.stroke();
  c.restore();
  for (let i = 0; i < 4; i += 1) {
    const a = timeSec * 3.2 + (i * Math.PI) / 2;
    px(c, cx + Math.cos(a) * (pulseR - 1) - 1, cy + Math.sin(a) * (pulseR - 1) - 1, 3, 3, '#fef9c3');
  }
}

function drawHolyWavePixel(c, pr, timeSec) {
  c.save();
  c.translate(Math.round(pr.x), Math.round(pr.y));
  c.rotate(pr.angle || 0);
  px(c, -2, -13, 5, 26, 'rgba(234, 179, 8, 0.45)');
  px(c, 0, -11, 5, 22, '#facc15');
  px(c, 2, -8, 4, 16, '#fef08a');
  px(c, 4, -5, 3, 10, '#ffffff');
  if (Math.sin(timeSec * 20) > 0) { px(c, -5, -7, 2, 2, '#fef9c3'); px(c, -5, 5, 2, 2, '#fef9c3'); }
  c.restore();
}

function drawHeldWeaponOnly(c, ent, weaponId, timeSec) {
  const def = weaponId ? ITEM_DEFS[weaponId] : null;
  if (!def || def.type !== 'weapon') return;
  const cx = Math.round(ent.x + (ent.w || 32) / 2), cy = Math.round(ent.y + 22);
  const bob = Math.round(Math.sin((ent.walkPhase || 0) * 1.1) * 1.2);
  const isBack = ent.facing === 'up';

  if (isAssassinWeapon(def)) {
    const baseAngle = getSwordsmanAngle(ent);
    const prog = (ent.swingTimer || 0) > 0 ? Math.max(0, Math.min(1, (0.14 - ent.swingTimer) / 0.14)) : -1;
    const bladeMain = weaponId === 'eclipse_twins' ? '#e11d48' : weaponId === 'nightblade_daggers' ? '#9333ea' : weaponId === 'venom_fangs' ? '#22c55e' : '#94a3b8';
    const bladeEdge = weaponId === 'eclipse_twins' ? '#fecdd3' : weaponId === 'nightblade_daggers' ? '#e9d5ff' : weaponId === 'venom_fangs' ? '#bbf7d0' : '#f8fafc';
    const guardCol = weaponId === 'eclipse_twins' ? '#facc15' : '#334155';
    const mainOff = prog >= 0 ? (prog - 0.5) * 2.2 : (isBack ? -0.24 : -0.22);
    const offOff = prog >= 0 ? -(prog - 0.5) * 2.2 : (isBack ? 0.24 : 0.28);
    const pairs = isBack ? [[mainOff, -10], [offOff, 10]] : [[mainOff, -4], [offOff, 4]];
    for (const [angOff, yShift] of pairs) {
      c.save(); c.translate(cx, cy + bob - (isBack ? 2 : 0)); c.rotate(baseAngle + angOff);
      px(c, 5, yShift - 1, 4, 3, '#0f172a'); px(c, 8, yShift - 3, 2, 7, guardCol);
      px(c, 10, yShift - 1, 11, 3, bladeMain); px(c, 10, yShift, 10, 1, bladeEdge); px(c, 21, yShift, 2, 1, bladeEdge);
      c.restore();
    }
    if (prog >= 0) {
      c.save(); c.translate(cx, cy + bob - (isBack ? 2 : 0)); c.rotate(baseAngle);
      c.strokeStyle = bladeEdge; c.lineWidth = 2; c.beginPath(); c.arc(6, 0, 20, -0.75, 0.75); c.stroke();
      c.restore();
    }
  } else if (isPaladinWeapon(def)) {
    const angle = getSwordsmanAngle(ent) + ((ent.swingTimer || 0) > 0 ? ((0.2 - ent.swingTimer) / 0.2 - 0.5) * 2.0 : (isBack ? 0.18 : 0));
    c.save(); c.translate(cx + (isBack ? 9 : 0), cy + bob - (isBack ? 2 : 0)); c.rotate(angle);
    if (weaponId === 'kings_blade') {
      px(c, 4, -2, 6, 4, '#facc15'); px(c, 9, -8, 3, 16, '#facc15');
      px(c, 12, -3, 22, 6, '#18181b'); px(c, 13, -2, 20, 4, '#f43f5e'); px(c, 14, -1, 18, 2, '#fef08a');
    } else if (weaponId === 'initiate_mace') {
      px(c, 5, -2, 14, 3, '#78350f'); px(c, 17, -5, 9, 9, '#ca8a04'); px(c, 19, -3, 5, 5, '#fef08a');
    } else if (weaponId === 'radiant_hammer') {
      px(c, 4, -2, 16, 3, '#78350f'); px(c, 17, -8, 8, 15, '#d97706'); px(c, 19, -6, 4, 11, '#fef08a');
    } else {
      const isSeraph = weaponId === 'seraphim_greatsword';
      px(c, 4, -2, 6, 4, '#f8fafc'); px(c, 9, isSeraph ? -7 : -5, 3, isSeraph ? 14 : 10, '#facc15');
      px(c, 12, isSeraph ? -3 : -2, isSeraph ? 19 : 16, isSeraph ? 6 : 4, '#eab308'); px(c, 12, -1, isSeraph ? 18 : 15, 2, '#fef9c3');
    }
    c.restore();
  } else if (isMeleeWeapon(def)) {
    const angle = getSwordsmanAngle(ent) + ((ent.swingTimer || 0) > 0 ? ((0.2 - ent.swingTimer) / 0.2 - 0.5) * 1.9 : (isBack ? 0.18 : 0));
    const isObs = weaponId === 'obsidian_blade', isIron = weaponId === 'iron_sword', isStone = weaponId === 'stone_sword';
    const bladeMain = isObs ? '#581c87' : isIron ? '#e2e8f0' : isStone ? '#94a3b8' : '#b8844c';
    const bladeEdge = isObs ? '#d8b4fe' : isIron ? '#ffffff' : isStone ? '#e2e8f0' : '#f3d5a5';
    c.save(); c.translate(cx + (isBack ? 9 : 0), cy + bob - (isBack ? 2 : 0)); c.rotate(angle);
    px(c, 5, -2, 5, 4, '#451a03'); px(c, 9, -5, 3, 10, isObs || isIron ? '#facc15' : '#475569');
    px(c, 12, -2, 16, 4, bladeMain); px(c, 12, -1, 15, 2, bladeEdge); px(c, 27, -1, 3, 2, bladeEdge);
    c.restore();
  } else if (isBowWeapon(def)) {
    const angle = Number.isFinite(ent.aimAngle) ? ent.aimAngle : getSwordsmanAngle(ent);
    const limbCol = weaponId === 'viper_longbow' ? '#22d3ee' : weaponId === 'shredder_bow' ? '#facc15' : weaponId === 'reinforced_bow' ? '#86efac' : '#b45309';
    c.save(); c.translate(cx, cy + bob); c.rotate(angle);
    if (isBack && Math.sin(angle) < 0.25) c.translate(7, 0);
    px(c, 11, -10, 3, 5, limbCol); px(c, 13, -6, 3, 12, limbCol); px(c, 11, 5, 3, 5, limbCol);
    px(c, 9, -9, 1, 18, '#e2e8f0');
    if ((ent.chargeSec || 0) > 0) px(c, 6, -1, 12, 2, '#f8fafc');
    c.restore();
  } else if (isStaffWeapon(def)) {
    const angle = Number.isFinite(ent.aimAngle) ? ent.aimAngle : getSwordsmanAngle(ent);
    const staffBehind = isBack && Math.sin(angle) < 0.25;
    const shaftCol = weaponId === 'primordial_staff' ? '#18181b' : weaponId === 'sovereign_staff' ? '#4c0519' : weaponId === 'storm_staff' ? '#1e293b' : weaponId === 'tide_staff' ? '#1e3a8a' : '#5c3a1a';
    c.save(); c.translate(cx + (staffBehind ? 9 : 0), cy + bob - (staffBehind ? 2 : 0)); c.rotate(angle + (staffBehind ? 0.14 : 0));
    px(c, 4, -1, 17, 3, shaftCol); px(c, 19, -4, 7, 8, weaponId === 'primordial_staff' ? '#facc15' : '#0f172a');
    px(c, 20, -3, 5, 6, def.color || '#c084fc');
    if (Math.sin(timeSec * 8) > -0.2) px(c, 21, -2, 2, 2, '#ffffff');
    c.restore();
  }
}

function drawEntityOverlayUI(ctx, screenX, screenY, hp, maxHp, label, labelColor, extraText = '', poisoned = false, statusTag = '', statusColor = '#ddd6fe') {
  const ratio = Math.max(0, Math.min(1, maxHp > 0 ? hp / maxHp : 0));
  const barW = 40;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fillRect(screenX - barW / 2 - 1, screenY - 1, barW + 2, 7);
  ctx.fillStyle = poisoned ? '#84cc16' : getHpBarColor(ratio);
  ctx.fillRect(screenX - barW / 2, screenY, barW * ratio, 5);
  if (label) {
    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000';
    ctx.fillText(label, screenX + 1, screenY - 4);
    ctx.fillStyle = labelColor || '#f8fafc';
    ctx.fillText(label, screenX, screenY - 5);
  }
  let tagY = screenY - 17;
  if (poisoned) {
    ctx.font = 'bold 9.5px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0f172a'; ctx.fillText('POISONED', screenX + 1, tagY + 1);
    ctx.fillStyle = '#bef264'; ctx.fillText('POISONED', screenX, tagY);
    tagY -= 12;
  }
  if (statusTag) {
    ctx.font = 'bold 9.5px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0f172a'; ctx.fillText(statusTag, screenX + 1, tagY + 1);
    ctx.fillStyle = statusColor; ctx.fillText(statusTag, screenX, tagY);
  }
  if (extraText) {
    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f87171';
    ctx.fillText(extraText, screenX + barW / 2 + 8, screenY + 4);
  }
}

function drawFloatingSign(ctx, sx, sy, text, borderCol, textCol, minW = 100) {
  ctx.font = 'bold 10.5px "Courier New", monospace';
  ctx.textAlign = 'center';
  const boxW = Math.max(minW, ctx.measureText(text).width + 14);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fillRect(sx - boxW / 2, sy - 13, boxW, 17);
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(sx - boxW / 2, sy - 13, boxW, 17);
  ctx.fillStyle = textCol;
  ctx.fillText(text, sx, sy - 1);
}

export function renderWorld(ctx, canvas, state, nowMs) {
  const timeSec = nowMs / 1000;
  const wallNow = Date.now();
  const localPetsActive = state.activeClass?.id === 'tamer';

  const cssW = Math.max(1, Math.round(canvas.clientWidth || window.innerWidth));
  const cssH = Math.max(1, Math.round(canvas.clientHeight || window.innerHeight));
  if (canvas.width !== cssW || canvas.height !== cssH) { canvas.width = cssW; canvas.height = cssH; }

  const isSpectating = Boolean(state.isSpectating);
  const isCompact = cssW < 780 || cssH < 520 || state.touchMode;
  const screenScale = isSpectating
    ? Math.max(0.35, Math.min(1.4, Math.min(cssW / (ARENA_ZONE.w + 130), cssH / (ARENA_ZONE.h + 160))))
    : isCompact
      ? Math.max(0.88, Math.min(1.65, Math.min(cssW / 520, cssH / 340)))
      : Math.max(0.6, Math.min(1.9, Math.min(cssW / 960, cssH / 540)));

  const bufW = Math.max(160, Math.ceil(cssW / screenScale) + 2);
  const bufH = Math.max(120, Math.ceil(cssH / screenScale) + 2);
  if (pixelCanvas.width !== bufW || pixelCanvas.height !== bufH) { pixelCanvas.width = bufW; pixelCanvas.height = bufH; }

  const halfViewW = bufW / 2, halfViewH = bufH / 2;
  const targetX = isSpectating ? ARENA_ZONE.x + ARENA_ZONE.w / 2 : state.isLoggedIn ? state.player.x + state.player.w / 2 : PLAZA_FOUNTAIN.x;
  const targetY = isSpectating ? ARENA_ZONE.y + ARENA_ZONE.h / 2 : state.isLoggedIn ? state.player.y + state.player.h / 2 : PLAZA_FOUNTAIN.y;
  const camX = Math.round(Math.max(halfViewW, Math.min(WORLD_W - halfViewW, targetX)));
  const camY = Math.round(Math.max(halfViewH, Math.min(WORLD_H - halfViewH, targetY)));
  const bufOriginX = Math.floor(halfViewW - camX), bufOriginY = Math.floor(halfViewH - camY);
  const offsetX = bufOriginX * screenScale, offsetY = bufOriginY * screenScale;

  pctx.imageSmoothingEnabled = false;
  pctx.fillStyle = '#070b14';
  pctx.fillRect(0, 0, bufW, bufH);
  pctx.save();
  pctx.translate(bufOriginX, bufOriginY);

  const minX = camX - halfViewW - 110, maxX = camX + halfViewW + 110;
  const minY = camY - halfViewH - 110, maxY = camY + halfViewH + 110;

  // --- Modular World Render Pipeline (Chasm -> Mainland -> Safe Town -> 5 Biomes -> Bridges -> Hazards) ---
  drawChasmBackdrop(pctx, minX, minY, maxX, maxY, timeSec);
  drawMainlandWildernessGround(pctx, minX, minY, maxX, maxY, timeSec);
  drawSafeTownGround(pctx, minX, minY, maxX, maxY, state, timeSec);
  drawHighlandsBiome(pctx, minX, minY, maxX, maxY, state, timeSec);
  drawVenomwoodBiome(pctx, minX, minY, maxX, maxY, state, timeSec);
  drawHollowMireBiome(pctx, minX, minY, maxX, maxY, state, timeSec);
  drawFrozenKingdomBiome(pctx, minX, minY, maxX, maxY, state, timeSec);
  drawAshenWastesBiome(pctx, minX, minY, maxX, maxY, state, timeSec);
  drawGrandBridges(pctx, minX, minY, maxX, maxY, timeSec);
  drawBiomeHazards(pctx, minX, minY, maxX, maxY, state, timeSec);

  if (state.isLoggedIn) {
    for (const c of state.droppedCoins.values()) if (c.x >= minX && c.x <= maxX && c.y >= minY && c.y <= maxY) drawCoin(pctx, c, timeSec);
    for (const d of state.droppedItems.values()) if (d.x >= minX && d.x <= maxX && d.y >= minY && d.y <= maxY) drawDroppedItem(pctx, d, timeSec);
    if (!isSpectating) drawAimLine(pctx, state);

    const drawables = [...getSafeTownYProps(minX, minY, maxX, maxY)];
    if (PLAZA_FOUNTAIN.x >= minX - 80 && PLAZA_FOUNTAIN.x <= maxX + 80 && PLAZA_FOUNTAIN.y >= minY - 80 && PLAZA_FOUNTAIN.y <= maxY + 80) {
      drawables.push({ kind: 'fountain', sortY: PLAZA_FOUNTAIN.y + 18, data: null });
    }
    for (const shop of SHOPS) if (shop.x + shop.w + 40 >= minX && shop.x - 40 <= maxX && shop.y + shop.h + 40 >= minY && shop.y - 40 <= maxY) drawables.push({ kind: 'shop', sortY: shop.y + shop.h, data: shop });
    for (const stall of state.stalls || []) if (stall.x >= minX - 60 && stall.x <= maxX + 60 && stall.y >= minY - 60 && stall.y <= maxY + 60) drawables.push({ kind: 'stall', sortY: stall.y + 24, data: stall });
    drawables.push({ kind: 'quest_master', sortY: QUEST_MASTER.y + QUEST_MASTER.h, data: QUEST_MASTER });
    for (let i = 0; i < TREES.length; i += 1) { const t = TREES[i]; if (t.x + t.w >= minX && t.x <= maxX && t.y + t.h >= minY && t.y <= maxY) drawables.push({ kind: 'tree', sortY: t.hit.oy + t.hit.h + t.y, data: t, idx: i }); }
    for (const p of RUIN_PILLARS) if (p.x + p.w >= minX && p.x <= maxX && p.y + p.h >= minY && p.y <= maxY) drawables.push({ kind: 'pillar', sortY: p.y + p.h, data: p });
    for (const r of ROCKS) if (r.x + r.w >= minX && r.x <= maxX && r.y + r.h >= minY && r.y <= maxY) drawables.push({ kind: 'rock', sortY: r.hit.oy + r.hit.h + r.y, data: r });
    drawables.push({ kind: 'dummy', sortY: state.dummy.hit.oy + state.dummy.hit.h + state.dummy.y, data: state.dummy });

    for (const g of state.worldBosses?.guardians || []) if (g.alive && g.x >= minX - 90 && g.x <= maxX + 90 && g.y >= minY - 90 && g.y <= maxY + 90) drawables.push({ kind: 'guardian', sortY: g.y + 32, data: g });
    for (const m of state.mobs.values()) {
      if (!m.alive && (m.deathFade || 0) <= 0) continue;
      const mx = m.renderX ?? m.x, my = m.renderY ?? m.y;
      if (mx >= minX && mx <= maxX && my >= minY && my <= maxY) drawables.push({ kind: 'mob', sortY: my + 12, data: m });
    }
    if (localPetsActive) {
      for (const pet of state.pets || []) {
        if (pet.summoned === false) continue;
        const pxPos = pet.renderX ?? pet.x, pyPos = pet.renderY ?? pet.y;
        if (pxPos >= minX && pxPos <= maxX && pyPos >= minY && pyPos <= maxY) drawables.push({ kind: 'pet', sortY: pyPos + 12, data: pet });
      }
    }
    for (const rp of state.remotePlayers.values()) {
      if (rp.dead && (rp.deathAnim ?? REMOTE_DEATH_ANIM_SEC) >= REMOTE_DEATH_ANIM_SEC) continue;
      drawables.push({ kind: 'remote', sortY: (rp.renderY ?? rp.y) + 37, data: rp });
      if (rp.classId === 'tamer') {
        for (const rpet of rp.pets || []) {
          if (rpet.summoned === false) continue;
          const rpx = rpet.renderX ?? rpet.x, rpy = rpet.renderY ?? rpet.y;
          if (rpx >= minX && rpx <= maxX && rpy >= minY && rpy <= maxY) drawables.push({ kind: 'pet', sortY: rpy + 12, data: rpet });
        }
      }
    }
    drawables.push({ kind: 'player', sortY: state.player.hit.oy + state.player.hit.h + state.player.y, data: state.player });
    drawables.sort((a, b) => a.sortY - b.sortY);

    for (const item of drawables) {
      if (item.kind === 'fountain') drawSafeTownFountain(pctx, timeSec);
      else if (item.kind === 'town_prop') drawSafeTownProp(pctx, item.data, timeSec);
      else if (item.kind === 'shop') draw25DShop(pctx, item.data, state.nearShop?.id === item.data.id, timeSec);
      else if (item.kind === 'stall') drawPlayerStallPixel(pctx, item.data, timeSec);
      else if (item.kind === 'quest_master') drawQuestMaster(pctx, item.data, state.nearQuestMaster, timeSec);
      else if (item.kind === 'tree') drawTree(pctx, item.data, timeSec, item.idx);
      else if (item.kind === 'pillar') drawRuinPillar(pctx, item.data);
      else if (item.kind === 'rock') drawRock(pctx, item.data);
      else if (item.kind === 'dummy') drawDummy(pctx, item.data);
      else if (item.kind === 'guardian') drawGuardianPixel(pctx, item.data, timeSec);
      else if (item.kind === 'mob') drawMobPixel(pctx, item.data, timeSec, false);
      else if (item.kind === 'pet') drawMobPixel(pctx, item.data, timeSec, true);
      else if (item.kind === 'remote') {
        const rp = item.data, cls = CLASSES[rp.classId] || CLASSES.basic_swordsman;
        const remoteEnt = { x: rp.renderX ?? rp.x, y: rp.renderY ?? rp.y, w: state.player.w, h: state.player.h, facing: rp.facing, aimAngle: rp.renderAim ?? rp.aimAngle, useAimAngle: Boolean(rp.useAimAngle), walkPhase: rp.renderWalk ?? rp.walkPhase, swingTimer: rp.swingTimer, chargeSec: 0, cooldownTimer: 0 };
        if ((rp.invisible || rp.shadowStepped) && !rp.dead) {
          drawHeldWeaponOnly(pctx, remoteEnt, rp.weaponId, timeSec);
        } else {
          if (rp.divineBuffed && !rp.dead) drawDivineAura(pctx, remoteEnt.x + 16, remoteEnt.y + 22, timeSec);
          const wDef = rp.weaponId ? ITEM_DEFS[rp.weaponId] : null;
                    const customBehind = isCustomWep && !rp.dead && remoteEnt.facing === 'up' && (wDef.id !== 'primordial_staff' || !Number.isFinite(remoteEnt.aimAngle) || Math.sin(remoteEnt.aimAngle) < 0.25);
          if (customBehind) drawHeldWeaponOnly(pctx, remoteEnt, rp.weaponId, timeSec);
          drawPlayerPixel(pctx, remoteEnt, { classObj: cls, weaponId: isCustomWep ? null : (rp.weaponId ?? cls.starterWeapon), armorId: rp.armorId ?? cls.starterArmor, blocking: Boolean(rp.block), shielded: Boolean(rp.spawnProtected), speedBoosted: Boolean(rp.speedBoosted), poisoned: Boolean(rp.poisoned), fallProgress: rp.dead ? Math.min(1, (rp.deathAnim || 0) / DEATH_ANIM_SEC) : 0 }, timeSec);
          if (isCustomWep && !customBehind && !rp.dead) drawHeldWeaponOnly(pctx, remoteEnt, rp.weaponId, timeSec);
          if (isCustomWep && !rp.dead) drawHeldWeaponOnly(pctx, remoteEnt, rp.weaponId, timeSec);
        }
      } else {
                 const customBehind = isCustomWep && !state.isDead && !state.isDying && localEnt.facing === 'up' && (state.equippedWeaponId !== 'primordial_staff' || !Number.isFinite(localEnt.aimAngle) || Math.sin(localEnt.aimAngle) < 0.25);
          if (customBehind) drawHeldWeaponOnly(pctx, localEnt, state.equippedWeaponId, timeSec);
          drawPlayerPixel(pctx, localEnt, { classObj: state.activeClass, weaponId: isCustomWep ? null : state.equippedWeaponId, armorId: state.equippedArmorId, blocking: state.isBlockingNow, shielded: !state.isDying && !state.isDead && !state.inActiveDuel && state.isSpawnProtected, speedBoosted: state.speedBoosted, poisoned: state.poisoned, drinkAnim: state.drinkAnim, fallProgress: state.isDying ? Math.min(1, state.deathAnimElapsed / DEATH_ANIM_SEC) : state.isDead ? 1 : 0, hurtFlash: state.player.hurtFlashTimer > 0 }, timeSec);
          if (isCustomWep && !customBehind && !state.isDead && !state.isDying) drawHeldWeaponOnly(pctx, localEnt, state.equippedWeaponId, timeSec);
        const wDef = state.equippedWeaponId ? ITEM_DEFS[state.equippedWeaponId] : null;
        const isCustomWep = Boolean(wDef && (isPaladinWeapon(wDef) || isAssassinWeapon(wDef) || wDef.id === 'primordial_staff'));
        if (state.divineBuffed && !state.isDead && !state.isDying) drawDivineAura(pctx, localEnt.x + 16, localEnt.y + 22, timeSec);
        if (localInvis) {
          pctx.save(); pctx.globalAlpha = state.shadowStepped ? 0.30 : 0.25;
          drawPlayerPixel(pctx, localEnt, { classObj: state.activeClass, weaponId: null, armorId: state.equippedArmorId, blocking: state.isBlockingNow, shielded: false, speedBoosted: state.speedBoosted, poisoned: state.poisoned, drinkAnim: state.drinkAnim, fallProgress: 0, hurtFlash: state.player.hurtFlashTimer > 0 }, timeSec);
          pctx.restore();
          drawHeldWeaponOnly(pctx, localEnt, state.equippedWeaponId, timeSec);
          const spY = Math.round(localEnt.y + 8 + Math.sin(timeSec * 6) * 4);
          px(pctx, localEnt.x + 6, spY, 2, 2, state.shadowStepped ? '#fb7185' : '#ddd6fe');
          px(pctx, localEnt.x + 24, spY + 6, 2, 2, state.shadowStepped ? '#c084fc' : '#a5f3fc');
        } else {
          drawPlayerPixel(pctx, localEnt, { classObj: state.activeClass, weaponId: isCustomWep ? null : state.equippedWeaponId, armorId: state.equippedArmorId, blocking: state.isBlockingNow, shielded: !state.isDying && !state.isDead && !state.inActiveDuel && state.isSpawnProtected, speedBoosted: state.speedBoosted, poisoned: state.poisoned, drinkAnim: state.drinkAnim, fallProgress: state.isDying ? Math.min(1, state.deathAnimElapsed / DEATH_ANIM_SEC) : state.isDead ? 1 : 0, hurtFlash: state.player.hurtFlashTimer > 0 }, timeSec);
          if (isCustomWep && !state.isDead && !state.isDying) drawHeldWeaponOnly(pctx, localEnt, state.equippedWeaponId, timeSec);
        }
      }
    }

    for (const pr of state.projectiles) { if (pr.kind === 'holy_wave') drawHolyWavePixel(pctx, pr, timeSec); else drawProjectilePixel(pctx, pr, timeSec); }
    for (const b of state.spellBursts) { const r = Math.round(8 + (1 - b.life / b.maxLife) * b.radius); pctx.strokeStyle = b.color; pctx.lineWidth = 3; pctx.strokeRect(Math.round(b.x - r), Math.round(b.y - r), r * 2, r * 2); }
    if (state.arenaBusy && state.arenaBorder) drawArenaRedBorder(pctx, ARENA_ZONE, state.arenaBorder, timeSec);
  }

  pctx.restore();
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, cssW, cssH);
  ctx.drawImage(pixelCanvas, 0, 0, bufW, bufH, 0, 0, bufW * screenScale, bufH * screenScale);

  drawBiomeAtmosphereVignette(ctx, cssW, cssH, state, timeSec);

  const inRedStorm = Boolean(state.isLoggedIn && state.inActiveDuel && !state.isDead && !state.isDying && state.arenaBorder?.active && state.arenaBorder.stage > 0 && state.arenaBorder.safeRect && (state.player.x + 16 < state.arenaBorder.safeRect.minX || state.player.x + 16 > state.arenaBorder.safeRect.maxX || state.player.y + 20 < state.arenaBorder.safeRect.minY || state.player.y + 20 > state.arenaBorder.safeRect.maxY));
  if (inRedStorm || (state.isLoggedIn && !state.isDead && !state.isDying && (state.poisoned || state.shadowStepped || state.divineBuffed || state.invisible))) {
    const vigColor = inRedStorm ? `rgba(220,38,38,${(0.28 + Math.sin(timeSec * 8) * 0.08).toFixed(3)})` : state.poisoned ? `rgba(101,163,13,${(0.22 + Math.sin(timeSec * 6) * 0.08).toFixed(3)})` : state.shadowStepped ? `rgba(159,18,57,${(0.22 + Math.sin(timeSec * 5.5) * 0.06).toFixed(3)})` : state.divineBuffed ? `rgba(234,179,8,${(0.14 + Math.sin(timeSec * 5) * 0.05).toFixed(3)})` : `rgba(109,40,217,${(0.14 + Math.sin(timeSec * 4) * 0.04).toFixed(3)})`;
    const grad = ctx.createRadialGradient(cssW / 2, cssH / 2, Math.min(cssW, cssH) * 0.28, cssW / 2, cssH / 2, Math.max(cssW, cssH) * 0.72);
    grad.addColorStop(0, 'rgba(0,0,0,0)'); grad.addColorStop(1, vigColor);
    ctx.fillStyle = grad; ctx.fillRect(0, 0, cssW, cssH);
  }

  if (state.isLoggedIn) {
    const toScreenX = (wx) => wx * screenScale + offsetX;
    const toScreenY = (wy) => wy * screenScale + offsetY;

    for (const shop of SHOPS) {
      const sx = toScreenX(shop.x + shop.w / 2), sy = toScreenY(shop.y - 26);
      if (sx >= -90 && sx <= cssW + 90 && sy >= -40 && sy <= cssH + 40) drawFloatingSign(ctx, sx, sy, shop.signText, shop.roofTrim, shop.roofTrim, 100);
    }

    const ax = toScreenX(AFK_ZONE.x + AFK_ZONE.w / 2), ay = toScreenY(AFK_ZONE.y - 10);
    if (ax >= -120 && ax <= cssW + 120 && ay >= -40 && ay <= cssH + 40) drawFloatingSign(ctx, ax, ay, state.inAfkZone ? `AFK +3c (${Math.max(1, Math.ceil(state.afkRemainingSec || 60))}s)` : 'AFK BOX · 3c/min', state.inAfkZone ? '#fef08a' : '#facc15', state.inAfkZone ? '#fef08a' : '#fbbf24', 118);

    const arX = toScreenX(ARENA_ZONE.x + ARENA_ZONE.w / 2), arY = toScreenY(ARENA_ZONE.y - 10);
    if (arX >= -160 && arX <= cssW + 160 && arY >= -40 && arY <= cssH + 40) {
      const b = state.arenaBorder, shrinkSec = b?.active && b.nextShrinkAt ? Math.max(0, Math.ceil((b.nextShrinkAt - wallNow) / 1000)) : 0;
      let arenaText = 'DUEL ARENA · KEEP GEAR';
      if (state.arenaBusy && b?.active) arenaText = `${isSpectating ? 'SPECTATING · ' : ''}${b.stage > 0 ? `RED BORDER LVL ${b.stage} (${b.dps}/s) · SHRINK ${shrinkSec}s` : `LIVE FIGHT · BORDER IN ${shrinkSec}s`}`;
      else if (isSpectating) arenaText = 'TOP VIEW · SPECTATING';
      else if (state.arenaBusy) arenaText = 'DUEL ARENA · LIVE FIGHT';
      const isStorm = Boolean(state.arenaBusy && b?.stage > 0);
      drawFloatingSign(ctx, arX, arY, arenaText, isStorm ? '#ef4444' : isSpectating ? '#38bdf8' : state.arenaBusy ? '#f87171' : '#facc15', isStorm ? '#fecaca' : isSpectating ? '#bae6fd' : state.arenaBusy ? '#fecaca' : '#fde047', 175);
    }

    const dbX = toScreenX(DUEL_BOX.x + DUEL_BOX.w / 2), dbY = toScreenY(DUEL_BOX.y - 10);
    if (dbX >= -120 && dbX <= cssW + 120 && dbY >= -40 && dbY <= cssH + 40) {
      const q = Number(state.arenaQueueCount) || 0;
      drawFloatingSign(ctx, dbX, dbY, state.arenaBusy ? 'SPECTATE MATCH' : q >= 2 ? 'DUEL READY (2/2)' : q === 1 ? 'WAITING (1/2)' : 'DUEL BOX (0/2)', state.arenaBusy ? '#38bdf8' : q >= 2 ? '#4ade80' : '#facc15', state.arenaBusy ? '#bae6fd' : q >= 2 ? '#bbf7d0' : '#fde047', 118);
    }

    const qx = toScreenX(QUEST_MASTER.x + 68), qy = toScreenY(QUEST_MASTER.y - 24);
    ctx.font = 'bold 18px "Courier New", monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = state.questReady ? '#4ade80' : '#facc15';
    ctx.fillText(state.questReady ? '?' : '!', qx, qy - 10 + Math.sin(timeSec * 5) * 3);

    drawRegionOverlaysAndSigns(ctx, toScreenX, toScreenY, cssW, cssH, state, nowMs);

    for (const m of state.mobs.values()) {
      if (!m.alive) continue;
      const mx = m.renderX ?? m.x, my = m.renderY ?? m.y;
      if (mx < minX || mx > maxX || my < minY || my > maxY) continue;
      const cfg = MOB_VISUALS[m.typeKey] || MOB_VISUALS.slime_E;
      drawEntityOverlayUI(ctx, toScreenX(mx), toScreenY(my - cfg.radius - 16), m.hp ?? cfg.maxHp, m.maxHp || cfg.maxHp, cfg.label, cfg.tier === 'ELITE' ? '#facc15' : cfg.kind === 'witch' ? '#a3e635' : cfg.kind === 'golem' ? '#e2e8f0' : cfg.kind === 'spider' ? '#fda4af' : '#fbbf24', m.aggro ? '!' : '');
    }

    if (localPetsActive) {
      for (const pet of state.pets || []) {
        if (pet.summoned === false) continue;
        const pxPos = pet.renderX ?? pet.x, pyPos = pet.renderY ?? pet.y;
        if (pxPos < minX || pxPos > maxX || pyPos < minY || pyPos > maxY) continue;
        const cfg = MOB_VISUALS[pet.typeKey] || MOB_VISUALS.slime_E;
        drawEntityOverlayUI(ctx, toScreenX(pxPos), toScreenY(pyPos - cfg.radius - 16), pet.hp ?? cfg.maxHp, pet.maxHp || cfg.maxHp, `${pet.recalling ? '[RETURNING] ' : '[PET] '}${pet.label || cfg.label}`, pet.recalling ? '#38bdf8' : '#34d399');
      }
    }

    const partyAccSet = new Set((state.party?.members || []).map((m) => m.accountId));
    for (const rp of state.remotePlayers.values()) {
      if (!rp.dead && !rp.invisible && !rp.shadowStepped) {
        const rx = (rp.renderX ?? rp.x) + state.player.w / 2, ry = rp.renderY ?? rp.y;
        const isParty = partyAccSet.has(rp.accountId);
        drawEntityOverlayUI(ctx, toScreenX(rx), toScreenY(ry - 24), rp.hp ?? rp.maxHp ?? 100, rp.maxHp ?? 100, `${rp.guildTag ? `[${rp.guildTag}] ` : ''}${rp.username || 'Player'}`, isParty ? '#4ade80' : rp.inDuel ? '#fde047' : '#f8fafc', '', Boolean(rp.poisoned), rp.divineBuffed ? 'AEGIS' : '', '#fef08a');
        if ((rp.webHp || 0) > 0) drawSpiderWebOverlay(ctx, toScreenX(rx), toScreenY(ry + 20), rp.webHp);
      }
      if (rp.classId === 'tamer') {
        for (const rpet of rp.pets || []) {
          if (rpet.summoned === false) continue;
          const rpx = rpet.renderX ?? rpet.x, rpy = rpet.renderY ?? rpet.y;
          if (rpx < minX || rpx > maxX || rpy < minY || rpy > maxY) continue;
          const cfg = MOB_VISUALS[rpet.typeKey] || MOB_VISUALS.slime_E;
          drawEntityOverlayUI(ctx, toScreenX(rpx), toScreenY(rpy - cfg.radius - 16), rpet.hp ?? cfg.maxHp, rpet.maxHp || cfg.maxHp, `${rp.username ? `${rp.username}'s` : 'PET'} ${rpet.label || cfg.label}`, '#fb923c');
        }
      }
    }

    if (!state.isDying && !state.isDead) {
      const pxMid = state.player.x + state.player.w / 2, pyTop = state.player.y;
      const localTag = state.shadowStepped ? 'SHADOW STEP' : state.divineBuffed ? 'AEGIS +25%' : state.invisible ? 'INVISIBLE' : '';
      const localTagColor = state.shadowStepped ? '#fda4af' : state.divineBuffed ? '#fef08a' : '#ddd6fe';
      drawEntityOverlayUI(ctx, toScreenX(pxMid), toScreenY(pyTop - 24), state.player.hp, state.player.maxHp, `${state.guildTag ? `[${state.guildTag}] ` : ''}${state.username}`, isSpectating ? '#38bdf8' : state.shadowStepped ? '#fda4af' : state.divineBuffed ? '#fef08a' : state.invisible ? '#ddd6fe' : '#ffffff', '', Boolean(state.poisoned), localTag, localTagColor);
      if ((state.player.webHp || 0) > 0) drawSpiderWebOverlay(ctx, toScreenX(pxMid), toScreenY(pyTop + 20), state.player.webHp);
    }

    ctx.font = 'bold 14px "Courier New", monospace'; ctx.textAlign = 'center';
    for (const pop of state.damagePopups) {
      ctx.save(); ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.fillStyle = '#0f172a'; ctx.fillText(pop.text, toScreenX(pop.x) + 1, toScreenY(pop.y) + 1);
      ctx.fillStyle = pop.color; ctx.fillText(pop.text, toScreenX(pop.x), toScreenY(pop.y));
      ctx.restore();
    }

    if (!isSpectating && !state.touchMode && !state.anyMenuOpen && !isMeleeWeapon(state.activeWeapon)) {
      const mx = Math.round(state.mouseWorldX * screenScale + offsetX), my = Math.round(state.mouseWorldY * screenScale + offsetY);
      ctx.strokeStyle = isStaffWeapon(state.activeWeapon) ? state.activeWeapon.color : '#f8fafc';
      ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(mx, my, 6, 0, Math.PI * 2); ctx.stroke();
    }
  }

  return { scale: screenScale, offsetX, offsetY };
}

export function renderMinimap(mctx, mCanvas, state, nowMs = performance.now()) {
  renderIllustrativeMinimap(mctx, mCanvas, state, nowMs);
}
