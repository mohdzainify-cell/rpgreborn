import {
  AFK_ZONE,
  ARENA_ZONE,
  CLASSES,
  DEATH_ANIM_SEC,
  DUEL_BOX,
  ITEM_DEFS,
  MAINLAND_OFFSET_X,
  MAINLAND_OFFSET_Y,
  MAINLAND_RECT,
  MOB_VISUALS,
  PLAZA_FOUNTAIN,
  QUEST_MASTER,
  REMOTE_DEATH_ANIM_SEC,
  ROCKS,
  RUIN_PILLARS,
  SAFE_ZONE,
  SHOPS,
  TOWN_CENTER,
  TREES,
  WORLD_H,
  WORLD_W,
  distanceOutsideSafeZone,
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
  drawAfkBox,
  drawCoin,
  drawDroppedItem,
  drawDuelArena,
  drawDuelBox,
  drawDummy,
  drawQuestMaster,
  drawRock,
  drawRuinPillar,
  drawTownFountain,
  drawTree,
  hash2D,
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
  drawAncientAltarAndThrone,
  drawBiomeHazards,
  drawGuardianPixel,
  drawHollowMireFogVignette,
  drawLostRegionsTerrain,
  drawPlayerStallPixel,
  drawRegionGatesAndObjectives,
  drawRegionOverlaysAndSigns,
} from './renderRegions.js';
import { renderFullscreenWorldMap, renderIllustrativeMinimap } from './worldMap.js';

export { renderFullscreenWorldMap };

const pixelCanvas = document.createElement('canvas');
const pctx = pixelCanvas.getContext('2d');
pctx.imageSmoothingEnabled = false;

function drawArenaRedBorder(c, arena, border, timeSec) {
  if (!border || !border.active || !(border.stage > 0) || !border.safeRect) return;

  const ix = arena.x + 18;
  const iy = arena.y + 18;
  const iw = arena.w - 36;
  const ih = arena.h - 36;
  const ir = ix + iw;
  const ib = iy + ih;

  const sr = border.safeRect;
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
    const sw = sMaxX - sMinX;
    const sh = sMaxY - sMinY;
    c.save();
    c.strokeStyle = 'rgba(239, 68, 68, 0.95)';
    c.lineWidth = 3;
    c.strokeRect(Math.round(sMinX), Math.round(sMinY), Math.round(sw), Math.round(sh));
    c.strokeStyle = 'rgba(254, 202, 202, 0.85)';
    c.lineWidth = 1;
    c.strokeRect(Math.round(sMinX) + 1, Math.round(sMinY) + 1, Math.round(sw) - 2, Math.round(sh) - 2);
    c.restore();
  }
}

function drawDivineAura(c, cx, cy, timeSec) {
  const pulseR = 20 + Math.sin(timeSec * 7) * 2.2;
  c.save();
  c.fillStyle = 'rgba(250, 204, 21, 0.16)';
  c.beginPath();
  c.arc(cx, cy, pulseR, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = 'rgba(254, 240, 138, 0.85)';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(cx, cy, pulseR - 2, 0, Math.PI * 2);
  c.stroke();
  c.restore();

  for (let i = 0; i < 4; i += 1) {
    const a = timeSec * 3.2 + (i * Math.PI) / 2;
    const sx = cx + Math.cos(a) * (pulseR - 1);
    const sy = cy + Math.sin(a) * (pulseR - 1);
    px(c, sx - 1, sy - 1, 3, 3, '#fef9c3');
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
  if (Math.sin(timeSec * 20) > 0) {
    px(c, -5, -7, 2, 2, '#fef9c3');
    px(c, -5, 5, 2, 2, '#fef9c3');
  }
  c.restore();
}

function drawHeldWeaponOnly(c, ent, weaponId, timeSec) {
  const def = weaponId ? ITEM_DEFS[weaponId] : null;
  if (!def || def.type !== 'weapon') return;

  const cx = Math.round(ent.x + (ent.w || 32) / 2);
  const cy = Math.round(ent.y + 22);
  const bob = Math.round(Math.sin((ent.walkPhase || 0) * 1.1) * 1.2);

  if (isAssassinWeapon(def)) {
    const baseAngle = getSwordsmanAngle(ent);
    const swingDur = 0.14;
    const prog = (ent.swingTimer || 0) > 0 ? Math.max(0, Math.min(1, (swingDur - ent.swingTimer) / swingDur)) : -1;
    const bladeMain =
      weaponId === 'eclipse_twins' ? '#e11d48'
        : weaponId === 'nightblade_daggers' ? '#9333ea'
          : weaponId === 'venom_fangs' ? '#22c55e'
            : '#94a3b8';
    const bladeEdge =
      weaponId === 'eclipse_twins' ? '#fecdd3'
        : weaponId === 'nightblade_daggers' ? '#e9d5ff'
          : weaponId === 'venom_fangs' ? '#bbf7d0'
            : '#f8fafc';
    const guardCol = weaponId === 'eclipse_twins' ? '#facc15' : '#334155';
    const mainOff = prog >= 0 ? (prog - 0.5) * 2.2 : -0.22;
    const offOff = prog >= 0 ? -(prog - 0.5) * 2.2 : 0.28;

    for (const [angOff, yShift] of [[mainOff, -4], [offOff, 4]]) {
      c.save();
      c.translate(cx, cy + bob);
      c.rotate(baseAngle + angOff);
      px(c, 5, yShift - 1, 4, 3, '#0f172a');
      px(c, 8, yShift - 3, 2, 7, guardCol);
      px(c, 10, yShift - 1, 11, 3, bladeMain);
      px(c, 10, yShift, 10, 1, bladeEdge);
      px(c, 21, yShift, 2, 1, bladeEdge);
      c.restore();
    }
    if (prog >= 0) {
      c.save();
      c.translate(cx, cy + bob);
      c.rotate(baseAngle);
      c.strokeStyle = bladeEdge;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(6, 0, 20, -0.75, 0.75);
      c.stroke();
      c.restore();
    }
  } else if (isPaladinWeapon(def)) {
    const baseAngle = getSwordsmanAngle(ent);
    const swingOff = (ent.swingTimer || 0) > 0 ? ((0.2 - ent.swingTimer) / 0.2 - 0.5) * 2.0 : 0;
    const angle = baseAngle + swingOff;
    c.save();
    c.translate(cx, cy + bob);
    c.rotate(angle);
    if (weaponId === 'kings_blade') {
      px(c, 4, -2, 6, 4, '#facc15');
      px(c, 9, -8, 3, 16, '#facc15');
      px(c, 12, -3, 22, 6, '#18181b');
      px(c, 13, -2, 20, 4, '#f43f5e');
      px(c, 14, -1, 18, 2, '#fef08a');
    } else if (weaponId === 'initiate_mace') {
      px(c, 5, -2, 14, 3, '#78350f');
      px(c, 17, -5, 9, 9, '#ca8a04');
      px(c, 19, -3, 5, 5, '#fef08a');
    } else if (weaponId === 'radiant_hammer') {
      px(c, 4, -2, 16, 3, '#78350f');
      px(c, 17, -8, 8, 15, '#d97706');
      px(c, 19, -6, 4, 11, '#fef08a');
    } else {
      const isSeraph = weaponId === 'seraphim_greatsword';
      px(c, 4, -2, 6, 4, '#f8fafc');
      px(c, 9, isSeraph ? -7 : -5, 3, isSeraph ? 14 : 10, '#facc15');
      px(c, 12, isSeraph ? -3 : -2, isSeraph ? 19 : 16, isSeraph ? 6 : 4, '#eab308');
      px(c, 12, -1, isSeraph ? 18 : 15, 2, '#fef9c3');
    }
    c.restore();
  } else if (isMeleeWeapon(def)) {
    const baseAngle = getSwordsmanAngle(ent);
    const swingOff = (ent.swingTimer || 0) > 0 ? ((0.2 - ent.swingTimer) / 0.2 - 0.5) * 1.9 : 0;
    const angle = baseAngle + swingOff;
    const isObs = weaponId === 'obsidian_blade';
    const isIron = weaponId === 'iron_sword';
    const isStone = weaponId === 'stone_sword';
    const bladeMain = isObs ? '#581c87' : isIron ? '#e2e8f0' : isStone ? '#94a3b8' : '#b8844c';
    const bladeEdge = isObs ? '#d8b4fe' : isIron ? '#ffffff' : isStone ? '#e2e8f0' : '#f3d5a5';
    const guardCol = isObs || isIron ? '#facc15' : '#475569';

    c.save();
    c.translate(cx, cy + bob);
    c.rotate(angle);
    px(c, 5, -2, 5, 4, '#451a03');
    px(c, 9, -5, 3, 10, guardCol);
    px(c, 12, -2, 16, 4, bladeMain);
    px(c, 12, -1, 15, 2, bladeEdge);
    px(c, 27, -1, 3, 2, bladeEdge);
    c.restore();
  } else if (isBowWeapon(def)) {
    const angle = Number.isFinite(ent.aimAngle) ? ent.aimAngle : getSwordsmanAngle(ent);
    const isViper = weaponId === 'viper_longbow';
    const isShred = weaponId === 'shredder_bow';
    const isReinf = weaponId === 'reinforced_bow';
    const limbCol = isViper ? '#22d3ee' : isShred ? '#facc15' : isReinf ? '#86efac' : '#b45309';

    c.save();
    c.translate(cx, cy + bob);
    c.rotate(angle);
    px(c, 11, -10, 3, 5, limbCol);
    px(c, 13, -6, 3, 12, limbCol);
    px(c, 11, 5, 3, 5, limbCol);
    px(c, 9, -9, 1, 18, '#e2e8f0');
    if ((ent.chargeSec || 0) > 0) px(c, 6, -1, 12, 2, '#f8fafc');
    c.restore();
  } else if (isStaffWeapon(def)) {
    const angle = Number.isFinite(ent.aimAngle) ? ent.aimAngle : getSwordsmanAngle(ent);
    const orbCol = def.color || '#c084fc';
    const shaftCol =
      weaponId === 'primordial_staff' ? '#18181b'
        : weaponId === 'sovereign_staff' ? '#4c0519'
          : weaponId === 'storm_staff' ? '#1e293b'
            : weaponId === 'tide_staff' ? '#1e3a8a'
              : '#5c3a1a';

    c.save();
    c.translate(cx, cy + bob);
    c.rotate(angle);
    px(c, 4, -1, 17, 3, shaftCol);
    px(c, 19, -4, 7, 8, weaponId === 'primordial_staff' ? '#facc15' : '#0f172a');
    px(c, 20, -3, 5, 6, orbCol);
    if (Math.sin(timeSec * 8) > -0.2) px(c, 21, -2, 2, 2, '#ffffff');
    c.restore();
  }
}

// Draws the Central Mainland Continent (NO stone wall borders — open shorelines & 5 bridges!)
function drawOrganicMeadow(c, minX, minY, maxX, maxY, state, timeSec) {
  const mLeft = MAINLAND_RECT.x;
  const mTop = MAINLAND_RECT.y;
  const mRight = MAINLAND_RECT.x + MAINLAND_RECT.w;
  const mBottom = MAINLAND_RECT.y + MAINLAND_RECT.h;

  if (mRight < minX || mLeft > maxX || mBottom < minY || mTop > maxY) return;

  const padMinX = Math.max(mLeft, Math.floor(minX));
  const padMinY = Math.max(mTop, Math.floor(minY));
  const padMaxX = Math.min(mRight, Math.ceil(maxX));
  const padMaxY = Math.min(mBottom, Math.ceil(maxY));

  px(c, padMinX, padMinY, padMaxX - padMinX, padMaxY - padMinY, '#1f5434');

  const cell = 110;
  const cxStart = Math.max(Math.floor(mLeft / cell), Math.floor(padMinX / cell) - 1);
  const cyStart = Math.max(Math.floor(mTop / cell), Math.floor(padMinY / cell) - 1);
  const cxEnd = Math.min(Math.floor(mRight / cell), Math.ceil(padMaxX / cell) + 1);
  const cyEnd = Math.min(Math.floor(mBottom / cell), Math.ceil(padMaxY / cell) + 1);

  const grassPal = ['#1d4f31', '#225d3a', '#266840', '#19452a', '#2a7046'];
  const midPal = ['#174038', '#1b4a41', '#143831', '#1f5248', '#163d35'];
  const deepPal = ['#11251f', '#152e26', '#0e1f1a', '#18352c', '#10221c'];
  const ruinsPal = ['#2d333b', '#363d47', '#242930', '#3f4752', '#1e2329'];
  const marshPal = ['#1a241b', '#222d20', '#151c16', '#283324', '#1d271c'];

  for (let cy = cyStart; cy <= cyEnd; cy += 1) {
    for (let cx = cxStart; cx <= cxEnd; cx += 1) {
      const seed = hash2D(cx * 3.1, cy * 4.7);
      const wx = cx * cell + cell / 2 + (hash2D(cx + 11, cy) - 0.5) * 64;
      const wy = cy * cell + cell / 2 + (hash2D(cx, cy + 17) - 0.5) * 64;
      if (wx < mLeft + 24 || wx > mRight - 24 || wy < mTop + 24 || wy > mBottom - 24) continue;
      const dOut = distanceOutsideSafeZone(wx, wy);
      const isMarsh = dOut >= 1300;
      const isRuins = !isMarsh && dOut >= 820;
      const isDeep = !isMarsh && !isRuins && dOut >= 500;
      const isMid = !isMarsh && !isRuins && !isDeep && dOut >= 220;
      const pal = isMarsh ? marshPal : isRuins ? ruinsPal : isDeep ? deepPal : isMid ? midPal : grassPal;
      const col = pal[Math.floor(seed * pal.length) % pal.length];

      const rx = 46 + seed * 42;
      const ry = 34 + hash2D(cx + 5, cy + 9) * 34;

      px(c, wx - rx * 0.72, wy - ry, rx * 1.44, ry * 2, col);
      px(c, wx - rx, wy - ry * 0.68, rx * 2, ry * 1.36, col);

      if (isMarsh && seed > 0.42) {
        px(c, wx - rx * 0.5, wy - ry * 0.4, rx, ry * 0.8, '#263820');
        px(c, wx - rx * 0.35, wy - ry * 0.25, rx * 0.7, ry * 0.45, '#3f6212');
        if (Math.sin(timeSec * 3.2 + wx * 0.1) > 0.35) {
          px(c, wx - 6, wy - 2, 4, 4, '#a3e635');
          px(c, wx - 5, wy - 1, 2, 2, '#ecfccb');
        }
      } else if (isRuins && seed > 0.35) {
        px(c, wx - rx * 0.55, wy - ry * 0.55, rx * 1.1, ry * 1.1, '#475569');
        px(c, wx - rx * 0.45, wy - ry * 0.45, rx * 0.9, 3, '#94a3b8');
      }
    }
  }

  // Natural cliff/water edge around the Central Mainland (replacing the old stone walls)
  px(c, mLeft, mTop, MAINLAND_RECT.w, 6, '#38bdf8');
  px(c, mLeft, mBottom - 6, MAINLAND_RECT.w, 6, '#38bdf8');
  px(c, mLeft, mTop, 6, MAINLAND_RECT.h, '#38bdf8');
  px(c, mRight - 6, mTop, 6, MAINLAND_RECT.h, '#38bdf8');

  // Crossroads spanning the Central Mainland
  const roadW = 60;
  const rx = mLeft + 12;
  const ry = TOWN_CENTER.y - roadW / 2;
  const vx = TOWN_CENTER.x - roadW / 2;
  const vy = mTop + 12;

  px(c, rx, ry - 4, MAINLAND_RECT.w - 24, roadW + 8, '#3f3021');
  px(c, vx - 4, vy, roadW + 8, MAINLAND_RECT.h - 24, '#3f3021');
  px(c, rx, ry, MAINLAND_RECT.w - 24, roadW, '#6e5237');
  px(c, vx, vy, roadW, MAINLAND_RECT.h - 24, '#6e5237');
  px(c, rx, ry + 6, MAINLAND_RECT.w - 24, roadW - 12, '#8b6b4a');
  px(c, vx + 6, vy, roadW - 12, MAINLAND_RECT.h - 24, '#8b6b4a');

  if (
    SAFE_ZONE.x + SAFE_ZONE.w >= minX &&
    SAFE_ZONE.x <= maxX &&
    SAFE_ZONE.y + SAFE_ZONE.h >= minY &&
    SAFE_ZONE.y <= maxY
  ) {
    px(c, SAFE_ZONE.x, SAFE_ZONE.y, SAFE_ZONE.w, SAFE_ZONE.h, 'rgba(34, 197, 94, 0.08)');

    const courtX = 3810 + MAINLAND_OFFSET_X;
    const courtY = 2320 + MAINLAND_OFFSET_Y;
    const courtW = 695;
    const courtH = 385;
    px(c, courtX - 4, courtY - 4, courtW + 8, courtH + 8, '#334155');
    px(c, courtX, courtY, courtW, courtH, '#58697e');

    for (let cy = courtY + 4; cy < courtY + courtH - 10; cy += 14) {
      const offset = ((cy - courtY) / 14) % 2 === 0 ? 0 : 12;
      for (let cx = courtX + 4 + offset; cx < courtX + courtW - 18; cx += 24) {
        const shade = hash2D(cx, cy);
        px(c, cx, cy, 20, 10, shade > 0.65 ? '#7a8ea6' : shade > 0.25 ? '#64748b' : '#536378');
        px(c, cx, cy, 18, 2, 'rgba(226, 232, 240, 0.22)');
      }
    }

    drawTownFountain(c, PLAZA_FOUNTAIN.x, PLAZA_FOUNTAIN.y, timeSec);
    drawAfkBox(c, AFK_ZONE, Boolean(state.inAfkZone), Number(state.afkProgress) || 0, timeSec);
    drawDuelArena(c, ARENA_ZONE, Boolean(state.arenaBusy), timeSec);
    drawDuelBox(
      c,
      DUEL_BOX,
      Number(state.arenaQueueCount) || 0,
      Boolean(state.inDuelBox || state.isSpectating),
      Boolean(state.arenaBusy),
      timeSec
    );
  }

  const bColor = state.inCombat ? '#f87171' : '#4ade80';
  for (let x = SAFE_ZONE.x; x < SAFE_ZONE.x + SAFE_ZONE.w; x += 24) {
    if (x >= vx && x <= vx + roadW) continue;
    px(c, x, SAFE_ZONE.y, 14, 4, bColor);
    px(c, x, SAFE_ZONE.y + SAFE_ZONE.h - 4, 14, 4, bColor);
  }
  for (let y = SAFE_ZONE.y; y < SAFE_ZONE.y + SAFE_ZONE.h; y += 24) {
    if (y >= ry && y <= ry + roadW) continue;
    px(c, SAFE_ZONE.x, y, 4, 14, bColor);
    px(c, SAFE_ZONE.x + SAFE_ZONE.w - 4, y, 4, 14, bColor);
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
    ctx.fillStyle = '#0f172a';
    ctx.fillText('POISONED', screenX + 1, tagY + 1);
    ctx.fillStyle = '#bef264';
    ctx.fillText('POISONED', screenX, tagY);
    tagY -= 12;
  }
  if (statusTag) {
    ctx.font = 'bold 9.5px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(statusTag, screenX + 1, tagY + 1);
    ctx.fillStyle = statusColor;
    ctx.fillText(statusTag, screenX, tagY);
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
  if (canvas.width !== cssW || canvas.height !== cssH) {
    canvas.width = cssW;
    canvas.height = cssH;
  }

  const isSpectating = Boolean(state.isSpectating);
  const isCompact = cssW < 780 || cssH < 520 || state.touchMode;

  const specTargetW = ARENA_ZONE.w + 130;
  const specTargetH = ARENA_ZONE.h + 160;
  const screenScale = isSpectating
    ? Math.max(0.35, Math.min(1.4, Math.min(cssW / specTargetW, cssH / specTargetH)))
    : isCompact
      ? Math.max(0.88, Math.min(1.65, Math.min(cssW / 520, cssH / 340)))
      : Math.max(0.6, Math.min(1.9, Math.min(cssW / 960, cssH / 540)));

  const bufW = Math.max(160, Math.ceil(cssW / screenScale) + 2);
  const bufH = Math.max(120, Math.ceil(cssH / screenScale) + 2);
  if (pixelCanvas.width !== bufW || pixelCanvas.height !== bufH) {
    pixelCanvas.width = bufW;
    pixelCanvas.height = bufH;
  }

  const halfViewW = bufW / 2;
  const halfViewH = bufH / 2;
  const targetX = isSpectating
    ? ARENA_ZONE.x + ARENA_ZONE.w / 2
    : state.isLoggedIn
      ? state.player.x + state.player.w / 2
      : PLAZA_FOUNTAIN.x;
  const targetY = isSpectating
    ? ARENA_ZONE.y + ARENA_ZONE.h / 2
    : state.isLoggedIn
      ? state.player.y + state.player.h / 2
      : PLAZA_FOUNTAIN.y;

  const camX = Math.round(Math.max(halfViewW, Math.min(WORLD_W - halfViewW, targetX)));
  const camY = Math.round(Math.max(halfViewH, Math.min(WORLD_H - halfViewH, targetY)));
  const bufOriginX = Math.floor(halfViewW - camX);
  const bufOriginY = Math.floor(halfViewH - camY);
  const offsetX = bufOriginX * screenScale;
  const offsetY = bufOriginY * screenScale;

  // Deep ocean / abyssal channels separating the Mainland and the 5 Lost Regions
  pctx.imageSmoothingEnabled = false;
  pctx.fillStyle = '#081726';
  pctx.fillRect(0, 0, bufW, bufH);
  pctx.save();
  pctx.translate(bufOriginX, bufOriginY);

  const minX = camX - halfViewW - 110;
  const maxX = camX + halfViewW + 110;
  const minY = camY - halfViewH - 110;
  const maxY = camY + halfViewH + 110;

  // 1. Draw Central Mainland + 5 Lost Regions + 5 Bridges + Gates + Objectives + Altar & Hollow Throne
  drawOrganicMeadow(pctx, minX, minY, maxX, maxY, state, timeSec);
  drawLostRegionsTerrain(pctx, minX, minY, maxX, maxY, state, timeSec);
  drawRegionGatesAndObjectives(pctx, minX, minY, maxX, maxY, state, timeSec);
  drawAncientAltarAndThrone(pctx, minX, minY, maxX, maxY, state, timeSec);
  drawBiomeHazards(pctx, minX, minY, maxX, maxY, state, timeSec);

  if (state.isLoggedIn) {
    for (const c of state.droppedCoins.values()) {
      if (c.x >= minX && c.x <= maxX && c.y >= minY && c.y <= maxY) drawCoin(pctx, c, timeSec);
    }
    for (const d of state.droppedItems.values()) {
      if (d.x >= minX && d.x <= maxX && d.y >= minY && d.y <= maxY) drawDroppedItem(pctx, d, timeSec);
    }
    if (!isSpectating) drawAimLine(pctx, state);

    const drawables = [];
    for (const shop of SHOPS) {
      if (shop.x + shop.w + 40 >= minX && shop.x - 40 <= maxX && shop.y + shop.h + 40 >= minY && shop.y - 40 <= maxY) {
        drawables.push({ kind: 'shop', sortY: shop.y + shop.h, data: shop });
      }
    }
    for (const stall of state.stalls || []) {
      if (stall.x >= minX - 60 && stall.x <= maxX + 60 && stall.y >= minY - 60 && stall.y <= maxY + 60) {
        drawables.push({ kind: 'stall', sortY: stall.y + 24, data: stall });
      }
    }
    drawables.push({ kind: 'quest_master', sortY: QUEST_MASTER.y + QUEST_MASTER.h, data: QUEST_MASTER });
    for (let i = 0; i < TREES.length; i += 1) {
      const t = TREES[i];
      if (t.x + t.w >= minX && t.x <= maxX && t.y + t.h >= minY && t.y <= maxY) {
        drawables.push({ kind: 'tree', sortY: t.hit.oy + t.hit.h + t.y, data: t, idx: i });
      }
    }
    for (const p of RUIN_PILLARS) {
      if (p.x + p.w >= minX && p.x <= maxX && p.y + p.h >= minY && p.y <= maxY) {
        drawables.push({ kind: 'pillar', sortY: p.y + p.h, data: p });
      }
    }
    for (const r of ROCKS) {
      if (r.x + r.w >= minX && r.x <= maxX && r.y + r.h >= minY && r.y <= maxY) {
        drawables.push({ kind: 'rock', sortY: r.hit.oy + r.hit.h + r.y, data: r });
      }
    }
    drawables.push({ kind: 'dummy', sortY: state.dummy.hit.oy + state.dummy.hit.h + state.dummy.y, data: state.dummy });

    for (const g of state.worldBosses?.guardians || []) {
      if (!g.alive) continue;
      if (g.x >= minX - 90 && g.x <= maxX + 90 && g.y >= minY - 90 && g.y <= maxY + 90) {
        drawables.push({ kind: 'guardian', sortY: g.y + 32, data: g });
      }
    }

    for (const m of state.mobs.values()) {
      if (!m.alive && (m.deathFade || 0) <= 0) continue;
      const mx = m.renderX ?? m.x;
      const my = m.renderY ?? m.y;
      if (mx >= minX && mx <= maxX && my >= minY && my <= maxY) {
        drawables.push({ kind: 'mob', sortY: my + 12, data: m });
      }
    }
    if (localPetsActive) {
      for (const pet of state.pets || []) {
        if (pet.summoned === false) continue;
        const pxPos = pet.renderX ?? pet.x;
        const pyPos = pet.renderY ?? pet.y;
        if (pxPos >= minX && pxPos <= maxX && pyPos >= minY && pyPos <= maxY) {
          drawables.push({ kind: 'pet', sortY: pyPos + 12, data: pet });
        }
      }
    }
    for (const rp of state.remotePlayers.values()) {
      if (rp.dead && (rp.deathAnim ?? REMOTE_DEATH_ANIM_SEC) >= REMOTE_DEATH_ANIM_SEC) continue;
      drawables.push({ kind: 'remote', sortY: (rp.renderY ?? rp.y) + 37, data: rp });
      if (rp.classId === 'tamer') {
        for (const rpet of rp.pets || []) {
          if (rpet.summoned === false) continue;
          const rpx = rpet.renderX ?? rpet.x;
          const rpy = rpet.renderY ?? rpet.y;
          if (rpx >= minX && rpx <= maxX && rpy >= minY && rpy <= maxY) {
            drawables.push({ kind: 'pet', sortY: rpy + 12, data: rpet });
          }
        }
      }
    }
    drawables.push({ kind: 'player', sortY: state.player.hit.oy + state.player.hit.h + state.player.y, data: state.player });
    drawables.sort((a, b) => a.sortY - b.sortY);

    for (const item of drawables) {
      if (item.kind === 'shop') draw25DShop(pctx, item.data, state.nearShop?.id === item.data.id, timeSec);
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
        const rp = item.data;
        const cls = CLASSES[rp.classId] || CLASSES.basic_swordsman;
        const remoteEnt = {
          x: rp.renderX ?? rp.x,
          y: rp.renderY ?? rp.y,
          w: state.player.w,
          h: state.player.h,
          facing: rp.facing,
          aimAngle: rp.renderAim ?? rp.aimAngle,
          useAimAngle: Boolean(rp.useAimAngle),
          walkPhase: rp.renderWalk ?? rp.walkPhase,
          swingTimer: rp.swingTimer,
          chargeSec: 0,
          cooldownTimer: 0,
        };
        if ((rp.invisible || rp.shadowStepped) && !rp.dead) {
          drawHeldWeaponOnly(pctx, remoteEnt, rp.weaponId, timeSec);
        } else {
          if (rp.divineBuffed && !rp.dead) drawDivineAura(pctx, remoteEnt.x + 16, remoteEnt.y + 22, timeSec);
          const wDef = rp.weaponId ? ITEM_DEFS[rp.weaponId] : null;
          const isCustomWep = Boolean(wDef && (isPaladinWeapon(wDef) || isAssassinWeapon(wDef) || wDef.id === 'primordial_staff'));
          drawPlayerPixel(
            pctx,
            remoteEnt,
            {
              classObj: cls,
              weaponId: isCustomWep ? null : (rp.weaponId ?? cls.starterWeapon),
              armorId: rp.armorId ?? cls.starterArmor,
              blocking: Boolean(rp.block),
              shielded: Boolean(rp.spawnProtected),
              speedBoosted: Boolean(rp.speedBoosted),
              poisoned: Boolean(rp.poisoned),
              fallProgress: rp.dead ? Math.min(1, (rp.deathAnim || 0) / DEATH_ANIM_SEC) : 0,
            },
            timeSec
          );
          if (isCustomWep && !rp.dead) drawHeldWeaponOnly(pctx, remoteEnt, rp.weaponId, timeSec);
        }
      } else {
        const localEnt = { ...item.data, useAimAngle: state.touchMode && state.hasTouchAimed };
        const localInvis = Boolean((state.invisible || state.shadowStepped) && !state.isDead && !state.isDying);
        const wDef = state.equippedWeaponId ? ITEM_DEFS[state.equippedWeaponId] : null;
        const isCustomWep = Boolean(wDef && (isPaladinWeapon(wDef) || isAssassinWeapon(wDef) || wDef.id === 'primordial_staff'));
        if (state.divineBuffed && !state.isDead && !state.isDying) {
          drawDivineAura(pctx, localEnt.x + 16, localEnt.y + 22, timeSec);
        }
        if (localInvis) {
          pctx.save();
          pctx.globalAlpha = state.shadowStepped ? 0.30 : 0.25;
          drawPlayerPixel(
            pctx,
            localEnt,
            {
              classObj: state.activeClass,
              weaponId: null,
              armorId: state.equippedArmorId,
              blocking: state.isBlockingNow,
              shielded: false,
              speedBoosted: state.speedBoosted,
              poisoned: state.poisoned,
              drinkAnim: state.drinkAnim,
              fallProgress: 0,
              hurtFlash: state.player.hurtFlashTimer > 0,
            },
            timeSec
          );
          pctx.restore();
          drawHeldWeaponOnly(pctx, localEnt, state.equippedWeaponId, timeSec);
          const spY = Math.round(localEnt.y + 8 + Math.sin(timeSec * 6) * 4);
          px(pctx, localEnt.x + 6, spY, 2, 2, state.shadowStepped ? '#fb7185' : '#ddd6fe');
          px(pctx, localEnt.x + 24, spY + 6, 2, 2, state.shadowStepped ? '#c084fc' : '#a5f3fc');
        } else {
          drawPlayerPixel(
            pctx,
            localEnt,
            {
              classObj: state.activeClass,
              weaponId: isCustomWep ? null : state.equippedWeaponId,
              armorId: state.equippedArmorId,
              blocking: state.isBlockingNow,
              shielded: !state.isDying && !state.isDead && !state.inActiveDuel && state.isSpawnProtected,
              speedBoosted: state.speedBoosted,
              poisoned: state.poisoned,
              drinkAnim: state.drinkAnim,
              fallProgress: state.isDying ? Math.min(1, state.deathAnimElapsed / DEATH_ANIM_SEC) : state.isDead ? 1 : 0,
              hurtFlash: state.player.hurtFlashTimer > 0,
            },
            timeSec
          );
          if (isCustomWep && !state.isDead && !state.isDying) {
            drawHeldWeaponOnly(pctx, localEnt, state.equippedWeaponId, timeSec);
          }
        }
      }
    }

    for (const pr of state.projectiles) {
      if (pr.kind === 'holy_wave') drawHolyWavePixel(pctx, pr, timeSec);
      else drawProjectilePixel(pctx, pr, timeSec);
    }
    for (const b of state.spellBursts) {
      const r = Math.round(8 + (1 - b.life / b.maxLife) * b.radius);
      pctx.strokeStyle = b.color;
      pctx.lineWidth = 3;
      pctx.strokeRect(Math.round(b.x - r), Math.round(b.y - r), r * 2, r * 2);
    }

    if (state.arenaBusy && state.arenaBorder) {
      drawArenaRedBorder(pctx, ARENA_ZONE, state.arenaBorder, timeSec);
    }
  }

  pctx.restore();

  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#081726';
  ctx.fillRect(0, 0, cssW, cssH);
  ctx.drawImage(pixelCanvas, 0, 0, bufW, bufH, 0, 0, bufW * screenScale, bufH * screenScale);

  // Biome Atmospheric Effects (Hollow Mire Fog & Frozen Kingdom Frost)
  drawHollowMireFogVignette(ctx, cssW, cssH, state, timeSec);

  const inRedStorm = Boolean(
    state.isLoggedIn &&
      state.inActiveDuel &&
      !state.isDead &&
      !state.isDying &&
      state.arenaBorder?.active &&
      state.arenaBorder.stage > 0 &&
      state.arenaBorder.safeRect &&
      (state.player.x + 16 < state.arenaBorder.safeRect.minX ||
        state.player.x + 16 > state.arenaBorder.safeRect.maxX ||
        state.player.y + 20 < state.arenaBorder.safeRect.minY ||
        state.player.y + 20 > state.arenaBorder.safeRect.maxY)
  );

  if (inRedStorm) {
    const pulse = 0.28 + Math.sin(timeSec * 8) * 0.08;
    const grad = ctx.createRadialGradient(cssW / 2, cssH / 2, Math.min(cssW, cssH) * 0.25, cssW / 2, cssH / 2, Math.max(cssW, cssH) * 0.7);
    grad.addColorStop(0, 'rgba(220, 38, 38, 0)');
    grad.addColorStop(1, `rgba(220, 38, 38, ${pulse.toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cssW, cssH);
  } else if (state.isLoggedIn && state.poisoned && !state.isDead && !state.isDying) {
    const pulse = 0.22 + Math.sin(timeSec * 6) * 0.08;
    const grad = ctx.createRadialGradient(cssW / 2, cssH / 2, Math.min(cssW, cssH) * 0.28, cssW / 2, cssH / 2, Math.max(cssW, cssH) * 0.7);
    grad.addColorStop(0, 'rgba(132, 204, 22, 0)');
    grad.addColorStop(1, `rgba(101, 163, 13, ${pulse.toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cssW, cssH);
  } else if (state.isLoggedIn && state.shadowStepped && !state.isDead && !state.isDying) {
    const pulse = 0.22 + Math.sin(timeSec * 5.5) * 0.06;
    const grad = ctx.createRadialGradient(cssW / 2, cssH / 2, Math.min(cssW, cssH) * 0.30, cssW / 2, cssH / 2, Math.max(cssW, cssH) * 0.72);
    grad.addColorStop(0, 'rgba(244, 63, 94, 0)');
    grad.addColorStop(1, `rgba(159, 18, 57, ${pulse.toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cssW, cssH);
  } else if (state.isLoggedIn && state.divineBuffed && !state.isDead && !state.isDying) {
    const pulse = 0.14 + Math.sin(timeSec * 5) * 0.05;
    const grad = ctx.createRadialGradient(cssW / 2, cssH / 2, Math.min(cssW, cssH) * 0.36, cssW / 2, cssH / 2, Math.max(cssW, cssH) * 0.74);
    grad.addColorStop(0, 'rgba(250, 204, 21, 0)');
    grad.addColorStop(1, `rgba(234, 179, 8, ${pulse.toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cssW, cssH);
  } else if (state.isLoggedIn && state.invisible && !state.isDead && !state.isDying) {
    const pulse = 0.14 + Math.sin(timeSec * 4) * 0.04;
    const grad = ctx.createRadialGradient(cssW / 2, cssH / 2, Math.min(cssW, cssH) * 0.34, cssW / 2, cssH / 2, Math.max(cssW, cssH) * 0.72);
    grad.addColorStop(0, 'rgba(167, 139, 250, 0)');
    grad.addColorStop(1, `rgba(109, 40, 217, ${pulse.toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cssW, cssH);
  }

  if (state.isLoggedIn) {
    const toScreenX = (wx) => wx * screenScale + offsetX;
    const toScreenY = (wy) => wy * screenScale + offsetY;

    for (const shop of SHOPS) {
      const sx = toScreenX(shop.x + shop.w / 2);
      const sy = toScreenY(shop.y - 26);
      if (sx < -90 || sx > cssW + 90 || sy < -40 || sy > cssH + 40) continue;
      drawFloatingSign(ctx, sx, sy, shop.signText, shop.roofTrim, shop.roofTrim, 100);
    }

    const ax = toScreenX(AFK_ZONE.x + AFK_ZONE.w / 2);
    const ay = toScreenY(AFK_ZONE.y - 10);
    if (ax >= -120 && ax <= cssW + 120 && ay >= -40 && ay <= cssH + 40) {
      const afkText = state.inAfkZone ? `AFK +3c (${Math.max(1, Math.ceil(state.afkRemainingSec || 60))}s)` : 'AFK BOX · 3c/min';
      drawFloatingSign(ctx, ax, ay, afkText, state.inAfkZone ? '#fef08a' : '#facc15', state.inAfkZone ? '#fef08a' : '#fbbf24', 118);
    }

    const arX = toScreenX(ARENA_ZONE.x + ARENA_ZONE.w / 2);
    const arY = toScreenY(ARENA_ZONE.y - 10);
    if (arX >= -160 && arX <= cssW + 160 && arY >= -40 && arY <= cssH + 40) {
      const b = state.arenaBorder;
      const shrinkSec = b?.active && b.nextShrinkAt ? Math.max(0, Math.ceil((b.nextShrinkAt - wallNow) / 1000)) : 0;
      let arenaText = 'DUEL ARENA · KEEP GEAR';
      if (state.arenaBusy && b?.active) {
        const prefix = isSpectating ? 'SPECTATING · ' : '';
        arenaText = b.stage > 0 ? `${prefix}RED BORDER LVL ${b.stage} (${b.dps}/s) · SHRINK ${shrinkSec}s` : `${prefix}LIVE FIGHT · BORDER IN ${shrinkSec}s`;
      } else if (isSpectating) arenaText = 'TOP VIEW · SPECTATING';
      else if (state.arenaBusy) arenaText = 'DUEL ARENA · LIVE FIGHT';
      const isStorm = Boolean(state.arenaBusy && b?.stage > 0);
      drawFloatingSign(ctx, arX, arY, arenaText, isStorm ? '#ef4444' : isSpectating ? '#38bdf8' : state.arenaBusy ? '#f87171' : '#facc15', isStorm ? '#fecaca' : isSpectating ? '#bae6fd' : state.arenaBusy ? '#fecaca' : '#fde047', 175);
    }

    const dbX = toScreenX(DUEL_BOX.x + DUEL_BOX.w / 2);
    const dbY = toScreenY(DUEL_BOX.y - 10);
    if (dbX >= -120 && dbX <= cssW + 120 && dbY >= -40 && dbY <= cssH + 40) {
      const q = Number(state.arenaQueueCount) || 0;
      const duelBoxText = state.arenaBusy ? 'SPECTATE MATCH' : q >= 2 ? 'DUEL READY (2/2)' : q === 1 ? 'WAITING (1/2)' : 'DUEL BOX (0/2)';
      drawFloatingSign(ctx, dbX, dbY, duelBoxText, state.arenaBusy ? '#38bdf8' : q >= 2 ? '#4ade80' : '#facc15', state.arenaBusy ? '#bae6fd' : q >= 2 ? '#bbf7d0' : '#fde047', 118);
    }

    const qx = toScreenX(QUEST_MASTER.x + 68);
    const qy = toScreenY(QUEST_MASTER.y - 24);
    const markerBob = Math.sin(timeSec * 5) * 3;
    ctx.font = 'bold 18px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = state.questReady ? '#4ade80' : '#facc15';
    ctx.fillText(state.questReady ? '?' : '!', qx, qy - 10 + markerBob);

    // Draw Guardians, Altar, Bridges, Stalls & Emotes overlays
    drawRegionOverlaysAndSigns(ctx, toScreenX, toScreenY, cssW, cssH, state, nowMs);

    for (const m of state.mobs.values()) {
      if (!m.alive) continue;
      const mx = m.renderX ?? m.x;
      const my = m.renderY ?? m.y;
      if (mx < minX || mx > maxX || my < minY || my > maxY) continue;
      const cfg = MOB_VISUALS[m.typeKey] || MOB_VISUALS.slime_E;
      drawEntityOverlayUI(
        ctx,
        toScreenX(mx),
        toScreenY(my - cfg.radius - 16),
        m.hp ?? cfg.maxHp,
        m.maxHp || cfg.maxHp,
        cfg.label,
        cfg.tier === 'ELITE' ? '#facc15' : cfg.kind === 'witch' ? '#a3e635' : cfg.kind === 'golem' ? '#e2e8f0' : cfg.kind === 'spider' ? '#fda4af' : '#fbbf24',
        m.aggro ? '!' : ''
      );
    }

    if (localPetsActive) {
      for (const pet of state.pets || []) {
        if (pet.summoned === false) continue;
        const pxPos = pet.renderX ?? pet.x;
        const pyPos = pet.renderY ?? pet.y;
        if (pxPos < minX || pxPos > maxX || pyPos < minY || pyPos > maxY) continue;
        const cfg = MOB_VISUALS[pet.typeKey] || MOB_VISUALS.slime_E;
        drawEntityOverlayUI(
          ctx,
          toScreenX(pxPos),
          toScreenY(pyPos - cfg.radius - 16),
          pet.hp ?? cfg.maxHp,
          pet.maxHp || cfg.maxHp,
          `${pet.recalling ? '[RETURNING] ' : '[PET] '}${pet.label || cfg.label}`,
          pet.recalling ? '#38bdf8' : '#34d399'
        );
      }
    }

    const partyAccSet = new Set((state.party?.members || []).map((m) => m.accountId));
    for (const rp of state.remotePlayers.values()) {
      if (!rp.dead && !rp.invisible && !rp.shadowStepped) {
        const rx = (rp.renderX ?? rp.x) + state.player.w / 2;
        const ry = rp.renderY ?? rp.y;
        const isParty = partyAccSet.has(rp.accountId);
        const tagName = `${rp.guildTag ? `[${rp.guildTag}] ` : ''}${rp.username || 'Player'}`;
        drawEntityOverlayUI(
          ctx,
          toScreenX(rx),
          toScreenY(ry - 24),
          rp.hp ?? rp.maxHp ?? 100,
          rp.maxHp ?? 100,
          tagName,
          isParty ? '#4ade80' : rp.inDuel ? '#fde047' : '#f8fafc',
          '',
          Boolean(rp.poisoned),
          rp.divineBuffed ? 'AEGIS' : '',
          '#fef08a'
        );
        if ((rp.webHp || 0) > 0) drawSpiderWebOverlay(ctx, toScreenX(rx), toScreenY(ry + 20), rp.webHp);
      }

      if (rp.classId === 'tamer') {
        for (const rpet of rp.pets || []) {
          if (rpet.summoned === false) continue;
          const rpx = rpet.renderX ?? rpet.x;
          const rpy = rpet.renderY ?? rpet.y;
          if (rpx < minX || rpx > maxX || rpy < minY || rpy > maxY) continue;
          const cfg = MOB_VISUALS[rpet.typeKey] || MOB_VISUALS.slime_E;
          const ownerTag = rp.username ? `${rp.username}'s` : 'PET';
          drawEntityOverlayUI(ctx, toScreenX(rpx), toScreenY(rpy - cfg.radius - 16), rpet.hp ?? cfg.maxHp, rpet.maxHp || cfg.maxHp, `${ownerTag} ${rpet.label || cfg.label}`, '#fb923c');
        }
      }
    }

    if (!state.isDying && !state.isDead) {
      const pxMid = state.player.x + state.player.w / 2;
      const pyTop = state.player.y;
      const localTag = state.shadowStepped ? 'SHADOW STEP' : state.divineBuffed ? 'AEGIS +25%' : state.invisible ? 'INVISIBLE' : '';
      const localTagColor = state.shadowStepped ? '#fda4af' : state.divineBuffed ? '#fef08a' : '#ddd6fe';
      const myDisplay = `${state.guildTag ? `[${state.guildTag}] ` : ''}${state.username}`;
      drawEntityOverlayUI(
        ctx,
        toScreenX(pxMid),
        toScreenY(pyTop - 24),
        state.player.hp,
        state.player.maxHp,
        myDisplay,
        isSpectating ? '#38bdf8' : state.shadowStepped ? '#fda4af' : state.divineBuffed ? '#fef08a' : state.invisible ? '#ddd6fe' : '#ffffff',
        '',
        Boolean(state.poisoned),
        localTag,
        localTagColor
      );
      if ((state.player.webHp || 0) > 0) drawSpiderWebOverlay(ctx, toScreenX(pxMid), toScreenY(pyTop + 20), state.player.webHp);
    }

    ctx.font = 'bold 14px "Courier New", monospace';
    ctx.textAlign = 'center';
    for (const pop of state.damagePopups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.fillStyle = '#0f172a';
      ctx.fillText(pop.text, toScreenX(pop.x) + 1, toScreenY(pop.y) + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, toScreenX(pop.x), toScreenY(pop.y));
      ctx.restore();
    }

    if (!isSpectating && !state.touchMode && !state.anyMenuOpen && !isMeleeWeapon(state.activeWeapon)) {
      const mx = Math.round(state.mouseWorldX * screenScale + offsetX);
      const my = Math.round(state.mouseWorldY * screenScale + offsetY);
      ctx.strokeStyle = isStaffWeapon(state.activeWeapon) ? state.activeWeapon.color : '#f8fafc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mx, my, 6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  return { scale: screenScale, offsetX, offsetY };
}

// Illustrative Minimap (Shows ONLY Players, Party & Guardians — NO regular mobs!)
export function renderMinimap(mctx, mCanvas, state, nowMs = performance.now()) {
  renderIllustrativeMinimap(mctx, mCanvas, state, nowMs);
}
