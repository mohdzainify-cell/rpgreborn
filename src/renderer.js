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

const pixelCanvas = document.createElement('canvas');
const pctx = pixelCanvas.getContext('2d');
pctx.imageSmoothingEnabled = false;

function hash2D(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function px(c, x, y, w, h, color) {
  if (color) c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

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
        px(c, wx - rx * 0.55, wy - ry * 0.55, rx * 1.1, ry * 1.1, '#475569');
        px(c, wx - rx * 0.45, wy - ry * 0.45, rx * 0.9, 3, '#94a3b8');
      } else if (seed > 0.45) {
        const hi = isDeep ? '#1e4237' : isMid ? '#266358' : '#317c4f';
        px(c, wx - rx * 0.4, wy - ry * 0.45, rx * 0.8, ry * 0.75, hi);
      }
    }
  }

  const grassCell = 48;
  const gxStart = Math.max(0, Math.floor(minX / grassCell));
  const gyStart = Math.max(0, Math.floor(minY / grassCell));
  const gxEnd = Math.ceil(maxX / grassCell);
  const gyEnd = Math.ceil(maxY / grassCell);

  for (let gy = gyStart; gy <= gyEnd; gy += 1) {
    for (let gx = gxStart; gx <= gxEnd; gx += 1) {
      const h = hash2D(gx * 7.3, gy * 5.9);
      if (h < 0.32) continue;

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

      if (h > 0.74) {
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

function drawTownFountain(c, cx, cy, timeSec) {
  px(c, cx - 34, cy - 10, 72, 34, 'rgba(0,0,0,0.34)');
  px(c, cx - 32, cy - 22, 64, 44, '#334155');
  px(c, cx - 30, cy - 20, 60, 40, '#64748b');
  px(c, cx - 28, cy + 12, 56, 8, '#334155');
  px(c, cx - 30, cy - 22, 60, 4, '#cbd5e1');
  px(c, cx - 24, cy - 14, 48, 26, '#0369a1');
  px(c, cx - 22, cy - 12, 44, 22, '#0ea5e9');
  px(c, cx - 8, cy - 26, 16, 26, '#475569');
  const jetH = 6 + Math.floor(Math.sin(timeSec * 10) * 2);
  px(c, cx - 4, cy - 30 - jetH, 8, jetH, '#7dd3fc');
}

function drawQuestMaster(c, qm, isNear, timeSec) {
  const { x, y, w, h } = qm;
  const bob = Math.floor(Math.sin(timeSec * 2.8) * 1.5);
  px(c, x + 4, y + 12, w + 2, h - 6, 'rgba(2, 6, 23, 0.38)');
  px(c, qm.standX - 18, y + h + 2, 36, 12, isNear ? '#facc15' : '#78350f');
  const bx = x + 4, by = y - 16, bw = 50, bh = 42;
  px(c, bx, by, bw, bh, '#6b4423');
  px(c, bx + 4, by + 6, bw - 8, bh - 12, '#8b5e34');
  for (let row = 0; row < 4; row += 1) px(c, bx - 6 + row * 2, by - row * 3, bw + 12 - row * 4, 4, row % 2 === 0 ? '#b45309' : '#78350f');
  const nx = x + 64, ny = y + 20;
  px(c, nx - 4, ny + bob, 18, 16, '#15803d');
  px(c, nx + 2, ny + 2 + bob, 6, 14, '#facc15');
  px(c, nx - 2, ny - 12 + bob, 14, 12, '#f1c27d');
  px(c, nx - 2, ny - 4 + bob, 14, 6, '#e2e8f0');
  px(c, nx - 4, ny - 20 + bob, 18, 6, '#b45309');
}

function draw25DShop(c, shop, isNear, timeSec) {
  const { x, y, w, h } = shop;
  const isWeapons = shop.id === 'weapon_shop';
  const isArmoury = shop.id === 'armoury';

  px(c, x + 8, y + 22, w + 8, h - 10, 'rgba(2, 6, 23, 0.36)');
  px(c, shop.doorX - 12, y + h + 8, 24, 10, isNear ? '#4ade80' : '#78350f');
  px(c, x, y + 18, w, h - 18, isArmoury ? '#94a3b8' : '#e2d7c3');
  px(c, x, y + h - 18, w, 18, '#475569');

  const roofDark = isWeapons ? '#1e3a8a' : isArmoury ? '#334155' : '#881337';
  const roofMid = isWeapons ? '#2563eb' : isArmoury ? '#64748b' : '#be123c';
  const roofLight = isWeapons ? '#60a5fa' : isArmoury ? '#e2e8f0' : '#fb7185';
  for (let row = 0; row < 12; row += 1) {
    const ry = y + 22 - row * 4, inset = row * 3, rw = w + 16 - inset * 2, rx = x - 8 + inset;
    px(c, rx, ry, rw, 5, row % 2 === 0 ? roofMid : roofDark);
    px(c, rx, ry, 4, 4, roofLight);
  }
  const dx = shop.doorX - 11;
  px(c, dx, y + h - 28, 22, 28, '#1e1b4b');
  px(c, dx + 2, y + h - 26, 14, 24, '#6b4423');
  const bob = Math.floor(Math.sin(timeSec * 3.2) * 1.5);
  px(c, shop.doorX + 18, y + h - 4 + bob, 12, 16, isArmoury ? '#cbd5e1' : isWeapons ? '#78350f' : '#7e22ce');
}

function drawRuinPillar(c, p) {
  px(c, p.x + 2, p.y + p.h - 4, p.w, 6, 'rgba(0,0,0,0.42)');
  px(c, p.x, p.y - 16, p.w, p.h + 12, '#334155');
  px(c, p.x + 4, p.y - 14, p.w - 8, p.h + 8, '#64748b');
  px(c, p.x + 6, p.y - 14, 6, p.h + 4, '#94a3b8');
  px(c, p.x + 2, p.y - 18, p.w - 4, 6, '#475569');
  // Moss & glowing rune crack
  px(c, p.x + 4, p.y - 18, 12, 4, '#4d7c0f');
  px(c, p.x + 12, p.y - 2, 8, 4, '#38bdf8');
}

function drawRock(c, rock) {
  px(c, rock.x + 2, rock.y + rock.h - 4, rock.w, 6, 'rgba(0,0,0,0.34)');
  px(c, rock.x + 4, rock.y + 2, rock.w - 8, rock.h - 6, '#64748b');
  px(c, rock.x + 6, rock.y + 2, rock.w - 14, 6, '#94a3b8');
}

function drawTree(c, tree, timeSec, idx) {
  const sway = Math.round(Math.sin(timeSec * 1.4 + idx * 1.3) * 2);
  const cx = tree.x + tree.w / 2;
  px(c, cx - 22, tree.y + tree.h - 18, 46, 12, 'rgba(0,0,0,0.34)');
  px(c, cx - 8, tree.y + 48, 12, 36, '#6b4423');
  px(c, cx - 24 + sway, tree.y + 10, 48, 36, '#1e523a');
  px(c, cx - 14 + sway, tree.y + 4, 24, 18, '#40916c');
}

function drawDummy(c, d) {
  const shake = d.hurtTimer > 0 ? Math.round((Math.random() - 0.5) * 4) : 0;
  px(c, d.x + shake + 10, d.y + 2, 12, 12, '#e2c08d');
  px(c, d.x + shake + 8, d.y + 12, 16, 18, '#ca9e67');
  px(c, d.x + shake + 4, d.y + 18, 24, 4, '#78350f');
}

function drawCoin(c, coin, timeSec) {
  const bob = Math.round(Math.sin(timeSec * 4.2 + (coin.bobPhase || 0)) * 2);
  const x = Math.round(coin.x), y = Math.round(coin.y - 6 + bob);
  px(c, x - 5, y - 4, 10, 8, '#fbbf24');
  px(c, x - 3, y - 2, 6, 2, '#fef08a');
}

function drawDroppedItem(c, drop, timeSec) {
  const def = ITEM_DEFS[drop.itemId]; if (!def) return;
  const bob = Math.round(Math.sin(timeSec * 3.5 + (drop.bobPhase || 0)) * 2);
  const x = Math.round(drop.x), y = Math.round(drop.y - 6 + bob);
  px(c, x - 10, y - 10, 20, 20, def.color || '#38bdf8');
  px(c, x - 8, y - 8, 16, 16, '#0f172a');
}

function drawMobPixel(c, m, timeSec) {
  if (!m.alive && (m.deathFade || 0) <= 0) return;
  const cfg = MOB_VISUALS[m.typeKey] || MOB_VISUALS.slime_E;
  const x = Math.round(m.renderX ?? m.x), y = Math.round(m.renderY ?? m.y);
  const moving = Math.hypot(m.vx || 0, m.vy || 0) > 4;
  const flash = m.hurtTimer > 0;

  c.save();
  if (!m.alive) c.globalAlpha = Math.max(0, (m.deathFade || 0) / 0.55);

  if (cfg.kind === 'golem') {
    const step = m.alive && moving ? Math.floor(Math.sin(timeSec * 6) * 3) : 0;
    px(c, x - 22, y + 10, 44, 10, 'rgba(0,0,0,0.48)');
    px(c, x - 14, y + 4 + step, 10, 14, '#334155');
    px(c, x + 4, y + 4 - step, 10, 14, '#334155');
    px(c, x - 20, y - 22, 40, 28, flash ? '#fecaca' : cfg.rimColor);
    px(c, x - 16, y - 18, 32, 22, flash ? '#fca5a5' : cfg.bodyColor);
    px(c, x - 26, y - 14 + step, 10, 20, '#475569');
    px(c, x + 16, y - 14 - step, 10, 20, '#475569');
    // Glowing cyan/gold runes
    px(c, x - 8, y - 12, 5, 4, '#38bdf8');
    px(c, x + 3, y - 12, 5, 4, '#38bdf8');
    px(c, x - 3, y - 6, 6, 6, '#facc15');
  } else if (cfg.kind === 'spider') {
    const step = m.alive && moving ? Math.floor(Math.sin(timeSec * 14) * 3) : 0;
    const legRim = flash ? '#fecaca' : cfg.tier === 'D' ? '#fef08a' : '#e2e8f0';
    const legCol = flash ? '#fca5a5' : '#1e1b4b';
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i += 1) {
        const yOff = -8 + i * 4, w = (i % 2 === 0 ? 1 : -1) * step;
        px(c, x + side * 8, y + yOff - 1, side * 6, 4, legRim);
        px(c, x + side * 8, y + yOff, side * 6, 2, legCol);
        px(c, x + side * 14, y + yOff - 5 + w, side * 4, 8, legRim);
        px(c, x + side * 14, y + yOff - 4 + w, side * 4, 6, legCol);
      }
    }
    px(c, x - 13, y - 13, 26, 18, flash ? '#fecaca' : cfg.accentColor || '#f43f5e');
    px(c, x - 11, y - 11, 22, 14, flash ? '#fca5a5' : cfg.bodyColor);
    if (m.alive) {
      px(c, x - 5, y + 4, 3, 3, '#ff4444');
      px(c, x + 2, y + 4, 3, 3, '#ff4444');
    }
  } else {
    const isC = cfg.tier === 'C', isD = cfg.tier === 'D';
    const hop = m.alive ? Math.round(Math.abs(Math.sin(m.hopPhase || 0)) * (moving ? 6 : 2)) : 0;
    const bodyW = isC ? 34 : isD ? 30 : 24, bodyH = isC ? 25 : isD ? 22 : 18;
    const bx = x - bodyW / 2, by = y + 8 - bodyH - hop;
    px(c, bx - 2, by + 2, bodyW + 4, bodyH - 2, flash ? '#fca5a5' : cfg.rimColor);
    px(c, bx, by, bodyW, bodyH, flash ? '#fecaca' : cfg.bodyColor);
    if (isC && m.alive) { px(c, x - 8, by - 5, 5, 5, '#e9d5ff'); px(c, x + 3, by - 5, 5, 5, '#e9d5ff'); }
    else if (isD && m.alive) { px(c, x - 4, by - 6, 8, 6, '#e0f2fe'); }
    px(c, bx + 4, by + 4, 6, 4, cfg.glossColor);
    if (m.alive) { px(c, x - 6, by + bodyH - 8, 4, 4, '#0f172a'); px(c, x + 2, by + bodyH - 8, 4, 4, '#0f172a'); }
  }
  c.restore();
}

function drawPlayerPixel(c, p, opts, timeSec) {
  const cls = opts.classObj, weaponId = opts.weaponId ?? null, armorId = opts.armorId ?? null;
  const fall = Math.max(0, Math.min(1, Number(opts.fallProgress) || 0)), flash = Boolean(opts.hurtFlash);
  const bob = fall > 0 ? 0 : Math.round(Math.abs(Math.sin(p.walkPhase)) * 2);
  const x = Math.round(p.x), y = Math.round(p.y - bob);

  if (opts.speedBoosted && fall <= 0) px(c, x + 2, p.y + p.h - 8, 28, 8, 'rgba(56, 189, 248, 0.42)');
  px(c, x + 4 + Math.round(fall * 8), p.y + p.h - 6, 24 + Math.round(fall * 10), 6, 'rgba(0,0,0,0.4)');

  c.save();
  if (fall > 0) {
    const eased = 1 - Math.pow(1 - fall, 3), pivotX = x + p.w / 2, pivotY = p.y + p.h - 6;
    c.globalAlpha = Math.max(0.28, 1 - fall * 0.55);
    c.translate(pivotX, pivotY); c.rotate(eased * (Math.PI / 2)); c.translate(-pivotX, -pivotY);
  }
  const stride = fall > 0 ? 0 : Math.round(Math.sin(p.walkPhase) * 4);
  px(c, x + 8, y + 30 + Math.round(stride * 0.5), 6, 8, '#3b2416');
  px(c, x + 18, y + 30 - Math.round(stride * 0.5), 6, 8, '#3b2416');

  const armorDef = armorId ? ITEM_DEFS[armorId] : null;
  const bodyCol = flash ? '#fecaca' : armorDef?.color || '#64748b';
  px(c, x + 6, y + 14, 20, 18, bodyCol);
  px(c, x + 8, y + 2, 16, 14, flash ? '#fecaca' : '#f1c27d');

  if (cls.id === 'wizard') { px(c, x + 4, y + 2, 24, 4, '#3b0764'); px(c, x + 8, y - 6, 16, 8, '#4c1d95'); }
  else { px(c, x + 6, y, 20, 6, cls.id === 'archer' ? '#166534' : '#3b2416'); }

  if (fall <= 0) {
    if (opts.shielded) { c.strokeStyle = 'rgba(56, 189, 248, 0.9)'; c.lineWidth = 2; c.strokeRect(x - 2, y - 4, 36, 44); }
    if (opts.blocking) { c.strokeStyle = cls.blockColor; c.lineWidth = 3; c.strokeRect(x - 4, y - 6, 40, 48); }

    c.save(); c.translate(x + p.w / 2, y + 20);
    if (weaponId === 'wooden_sword' || weaponId === 'stone_sword' || weaponId === 'iron_sword') {
      const ba = getSwordsmanAngle(p), sw = p.swingTimer || 0;
      c.rotate(ba + (sw > 0 ? Math.sin((1 - sw / 0.2) * Math.PI) * 1.45 : 0) - 0.35);
      px(c, 12, -2, weaponId === 'iron_sword' ? 22 : 18, 4, weaponId === 'iron_sword' ? '#f8fafc' : '#cbd5e1');
    } else if (weaponId === 'wooden_bow' || weaponId === 'reinforced_bow' || weaponId === 'shredder_bow') {
      c.rotate(p.aimAngle || 0);
      px(c, 8, -12, 4, 24, weaponId === 'shredder_bow' ? '#facc15' : '#92400e');
    } else if (weaponId === 'oak_staff' || weaponId === 'ember_staff' || weaponId === 'tide_staff') {
      c.rotate(p.aimAngle || 0);
      px(c, 4, -2, 20, 4, '#713f12');
      px(c, 22, -4, 8, 8, weaponId === 'ember_staff' ? '#f97316' : weaponId === 'tide_staff' ? '#0ea5e9' : '#c084fc');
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
    for (let d = 16; d <= activeWeapon.range; d += 14) px(c, startX + Math.cos(shotAngle) * d - 2, startY + Math.sin(shotAngle) * d - 2, 4, 4, activeWeapon.color || '#c084fc');
  }
}

function drawSpiderWebOverlay(c, cx, cy, webHp) {
  const maxHp = webHp > 10 ? 20 : SPIDER_WEB_MAX_HP;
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
  if (label) { ctx.font = 'bold 11px "Courier New", monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; ctx.fillText(label, screenX + 1, screenY - 4); ctx.fillStyle = labelColor || '#f8fafc'; ctx.fillText(label, screenX, screenY - 5); }
  if (extraText) { ctx.font = 'bold 11px "Courier New", monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#f87171'; ctx.fillText(extraText, screenX + barW / 2 + 8, screenY + 4); }
}

export function renderWorld(ctx, canvas, state, nowMs) {
  const timeSec = nowMs / 1000;
  const isCompact = canvas.width < 760 || canvas.height < 520;
  const screenScale = Math.max(0.6, Math.min(1.9, Math.min(canvas.width / (isCompact ? 560 : 960), canvas.height / (isCompact ? 380 : 540))));
  const pxBlock = isCompact ? 4 : canvas.width >= 1650 ? 4 : 3;
  const bufW = Math.max(200, Math.ceil(canvas.width / pxBlock)), bufH = Math.max(150, Math.ceil(canvas.height / pxBlock));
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
    for (const rp of state.remotePlayers.values()) { if (rp.dead && (rp.deathAnim ?? REMOTE_DEATH_ANIM_SEC) >= REMOTE_DEATH_ANIM_SEC) continue; drawables.push({ kind: 'remote', sortY: (rp.renderY ?? rp.y) + 37, data: rp }); }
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
        const rp = item.data, cls = CLASSES[rp.classId] || CLASSES.basic_swordsman;
        drawPlayerPixel(pctx, { x: rp.renderX ?? rp.x, y: rp.renderY ?? rp.y, w: state.player.w, h: state.player.h, facing: rp.facing, aimAngle: rp.renderAim ?? rp.aimAngle, useAimAngle: Boolean(rp.useAimAngle), walkPhase: rp.renderWalk ?? rp.walkPhase, swingTimer: rp.swingTimer, chargeSec: 0, cooldownTimer: 0 }, { classObj: cls, weaponId: rp.weaponId ?? cls.starterWeapon, armorId: rp.armorId ?? cls.starterArmor, blocking: Boolean(rp.block), shielded: Boolean(rp.spawnProtected), speedBoosted: Boolean(rp.speedBoosted), fallProgress: rp.dead ? Math.min(1, (rp.deathAnim || 0) / DEATH_ANIM_SEC) : 0 }, timeSec);
      } else {
        drawPlayerPixel(pctx, { ...item.data, useAimAngle: state.touchMode && state.hasTouchAimed }, { classObj: state.activeClass, weaponId: state.equippedWeaponId, armorId: state.equippedArmorId, blocking: state.isBlockingNow, shielded: !state.isDying && !state.isDead && state.isSpawnProtected, speedBoosted: state.speedBoosted, fallProgress: state.isDying ? Math.min(1, state.deathAnimElapsed / DEATH_ANIM_SEC) : state.isDead ? 1 : 0, hurtFlash: state.player.hurtFlashTimer > 0 }, timeSec);
      }
    }

    for (const pr of state.projectiles) {
      pctx.save(); pctx.translate(Math.round(pr.x), Math.round(pr.y)); pctx.rotate(pr.angle);
      if (pr.kind === 'arrow') { px(pctx, -12, -2, 18, 4, (pr.pierceLeft || 0) > 0 ? '#facc15' : '#b8844c'); px(pctx, 6, -4, 6, 8, '#e2e8f0'); }
      else if (pr.kind === 'fire_bolt') { px(pctx, -10, -8, 20, 16, 'rgba(249,115,22,0.45)'); px(pctx, -6, -6, 12, 12, '#ea580c'); px(pctx, -2, -2, 6, 4, '#fef08a'); }
      else if (pr.kind === 'water_bolt') { px(pctx, -10, -8, 20, 16, 'rgba(56,189,248,0.45)'); px(pctx, -6, -6, 12, 12, '#0284c7'); px(pctx, -2, -2, 6, 4, '#e0f2fe'); }
      else { px(pctx, -8, -8, 16, 16, 'rgba(192,132,252,0.45)'); px(pctx, -6, -6, 12, 12, '#a855f7'); px(pctx, -2, -2, 4, 4, '#e0f2fe'); }
      pctx.restore();
    }

    for (const b of state.spellBursts) { const r = Math.round(8 + (1 - b.life / b.maxLife) * b.radius); pctx.strokeStyle = b.color; pctx.lineWidth = 3; pctx.strokeRect(Math.round(b.x - r), Math.round(b.y - r), r * 2, r * 2); }
    if (state.showHitboxes) { pctx.lineWidth = 2; pctx.strokeStyle = '#fb7185'; for (const s of state.solids) pctx.strokeRect(s.x, s.y, s.w, s.h); }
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
      drawEntityOverlayUI(ctx, toScreenX(mx), toScreenY(my - cfg.radius - 16), m.hp ?? cfg.maxHp, m.maxHp || cfg.maxHp, cfg.label, cfg.kind === 'golem' ? '#e2e8f0' : cfg.kind === 'spider' ? '#fda4af' : '#c084fc', m.aggro ? '!' : '');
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
  mctx.strokeStyle = 'rgba(148,163,184,0.35)'; mctx.lineWidth = 6; mctx.strokeRect(3, 3, mw - 6, mh - 6);
  mctx.fillStyle = 'rgba(74,222,128,0.25)'; mctx.fillRect(Math.round(SAFE_ZONE.x * sx), Math.round(SAFE_ZONE.y * sy), Math.round(SAFE_ZONE.w * sx), Math.round(SAFE_ZONE.h * sy));
  mctx.fillStyle = state.questReady ? '#4ade80' : '#facc15'; mctx.fillRect(Math.round((QUEST_MASTER.x + 42) * sx) - 2, Math.round((QUEST_MASTER.y + 21) * sy) - 2, 4, 4);
  for (const m of state.mobs.values()) { if (!m.alive) continue; const cfg = MOB_VISUALS[m.typeKey] || MOB_VISUALS.slime_E; mctx.fillStyle = cfg.minimapColor; mctx.fillRect(Math.round((m.renderX ?? m.x) * sx) - 1, Math.round((m.renderY ?? m.y) * sy) - 1, 3, 3); }
  if (state.isLoggedIn && !state.isDead) { mctx.fillStyle = '#ffffff'; mctx.fillRect(Math.round((state.player.x + 16) * sx) - 2, Math.round((state.player.y + 20) * sy) - 2, 4, 4); }
}
