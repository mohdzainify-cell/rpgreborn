import {
  CLASSES,
  DEATH_ANIM_SEC,
  ITEM_DEFS,
  MOB_VISUALS,
  QUEST_MASTER,
  REMOTE_DEATH_ANIM_SEC,
  ROCKS,
  RUIN_PILLARS,
  SAFE_ZONE,
  SHOPS,
  SPIDER_WEB_MAX_HP,
  TOWN_CENTER,
  TREES,
  WORLD_BORDER,
  WORLD_H,
  WORLD_W,
  distanceOutsideSafeZone,
  getBowRange,
  getHitbox,
  getHpBarColor,
  getHurtbox,
  getSwordsmanAngle,
  isBowWeapon,
  isMeleeWeapon,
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
  drawTownFountain,
  drawTree,
  hash2D,
  px,
} from './renderWorldObjects.js';

// Offscreen low-resolution buffer so the entire world scales up as chunky retro pixel art
const pixelCanvas = document.createElement('canvas');
const pctx = pixelCanvas.getContext('2d');
pctx.imageSmoothingEnabled = false;

function drawOrganicMeadow(c, minX, minY, maxX, maxY, isInCombat, timeSec) {
  const padMinX = Math.max(0, Math.floor(minX));
  const padMinY = Math.max(0, Math.floor(minY));
  const padMaxX = Math.min(WORLD_W, Math.ceil(maxX));
  const padMaxY = Math.min(WORLD_H, Math.ceil(maxY));

  px(c, padMinX, padMinY, padMaxX - padMinX, padMaxY - padMinY, '#1f5434');

  const cell = 110;
  const cxStart = Math.max(-1, Math.floor(minX / cell) - 1);
  const cyStart = Math.max(-1, Math.floor(minY / cell) - 1);
  const cxEnd = Math.ceil(maxX / cell) + 1;
  const cyEnd = Math.ceil(maxY / cell) + 1;

  const grassPal = ['#1d4f31', '#225d3a', '#266840', '#19452a', '#2a7046'];
  const midPal = ['#174038', '#1b4a41', '#143831', '#1f5248', '#163d35'];
  const deepPal = ['#11251f', '#152e26', '#0e1f1a', '#18352c', '#10221c'];
  const ruinsPal = ['#2d333b', '#363d47', '#242930', '#3f4752', '#1e2329'];

  for (let cy = cyStart; cy <= cyEnd; cy += 1) {
    for (let cx = cxStart; cx <= cxEnd; cx += 1) {
      const seed = hash2D(cx * 3.1, cy * 4.7);
      const jitterX = (hash2D(cx + 11, cy) - 0.5) * 64;
      const jitterY = (hash2D(cx, cy + 17) - 0.5) * 64;
      const wx = cx * cell + cell / 2 + jitterX;
      const wy = cy * cell + cell / 2 + jitterY;
      const dOut = distanceOutsideSafeZone(wx, wy);
      const isRuins = dOut >= 720;
      const isDeep = !isRuins && dOut >= 420;
      const isMid = !isRuins && !isDeep && dOut >= 180;
      const pal = isRuins ? ruinsPal : isDeep ? deepPal : isMid ? midPal : grassPal;
      const col = pal[Math.floor(seed * pal.length) % pal.length];

      const rx = 46 + seed * 42;
      const ry = 34 + hash2D(cx + 5, cy + 9) * 34;

      px(c, wx - rx * 0.72, wy - ry, rx * 1.44, ry * 2, col);
      px(c, wx - rx, wy - ry * 0.68, rx * 2, ry * 1.36, col);

      if (isRuins && seed > 0.35) {
        // Cracked ancient flagstones in the Stone Ruins
        px(c, wx - rx * 0.55, wy - ry * 0.55, rx * 1.1, ry * 1.1, '#475569');
        px(c, wx - rx * 0.45, wy - ry * 0.45, rx * 0.9, 3, '#94a3b8');
        px(c, wx - 4, wy - ry * 0.3, 4, ry * 0.6, '#1e293b');
        px(c, wx + 8, wy - 6, 10, 4, '#4d7c0f');
      } else if (seed > 0.45) {
        const hi = isDeep ? '#1e4237' : isMid ? '#266358' : '#317c4f';
        px(c, wx - rx * 0.4, wy - ry * 0.45, rx * 0.8, ry * 0.75, hi);
      }
    }
  }

  // Scattered organic pixel grass tufts, moss & wildflowers
  const grassCell = 46;
  const gxStart = Math.max(0, Math.floor(minX / grassCell));
  const gyStart = Math.max(0, Math.floor(minY / grassCell));
  const gxEnd = Math.ceil(maxX / grassCell);
  const gyEnd = Math.ceil(maxY / grassCell);

  for (let gy = gyStart; gy <= gyEnd; gy += 1) {
    for (let gx = gxStart; gx <= gxEnd; gx += 1) {
      const h = hash2D(gx * 7.3, gy * 5.9);
      if (h < 0.24) continue;

      const x = gx * grassCell + Math.floor(hash2D(gx + 2, gy) * (grassCell - 8));
      const y = gy * grassCell + Math.floor(hash2D(gx, gy + 4) * (grassCell - 8));
      const dOut = distanceOutsideSafeZone(x, y);
      const isRuins = dOut >= 720;
      const isDeep = !isRuins && dOut >= 420;
      const isMid = !isRuins && !isDeep && dOut >= 180;
      const sway = Math.round(Math.sin(timeSec * 2.1 + x * 0.025 + y * 0.02));

      const bladeMain = isRuins ? '#4d7c0f' : isDeep ? '#2a6350' : isMid ? '#34d399' : '#4ade80';
      const bladeTip = isRuins ? '#a3e635' : isDeep ? '#3d876d' : isMid ? '#a7f3d0' : '#bbf7d0';
      const bladeDark = isRuins ? '#1a2e05' : isDeep ? '#0c1a15' : isMid ? '#0f4c42' : '#14532d';

      px(c, x, y + 4, 8, 2, bladeDark);
      px(c, x + sway, y, 2, 6, bladeMain);
      px(c, x + 3 + sway, y - 2, 2, 8, bladeTip);
      px(c, x + 6 + sway, y + 1, 2, 5, bladeMain);

      if (h > 0.7) {
        const fx = x + 10 + Math.floor(hash2D(gx + 9, gy + 3) * 10);
        const fy = y - 2 + Math.floor(hash2D(gx + 5, gy + 8) * 10);
        if (isRuins) {
          px(c, fx, fy, 4, 2, '#64748b');
          px(c, fx + 1, fy - 2, 2, 2, '#cbd5e1');
        } else if (isDeep) {
          px(c, fx, fy, 4, 2, '#6d28d9');
          px(c, fx + 1, fy - 2, 2, 2, '#e879f9');
        } else if (isMid) {
          px(c, fx, fy, 2, 4, '#2dd4bf');
          px(c, fx - 1, fy - 2, 4, 2, '#bae6fd');
        } else {
          px(c, fx, fy + 2, 2, 4, '#16a34a');
          px(c, fx - 1, fy, 4, 2, h > 0.86 ? '#fde047' : '#fb7185');
        }
      }
    }
  }

  // Dirt crossroads through Town Center with dithered stone curbs
  const roadW = 60;
  const rx = WORLD_BORDER.x;
  const ry = TOWN_CENTER.y - roadW / 2;
  const vx = TOWN_CENTER.x - roadW / 2;
  const vy = WORLD_BORDER.y;

  px(c, rx, ry - 4, WORLD_BORDER.w, roadW + 8, '#3f3021');
  px(c, vx - 4, vy, roadW + 8, WORLD_BORDER.h, '#3f3021');
  px(c, rx, ry, WORLD_BORDER.w, roadW, '#6e5237');
  px(c, vx, vy, roadW, WORLD_BORDER.h, '#6e5237');
  px(c, rx, ry + 6, WORLD_BORDER.w, roadW - 12, '#8b6b4a');
  px(c, vx + 6, vy, roadW - 12, WORLD_BORDER.h, '#8b6b4a');

  const pCell = 36;
  for (let x = Math.max(rx, Math.floor(minX / pCell) * pCell); x < Math.min(rx + WORLD_BORDER.w, maxX); x += pCell) {
    const h = hash2D(x, ry);
    if (h > 0.42) {
      px(c, x + Math.floor(h * 14), ry + 10 + Math.floor(hash2D(x + 2, ry) * (roadW - 22)), 4, 2, '#644a32');
    }
  }

  // Safe Town cobblestone courtyard & Quest Master terrace
  if (
    SAFE_ZONE.x + SAFE_ZONE.w >= minX &&
    SAFE_ZONE.x <= maxX &&
    SAFE_ZONE.y + SAFE_ZONE.h >= minY &&
    SAFE_ZONE.y <= maxY
  ) {
    px(c, SAFE_ZONE.x, SAFE_ZONE.y, SAFE_ZONE.w, SAFE_ZONE.h, 'rgba(34, 197, 94, 0.08)');

    const courtX = TOWN_CENTER.x - 320;
    const courtY = TOWN_CENTER.y - 102;
    const courtW = 640;
    const courtH = 204;
    px(c, courtX - 4, courtY - 4, courtW + 8, courtH + 8, '#334155');
    px(c, courtX, courtY, courtW, courtH, '#58697e');

    const qmPadX = QUEST_MASTER.x - 16;
    const qmPadY = QUEST_MASTER.y - 10;
    const qmPadW = QUEST_MASTER.w + 32;
    const qmPadH = QUEST_MASTER.h + 38;
    px(c, qmPadX - 4, qmPadY - 4, qmPadW + 8, qmPadH + 8, '#334155');
    px(c, qmPadX, qmPadY, qmPadW, qmPadH, '#58697e');

    for (let cy = courtY + 4; cy < courtY + courtH - 10; cy += 14) {
      const offset = ((cy - courtY) / 14) % 2 === 0 ? 0 : 12;
      for (let cx = courtX + 4 + offset; cx < courtX + courtW - 18; cx += 24) {
        const shade = hash2D(cx, cy);
        px(c, cx, cy, 20, 10, shade > 0.65 ? '#7a8ea6' : shade > 0.25 ? '#64748b' : '#536378');
        px(c, cx, cy, 18, 2, 'rgba(226, 232, 240, 0.22)');
      }
    }

    const gateColor = isInCombat ? '#ef4444' : '#4ade80';
    const flicker = Math.sin(timeSec * 12) > 0 ? '#fef08a' : '#fb923c';
    const gates = [
      [SAFE_ZONE.x + 2, ry - 14],
      [SAFE_ZONE.x + 2, ry + roadW + 2],
      [SAFE_ZONE.x + SAFE_ZONE.w - 14, ry - 14],
      [SAFE_ZONE.x + SAFE_ZONE.w - 14, ry + roadW + 2],
      [vx - 14, SAFE_ZONE.y + 2],
      [vx + roadW + 2, SAFE_ZONE.y + 2],
      [vx - 14, SAFE_ZONE.y + SAFE_ZONE.h - 16],
      [vx + roadW + 2, SAFE_ZONE.y + SAFE_ZONE.h - 16],
    ];
    for (const [gx, gy] of gates) {
      px(c, gx, gy + 10, 14, 6, 'rgba(0,0,0,0.4)');
      px(c, gx, gy - 8, 12, 22, '#475569');
      px(c, gx + 2, gy - 8, 8, 18, '#64748b');
      px(c, gx - 2, gy - 12, 16, 6, '#334155');
      px(c, gx, gy - 12, 14, 2, '#cbd5e1');
      px(c, gx + 3, gy - 16, 6, 4, gateColor);
      px(c, gx + 4, gy - 20, 4, 4, flicker);
    }

    const lamps = [
      [TOWN_CENTER.x - 140, TOWN_CENTER.y - 84],
      [TOWN_CENTER.x + 132, TOWN_CENTER.y - 84],
      [TOWN_CENTER.x - 140, TOWN_CENTER.y + 82],
      [TOWN_CENTER.x + 132, TOWN_CENTER.y + 82],
    ];
    for (const [lx, ly] of lamps) {
      c.fillStyle = 'rgba(253, 224, 71, 0.14)';
      c.beginPath();
      c.arc(lx + 4, ly - 10, 26 + Math.sin(timeSec * 5 + lx) * 2, 0, Math.PI * 2);
      c.fill();
      px(c, lx, ly + 8, 10, 4, 'rgba(0,0,0,0.4)');
      px(c, lx + 2, ly - 16, 4, 26, '#1e293b');
      px(c, lx + 3, ly - 16, 2, 24, '#475569');
      px(c, lx - 2, ly - 22, 12, 4, '#334155');
      px(c, lx, ly - 18, 8, 6, '#facc15');
      px(c, lx + 2, ly - 16, 4, 2, '#fef9c3');
    }

    drawTownFountain(c, TOWN_CENTER.x, TOWN_CENTER.y, timeSec);
  }

  const bColor = isInCombat ? '#f87171' : '#4ade80';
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

  px(c, WORLD_BORDER.x, WORLD_BORDER.y, WORLD_BORDER.w, 6, '#facc15');
  px(c, WORLD_BORDER.x, WORLD_BORDER.y + WORLD_BORDER.h - 6, WORLD_BORDER.w, 6, '#facc15');
  px(c, WORLD_BORDER.x, WORLD_BORDER.y, 6, WORLD_BORDER.h, '#facc15');
  px(c, WORLD_BORDER.x + WORLD_BORDER.w - 6, WORLD_BORDER.y, 6, WORLD_BORDER.h, '#facc15');
}

function drawMobPixel(c, m, timeSec) {
  if (!m.alive && (m.deathFade || 0) <= 0) return;
  const cfg = MOB_VISUALS[m.typeKey] || MOB_VISUALS.slime_E;
  const x = Math.round(m.renderX ?? m.x);
  const y = Math.round(m.renderY ?? m.y);
  const moving = Math.hypot(m.vx || 0, m.vy || 0) > 4;
  const flash = m.hurtTimer > 0;

  c.save();
  if (!m.alive) c.globalAlpha = Math.max(0, (m.deathFade || 0) / 0.55);

  if (cfg.kind === 'golem') {
    const step = m.alive && moving ? Math.floor(Math.sin(timeSec * 6) * 3) : 0;
    px(c, x - 24, y + 10, 48, 10, 'rgba(0,0,0,0.48)');
    // Heavy stone legs with beveled shading
    px(c, x - 14, y + 4 + step, 10, 14, '#1e293b');
    px(c, x - 12, y + 4 + step, 6, 12, '#475569');
    px(c, x - 12, y + 4 + step, 4, 2, '#94a3b8');
    px(c, x + 4, y + 4 - step, 10, 14, '#1e293b');
    px(c, x + 6, y + 4 - step, 6, 12, '#475569');
    px(c, x + 6, y + 4 - step, 4, 2, '#94a3b8');
    // Broad mossy stone torso
    px(c, x - 20, y - 22, 40, 28, flash ? '#fecaca' : cfg.rimColor);
    px(c, x - 16, y - 18, 32, 22, flash ? '#fca5a5' : cfg.bodyColor);
    px(c, x - 14, y - 18, 28, 4, '#94a3b8');
    px(c, x - 12, y - 2, 24, 2, '#334155');
    // Moss shoulder caps
    px(c, x - 18, y - 24, 16, 4, '#4d7c0f');
    px(c, x - 16, y - 22, 10, 2, '#84cc16');
    px(c, x + 4, y - 24, 14, 4, '#65a30d');
    // Swinging boulder arms & fists
    px(c, x - 28, y - 14 + step, 10, 22, '#334155');
    px(c, x - 26, y - 12 + step, 6, 18, '#64748b');
    px(c, x - 28, y + 4 + step, 10, 4, '#94a3b8');
    px(c, x + 18, y - 14 - step, 10, 22, '#334155');
    px(c, x + 20, y - 12 - step, 6, 18, '#64748b');
    px(c, x + 18, y + 4 - step, 10, 4, '#94a3b8');
    // Glowing cyan eyes & pulsing golden chest rune
    px(c, x - 9, y - 12, 6, 4, '#38bdf8');
    px(c, x + 3, y - 12, 6, 4, '#38bdf8');
    px(c, x - 8, y - 11, 2, 2, '#e0f2fe');
    px(c, x + 4, y - 11, 2, 2, '#e0f2fe');
    px(c, x - 3, y - 4, 6, 6, Math.sin(timeSec * 5) > 0 ? '#facc15' : '#eab308');
    px(c, x - 1, y - 2, 2, 2, '#fef9c3');
  } else if (cfg.kind === 'spider') {
    const step = m.alive && moving ? Math.floor(Math.sin(timeSec * 14) * 3) : 0;
    px(c, x - 18, y + 6, 36, 8, 'rgba(0,0,0,0.45)');
    const legRim = flash ? '#fecaca' : cfg.tier === 'D' ? '#fef08a' : '#e2e8f0';
    const legCol = flash ? '#fca5a5' : '#1e1b4b';
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i += 1) {
        const yOff = -8 + i * 4;
        const w = (i % 2 === 0 ? 1 : -1) * step;
        px(c, x + side * 8, y + yOff - 1, side * 6, 4, legRim);
        px(c, x + side * 8, y + yOff, side * 6, 2, legCol);
        px(c, x + side * 14, y + yOff - 5 + w, side * 4, 8, legRim);
        px(c, x + side * 14, y + yOff - 4 + w, side * 4, 6, legCol);
      }
    }
    px(c, x - 13, y - 13, 26, 18, flash ? '#fecaca' : cfg.accentColor || '#f43f5e');
    px(c, x - 11, y - 11, 22, 14, flash ? '#fca5a5' : cfg.bodyColor);
    // Hourglass marking
    px(c, x - 5, y - 8, 10, 2, cfg.tier === 'D' ? '#fde047' : '#fb7185');
    px(c, x - 3, y - 6, 6, 2, '#facc15');
    px(c, x - 5, y - 4, 10, 2, cfg.tier === 'D' ? '#fde047' : '#fb7185');
    px(c, x - 7, y + 2, 14, 9, '#1e1b4b');
    px(c, x - 4, y + 10, 2, 4, '#f8fafc');
    px(c, x + 2, y + 10, 2, 4, '#f8fafc');
    if (m.alive) {
      px(c, x - 5, y + 4, 3, 3, '#ff4444');
      px(c, x + 2, y + 4, 3, 3, '#ff4444');
      px(c, x - 5, y + 4, 1, 1, '#fef08a');
      px(c, x + 2, y + 4, 1, 1, '#fef08a');
    }
  } else {
    const isC = cfg.tier === 'C';
    const isD = cfg.tier === 'D';
    const hop = m.alive ? Math.round(Math.abs(Math.sin(m.hopPhase || 0)) * (moving ? 6 : 2)) : 0;
    const bodyW = isC ? 34 : isD ? 30 : 24;
    const bodyH = isC ? 25 : isD ? 22 : 18;
    const bx = x - bodyW / 2;
    const by = y + 8 - bodyH - hop;
    px(c, x - bodyW / 2, y + 6, bodyW, 8, 'rgba(0,0,0,0.34)');
    px(c, bx - 2, by + 2, bodyW + 4, bodyH - 2, flash ? '#fca5a5' : cfg.rimColor);
    px(c, bx, by, bodyW, bodyH, flash ? '#fecaca' : cfg.bodyColor);
    px(c, bx + 2, by + 2, bodyW - 4, bodyH - 4, flash ? '#ffffff' : cfg.bodyColor);
    if (isC && m.alive) {
      px(c, x - 8, by - 5, 5, 5, '#e9d5ff');
      px(c, x - 2, by - 7, 4, 7, '#f3e8ff');
      px(c, x + 3, by - 5, 5, 5, '#e9d5ff');
    } else if (isD && m.alive) {
      px(c, x - 6, by - 4, 4, 4, '#bae6fd');
      px(c, x - 2, by - 6, 4, 6, '#e0f2fe');
      px(c, x + 2, by - 4, 4, 4, '#bae6fd');
    }
    px(c, bx + 4, by + 4, 6, 4, cfg.glossColor);
    px(c, bx + 4, by + 9, 3, 2, 'rgba(255,255,255,0.5)');
    if (m.alive) {
      const lx = Math.max(-2, Math.min(2, Math.round((m.vx || 0) * 0.04)));
      px(c, x - 6 + lx, by + bodyH - 8, 4, 4, m.aggro ? '#991b1b' : '#0f172a');
      px(c, x + 2 + lx, by + bodyH - 8, 4, 4, m.aggro ? '#991b1b' : '#0f172a');
      px(c, x - 5 + lx, by + bodyH - 8, 1, 1, '#ffffff');
      px(c, x + 3 + lx, by + bodyH - 8, 1, 1, '#ffffff');
    }
  }
  c.restore();
}

function drawPlayerPixel(c, p, opts, timeSec) {
  const cls = opts.classObj;
  const weaponId = opts.weaponId ?? null;
  const armorId = opts.armorId ?? null;
  const fall = Math.max(0, Math.min(1, Number(opts.fallProgress) || 0));
  const flash = Boolean(opts.hurtFlash);
  const bob = fall > 0 ? 0 : Math.round(Math.abs(Math.sin(p.walkPhase)) * 2);
  const x = Math.round(p.x);
  const y = Math.round(p.y - bob);

  if (opts.speedBoosted && fall <= 0) {
    px(c, x + 2, p.y + p.h - 8, 28, 8, 'rgba(56, 189, 248, 0.42)');
  }
  px(c, x + 4 + Math.round(fall * 8), p.y + p.h - 6, 24 + Math.round(fall * 10), 6, 'rgba(0,0,0,0.4)');

  c.save();
  if (fall > 0) {
    const eased = 1 - Math.pow(1 - fall, 3);
    const pivotX = x + p.w / 2;
    const pivotY = p.y + p.h - 6;
    c.globalAlpha = Math.max(0.28, 1 - fall * 0.55);
    c.translate(pivotX, pivotY);
    c.rotate(eased * (Math.PI / 2));
    c.translate(-pivotX, -pivotY);
  }

  const stride = fall > 0 ? 0 : Math.round(Math.sin(p.walkPhase) * 4);
  // Boots with top cuff highlight
  px(c, x + 8, y + 30 + Math.round(stride * 0.5), 6, 8, '#3b2416');
  px(c, x + 8, y + 30 + Math.round(stride * 0.5), 6, 2, '#6b4423');
  px(c, x + 18, y + 30 - Math.round(stride * 0.5), 6, 8, '#3b2416');
  px(c, x + 18, y + 30 - Math.round(stride * 0.5), 6, 2, '#6b4423');

  // Archer back quiver & feathered arrows
  if (cls.id === 'archer' && fall <= 0) {
    px(c, x + 2, y + 12, 6, 14, '#78350f');
    px(c, x + 2, y + 8, 2, 4, '#f8fafc');
    px(c, x + 6, y + 10, 2, 4, '#cbd5e1');
  }

  // Detailed class armor with pauldrons & belt buckle
  if (!armorId) {
    px(c, x + 6, y + 14, 20, 18, flash ? '#fda4af' : '#475569');
    px(c, x + 8, y + 16, 16, 12, flash ? '#fecaca' : '#64748b');
  } else if (armorId === 'apprentice_robe' || armorId === 'scholar_mantle' || armorId === 'archmage_vestment') {
    const outer = armorId === 'archmage_vestment' ? '#4c1d95' : '#3b0764';
    const inner = armorId === 'archmage_vestment' ? '#7e22ce' : armorId === 'scholar_mantle' ? '#6d28d9' : '#581c87';
    const trim = armorId === 'archmage_vestment' ? '#f472b6' : '#facc15';
    px(c, x + 6, y + 14, 20, 20, flash ? '#fda4af' : outer);
    px(c, x + 8, y + 16, 16, 16, flash ? '#fecaca' : inner);
    px(c, x + 14, y + 14, 4, 20, trim);
    px(c, x + 4, y + 14, 4, 6, trim);
    px(c, x + 24, y + 14, 4, 6, trim);
  } else if (armorId === 'chainmail_vest' || armorId === 'knight_plate') {
    const outer = armorId === 'knight_plate' ? '#94a3b8' : '#475569';
    const inner = armorId === 'knight_plate' ? '#e2e8f0' : '#64748b';
    const trim = armorId === 'knight_plate' ? '#facc15' : '#cbd5e1';
    px(c, x + 6, y + 14, 20, 18, flash ? '#fda4af' : outer);
    px(c, x + 8, y + 16, 16, 14, flash ? '#fecaca' : inner);
    px(c, x + 14, y + 15, 4, 14, trim);
    px(c, x + 4, y + 14, 4, 6, inner);
    px(c, x + 24, y + 14, 4, 6, inner);
    px(c, x + 6, y + 26, 20, 4, '#334155');
    px(c, x + 14, y + 26, 4, 4, trim);
  } else if (armorId === 'scout_tunic' || armorId === 'windstrider_cloak') {
    const outer = armorId === 'windstrider_cloak' ? '#115e59' : '#14532d';
    const inner = armorId === 'windstrider_cloak' ? '#0f766e' : '#16a34a';
    px(c, x + 6, y + 14, 20, 18, flash ? '#fda4af' : outer);
    px(c, x + 8, y + 16, 16, 12, flash ? '#fecaca' : inner);
    px(c, x + 4, y + 14, 4, 12, '#042f2e');
    px(c, x + 24, y + 14, 4, 12, '#042f2e');
    px(c, x + 6, y + 26, 20, 4, '#3b2416');
    px(c, x + 14, y + 26, 4, 4, '#5eead4');
  } else {
    const outer = armorId === 'archer_leather' ? '#14532d' : '#5c3a1a';
    const inner = armorId === 'archer_leather' ? '#16a34a' : '#8b5a2b';
    px(c, x + 6, y + 14, 20, 18, flash ? '#fda4af' : outer);
    px(c, x + 8, y + 16, 16, 12, flash ? '#fecaca' : inner);
    px(c, x + 6, y + 26, 20, 4, '#3b2416');
    px(c, x + 14, y + 26, 4, 4, '#facc15');
  }

  // Head + shaded jawline + animated blinking eyes
  px(c, x + 8, y + 2, 16, 14, flash ? '#fecaca' : '#f1c27d');
  px(c, x + 8, y + 12, 16, 2, '#d99b66');
  const blink = Math.sin(timeSec * 0.8 + x * 0.01) > 0.96;
  const eyeOff = p.facing === 'left' ? -2 : p.facing === 'right' ? 2 : 0;
  if (!blink && p.facing !== 'up') {
    px(c, x + 12 + eyeOff, y + 8, 2, 4, '#0f172a');
    px(c, x + 18 + eyeOff, y + 8, 2, 4, '#0f172a');
    px(c, x + 12 + eyeOff, y + 8, 1, 1, '#ffffff');
    px(c, x + 18 + eyeOff, y + 8, 1, 1, '#ffffff');
  }

  // Class headwear
  if (cls.id === 'wizard') {
    px(c, x + 4, y + 2, 24, 4, '#3b0764');
    px(c, x + 8, y - 6, 16, 8, '#4c1d95');
    px(c, x + 12, y - 12, 8, 6, '#581c87');
    px(c, x + 8, y, 16, 2, '#facc15');
  } else {
    px(c, x + 6, y, 20, 6, cls.id === 'archer' ? '#166534' : '#3b2416');
    px(c, x + 8, y - 2, 16, 4, cls.id === 'archer' ? '#15803d' : '#4a2d18');
    if (cls.id === 'archer') {
      px(c, x + 22, y - 4, 4, 4, '#fde047');
    }
  }

  if (fall <= 0) {
    if (opts.shielded) {
      c.strokeStyle = 'rgba(56, 189, 248, 0.9)';
      c.lineWidth = 2;
      c.strokeRect(x - 2, y - 4, 36, 44);
    }
    if (opts.blocking) {
      c.strokeStyle = cls.blockColor;
      c.lineWidth = 3;
      c.strokeRect(x - 4, y - 6, 40, 48);
    }

    c.save();
    c.translate(x + p.w / 2, y + 20);
    if (!weaponId) {
      if ((p.swingTimer || 0) > 0) {
        c.rotate(getSwordsmanAngle(p));
        px(c, 12, -4, 8, 8, '#f1c27d');
      }
    } else if (weaponId === 'wooden_sword' || weaponId === 'stone_sword' || weaponId === 'iron_sword') {
      const isIron = weaponId === 'iron_sword';
      const isStone = weaponId === 'stone_sword';
      const ba = getSwordsmanAngle(p);
      const sw = p.swingTimer || 0;
      if (sw > 0) {
        c.strokeStyle = isIron ? 'rgba(248, 250, 252, 0.85)' : isStone ? 'rgba(186, 230, 253, 0.8)' : 'rgba(254, 240, 138, 0.75)';
        c.lineWidth = isIron ? 5 : 4;
        c.beginPath();
        c.arc(0, 0, isIron ? 33 : isStone ? 30 : 27, ba - 0.85, ba + 0.85);
        c.stroke();
      }
      c.rotate(ba + (sw > 0 ? Math.sin((1 - sw / 0.2) * Math.PI) * 1.45 : 0) - 0.35);
      px(c, 8, -5, 4, 10, isIron ? '#facc15' : isStone ? '#334155' : '#4a2e14');
      px(c, 12, -2, isIron ? 22 : isStone ? 20 : 18, 4, isIron ? '#f8fafc' : isStone ? '#94a3b8' : '#b8844c');
      px(c, 14, -2, isIron ? 18 : isStone ? 16 : 14, 2, isIron ? '#ffffff' : isStone ? '#e2e8f0' : '#f3d5a5');
    } else if (weaponId === 'wooden_bow' || weaponId === 'reinforced_bow' || weaponId === 'shredder_bow') {
      const isShredder = weaponId === 'shredder_bow';
      const isReinf = weaponId === 'reinforced_bow';
      c.rotate(p.aimAngle || 0);
      px(c, 8, -12, 4, 24, isShredder ? '#78350f' : isReinf ? '#475569' : '#92400e');
      if (isShredder) px(c, 10, -11, 2, 22, '#facc15');
      else if (isReinf) px(c, 10, -10, 2, 20, '#86efac');
      const pull = Math.round((Math.min(2.5, p.chargeSec || 0) / 2.5) * 6);
      c.strokeStyle = isShredder ? '#fef08a' : '#e2e8f0';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(10, -12);
      c.lineTo(10 - pull, 0);
      c.lineTo(10, 12);
      c.stroke();
      if ((p.chargeSec || 0) > 0) {
        px(c, 10 - pull, -2, 16, 4, isShredder ? '#facc15' : isReinf ? '#cbd5e1' : '#b8844c');
        px(c, 26 - pull, -2, 4, 4, isShredder ? '#fef08a' : '#f8fafc');
      }
    } else if (weaponId === 'oak_staff' || weaponId === 'ember_staff' || weaponId === 'tide_staff') {
      const isFire = weaponId === 'ember_staff';
      const isWater = weaponId === 'tide_staff';
      const shaftColor = isFire ? '#7c2d12' : isWater ? '#1e3a8a' : '#713f12';
      const orbColor = isFire ? '#f97316' : isWater ? '#0ea5e9' : '#c084fc';
      const coreColor = isFire ? '#fef08a' : '#e0f2fe';
      c.rotate(p.aimAngle || 0);
      px(c, 4, -2, 20, 4, shaftColor);
      const rdy = (p.cooldownTimer || 0) <= 0;
      px(c, 22, -4, 8, 8, rdy ? orbColor : '#475569');
      if (rdy) px(c, 24, -2, 4, 4, coreColor);
    }
    c.restore();
  }
  c.restore();
}

function drawAimLine(c, state) {
  const { player, activeWeapon, isDead, isDying, isBlockingNow, isSpawnProtected, inSafeZone, touchMode, aimStickPulled, shotAngle } = state;
  if (isDead || isDying || isBlockingNow || inSafeZone) return;
  const startX = player.x + player.w / 2;
  const startY = player.y + 20;

  if (isBowWeapon(activeWeapon) && player.chargeSec > 0) {
    const maxC = activeWeapon.maxChargeSec || 2.5;
    const ratio = Math.min(1, player.chargeSec / maxC);
    const length = getBowRange(activeWeapon, player.chargeSec);
    let stroke = 'rgba(74, 222, 128, 0.85)';
    if (ratio >= 0.99) stroke = 'rgba(239, 68, 68, 0.92)';
    else if (ratio >= 0.42) stroke = 'rgba(250, 204, 21, 0.88)';
    for (let d = 14; d <= length; d += 12) px(c, startX + Math.cos(shotAngle) * d - 2, startY + Math.sin(shotAngle) * d - 2, 4, 4, stroke);
  } else if (touchMode && isStaffWeapon(activeWeapon) && aimStickPulled && player.cooldownTimer <= 0 && !isSpawnProtected) {
    const staffColor = activeWeapon.id === 'ember_staff' ? 'rgba(251, 146, 60, 0.85)' : activeWeapon.id === 'tide_staff' ? 'rgba(56, 189, 248, 0.85)' : 'rgba(192, 132, 252, 0.8)';
    for (let d = 16; d <= activeWeapon.range; d += 14) px(c, startX + Math.cos(shotAngle) * d - 2, startY + Math.sin(shotAngle) * d - 2, 4, 4, staffColor);
  }
}

function drawSpiderWebOverlay(c, cx, cy, webHp) {
  const maxHp = webHp > 10 ? 20 : SPIDER_WEB_MAX_HP;
  const displayHp = Math.round(webHp * 10) / 10;
  c.save();
  c.strokeStyle = 'rgba(241, 245, 249, 0.9)';
  c.lineWidth = 1.6;
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    c.beginPath();
    c.moveTo(cx, cy);
    c.lineTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24);
    c.stroke();
  }
  for (const r of [9, 16, 22]) c.strokeRect(cx - r, cy - r, r * 2, r * 2);
  c.restore();

  const barW = 48;
  const ratio = Math.max(0, Math.min(1, webHp / maxHp));
  c.fillStyle = 'rgba(15, 23, 42, 0.92)';
  c.fillRect(cx - barW / 2 - 1, cy + 24, barW + 2, 7);
  c.fillStyle = '#e2e8f0';
  c.fillRect(cx - barW / 2, cy + 25, barW * ratio, 5);
  c.font = 'bold 9.5px "Courier New", monospace';
  c.textAlign = 'center';
  c.fillStyle = '#fef08a';
  c.fillText(`WEB ${displayHp}/${maxHp}`, cx, cy + 42);
}

function drawEntityOverlayUI(ctx, screenX, screenY, hp, maxHp, label, labelColor, extraText = '') {
  const ratio = Math.max(0, Math.min(1, maxHp > 0 ? hp / maxHp : 0));
  const barW = 38;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fillRect(screenX - barW / 2 - 1, screenY - 1, barW + 2, 7);
  ctx.fillStyle = getHpBarColor(ratio);
  ctx.fillRect(screenX - barW / 2, screenY, barW * ratio, 5);
  if (label) {
    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000000';
    ctx.fillText(label, screenX + 1, screenY - 4);
    ctx.fillStyle = labelColor || '#f8fafc';
    ctx.fillText(label, screenX, screenY - 5);
  }
  if (extraText) {
    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f87171';
    ctx.fillText(extraText, screenX + barW / 2 + 8, screenY + 4);
  }
}

export function renderWorld(ctx, canvas, state, nowMs) {
  const timeSec = nowMs / 1000;
  const isCompact = canvas.width < 760 || canvas.height < 520;
  const targetW = isCompact ? 560 : 960;
  const targetH = isCompact ? 380 : 540;
  const screenScale = Math.max(0.6, Math.min(1.9, Math.min(canvas.width / targetW, canvas.height / targetH)));

  // Chunkier retro pixel blocks across desktop & mobile
  const pxBlock = isCompact ? 5 : canvas.width >= 1650 ? 5 : 4;
  const bufW = Math.max(180, Math.ceil(canvas.width / pxBlock));
  const bufH = Math.max(120, Math.ceil(canvas.height / pxBlock));
  if (pixelCanvas.width !== bufW || pixelCanvas.height !== bufH) {
    pixelCanvas.width = bufW;
    pixelCanvas.height = bufH;
  }

  const bufScale = screenScale / pxBlock;
  const halfViewW = bufW / (2 * bufScale);
  const halfViewH = bufH / (2 * bufScale);
  const targetX = state.isLoggedIn ? state.player.x + state.player.w / 2 : TOWN_CENTER.x;
  const targetY = state.isLoggedIn ? state.player.y + state.player.h / 2 : TOWN_CENTER.y;

  const camX = Math.round(Math.max(halfViewW, Math.min(WORLD_W - halfViewW, targetX)));
  const camY = Math.round(Math.max(halfViewH, Math.min(WORLD_H - halfViewH, targetY)));
  const bufOriginX = Math.round(bufW / 2 - camX * bufScale);
  const bufOriginY = Math.round(bufH / 2 - camY * bufScale);
  const offsetX = bufOriginX * pxBlock;
  const offsetY = bufOriginY * pxBlock;

  pctx.imageSmoothingEnabled = false;
  pctx.fillStyle = '#070d16';
  pctx.fillRect(0, 0, bufW, bufH);

  pctx.save();
  pctx.translate(bufOriginX, bufOriginY);
  pctx.scale(bufScale, bufScale);

  const minX = camX - halfViewW - 100;
  const maxX = camX + halfViewW + 100;
  const minY = camY - halfViewH - 100;
  const maxY = camY + halfViewH + 100;

  drawOrganicMeadow(pctx, minX, minY, maxX, maxY, state.inCombat, timeSec);

  if (state.isLoggedIn) {
    for (const c of state.droppedCoins.values()) {
      if (c.x >= minX && c.x <= maxX && c.y >= minY && c.y <= maxY) drawCoin(pctx, c, timeSec);
    }
    for (const d of state.droppedItems.values()) {
      if (d.x >= minX && d.x <= maxX && d.y >= minY && d.y <= maxY) drawDroppedItem(pctx, d, timeSec);
    }

    drawAimLine(pctx, state);

    const drawables = [];
    for (const shop of SHOPS) drawables.push({ kind: 'shop', sortY: shop.y + shop.h, data: shop });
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
    for (const m of state.mobs.values()) {
      if (!m.alive && (m.deathFade || 0) <= 0) continue;
      const mx = m.renderX ?? m.x;
      const my = m.renderY ?? m.y;
      if (mx >= minX && mx <= maxX && my >= minY && my <= maxY) drawables.push({ kind: 'mob', sortY: my + 12, data: m });
    }
    for (const rp of state.remotePlayers.values()) {
      if (rp.dead && (rp.deathAnim ?? REMOTE_DEATH_ANIM_SEC) >= REMOTE_DEATH_ANIM_SEC) continue;
      drawables.push({ kind: 'remote', sortY: (rp.renderY ?? rp.y) + 37, data: rp });
    }
    drawables.push({ kind: 'player', sortY: state.player.hit.oy + state.player.hit.h + state.player.y, data: state.player });
    drawables.sort((a, b) => a.sortY - b.sortY);

    for (const item of drawables) {
      if (item.kind === 'shop') draw25DShop(pctx, item.data, state.nearShop?.id === item.data.id, timeSec);
      else if (item.kind === 'quest_master') drawQuestMaster(pctx, item.data, state.nearQuestMaster, timeSec);
      else if (item.kind === 'tree') drawTree(pctx, item.data, timeSec, item.idx);
      else if (item.kind === 'pillar') drawRuinPillar(pctx, item.data);
      else if (item.kind === 'rock') drawRock(pctx, item.data);
      else if (item.kind === 'dummy') drawDummy(pctx, item.data);
      else if (item.kind === 'mob') drawMobPixel(pctx, item.data, timeSec);
      else if (item.kind === 'remote') {
        const rp = item.data;
        const cls = CLASSES[rp.classId] || CLASSES.basic_swordsman;
        drawPlayerPixel(
          pctx,
          { x: rp.renderX ?? rp.x, y: rp.renderY ?? rp.y, w: state.player.w, h: state.player.h, facing: rp.facing, aimAngle: rp.renderAim ?? rp.aimAngle, useAimAngle: Boolean(rp.useAimAngle), walkPhase: rp.renderWalk ?? rp.walkPhase, swingTimer: rp.swingTimer, chargeSec: 0, cooldownTimer: 0 },
          { classObj: cls, weaponId: rp.weaponId !== undefined ? rp.weaponId : cls.starterWeapon, armorId: rp.armorId !== undefined ? rp.armorId : cls.starterArmor, blocking: Boolean(rp.block), shielded: Boolean(rp.spawnProtected), speedBoosted: Boolean(rp.speedBoosted), fallProgress: rp.dead ? Math.min(1, (rp.deathAnim || 0) / DEATH_ANIM_SEC) : 0 },
          timeSec
        );
      } else {
        drawPlayerPixel(
          pctx,
          { ...item.data, useAimAngle: state.touchMode && state.hasTouchAimed },
          { classObj: state.activeClass, weaponId: state.equippedWeaponId, armorId: state.equippedArmorId, blocking: state.isBlockingNow, shielded: !state.isDying && !state.isDead && state.isSpawnProtected, speedBoosted: state.speedBoosted, fallProgress: state.isDying ? Math.min(1, state.deathAnimElapsed / DEATH_ANIM_SEC) : state.isDead ? 1 : 0, hurtFlash: state.player.hurtFlashTimer > 0 },
          timeSec
        );
      }
    }

    for (const pr of state.projectiles) {
      pctx.save();
      pctx.translate(Math.round(pr.x), Math.round(pr.y));
      pctx.rotate(pr.angle);
      if (pr.kind === 'arrow') {
        const isPierce = (pr.pierceLeft || 0) > 0;
        px(pctx, -12, -2, 18, 4, isPierce ? '#facc15' : '#b8844c');
        px(pctx, 6, -4, 6, 8, isPierce ? '#fef08a' : '#e2e8f0');
      } else if (pr.kind === 'fire_bolt') {
        px(pctx, -10, -8, 20, 16, 'rgba(249, 115, 22, 0.45)');
        px(pctx, -6, -6, 12, 12, '#ea580c');
        px(pctx, -2, -2, 6, 4, '#fef08a');
      } else if (pr.kind === 'water_bolt') {
        px(pctx, -10, -8, 20, 16, 'rgba(56, 189, 248, 0.45)');
        px(pctx, -6, -6, 12, 12, '#0284c7');
        px(pctx, -2, -2, 6, 4, '#e0f2fe');
      } else {
        px(pctx, -8, -8, 16, 16, 'rgba(192, 132, 252, 0.45)');
        px(pctx, -6, -6, 12, 12, '#a855f7');
        px(pctx, -2, -2, 4, 4, '#e0f2fe');
      }
      pctx.restore();
    }

    for (const b of state.spellBursts) {
      const r = Math.round(8 + (1 - b.life / b.maxLife) * b.radius);
      pctx.strokeStyle = b.color;
      pctx.lineWidth = 3;
      pctx.strokeRect(Math.round(b.x - r), Math.round(b.y - r), r * 2, r * 2);
    }

    if (state.showHitboxes) {
      pctx.lineWidth = 2;
      pctx.strokeStyle = '#fb7185';
      for (const s of state.solids) pctx.strokeRect(s.x, s.y, s.w, s.h);
      const dh = getHurtbox(state.dummy);
      pctx.strokeStyle = '#4ade80';
      pctx.strokeRect(dh.x, dh.y, dh.w, dh.h);
      const ph = getHitbox(state.player);
      pctx.strokeStyle = '#38bdf8';
      pctx.strokeRect(ph.x, ph.y, ph.w, ph.h);
      if (state.attackBox) { pctx.strokeStyle = '#facc15'; pctx.strokeRect(state.attackBox.x, state.attackBox.y, state.attackBox.w, state.attackBox.h); }
    }
  }

  pctx.restore();

  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#070d16';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(pixelCanvas, 0, 0, bufW, bufH, 0, 0, bufW * pxBlock, bufH * pxBlock);

  if (state.isLoggedIn) {
    const toScreenX = (wx) => wx * screenScale + offsetX;
    const toScreenY = (wy) => wy * screenScale + offsetY;

    if (SAFE_ZONE.y + 40 >= minY && SAFE_ZONE.y <= maxY) {
      ctx.font = 'bold 12px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000';
      const banner = state.inCombat ? 'SAFE TOWN (COMBAT LOCKED)' : 'SAFE TOWN · +10% HP/s · NO PVP';
      ctx.fillText(banner, toScreenX(TOWN_CENTER.x) + 1, toScreenY(SAFE_ZONE.y + 18) + 1);
      ctx.fillStyle = state.inCombat ? '#fca5a5' : '#86efac';
      ctx.fillText(banner, toScreenX(TOWN_CENTER.x), toScreenY(SAFE_ZONE.y + 18));
    }

    for (const shop of SHOPS) {
      const sx = toScreenX(shop.x + shop.w / 2);
      const sy = toScreenY(shop.y - 32);
      ctx.font = 'bold 11px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.fillRect(sx - 38, sy - 11, 76, 15);
      ctx.strokeStyle = shop.roofTrim;
      ctx.lineWidth = 1;
      ctx.strokeRect(sx - 38, sy - 11, 76, 15);
      ctx.fillStyle = shop.roofTrim;
      ctx.fillText(shop.signText, sx, sy);
    }

    const qx = toScreenX(QUEST_MASTER.x + 68);
    const qy = toScreenY(QUEST_MASTER.y - 26);
    const markerBob = Math.sin(timeSec * 5) * 3;
    const questSymbol = state.questReady ? '?' : state.hasActiveQuest ? '?' : '!';
    const questSymColor = state.questReady ? '#4ade80' : state.hasActiveQuest ? '#cbd5e1' : '#facc15';

    ctx.font = 'bold 18px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000';
    ctx.fillText(questSymbol, qx + 1, qy - 11 + markerBob + 1);
    ctx.fillStyle = questSymColor;
    ctx.fillText(questSymbol, qx, qy - 11 + markerBob);

    const qsX = toScreenX(QUEST_MASTER.x + QUEST_MASTER.w / 2);
    const qsY = toScreenY(QUEST_MASTER.y - 34);
    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fillRect(qsX - 34, qsY - 11, 68, 15);
    ctx.strokeStyle = state.questReady ? '#4ade80' : '#facc15';
    ctx.lineWidth = 1;
    ctx.strokeRect(qsX - 34, qsY - 11, 68, 15);
    ctx.fillStyle = state.questReady ? '#86efac' : '#fde047';
    ctx.fillText(QUEST_MASTER.signText, qsX, qsY);

    ctx.font = 'bold 10px "Courier New", monospace';
    ctx.textAlign = 'center';
    for (const d of state.droppedItems.values()) {
      const def = ITEM_DEFS[d.itemId];
      if (!def) continue;
      const sx = toScreenX(d.x);
      const sy = toScreenY(d.y - 20);
      const txt = (d.qty || 1) > 1 ? `${def.shortName} x${d.qty}` : def.shortName;
      ctx.fillStyle = '#000';
      ctx.fillText(txt, sx + 1, sy + 1);
      ctx.fillStyle = def.color || '#f8fafc';
      ctx.fillText(txt, sx, sy);
    }
    for (const c of state.droppedCoins.values()) {
      if ((c.value || 1) > 1) {
        const sx = toScreenX(c.x);
        const sy = toScreenY(c.y - 16);
        ctx.fillStyle = '#000';
        ctx.fillText(`x${c.value}`, sx + 1, sy + 1);
        ctx.fillStyle = '#fef08a';
        ctx.fillText(`x${c.value}`, sx, sy);
      }
    }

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
        cfg.kind === 'golem' ? '#e2e8f0' : cfg.kind === 'spider' ? '#fda4af' : cfg.tier === 'C' ? '#d8b4fe' : cfg.tier === 'D' ? '#7dd3fc' : '#e2e8f0',
        m.aggro ? '!' : ''
      );
    }

    for (const rp of state.remotePlayers.values()) {
      if (rp.dead) continue;
      const rx = (rp.renderX ?? rp.x) + state.player.w / 2;
      const ry = rp.renderY ?? rp.y;
      drawEntityOverlayUI(ctx, toScreenX(rx), toScreenY(ry - 24), rp.hp ?? rp.maxHp ?? 100, rp.maxHp ?? 100, rp.spawnProtected ? `${rp.username || 'Player'} [SHIELD]` : rp.username || 'Player', '#f8fafc');
      if ((rp.webHp || 0) > 0) drawSpiderWebOverlay(ctx, toScreenX(rx), toScreenY(ry + 20), rp.webHp);
    }

    if (!state.isDying && !state.isDead) {
      const pxMid = state.player.x + state.player.w / 2;
      const pyTop = state.player.y;
      drawEntityOverlayUI(ctx, toScreenX(pxMid), toScreenY(pyTop - 24), state.player.hp, state.player.maxHp, state.isSpawnProtected ? `${state.username} [SHIELD]` : state.username, '#ffffff');
      if ((state.player.webHp || 0) > 0) drawSpiderWebOverlay(ctx, toScreenX(pxMid), toScreenY(pyTop + 20), state.player.webHp);
    }

    ctx.font = 'bold 14px "Courier New", monospace';
    ctx.textAlign = 'center';
    for (const pop of state.damagePopups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      const sx = toScreenX(pop.x);
      const sy = toScreenY(pop.y);
      ctx.fillStyle = '#000000';
      ctx.fillText(pop.text, sx + 1.5, sy + 1.5);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, sx, sy);
      ctx.restore();
    }

    if (!state.touchMode && !state.anyMenuOpen && !isMeleeWeapon(state.activeWeapon)) {
      const mx = Math.round(state.mouseWorldX * screenScale + offsetX);
      const my = Math.round(state.mouseWorldY * screenScale + offsetY);
      ctx.strokeStyle = isStaffWeapon(state.activeWeapon) ? state.activeWeapon.color : '#f8fafc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mx, my, 6, 0, Math.PI * 2);
      ctx.moveTo(mx - 11, my); ctx.lineTo(mx - 4, my);
      ctx.moveTo(mx + 4, my); ctx.lineTo(mx + 11, my);
      ctx.moveTo(mx, my - 11); ctx.lineTo(mx, my - 4);
      ctx.moveTo(mx, my + 4); ctx.lineTo(mx, my + 11);
      ctx.stroke();
    }
  }

  return { scale: screenScale, offsetX, offsetY };
}

export function renderMinimap(mctx, mCanvas, state) {
  const mw = mCanvas.width;
  const mh = mCanvas.height;
  const sx = mw / WORLD_W;
  const sy = mh / WORLD_H;

  mctx.imageSmoothingEnabled = false;
  mctx.fillStyle = '#0d1f16';
  mctx.fillRect(0, 0, mw, mh);

  // Outer Stone Ruins border band
  mctx.strokeStyle = 'rgba(148, 163, 184, 0.38)';
  mctx.lineWidth = 10;
  mctx.strokeRect(5, 5, mw - 10, mh - 10);

  mctx.fillStyle = 'rgba(139, 107, 74, 0.55)';
  mctx.fillRect(0, Math.round(TOWN_CENTER.y * sy) - 1, mw, 3);
  mctx.fillRect(Math.round(TOWN_CENTER.x * sx) - 1, 0, 3, mh);

  mctx.fillStyle = 'rgba(74, 222, 128, 0.25)';
  mctx.fillRect(Math.round(SAFE_ZONE.x * sx), Math.round(SAFE_ZONE.y * sy), Math.round(SAFE_ZONE.w * sx), Math.round(SAFE_ZONE.h * sy));
  mctx.strokeStyle = state.inCombat ? '#f87171' : '#4ade80';
  mctx.lineWidth = 1;
  mctx.strokeRect(Math.round(SAFE_ZONE.x * sx), Math.round(SAFE_ZONE.y * sy), Math.round(SAFE_ZONE.w * sx), Math.round(SAFE_ZONE.h * sy));

  for (const shop of SHOPS) {
    mctx.fillStyle = shop.id === 'weapon_shop' ? '#60a5fa' : shop.id === 'armoury' ? '#e2e8f0' : '#fb7185';
    mctx.fillRect(Math.round(shop.x * sx), Math.round(shop.y * sy), 4, 3);
  }

  mctx.fillStyle = state.questReady ? '#4ade80' : '#facc15';
  mctx.fillRect(Math.round((QUEST_MASTER.x + 42) * sx) - 2, Math.round((QUEST_MASTER.y + 21) * sy) - 2, 4, 4);

  mctx.fillStyle = '#fbbf24';
  for (const c of state.droppedCoins.values()) mctx.fillRect(Math.round(c.x * sx), Math.round(c.y * sy), 2, 2);

  for (const m of state.mobs.values()) {
    if (!m.alive) continue;
    const cfg = MOB_VISUALS[m.typeKey] || MOB_VISUALS.slime_E;
    mctx.fillStyle = cfg.minimapColor;
    mctx.fillRect(Math.round((m.renderX ?? m.x) * sx) - 1, Math.round((m.renderY ?? m.y) * sy) - 1, cfg.kind === 'golem' ? 4 : 3, cfg.kind === 'golem' ? 4 : 3);
  }

  mctx.fillStyle = '#f97316';
  for (const rp of state.remotePlayers.values()) {
    if (rp.dead) continue;
    mctx.fillRect(Math.round(((rp.renderX ?? rp.x) + 16) * sx) - 2, Math.round(((rp.renderY ?? rp.y) + 20) * sy) - 2, 4, 4);
  }

  if (state.isLoggedIn && !state.isDead) {
    const pxPos = Math.round((state.player.x + state.player.w / 2) * sx);
    const pyPos = Math.round((state.player.y + state.player.h / 2) * sy);
    mctx.fillStyle = '#0f172a';
    mctx.fillRect(pxPos - 3, pyPos - 3, 6, 6);
    mctx.fillStyle = '#ffffff';
    mctx.fillRect(pxPos - 2, pyPos - 2, 4, 4);
  }
}
