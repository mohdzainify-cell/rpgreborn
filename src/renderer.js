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
  const marshPal = ['#1a241b', '#222d20', '#151c16', '#283324', '#1d271c'];

  for (let cy = cyStart; cy <= cyEnd; cy += 1) {
    for (let cx = cxStart; cx <= cxEnd; cx += 1) {
      const seed = hash2D(cx * 3.1, cy * 4.7);
      const jitterX = (hash2D(cx + 11, cy) - 0.5) * 64;
      const jitterY = (hash2D(cx, cy + 17) - 0.5) * 64;
      const wx = cx * cell + cell / 2 + jitterX;
      const wy = cy * cell + cell / 2 + jitterY;
      const dOut = distanceOutsideSafeZone(wx, wy);
      const isMarsh = dOut >= 1220;
      const isRuins = !isMarsh && dOut >= 720;
      const isDeep = !isMarsh && !isRuins && dOut >= 420;
      const isMid = !isMarsh && !isRuins && !isDeep && dOut >= 180;
      const pal = isMarsh ? marshPal : isRuins ? ruinsPal : isDeep ? deepPal : isMid ? midPal : grassPal;
      const col = pal[Math.floor(seed * pal.length) % pal.length];

      const rx = 46 + seed * 42;
      const ry = 34 + hash2D(cx + 5, cy + 9) * 34;

      px(c, wx - rx * 0.72, wy - ry, rx * 1.44, ry * 2, col);
      px(c, wx - rx, wy - ry * 0.68, rx * 2, ry * 1.36, col);

      if (isMarsh && seed > 0.42) {
        px(c, wx - rx * 0.5, wy - ry * 0.4, rx, ry * 0.8, '#263820');
        px(c, wx - rx * 0.35, wy - ry * 0.25, rx * 0.7, ry * 0.45, '#3f6212');
        if (Math.sin(timeSec * 3 + wx) > 0.4) {
          px(c, wx - 6, wy - 2, 4, 4, '#a3e635');
        }
      } else if (isRuins && seed > 0.35) {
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
      const isMarsh = dOut >= 1220;
      const isRuins = !isMarsh && dOut >= 720;
      const isDeep = !isMarsh && !isRuins && dOut >= 420;
      const isMid = !isMarsh && !isRuins && !isDeep && dOut >= 180;
      const sway = Math.round(Math.sin(timeSec * 2.1 + x * 0.025 + y * 0.02));

      const bladeMain = isMarsh ? '#65a30d' : isRuins ? '#4d7c0f' : isDeep ? '#2a6350' : isMid ? '#34d399' : '#4ade80';
      const bladeTip = isMarsh ? '#bef264' : isRuins ? '#a3e635' : isDeep ? '#3d876d' : isMid ? '#a7f3d0' : '#bbf7d0';
      const bladeDark = isMarsh ? '#1a2e05' : isRuins ? '#1a2e05' : isDeep ? '#0c1a15' : isMid ? '#0f4c42' : '#14532d';

      px(c, x, y + 4, 8, 2, bladeDark);
      px(c, x + sway, y, 2, 6, bladeMain);
      px(c, x + 3 + sway, y - 2, 2, 8, bladeTip);
      px(c, x + 6 + sway, y + 1, 2, 5, bladeMain);

      if (h > 0.7) {
        const fx = x + 10 + Math.floor(hash2D(gx + 9, gy + 3) * 10);
        const fy = y - 2 + Math.floor(hash2D(gx + 5, gy + 8) * 10);
        if (isMarsh) {
          px(c, fx, fy, 4, 4, '#581c87');
          px(c, fx + 1, fy - 2, 2, 2, '#a3e635');
        } else if (isRuins) {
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

  if (
    SAFE_ZONE.x + SAFE_ZONE.w >= minX &&
    SAFE_ZONE.x <= maxX &&
    SAFE_ZONE.y + SAFE_ZONE.h >= minY &&
    SAFE_ZONE.y <= maxY
  ) {
    px(c, SAFE_ZONE.x, SAFE_ZONE.y, SAFE_ZONE.w, SAFE_ZONE.h, 'rgba(34, 197, 94, 0.08)');
    const courtX = TOWN_CENTER.x - 320;
    const courtY = TOWN_CENTER.y - 102;
    px(c, courtX - 4, courtY - 4, 648, 212, '#334155');
    px(c, courtX, courtY, 640, 204, '#58697e');

    for (let cy = courtY + 4; cy < courtY + 194; cy += 14) {
      const offset = ((cy - courtY) / 14) % 2 === 0 ? 0 : 12;
      for (let cx = courtX + 4 + offset; cx < courtX + 622; cx += 24) {
        const shade = hash2D(cx, cy);
        px(c, cx, cy, 20, 10, shade > 0.65 ? '#7a8ea6' : shade > 0.25 ? '#64748b' : '#536378');
        px(c, cx, cy, 18, 2, 'rgba(226, 232, 240, 0.22)');
      }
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

function drawMobPixel(c, m, timeSec, isPet = false) {
  if (!isPet && !m.alive && (m.deathFade || 0) <= 0) return;
  const cfg = MOB_VISUALS[m.typeKey] || MOB_VISUALS.slime_E;
  const x = Math.round(m.renderX ?? m.x);
  const y = Math.round(m.renderY ?? m.y);
  const moving = Math.hypot(m.vx || 0, m.vy || 0) > 4;
  const flash = (m.hurtTimer || 0) > 0;
  const alive = isPet ? true : m.alive;

  c.save();
  if (!alive) c.globalAlpha = Math.max(0, (m.deathFade || 0) / 0.55);

  if (cfg.kind === 'witch') {
    const bob = Math.round(Math.sin(timeSec * 3.5 + x) * 1.5);
    px(c, x - 14, y + 10, 28, 8, 'rgba(0,0,0,0.45)');
    px(c, x - 10, y - 4 + bob, 20, 18, flash ? '#fecaca' : '#3b0764');
    px(c, x - 8, y - 2 + bob, 16, 16, flash ? '#fca5a5' : '#581c87');
    px(c, x - 2, y - 2 + bob, 4, 16, '#a3e635');
    px(c, x - 6, y - 14 + bob, 12, 10, '#d9f99d');
    px(c, x - 4, y - 10 + bob, 2, 2, '#0f172a');
    px(c, x + 2, y - 10 + bob, 2, 2, '#0f172a');
    px(c, x - 12, y - 16 + bob, 24, 4, '#1e1b4b');
    px(c, x - 7, y - 24 + bob, 14, 8, '#3b0764');
    px(c, x - 3, y - 30 + bob, 6, 6, '#4c1d95');
    px(c, x - 7, y - 18 + bob, 14, 2, '#a3e635');
    px(c, x + 10, y - 2 + bob, 6, 8, '#65a30d');
    px(c, x + 12, y - 4 + bob, 2, 2, '#e2e8f0');
  } else if (cfg.kind === 'golem') {
    const isD = cfg.tier === 'D';
    const scale = isD ? 1.15 : 1;
    const step = alive && moving ? Math.floor(Math.sin(timeSec * 6) * 3) : 0;
    const eyeCol = isD ? '#f97316' : '#38bdf8';
    const runeCol = isD ? '#fb7185' : '#facc15';
    px(c, x - 24 * scale, y + 10, 48 * scale, 10, 'rgba(0,0,0,0.48)');
    px(c, x - 14 * scale, y + 4 + step, 10 * scale, 14, '#1e293b');
    px(c, x + 4 * scale, y + 4 - step, 10 * scale, 14, '#1e293b');
    px(c, x - 20 * scale, y - 22 * scale, 40 * scale, 28 * scale, flash ? '#fecaca' : cfg.rimColor);
    px(c, x - 16 * scale, y - 18 * scale, 32 * scale, 22 * scale, flash ? '#fca5a5' : cfg.bodyColor);
    px(c, x - 14 * scale, y - 18 * scale, 28 * scale, 4, '#94a3b8');
    px(c, x - 18 * scale, y - 24 * scale, 16 * scale, 4, '#4d7c0f');
    px(c, x - 28 * scale, y - 14 + step, 10 * scale, 22, '#334155');
    px(c, x + 18 * scale, y - 14 - step, 10 * scale, 22, '#334155');
    px(c, x - 9, y - 12 * scale, 6, 4, eyeCol);
    px(c, x + 3, y - 12 * scale, 6, 4, eyeCol);
    px(c, x - 3, y - 4, 6, 6, runeCol);
  } else if (cfg.kind === 'spider') {
    const step = alive && moving ? Math.floor(Math.sin(timeSec * 14) * 3) : 0;
    px(c, x - 18, y + 6, 36, 8, 'rgba(0,0,0,0.45)');
    const legRim = flash ? '#fecaca' : cfg.tier === 'C' ? '#22d3ee' : cfg.tier === 'D' ? '#fef08a' : '#e2e8f0';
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
    px(c, x - 5, y - 8, 10, 2, cfg.tier === 'C' ? '#67e8f9' : '#fb7185');
    px(c, x - 7, y + 2, 14, 9, '#1e1b4b');
    if (alive) {
      px(c, x - 5, y + 4, 3, 3, '#ff4444');
      px(c, x + 2, y + 4, 3, 3, '#ff4444');
    }
  } else {
    const isB = cfg.tier === 'B';
    const isC = cfg.tier === 'C';
    const isD = cfg.tier === 'D';
    const hop = alive ? Math.round(Math.abs(Math.sin(m.hopPhase || timeSec * 4)) * (moving ? 6 : 2)) : 0;
    const bodyW = isB ? 38 : isC ? 34 : isD ? 30 : 24;
    const bodyH = isB ? 28 : isC ? 25 : isD ? 22 : 18;
    const bx = x - bodyW / 2;
    const by = y + 8 - bodyH - hop;
    px(c, x - bodyW / 2, y + 6, bodyW, 8, 'rgba(0,0,0,0.34)');
    px(c, bx - 2, by + 2, bodyW + 4, bodyH - 2, flash ? '#fca5a5' : cfg.rimColor);
    px(c, bx, by, bodyW, bodyH, flash ? '#fecaca' : cfg.bodyColor);
    px(c, bx + 2, by + 2, bodyW - 4, bodyH - 4, flash ? '#ffffff' : cfg.bodyColor);
    if (isB && alive) {
      px(c, x - 10, by - 6, 6, 6, '#facc15');
      px(c, x - 3, by - 9, 6, 9, '#fef08a');
      px(c, x + 4, by - 6, 6, 6, '#facc15');
    } else if (isC && alive) {
      px(c, x - 8, by - 5, 5, 5, '#e9d5ff');
      px(c, x + 3, by - 5, 5, 5, '#e9d5ff');
    } else if (isD && alive) {
      px(c, x - 4, by - 6, 8, 6, '#e0f2fe');
    }
    px(c, bx + 4, by + 4, 6, 4, cfg.glossColor);
    if (alive) {
      px(c, x - 6, by + bodyH - 8, 4, 4, '#0f172a');
      px(c, x + 2, by + bodyH - 8, 4, 4, '#0f172a');
      px(c, x - 5, by + bodyH - 8, 1, 1, '#ffffff');
      px(c, x + 3, by + bodyH - 8, 1, 1, '#ffffff');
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

  if (opts.speedBoosted && fall <= 0) px(c, x + 2, p.y + p.h - 8, 28, 8, 'rgba(56, 189, 248, 0.42)');
  if (opts.poisoned && fall <= 0) px(c, x + 2, p.y + p.h - 10, 28, 10, 'rgba(132, 204, 22, 0.35)');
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

  // Flowing back cape for high-tier armors
  if (
    fall <= 0 &&
    (armorId === 'dragonscale_plate' ||
      armorId === 'shadowleaf_mantle' ||
      armorId === 'celestial_robe' ||
      armorId === 'overlord_regalia')
  ) {
    const sway = Math.round(Math.sin(timeSec * 6 + p.walkPhase) * 2);
    const capeCol =
      armorId === 'dragonscale_plate'
        ? '#991b1b'
        : armorId === 'shadowleaf_mantle'
          ? '#064e3b'
          : armorId === 'celestial_robe'
            ? '#0c4a6e'
            : '#881337';
    px(c, x + 4 + sway, y + 16, 24, 16, capeCol);
  }

  const stride = fall > 0 ? 0 : Math.round(Math.sin(p.walkPhase) * 4);
  px(c, x + 8, y + 30 + Math.round(stride * 0.5), 6, 8, '#3b2416');
  px(c, x + 18, y + 30 - Math.round(stride * 0.5), 6, 8, '#3b2416');

  if (cls.id === 'archer' && fall <= 0) {
    px(c, x + 2, y + 12, 6, 14, '#78350f');
    px(c, x + 2, y + 8, 2, 4, '#f8fafc');
    px(c, x + 6, y + 10, 2, 4, '#cbd5e1');
  }

  // Armor body shading including new v9.2 tier
  if (armorId === 'dragonscale_plate') {
    px(c, x + 5, y + 14, 22, 18, flash ? '#fecaca' : '#7f1d1d');
    px(c, x + 8, y + 16, 16, 14, flash ? '#fecaca' : '#dc2626');
    px(c, x + 14, y + 15, 4, 15, '#facc15');
    px(c, x + 3, y + 14, 5, 7, '#f59e0b');
    px(c, x + 24, y + 14, 5, 7, '#f59e0b');
  } else if (armorId === 'shadowleaf_mantle') {
    px(c, x + 5, y + 14, 22, 18, flash ? '#fecaca' : '#022c22');
    px(c, x + 8, y + 16, 16, 14, flash ? '#fecaca' : '#059669');
    px(c, x + 13, y + 15, 6, 14, '#34d399');
  } else if (armorId === 'celestial_robe') {
    px(c, x + 5, y + 14, 22, 20, flash ? '#fecaca' : '#0c4a6e');
    px(c, x + 8, y + 16, 16, 16, flash ? '#fecaca' : '#0284c7');
    px(c, x + 14, y + 14, 4, 20, '#fef08a');
  } else if (armorId === 'overlord_regalia') {
    px(c, x + 5, y + 14, 22, 20, flash ? '#fecaca' : '#4c0519');
    px(c, x + 8, y + 16, 16, 16, flash ? '#fecaca' : '#be123c');
    px(c, x + 14, y + 14, 4, 20, '#facc15');
    px(c, x + 3, y + 14, 5, 7, '#fb7185');
    px(c, x + 24, y + 14, 5, 7, '#fb7185');
  } else if (armorId === 'beast_hide' || armorId === 'alpha_harness') {
    const outer = armorId === 'alpha_harness' ? '#92400e' : '#065f46';
    const inner = armorId === 'alpha_harness' ? '#d97706' : '#059669';
    const trim = armorId === 'alpha_harness' ? '#facc15' : '#6ee7b7';
    px(c, x + 6, y + 14, 20, 18, flash ? '#fda4af' : outer);
    px(c, x + 8, y + 16, 16, 14, flash ? '#fecaca' : inner);
    px(c, x + 14, y + 14, 4, 18, trim);
  } else if (armorId === 'apprentice_robe' || armorId === 'scholar_mantle' || armorId === 'archmage_vestment') {
    const outer = armorId === 'archmage_vestment' ? '#4c1d95' : '#3b0764';
    const inner = armorId === 'archmage_vestment' ? '#7e22ce' : '#581c87';
    const trim = armorId === 'archmage_vestment' ? '#f472b6' : '#facc15';
    px(c, x + 6, y + 14, 20, 20, flash ? '#fda4af' : outer);
    px(c, x + 8, y + 16, 16, 16, flash ? '#fecaca' : inner);
    px(c, x + 14, y + 14, 4, 20, trim);
  } else if (armorId === 'chainmail_vest' || armorId === 'knight_plate') {
    const outer = armorId === 'knight_plate' ? '#94a3b8' : '#475569';
    const inner = armorId === 'knight_plate' ? '#e2e8f0' : '#64748b';
    px(c, x + 6, y + 14, 20, 18, flash ? '#fda4af' : outer);
    px(c, x + 8, y + 16, 16, 14, flash ? '#fecaca' : inner);
    px(c, x + 14, y + 15, 4, 14, armorId === 'knight_plate' ? '#facc15' : '#cbd5e1');
  } else if (armorId === 'scout_tunic' || armorId === 'windstrider_cloak') {
    px(c, x + 6, y + 14, 20, 18, flash ? '#fda4af' : armorId === 'windstrider_cloak' ? '#115e59' : '#14532d');
    px(c, x + 8, y + 16, 16, 12, flash ? '#fecaca' : armorId === 'windstrider_cloak' ? '#0f766e' : '#16a34a');
    px(c, x + 14, y + 26, 4, 4, '#5eead4');
  } else {
    px(c, x + 6, y + 14, 20, 18, flash ? '#fda4af' : armorId === 'archer_leather' ? '#14532d' : '#5c3a1a');
    px(c, x + 8, y + 16, 16, 12, flash ? '#fecaca' : armorId === 'archer_leather' ? '#16a34a' : '#8b5a2b');
    px(c, x + 14, y + 26, 4, 4, '#facc15');
  }

  px(c, x + 8, y + 2, 16, 14, flash ? '#fecaca' : '#f1c27d');
  const blink = Math.sin(timeSec * 0.8 + x * 0.01) > 0.96;
  const eyeOff = p.facing === 'left' ? -2 : p.facing === 'right' ? 2 : 0;
  if (!blink && p.facing !== 'up') {
    px(c, x + 12 + eyeOff, y + 8, 2, 4, '#0f172a');
    px(c, x + 18 + eyeOff, y + 8, 2, 4, '#0f172a');
    px(c, x + 12 + eyeOff, y + 8, 1, 1, '#ffffff');
    px(c, x + 18 + eyeOff, y + 8, 1, 1, '#ffffff');
  }

  if (cls.id === 'wizard') {
    px(c, x + 4, y + 2, 24, 4, '#3b0764');
    px(c, x + 8, y - 6, 16, 8, '#4c1d95');
    px(c, x + 12, y - 12, 8, 6, '#581c87');
    px(c, x + 8, y, 16, 2, '#facc15');
  } else if (cls.id === 'tamer') {
    px(c, x + 6, y, 20, 6, '#065f46');
    px(c, x + 8, y - 2, 16, 4, '#10b981');
    px(c, x + 10, y - 5, 4, 4, '#facc15');
  } else {
    px(c, x + 6, y, 20, 6, cls.id === 'archer' ? '#166534' : '#3b2416');
    px(c, x + 8, y - 2, 16, 4, cls.id === 'archer' ? '#15803d' : '#4a2d18');
  }

  if (opts.drinkAnim && opts.drinkAnim.timer > 0) {
    const lift = Math.round(Math.sin(opts.drinkAnim.timer * 10) * 2);
    const potCol = opts.drinkAnim.kind === 'speed' ? '#38bdf8' : '#ef4444';
    const sparkCol = opts.drinkAnim.kind === 'speed' ? '#bae6fd' : '#bbf7d0';
    px(c, x + 22, y + 4 + lift, 6, 8, potCol);
    px(c, x + 23, y + 2 + lift, 4, 2, '#e2e8f0');
    const rise = Math.round((0.8 - opts.drinkAnim.timer) * 26);
    px(c, x + 6, y - rise, 3, 3, sparkCol);
    px(c, x + 22, y - rise - 4, 3, 3, sparkCol);
  }

  if (fall <= 0) {
    if (opts.shielded) { c.strokeStyle = 'rgba(56, 189, 248, 0.9)'; c.lineWidth = 2; c.strokeRect(x - 2, y - 4, 36, 44); }
    if (opts.blocking) { c.strokeStyle = cls.blockColor; c.lineWidth = 3; c.strokeRect(x - 4, y - 6, 40, 48); }

    c.save();
    c.translate(x + p.w / 2, y + 20);
    if (weaponId === 'obsidian_blade') {
      const ba = getSwordsmanAngle(p), sw = p.swingTimer || 0;
      c.rotate(ba + (sw > 0 ? Math.sin((1 - sw / 0.2) * Math.PI) * 1.45 : 0) - 0.35);
      px(c, 8, -5, 4, 10, '#facc15');
      px(c, 12, -3, 24, 6, '#3b0764');
      px(c, 14, -2, 20, 2, '#c084fc');
    } else if (weaponId === 'wooden_sword' || weaponId === 'stone_sword' || weaponId === 'iron_sword') {
      const ba = getSwordsmanAngle(p), sw = p.swingTimer || 0;
      c.rotate(ba + (sw > 0 ? Math.sin((1 - sw / 0.2) * Math.PI) * 1.45 : 0) - 0.35);
      px(c, 8, -5, 4, 10, weaponId === 'iron_sword' ? '#facc15' : '#4a2e14');
      px(c, 12, -2, weaponId === 'iron_sword' ? 22 : 18, 4, weaponId === 'iron_sword' ? '#f8fafc' : '#cbd5e1');
    } else if (weaponId === 'viper_longbow') {
      c.rotate(p.aimAngle || 0);
      px(c, 8, -14, 4, 28, '#083344');
      px(c, 10, -12, 2, 24, '#22d3ee');
    } else if (weaponId === 'wooden_bow' || weaponId === 'reinforced_bow' || weaponId === 'shredder_bow') {
      c.rotate(p.aimAngle || 0);
      px(c, 8, -12, 4, 24, weaponId === 'shredder_bow' ? '#facc15' : '#92400e');
    } else if (weaponId && weaponId.includes('staff')) {
      const orbCol =
        weaponId === 'sovereign_staff'
          ? '#fb7185'
          : weaponId === 'storm_staff'
            ? '#facc15'
            : weaponId === 'mythic_tamer_staff'
              ? '#facc15'
              : weaponId === 'beastmaster_staff'
                ? '#10b981'
                : weaponId === 'basic_tamer_staff'
                  ? '#34d399'
                  : weaponId === 'ember_staff'
                    ? '#f97316'
                    : weaponId === 'tide_staff'
                      ? '#0ea5e9'
                      : '#c084fc';
      c.rotate(p.aimAngle || 0);
      px(c, 4, -2, 20, 4, weaponId === 'sovereign_staff' ? '#4c0519' : '#713f12');
      px(c, 22, -4, 8, 8, (p.cooldownTimer || 0) <= 0 ? orbCol : '#475569');
      if ((p.cooldownTimer || 0) <= 0) px(c, 24, -2, 4, 4, '#ffffff');
    }
    c.restore();
  }
  c.restore();
}

function drawAimLine(c, state) {
  const { player, activeWeapon, isDead, isDying, isBlockingNow, isSpawnProtected, inSafeZone, touchMode, aimStickPulled, shotAngle } = state;
  if (isDead || isDying || isBlockingNow || inSafeZone) return;
  const startX = player.x + player.w / 2, startY = player.y + 20;
  if (isBowWeapon(activeWeapon) && player.chargeSec > 0) {
    const ratio = Math.min(1, player.chargeSec / (activeWeapon.maxChargeSec || 2.5));
    const stroke = ratio >= 0.99 ? 'rgba(239, 68, 68, 0.92)' : ratio >= 0.42 ? 'rgba(250, 204, 21, 0.88)' : 'rgba(74, 222, 128, 0.85)';
    for (let d = 14; d <= getBowRange(activeWeapon, player.chargeSec); d += 12) px(c, startX + Math.cos(shotAngle) * d - 2, startY + Math.sin(shotAngle) * d - 2, 4, 4, stroke);
  } else if (touchMode && isStaffWeapon(activeWeapon) && aimStickPulled && player.cooldownTimer <= 0 && !isSpawnProtected) {
    for (let d = 16; d <= activeWeapon.range; d += 14) px(c, startX + Math.cos(shotAngle) * d - 2, startY + Math.sin(shotAngle) * d - 2, 4, 4, activeWeapon.color || '#34d399');
  }
}

function drawSpiderWebOverlay(c, cx, cy, webHp) {
  const maxHp = webHp > 20 ? 28 : webHp > 10 ? 20 : SPIDER_WEB_MAX_HP;
  const barW = 48, ratio = Math.max(0, Math.min(1, webHp / maxHp));
  c.fillStyle = 'rgba(15, 23, 42, 0.92)'; c.fillRect(cx - barW / 2 - 1, cy + 24, barW + 2, 7);
  c.fillStyle = '#e2e8f0'; c.fillRect(cx - barW / 2, cy + 25, barW * ratio, 5);
  c.font = 'bold 9.5px "Courier New", monospace'; c.textAlign = 'center'; c.fillStyle = '#fef08a';
  c.fillText(`WEB ${Math.round(webHp * 10) / 10}/${maxHp}`, cx, cy + 42);
}

function drawEntityOverlayUI(ctx, screenX, screenY, hp, maxHp, label, labelColor, extraText = '') {
  const ratio = Math.max(0, Math.min(1, maxHp > 0 ? hp / maxHp : 0)), barW = 38;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)'; ctx.fillRect(screenX - barW / 2 - 1, screenY - 1, barW + 2, 7);
  ctx.fillStyle = getHpBarColor(ratio); ctx.fillRect(screenX - barW / 2, screenY, barW * ratio, 5);
  if (label) {
    ctx.font = 'bold 11px "Courier New", monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = '#000'; ctx.fillText(label, screenX + 1, screenY - 4);
    ctx.fillStyle = labelColor || '#f8fafc'; ctx.fillText(label, screenX, screenY - 5);
  }
  if (extraText) { ctx.font = 'bold 11px "Courier New", monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#f87171'; ctx.fillText(extraText, screenX + barW / 2 + 8, screenY + 4); }
}

export function renderWorld(ctx, canvas, state, nowMs) {
  const timeSec = nowMs / 1000;
  const isCompact = canvas.width < 760 || canvas.height < 520;
  const screenScale = Math.max(0.6, Math.min(1.9, Math.min(canvas.width / (isCompact ? 560 : 960), canvas.height / (isCompact ? 380 : 540))));
  const pxBlock = isCompact ? 5 : canvas.width >= 1650 ? 5 : 4;
  const bufW = Math.max(180, Math.ceil(canvas.width / pxBlock)), bufH = Math.max(120, Math.ceil(canvas.height / pxBlock));
  if (pixelCanvas.width !== bufW || pixelCanvas.height !== bufH) { pixelCanvas.width = bufW; pixelCanvas.height = bufH; }

  const bufScale = screenScale / pxBlock, halfViewW = bufW / (2 * bufScale), halfViewH = bufH / (2 * bufScale);
  const camX = Math.round(Math.max(halfViewW, Math.min(WORLD_W - halfViewW, state.isLoggedIn ? state.player.x + state.player.w / 2 : TOWN_CENTER.x)));
  const camY = Math.round(Math.max(halfViewH, Math.min(WORLD_H - halfViewH, state.isLoggedIn ? state.player.y + state.player.h / 2 : TOWN_CENTER.y)));
  const bufOriginX = Math.round(bufW / 2 - camX * bufScale), bufOriginY = Math.round(bufH / 2 - camY * bufScale);
  const offsetX = bufOriginX * pxBlock, offsetY = bufOriginY * pxBlock;

  pctx.imageSmoothingEnabled = false; pctx.fillStyle = '#070d16'; pctx.fillRect(0, 0, bufW, bufH);
  pctx.save(); pctx.translate(bufOriginX, bufOriginY); pctx.scale(bufScale, bufScale);

  const minX = camX - halfViewW - 100, maxX = camX + halfViewW + 100, minY = camY - halfViewH - 100, maxY = camY + halfViewH + 100;
  drawOrganicMeadow(pctx, minX, minY, maxX, maxY, state.inCombat, timeSec);

  if (state.isLoggedIn) {
    for (const c of state.droppedCoins.values()) if (c.x >= minX && c.x <= maxX && c.y >= minY && c.y <= maxY) drawCoin(pctx, c, timeSec);
    for (const d of state.droppedItems.values()) if (d.x >= minX && d.x <= maxX && d.y >= minY && d.y <= maxY) drawDroppedItem(pctx, d, timeSec);
    drawAimLine(pctx, state);

    const drawables = [];
    for (const shop of SHOPS) drawables.push({ kind: 'shop', sortY: shop.y + shop.h, data: shop });
    drawables.push({ kind: 'quest_master', sortY: QUEST_MASTER.y + QUEST_MASTER.h, data: QUEST_MASTER });
    for (let i = 0; i < TREES.length; i += 1) { const t = TREES[i]; if (t.x + t.w >= minX && t.x <= maxX && t.y + t.h >= minY && t.y <= maxY) drawables.push({ kind: 'tree', sortY: t.hit.oy + t.hit.h + t.y, data: t, idx: i }); }
    for (const p of RUIN_PILLARS) if (p.x + p.w >= minX && p.x <= maxX && p.y + p.h >= minY && p.y <= maxY) drawables.push({ kind: 'pillar', sortY: p.y + p.h, data: p });
    for (const r of ROCKS) if (r.x + r.w >= minX && r.x <= maxX && r.y + r.h >= minY && r.y <= maxY) drawables.push({ kind: 'rock', sortY: r.hit.oy + r.hit.h + r.y, data: r });
    drawables.push({ kind: 'dummy', sortY: state.dummy.hit.oy + state.dummy.hit.h + state.dummy.y, data: state.dummy });
    for (const m of state.mobs.values()) { if (!m.alive && (m.deathFade || 0) <= 0) continue; const mx = m.renderX ?? m.x, my = m.renderY ?? m.y; if (mx >= minX && mx <= maxX && my >= minY && my <= maxY) drawables.push({ kind: 'mob', sortY: my + 12, data: m }); }
    for (const pet of state.pets || []) drawables.push({ kind: 'pet', sortY: (pet.renderY ?? pet.y) + 12, data: pet });
    for (const rp of state.remotePlayers.values()) {
      if (rp.dead && (rp.deathAnim ?? REMOTE_DEATH_ANIM_SEC) >= REMOTE_DEATH_ANIM_SEC) continue;
      drawables.push({ kind: 'remote', sortY: (rp.renderY ?? rp.y) + 37, data: rp });
      for (const rpet of rp.pets || []) drawables.push({ kind: 'pet', sortY: rpet.y + 12, data: rpet });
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
      else if (item.kind === 'mob') drawMobPixel(pctx, item.data, timeSec, false);
      else if (item.kind === 'pet') drawMobPixel(pctx, item.data, timeSec, true);
      else if (item.kind === 'remote') {
        const rp = item.data, cls = CLASSES[rp.classId] || CLASSES.basic_swordsman;
        drawPlayerPixel(pctx, { x: rp.renderX ?? rp.x, y: rp.renderY ?? rp.y, w: state.player.w, h: state.player.h, facing: rp.facing, aimAngle: rp.renderAim ?? rp.aimAngle, useAimAngle: Boolean(rp.useAimAngle), walkPhase: rp.renderWalk ?? rp.walkPhase, swingTimer: rp.swingTimer, chargeSec: 0, cooldownTimer: 0 }, { classObj: cls, weaponId: rp.weaponId ?? cls.starterWeapon, armorId: rp.armorId ?? cls.starterArmor, blocking: Boolean(rp.block), shielded: Boolean(rp.spawnProtected), speedBoosted: Boolean(rp.speedBoosted), fallProgress: rp.dead ? Math.min(1, (rp.deathAnim || 0) / DEATH_ANIM_SEC) : 0 }, timeSec);
      } else {
        drawPlayerPixel(pctx, { ...item.data, useAimAngle: state.touchMode && state.hasTouchAimed }, { classObj: state.activeClass, weaponId: state.equippedWeaponId, armorId: state.equippedArmorId, blocking: state.isBlockingNow, shielded: !state.isDying && !state.isDead && state.isSpawnProtected, speedBoosted: state.speedBoosted, poisoned: state.poisoned, drinkAnim: state.drinkAnim, fallProgress: state.isDying ? Math.min(1, state.deathAnimElapsed / DEATH_ANIM_SEC) : state.isDead ? 1 : 0, hurtFlash: state.player.hurtFlashTimer > 0 }, timeSec);
      }
    }

    for (const pr of state.projectiles) {
      pctx.save(); pctx.translate(Math.round(pr.x), Math.round(pr.y)); pctx.rotate(pr.angle);
      if (pr.kind === 'arrow') { px(pctx, -12, -2, 18, 4, (pr.pierceLeft || 0) > 0 ? '#22d3ee' : '#b8844c'); px(pctx, 6, -4, 6, 8, (pr.pierceLeft || 0) > 0 ? '#e0f2fe' : '#e2e8f0'); }
      else if (pr.kind === 'storm_bolt') { px(pctx, -10, -8, 20, 16, 'rgba(250,204,21,0.45)'); px(pctx, -6, -6, 12, 12, '#eab308'); px(pctx, -2, -2, 6, 4, '#fef9c3'); }
      else if (pr.kind === 'tamer_bolt') { px(pctx, -8, -8, 16, 16, 'rgba(52,211,153,0.4)'); px(pctx, -5, -5, 10, 10, '#10b981'); px(pctx, -2, -2, 4, 4, '#d1fae5'); }
      else if (pr.kind === 'witch_bolt') { px(pctx, -8, -8, 16, 16, 'rgba(163,230,53,0.45)'); px(pctx, -5, -5, 10, 10, '#65a30d'); px(pctx, -2, -2, 4, 4, '#ecfccb'); }
      else if (pr.kind === 'fire_bolt') { px(pctx, -10, -8, 20, 16, 'rgba(249,115,22,0.45)'); px(pctx, -6, -6, 12, 12, '#ea580c'); px(pctx, -2, -2, 6, 4, '#fef08a'); }
      else if (pr.kind === 'water_bolt') { px(pctx, -10, -8, 20, 16, 'rgba(56,189,248,0.45)'); px(pctx, -6, -6, 12, 12, '#0284c7'); px(pctx, -2, -2, 6, 4, '#e0f2fe'); }
      else { px(pctx, -8, -8, 16, 16, 'rgba(192,132,252,0.45)'); px(pctx, -6, -6, 12, 12, '#a855f7'); px(pctx, -2, -2, 4, 4, '#e0f2fe'); }
      pctx.restore();
    }
    for (const b of state.spellBursts) { const r = Math.round(8 + (1 - b.life / b.maxLife) * b.radius); pctx.strokeStyle = b.color; pctx.lineWidth = 3; pctx.strokeRect(Math.round(b.x - r), Math.round(b.y - r), r * 2, r * 2); }
  }

  pctx.restore();
  ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#070d16'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(pixelCanvas, 0, 0, bufW, bufH, 0, 0, bufW * pxBlock, bufH * pxBlock);

  if (state.isLoggedIn) {
    const toScreenX = (wx) => wx * screenScale + offsetX, toScreenY = (wy) => wy * screenScale + offsetY;
    for (const shop of SHOPS) {
      const sx = toScreenX(shop.x + shop.w / 2), sy = toScreenY(shop.y - 32);
      ctx.font = 'bold 11px "Courier New", monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15,23,42,0.92)'; ctx.fillRect(sx - 38, sy - 11, 76, 15);
      ctx.strokeStyle = shop.roofTrim; ctx.strokeRect(sx - 38, sy - 11, 76, 15);
      ctx.fillStyle = shop.roofTrim; ctx.fillText(shop.signText, sx, sy);
    }
    const qx = toScreenX(QUEST_MASTER.x + 68), qy = toScreenY(QUEST_MASTER.y - 26), markerBob = Math.sin(timeSec * 5) * 3;
    ctx.font = 'bold 18px "Courier New", monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = state.questReady ? '#4ade80' : '#facc15';
    ctx.fillText(state.questReady ? '?' : '!', qx, qy - 11 + markerBob);

    for (const m of state.mobs.values()) {
      if (!m.alive) continue;
      const mx = m.renderX ?? m.x, my = m.renderY ?? m.y;
      if (mx < minX || mx > maxX || my < minY || my > maxY) continue;
      const cfg = MOB_VISUALS[m.typeKey] || MOB_VISUALS.slime_E;
      drawEntityOverlayUI(ctx, toScreenX(mx), toScreenY(my - cfg.radius - 16), m.hp ?? cfg.maxHp, m.maxHp || cfg.maxHp, cfg.label, cfg.kind === 'witch' ? '#a3e635' : cfg.kind === 'golem' ? '#e2e8f0' : cfg.kind === 'spider' ? '#fda4af' : '#fbbf24', m.aggro ? '!' : '');
    }
    for (const pet of state.pets || []) {
      drawEntityOverlayUI(ctx, toScreenX(pet.renderX ?? pet.x), toScreenY((pet.renderY ?? pet.y) - 26), pet.hp, pet.maxHp, `[PET] ${pet.label}`, '#34d399');
    }
    for (const rp of state.remotePlayers.values()) {
      if (rp.dead) continue;
      const rx = (rp.renderX ?? rp.x) + state.player.w / 2, ry = rp.renderY ?? rp.y;
      drawEntityOverlayUI(ctx, toScreenX(rx), toScreenY(ry - 24), rp.hp ?? rp.maxHp ?? 100, rp.maxHp ?? 100, rp.username || 'Player', '#f8fafc');
      if ((rp.webHp || 0) > 0) drawSpiderWebOverlay(ctx, toScreenX(rx), toScreenY(ry + 20), rp.webHp);
    }
    if (!state.isDying && !state.isDead) {
      const pxMid = state.player.x + state.player.w / 2, pyTop = state.player.y;
      drawEntityOverlayUI(ctx, toScreenX(pxMid), toScreenY(pyTop - 24), state.player.hp, state.player.maxHp, state.username, '#ffffff');
      if ((state.player.webHp || 0) > 0) drawSpiderWebOverlay(ctx, toScreenX(pxMid), toScreenY(pyTop + 20), state.player.webHp);
    }
    ctx.font = 'bold 14px "Courier New", monospace'; ctx.textAlign = 'center';
    for (const pop of state.damagePopups) { ctx.save(); ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife); ctx.fillStyle = pop.color; ctx.fillText(pop.text, toScreenX(pop.x), toScreenY(pop.y)); ctx.restore(); }
    if (!state.touchMode && !state.anyMenuOpen && !isMeleeWeapon(state.activeWeapon)) {
      const mx = Math.round(state.mouseWorldX * screenScale + offsetX), my = Math.round(state.mouseWorldY * screenScale + offsetY);
      ctx.strokeStyle = isStaffWeapon(state.activeWeapon) ? state.activeWeapon.color : '#f8fafc'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(mx, my, 6, 0, Math.PI * 2); ctx.stroke();
    }
  }
  return { scale: screenScale, offsetX, offsetY };
}

export function renderMinimap(mctx, mCanvas, state) {
  const mw = mCanvas.width, mh = mCanvas.height, sx = mw / WORLD_W, sy = mh / WORLD_H;
  mctx.imageSmoothingEnabled = false; mctx.fillStyle = '#0d1f16'; mctx.fillRect(0, 0, mw, mh);
  mctx.strokeStyle = 'rgba(132,204,22,0.28)'; mctx.lineWidth = 10; mctx.strokeRect(5, 5, mw - 10, mh - 10);
  mctx.fillStyle = 'rgba(74,222,128,0.25)'; mctx.fillRect(Math.round(SAFE_ZONE.x * sx), Math.round(SAFE_ZONE.y * sy), Math.round(SAFE_ZONE.w * sx), Math.round(SAFE_ZONE.h * sy));
  mctx.fillStyle = state.questReady ? '#4ade80' : '#facc15'; mctx.fillRect(Math.round((QUEST_MASTER.x + 42) * sx) - 2, Math.round((QUEST_MASTER.y + 21) * sy) - 2, 4, 4);
  for (const m of state.mobs.values()) { if (!m.alive) continue; const cfg = MOB_VISUALS[m.typeKey] || MOB_VISUALS.slime_E; mctx.fillStyle = cfg.minimapColor; mctx.fillRect(Math.round((m.renderX ?? m.x) * sx) - 1, Math.round((m.renderY ?? m.y) * sy) - 1, cfg.kind === 'golem' ? 4 : 3, cfg.kind === 'golem' ? 4 : 3); }
  if (state.isLoggedIn && !state.isDead) { mctx.fillStyle = '#ffffff'; mctx.fillRect(Math.round((state.player.x + 16) * sx) - 2, Math.round((state.player.y + 20) * sy) - 2, 4, 4); }
}
