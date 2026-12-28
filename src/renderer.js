import {
  CLASSES,
  DEATH_ANIM_SEC,
  ITEM_DEFS,
  MOB_VISUALS,
  QUEST_MASTER,
  REMOTE_DEATH_ANIM_SEC,
  ROCKS,
  SAFE_ZONE,
  SHOPS,
  SPIDER_WEB_MAX_HP,
  TILE,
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
} from './gameData.js';

// Offscreen low-resolution buffer so the entire world scales up as crisp pixel art
const pixelCanvas = document.createElement('canvas');
const pctx = pixelCanvas.getContext('2d');
pctx.imageSmoothingEnabled = false;

function hash2D(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

// Helper: snaps pixel rectangles to integer coordinates for sharp 16-bit edges
function px(c, x, y, w, h, color) {
  if (color) c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawTileGround(c, minX, minY, maxX, maxY, isInCombat, timeSec) {
  const startX = Math.max(0, Math.floor(minX / TILE) * TILE);
  const startY = Math.max(0, Math.floor(minY / TILE) * TILE);
  const endX = Math.min(WORLD_W, Math.ceil(maxX / TILE) * TILE);
  const endY = Math.min(WORLD_H, Math.ceil(maxY / TILE) * TILE);

  const grassPal = ['#1d4f30', '#215836', '#25613c', '#2a6a42', '#194529'];
  const midPal = ['#19423a', '#1d4a41', '#163b34', '#205248', '#14352f'];
  const deepPal = ['#142a22', '#173228', '#12251e', '#1a392e', '#10211a'];

  for (let y = startY; y < endY; y += TILE) {
    for (let x = startX; x < endX; x += TILE) {
      const h = hash2D(x, y);
      const dOut = distanceOutsideSafeZone(x + TILE / 2, y + TILE / 2);
      const isDeep = dOut >= 420;
      const isMid = !isDeep && dOut >= 180;
      const pal = isDeep ? deepPal : isMid ? midPal : grassPal;
      px(c, x, y, TILE, TILE, pal[Math.floor(h * pal.length) % pal.length]);

      if (h > 0.72) {
        const tx = x + 6 + Math.floor(hash2D(x + 1, y) * 16);
        const ty = y + 6 + Math.floor(hash2D(x, y + 1) * 16);
        const tuftMain = isDeep ? '#235943' : isMid ? '#2dd4bf' : '#4ade80';
        const tuftHi = isDeep ? '#194232' : isMid ? '#5eead4' : '#86efac';
        const tuftDark = isDeep ? '#10211a' : isMid ? '#115e59' : '#166534';
        px(c, tx, ty, 2, 4, tuftMain);
        px(c, tx + 2, ty + 2, 2, 2, tuftHi);
        px(c, tx - 2, ty + 2, 2, 2, tuftDark);
      } else if (h < 0.14) {
        const fx = x + 8 + Math.floor(hash2D(x + 3, y + 7) * 14);
        const fy = y + 8 + Math.floor(hash2D(x + 7, y + 3) * 14);
        if (isDeep) {
          px(c, fx, fy, 4, 2, '#5b21b6');
          px(c, fx, fy - 2, 2, 2, '#c084fc');
        } else if (isMid) {
          px(c, fx, fy, 2, 2, '#38bdf8');
          px(c, fx + 2, fy + 2, 2, 2, '#115e59');
        } else {
          px(c, fx, fy, 2, 2, hash2D(x, y + 9) > 0.5 ? '#fde047' : '#f472b6');
          px(c, fx + 2, fy + 2, 2, 2, '#166534');
        }
      } else if (h > 0.42 && h < 0.49) {
        px(c, x + 12, y + 18, 4, 2, 'rgba(0, 0, 0, 0.16)');
      }
    }
  }

  // Pixel dirt roads crossing through Town Center with stone curbs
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

  for (let x = Math.max(rx, Math.floor(minX / 24) * 24); x < Math.min(rx + WORLD_BORDER.w, maxX); x += 24) {
    if (x >= vx - 4 && x <= vx + roadW + 4) continue;
    px(c, x, ry - 2, 18, 6, hash2D(x, ry) > 0.5 ? '#94a3b8' : '#7b8ca3');
    px(c, x, ry - 2, 18, 2, '#cbd5e1');
    px(c, x, ry + roadW - 4, 18, 6, hash2D(x + 9, ry) > 0.5 ? '#64748b' : '#7b8ca3');
    px(c, x, ry + roadW + 2, 18, 2, '#334155');
  }
  for (let y = Math.max(vy, Math.floor(minY / 24) * 24); y < Math.min(vy + WORLD_BORDER.h, maxY); y += 24) {
    if (y >= ry - 4 && y <= ry + roadW + 4) continue;
    px(c, vx - 2, y, 6, 18, hash2D(vx, y) > 0.5 ? '#94a3b8' : '#7b8ca3');
    px(c, vx + roadW - 4, y, 6, 18, hash2D(vx + 9, y) > 0.5 ? '#64748b' : '#7b8ca3');
  }

  // Safe Town inner cobblestone yard & Quest Guild terrace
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
    px(c, courtX, courtY, courtW, courtH, '#526277');

    // Stone spur patio connecting the plaza directly to the Quest Master guild stand
    const qmPadX = QUEST_MASTER.x - 16;
    const qmPadY = QUEST_MASTER.y - 10;
    const qmPadW = QUEST_MASTER.w + 32;
    const qmPadH = QUEST_MASTER.h + 38;
    px(c, qmPadX - 4, qmPadY - 4, qmPadW + 8, qmPadH + 8, '#334155');
    px(c, qmPadX, qmPadY, qmPadW, qmPadH, '#526277');

    for (let cy = courtY + 2; cy < courtY + courtH - 8; cy += 12) {
      const offset = ((cy - courtY) / 12) % 2 === 0 ? 0 : 10;
      for (let cx = courtX + 2 + offset; cx < courtX + courtW - 14; cx += 20) {
        const shade = hash2D(cx, cy);
        px(c, cx, cy, 18, 10, shade > 0.65 ? '#7a8ea6' : shade > 0.25 ? '#64748b' : '#58697e');
        px(c, cx, cy, 16, 2, 'rgba(226, 232, 240, 0.28)');
        px(c, cx, cy + 8, 18, 2, 'rgba(15, 23, 42, 0.35)');
      }
    }

    for (let cy = qmPadY + 2; cy < qmPadY + qmPadH - 8; cy += 12) {
      const offset = ((cy - qmPadY) / 12) % 2 === 0 ? 0 : 10;
      for (let cx = qmPadX + 2 + offset; cx < qmPadX + qmPadW - 14; cx += 20) {
        const shade = hash2D(cx, cy);
        px(c, cx, cy, 18, 10, shade > 0.65 ? '#7a8ea6' : shade > 0.25 ? '#64748b' : '#58697e');
        px(c, cx, cy, 16, 2, 'rgba(226, 232, 240, 0.26)');
      }
    }

    // 4 Town gate pillars & flickering torches on N/S/E/W exits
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

    // 4 Town plaza lantern posts with warm glow pools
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

  // Safe Zone pixel dashed border (turns red while combat-tagged)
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

  // Outer world border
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
  const rip = Math.floor((timeSec * 4) % 3) * 4;
  px(c, cx - 10 - rip, cy - 4, 20 + rip * 2, 2, 'rgba(186,230,253,0.7)');
  px(c, cx - 8 - rip, cy + 4, 16 + rip * 2, 2, 'rgba(186,230,253,0.5)');

  px(c, cx - 8, cy - 26, 16, 26, '#475569');
  px(c, cx - 6, cy - 26, 10, 24, '#94a3b8');
  px(c, cx - 10, cy - 30, 20, 6, '#cbd5e1');
  const jetH = 6 + Math.floor(Math.sin(timeSec * 10) * 2);
  px(c, cx - 4, cy - 30 - jetH, 8, jetH, '#7dd3fc');
  px(c, cx - 2, cy - 32 - jetH, 4, 4, '#e0f2fe');
  const dropOff = Math.floor((timeSec * 16) % 12);
  px(c, cx - 8 - dropOff, cy - 28 + dropOff, 2, 2, '#bae6fd');
  px(c, cx + 6 + dropOff, cy - 28 + dropOff, 2, 2, '#bae6fd');

  const plusY = cy - 40 - Math.floor((timeSec * 14) % 16);
  px(c, cx + 16, plusY, 2, 6, '#4ade80');
  px(c, cx + 14, plusY + 2, 6, 2, '#4ade80');
}

function drawQuestMaster(c, qm, isNear, timeSec) {
  const { x, y, w, h } = qm;
  const bob = Math.floor(Math.sin(timeSec * 2.8) * 1.5);
  const blink = Math.sin(timeSec * 0.75 + 1.1) > 0.96;

  // Ground shadow under guild board & mat
  px(c, x + 4, y + 12, w + 2, h - 6, 'rgba(2, 6, 23, 0.38)');
  px(c, qm.standX - 18, y + h + 2, 36, 12, isNear ? '#facc15' : '#78350f');
  if (isNear) {
    px(c, qm.standX - 16, y + h + 4, 32, 8, '#854d0e');
  }

  // 2.5D Guild Bounty Board (left section of stand)
  const bx = x + 4;
  const by = y - 16;
  const bw = 50;
  const bh = 42;
  // Support legs
  px(c, bx + 4, y + 22, 6, 20, '#4a2e14');
  px(c, bx + bw - 10, y + 22, 6, 20, '#3d2514');
  // Framed corkboard body
  px(c, bx, by, bw, bh, '#4a2e14');
  px(c, bx + 2, by + 2, bw - 4, bh - 4, '#6b4423');
  px(c, bx + 4, by + 6, bw - 8, bh - 12, '#8b5e34');
  // Pinned quest parchments with wax seals
  const scrolls = [
    [bx + 8, by + 10, '#fef3c7', '#ef4444'],
    [bx + 20, by + 8, '#fde68a', '#3b82f6'],
    [bx + 32, by + 12, '#fef9c3', '#f59e0b'],
    [bx + 14, by + 22, '#fef3c7', '#a855f7'],
    [bx + 28, by + 24, '#fde68a', '#22c55e'],
  ];
  for (const [sx, sy, paper, seal] of scrolls) {
    px(c, sx, sy, 8, 10, paper);
    px(c, sx + 2, sy, 2, 2, seal);
    px(c, sx + 2, sy + 4, 4, 2, 'rgba(68,48,30,0.45)');
  }
  // Stepped amber-gold shingled mini roof overhanging the bounty board
  for (let row = 0; row < 4; row += 1) {
    const ry = by - row * 3;
    const rw = bw + 12 - row * 4;
    const rx = bx - 6 + row * 2;
    px(c, rx, ry, rw, 4, row % 2 === 0 ? '#b45309' : '#78350f');
    px(c, rx, ry, 4, 3, '#fbbf24');
  }
  px(c, bx + 4, by - 12, bw - 8, 2, '#fde047');

  // Scroll crate & lantern on right corner
  px(c, bx - 10, y + 26, 12, 14, '#5c3a1a');
  px(c, bx - 8, y + 28, 8, 10, '#78350f');
  px(c, bx - 6, y + 22, 4, 6, '#fef3c7'); // rolled scroll sticking out
  px(c, bx - 6, y + 20, 4, 2, '#ef4444'); // red ribbon

  c.fillStyle = 'rgba(250, 204, 21, 0.2)';
  c.beginPath();
  c.arc(bx + bw + 2, by + 8, 16, 0, Math.PI * 2);
  c.fill();
  px(c, bx + bw, by + 2, 4, 6, '#facc15');
  px(c, bx + bw + 1, by + 4, 2, 2, '#fef9c3');

  // Animated Elder Quest Master NPC standing right beside the bounty board
  const nx = x + 64;
  const ny = y + 20;
  px(c, nx - 8, ny + 18, 22, 6, 'rgba(0,0,0,0.42)');
  // Boots
  px(c, nx - 2, ny + 14, 6, 6, '#27170e');
  px(c, nx + 6, ny + 14, 6, 6, '#27170e');
  // Deep green/gold guildmaster cloak
  px(c, nx - 4, ny + bob, 18, 16, '#14532d');
  px(c, nx - 2, ny + 2 + bob, 14, 14, '#15803d');
  px(c, nx + 2, ny + 2 + bob, 6, 14, '#facc15');
  px(c, nx + 4, ny + 2 + bob, 2, 14, '#fef08a');
  // Head, silver beard & brows
  px(c, nx - 2, ny - 12 + bob, 14, 12, '#f1c27d');
  px(c, nx - 2, ny - 4 + bob, 14, 6, '#e2e8f0'); // flowing silver beard
  px(c, nx, ny + 2 + bob, 10, 4, '#cbd5e1');
  if (!blink) {
    px(c, nx + 2, ny - 8 + bob, 2, 2, '#0f172a');
    px(c, nx + 8, ny - 8 + bob, 2, 2, '#0f172a');
  }
  px(c, nx + 1, ny - 10 + bob, 4, 2, '#e2e8f0');
  px(c, nx + 7, ny - 10 + bob, 4, 2, '#e2e8f0');
  // Guild beret / plumed cap
  px(c, nx - 4, ny - 16 + bob, 18, 4, '#78350f');
  px(c, nx - 2, ny - 20 + bob, 14, 4, '#b45309');
  px(c, nx + 10, ny - 22 + bob, 4, 6, '#fde047'); // golden feather plume
  // Rolled scroll in left hand + gold-tipped staff in right hand
  px(c, nx - 8, ny + 4 + bob, 6, 4, '#fef3c7');
  px(c, nx - 6, ny + 4 + bob, 2, 4, '#ef4444');
  px(c, nx + 14, ny - 10 + bob, 3, 28, '#5c3a1a');
  px(c, nx + 13, ny - 14 + bob, 5, 5, '#facc15');
  px(c, nx + 14, ny - 13 + bob, 3, 3, '#fef9c3');
}

function drawPixelShopkeeper(c, x, y, type, timeSec) {
  const bob = Math.floor(Math.sin(timeSec * 3.2) * 1.5);
  const blink = Math.sin(timeSec * 0.9 + (type === 'smith' ? 0 : 2)) > 0.96;

  px(c, x - 8, y + 18, 22, 6, 'rgba(0,0,0,0.42)');

  if (type === 'smith') {
    const swing = Math.sin(timeSec * 6.5) > 0.55;
    px(c, x - 2, y + 14, 6, 6, '#27170e');
    px(c, x + 6, y + 14, 6, 6, '#27170e');
    px(c, x - 4, y + 2 + bob, 18, 14, '#334155');
    px(c, x - 2, y + 4 + bob, 14, 12, '#78350f');
    px(c, x + 2, y + 8 + bob, 6, 2, '#facc15');
    px(c, x - 8, y + 2 + bob, 4, 10, '#d99b66');
    px(c, x + 14, y + 2 + bob, 4, 8, '#d99b66');
    px(c, x - 2, y - 10 + bob, 14, 12, '#e2a872');
    px(c, x - 2, y - 2 + bob, 14, 6, '#2d1c12');
    px(c, x - 2, y - 12 + bob, 14, 4, '#dc2626');
    px(c, x + 12, y - 10 + bob, 4, 4, '#991b1b');
    if (!blink) {
      px(c, x + 2, y - 6 + bob, 2, 2, '#0f172a');
      px(c, x + 8, y - 6 + bob, 2, 2, '#0f172a');
    }
    const hx = x - (swing ? 12 : 14);
    const hy = y - (swing ? 10 : -2) + bob;
    px(c, hx + 2, hy + 2, 2, 10, '#78350f');
    px(c, hx - 2, hy, 8, 4, '#64748b');
    px(c, hx - 2, hy, 8, 2, '#cbd5e1');
  } else {
    px(c, x - 2, y + 14, 6, 6, '#1e1b4b');
    px(c, x + 6, y + 14, 6, 6, '#1e1b4b');
    px(c, x - 4, y + 2 + bob, 18, 14, '#581c87');
    px(c, x - 2, y + 2 + bob, 14, 14, '#7e22ce');
    px(c, x + 2, y + 2 + bob, 6, 14, '#f8fafc');
    px(c, x + 4, y + 6 + bob, 2, 8, '#facc15');
    px(c, x - 2, y - 10 + bob, 14, 12, '#f1c27d');
    px(c, x - 4, y - 14 + bob, 18, 4, '#3b0764');
    px(c, x, y - 20 + bob, 10, 6, '#4c1d95');
    px(c, x + 2, y - 24 + bob, 6, 4, '#6b21a8');
    px(c, x, y - 14 + bob, 10, 2, '#facc15');
    if (!blink) {
      px(c, x + 1, y - 7 + bob, 4, 4, '#fbbf24');
      px(c, x + 7, y - 7 + bob, 4, 4, '#fbbf24');
      px(c, x + 2, y - 6 + bob, 2, 2, '#0f172a');
      px(c, x + 8, y - 6 + bob, 2, 2, '#0f172a');
    }
    const lift = Math.floor(Math.sin(timeSec * 4) * 2);
    px(c, x + 14, y + 2 + bob + lift, 6, 6, '#dc2626');
    px(c, x + 16, y + bob + lift, 2, 2, '#e2e8f0');
    px(c, x + 15, y + 3 + bob + lift, 2, 2, '#fecaca');
  }
}

function draw25DShop(c, shop, isNear, timeSec) {
  const { x, y, w, h } = shop;
  const isWeapons = shop.id === 'weapon_shop';

  px(c, x + 8, y + 22, w + 8, h - 10, 'rgba(2, 6, 23, 0.36)');
  px(c, shop.doorX - 16, y + h - 2, 32, 10, '#334155');
  px(c, shop.doorX - 14, y + h, 28, 6, '#64748b');
  px(c, shop.doorX - 12, y + h + 8, 24, 10, isNear ? '#4ade80' : '#78350f');
  if (isNear) {
    px(c, shop.doorX - 10, y + h + 10, 20, 6, '#15803d');
  }

  px(c, x + w - 4, y + 18, 8, h - 18, '#334155');
  px(c, x, y + 18, w, h - 18, '#e2d7c3');
  px(c, x, y + h - 18, w, 18, '#475569');
  for (let bx = x + 2; bx < x + w - 6; bx += 14) {
    px(c, bx, y + h - 16, 12, 6, hash2D(bx, y) > 0.4 ? '#64748b' : '#58697e');
    px(c, bx, y + h - 16, 10, 2, '#94a3b8');
    px(c, bx + 4, y + h - 8, 10, 6, '#526071');
  }
  px(c, x, y + 18, 6, h - 18, '#5c3a1a');
  px(c, x + w - 6, y + 18, 6, h - 18, '#422811');
  px(c, x, y + h - 20, w, 4, '#5c3a1a');
  px(c, x, y + 22, w, 4, '#3d2514');

  for (const wx of [x + 12, x + w - 30]) {
    px(c, wx - 2, y + 32, 22, 20, '#3d2514');
    px(c, wx, y + 34, 18, 16, isWeapons ? '#f59e0b' : '#fb7185');
    px(c, wx + 2, y + 36, 14, 12, isWeapons ? '#fef08a' : '#fecdd3');
    px(c, wx + 8, y + 34, 2, 16, '#3d2514');
    px(c, wx, y + 41, 18, 2, '#3d2514');
    px(c, wx - 2, y + 50, 22, 4, '#6b4423');
    px(c, wx - 2, y + 50, 20, 2, '#a16207');
  }

  const dx = shop.doorX - 11;
  px(c, dx - 3, y + h - 30, 28, 30, '#3d2514');
  px(c, dx, y + h - 28, 22, 28, '#1e1b4b');
  px(c, dx + 2, y + h - 26, 14, 24, '#6b4423');
  px(c, dx + 4, y + h - 24, 10, 8, '#854d0e');
  px(c, dx + 13, y + h - 14, 3, 3, '#facc15');

  const roofDark = isWeapons ? '#1e3a8a' : '#881337';
  const roofMid = isWeapons ? '#2563eb' : '#be123c';
  const roofLight = isWeapons ? '#60a5fa' : '#fb7185';
  const roofRidge = isWeapons ? '#dbeafe' : '#ffe4e6';

  for (let row = 0; row < 12; row += 1) {
    const ry = y + 22 - row * 4;
    const inset = row * 3;
    const rw = w + 16 - inset * 2;
    const rx = x - 8 + inset;
    px(c, rx, ry, rw, 5, row % 2 === 0 ? roofMid : roofDark);
    for (let sx = rx + 2; sx < rx + rw - 6; sx += 10) {
      px(c, sx, ry + 3, 8, 2, roofDark);
      px(c, sx + 1, ry, 6, 2, row > 8 ? roofLight : roofMid);
    }
    px(c, rx, ry, 4, 4, roofLight);
    px(c, rx + rw - 4, ry, 4, 4, '#0f172a');
  }
  px(c, x + w / 2 - 22, y - 24, 44, 5, '#475569');
  px(c, x + w / 2 - 22, y - 24, 44, 2, roofRidge);

  const lx = shop.doorX + 18;
  const ly = y + 28;
  c.fillStyle = 'rgba(253, 224, 71, 0.22)';
  c.beginPath();
  c.arc(lx + 2, ly + 8, 16, 0, Math.PI * 2);
  c.fill();
  px(c, lx, ly, 4, 4, '#334155');
  px(c, lx - 2, ly + 4, 8, 8, '#facc15');
  px(c, lx, ly + 6, 4, 4, '#fef9c3');

  const signX = x - 8;
  const signY = y + 24;
  px(c, signX - 2, signY - 2, 16, 4, '#334155');
  px(c, signX - 10, signY + 2, 18, 16, '#4a2e14');
  px(c, signX - 8, signY + 4, 14, 12, '#78350f');
  if (isWeapons) {
    px(c, signX - 2, signY + 6, 2, 6, '#e2e8f0');
    px(c, signX - 5, signY + 10, 8, 2, '#facc15');
    px(c, signX - 2, signY + 12, 2, 3, '#3d2514');
  } else {
    px(c, signX - 4, signY + 8, 6, 6, '#ef4444');
    px(c, signX - 2, signY + 6, 2, 2, '#e2e8f0');
  }

  if (isWeapons) {
    const chX = x + w - 22;
    const chY = y - 28;
    px(c, chX, chY, 16, 24, '#475569');
    px(c, chX + 2, chY, 10, 22, '#7c2d12');
    px(c, chX - 2, chY - 4, 20, 6, '#334155');
    px(c, chX, chY - 4, 16, 2, '#94a3b8');
    for (let i = 0; i < 4; i += 1) {
      const prog = (timeSec * 0.45 + i * 0.25) % 1;
      const sx = chX + 6 + Math.sin(timeSec * 2 + i * 2) * 5 + prog * 10;
      const sy = chY - 8 - prog * 30;
      const sz = Math.round(4 + prog * 6);
      c.fillStyle = `rgba(203, 213, 225, ${(1 - prog) * 0.55})`;
      px(c, sx, sy, sz, sz);
    }

    const fx = x - 44;
    const fy = y + 32;
    px(c, fx, fy + 26, 36, 10, 'rgba(0,0,0,0.4)');
    px(c, fx, fy, 34, 30, '#334155');
    px(c, fx + 2, fy + 2, 30, 26, '#475569');
    px(c, fx + 4, fy + 6, 26, 18, '#0f172a');
    const fireH = 6 + Math.floor(Math.sin(timeSec * 14) * 3);
    px(c, fx + 8, fy + 24 - fireH, 18, fireH, '#ea580c');
    px(c, fx + 12, fy + 24 - fireH + 2, 10, Math.max(2, fireH - 2), '#facc15');
    px(c, fx + 14, fy + 20, 6, 4, '#fef9c3');
    c.fillStyle = 'rgba(249, 115, 22, 0.16)';
    c.beginPath();
    c.arc(fx + 17, fy + 16, 28, 0, Math.PI * 2);
    c.fill();
    px(c, fx + 2, fy + 32, 14, 6, '#0f172a');
    px(c, fx + 6, fy + 30, 6, 4, '#334155');

    const ax = shop.doorX - 38;
    const ay = y + h + 6;
    px(c, ax - 2, ay + 12, 20, 6, 'rgba(0,0,0,0.38)');
    px(c, ax, ay + 4, 16, 12, '#6b4423');
    px(c, ax + 2, ay + 2, 12, 4, '#a16207');
    px(c, ax - 2, ay - 4, 20, 6, '#334155');
    px(c, ax + 2, ay - 6, 14, 4, '#64748b');
    px(c, ax + 4, ay - 6, 10, 2, '#cbd5e1');
    if (Math.sin(timeSec * 6.5) > 0.72) {
      px(c, ax + 6, ay - 10, 2, 2, '#fef08a');
      px(c, ax + 12, ay - 12, 2, 2, '#fb923c');
    }
    px(c, ax + 20, ay + 4, 10, 10, '#5c3a1a');
    px(c, ax + 22, ay + 4, 6, 4, '#38bdf8');

    const rx = x + w + 8;
    const ry = y + 36;
    px(c, rx, ry + 26, 36, 6, 'rgba(0,0,0,0.35)');
    px(c, rx + 2, ry, 4, 28, '#5c3a1a');
    px(c, rx + 30, ry, 4, 28, '#5c3a1a');
    px(c, rx, ry + 6, 36, 4, '#78350f');
    px(c, rx, ry + 18, 36, 4, '#78350f');
    px(c, rx + 8, ry + 2, 2, 18, '#d4a373');
    px(c, rx + 6, ry + 16, 6, 2, '#4a2e14');
    px(c, rx + 18, ry, 4, 20, '#cbd5e1');
    px(c, rx + 16, ry + 16, 8, 2, '#334155');
    px(c, rx + 28, ry + 4, 2, 14, '#86efac');
    px(c, rx + 26, ry + 6, 2, 10, '#e2e8f0');

    drawPixelShopkeeper(c, shop.doorX - 24, y + h - 4, 'smith', timeSec);
  } else {
    const sx = x - 44;
    const sy = y + 36;
    px(c, sx, sy + 28, 38, 6, 'rgba(0,0,0,0.36)');
    px(c, sx, sy + 2, 36, 28, '#4a2e14');
    px(c, sx + 2, sy + 6, 32, 8, '#1e293b');
    px(c, sx + 2, sy + 18, 32, 8, '#1e293b');
    px(c, sx + 6, sy + 8, 4, 6, '#ef4444');
    px(c, sx + 12, sy + 8, 4, 6, '#38bdf8');
    px(c, sx + 18, sy + 8, 4, 6, '#4ade80');
    px(c, sx + 24, sy + 8, 4, 6, '#facc15');
    px(c, sx + 8, sy + 20, 4, 6, '#f43f5e');
    px(c, sx + 16, sy + 20, 4, 6, '#a855f7');
    px(c, sx + 24, sy + 20, 4, 6, '#ef4444');
    for (let i = 0; i < 6; i += 1) {
      px(c, sx - 2 + i * 7, sy - 4, 7, 6, i % 2 === 0 ? '#be123c' : '#fef2f2');
    }

    const cx = x + w + 24;
    const cy = y + 54;
    px(c, cx - 14, cy + 8, 28, 6, 'rgba(0,0,0,0.38)');
    px(c, cx - 10, cy + 6, 20, 4, '#5c3a1a');
    px(c, cx - 6, cy + 2, 12, 6, Math.sin(timeSec * 12) > 0 ? '#f97316' : '#facc15');
    px(c, cx - 12, cy - 10, 24, 16, '#1e293b');
    px(c, cx - 10, cy - 8, 20, 12, '#334155');
    px(c, cx - 14, cy - 12, 28, 4, '#475569');
    px(c, cx - 10, cy - 12, 20, 4, '#f43f5e');
    px(c, cx - 6, cy - 12, 8, 2, '#fecdd3');
    for (let i = 0; i < 3; i += 1) {
      const prog = (timeSec * 0.7 + i * 0.33) % 1;
      px(c, cx - 6 + i * 6, cy - 14 - prog * 18, 4, 4, `rgba(253, 164, 175, ${1 - prog})`);
    }

    px(c, x + w + 8, y + 26, 28, 12, '#5c3a1a');
    px(c, x + w + 10, y + 28, 24, 6, '#3b2416');
    px(c, x + w + 12, y + 22, 4, 6, '#22c55e');
    px(c, x + w + 18, y + 20, 4, 8, '#a855f7');
    px(c, x + w + 24, y + 22, 4, 6, '#ef4444');

    px(c, shop.doorX - 30, y + h + 8, 14, 12, '#78350f');
    px(c, shop.doorX - 28, y + h + 10, 10, 8, '#a16207');
    px(c, shop.doorX - 26, y + h + 4, 4, 6, '#ef4444');

    drawPixelShopkeeper(c, shop.doorX + 20, y + h - 4, 'alchemist', timeSec);
  }
}

function drawRock(c, rock) {
  px(c, rock.x + 2, rock.y + rock.h - 4, rock.w, 6, 'rgba(0,0,0,0.34)');
  px(c, rock.x + 2, rock.y + 4, rock.w - 4, rock.h - 4, '#334155');
  px(c, rock.x + 4, rock.y + 2, rock.w - 8, rock.h - 6, '#64748b');
  px(c, rock.x + 6, rock.y + 2, rock.w - 14, 6, '#94a3b8');
  px(c, rock.x + 8, rock.y + 4, 6, 2, '#e2e8f0');
}

function drawTree(c, tree, timeSec, idx) {
  const sway = Math.round(Math.sin(timeSec * 1.4 + idx * 1.3) * 2);
  const cx = tree.x + tree.w / 2;

  px(c, cx - 22, tree.y + tree.h - 18, 46, 12, 'rgba(0,0,0,0.34)');
  px(c, cx - 10, tree.y + 48, 22, 38, '#3b2416');
  px(c, cx - 8, tree.y + 48, 12, 36, '#6b4423');
  px(c, cx - 4, tree.y + 62, 4, 10, '#4a2d18');
  px(c, cx - 12, tree.y + 80, 6, 6, '#4a2d18');
  px(c, cx + 8, tree.y + 80, 6, 6, '#3b2416');

  px(c, cx - 28 + sway, tree.y + 22, 56, 30, '#143828');
  px(c, cx - 24 + sway, tree.y + 10, 48, 36, '#1e523a');
  px(c, cx - 20 + sway, tree.y + 6, 38, 28, '#2d7a55');
  px(c, cx - 14 + sway, tree.y + 4, 24, 18, '#40916c');
  px(c, cx - 10 + sway, tree.y + 6, 12, 8, '#74c69d');
}

function drawDummy(c, d) {
  const shake = d.hurtTimer > 0 ? Math.round((Math.random() - 0.5) * 4) : 0;
  const x = d.x + shake;
  const y = d.y;
  px(c, x + 4, y + d.h - 8, 24, 6, 'rgba(0,0,0,0.36)');
  px(c, x + 12, y + 12, 8, 28, '#4a2e14');
  px(c, x + 14, y + 12, 4, 26, '#78350f');
  px(c, x + 4, y + 18, 24, 4, '#78350f');
  px(c, x + 8, y + 12, 16, 18, d.hurtTimer > 0 ? '#fca5a5' : '#ca9e67');
  px(c, x + 10, y + 14, 12, 14, d.hurtTimer > 0 ? '#fecaca' : '#e2c08d');
  px(c, x + 10, y + 2, 12, 12, d.hurtTimer > 0 ? '#fca5a5' : '#e2c08d');
  px(c, x + 14, y + 18, 4, 4, '#dc2626');
}

function drawCoin(c, coin, timeSec) {
  const bob = Math.round(Math.sin(timeSec * 4.2 + (coin.bobPhase || 0)) * 2);
  const frame = Math.floor((timeSec * 6 + (coin.bobPhase || 0)) % 4);
  const w = frame === 1 || frame === 3 ? 6 : frame === 2 ? 4 : 10;
  const x = Math.round(coin.x);
  const y = Math.round(coin.y - 6 + bob);

  px(c, x - 6, coin.y + 2, 12, 4, 'rgba(0,0,0,0.34)');
  px(c, x - w / 2 - 2, y - 6, w + 4, 12, '#92400e');
  px(c, x - w / 2, y - 4, w, 8, '#fbbf24');
  px(c, x - Math.max(2, w / 2 - 2), y - 2, Math.max(2, w - 4), 2, '#fef08a');
}

function drawDroppedItem(c, drop, timeSec) {
  const def = ITEM_DEFS[drop.itemId];
  if (!def) return;
  const bob = Math.round(Math.sin(timeSec * 3.5 + (drop.bobPhase || 0)) * 2);
  const x = Math.round(drop.x);
  const y = Math.round(drop.y - 6 + bob);

  px(c, x - 8, drop.y + 4, 16, 4, 'rgba(0,0,0,0.35)');
  px(c, x - 10, y - 10, 20, 20, def.color || '#38bdf8');
  px(c, x - 8, y - 8, 16, 16, '#0f172a');

  if (drop.itemId === 'health_potion') {
    px(c, x - 2, y - 6, 4, 2, '#cbd5e1');
    px(c, x - 4, y - 4, 8, 8, '#dc2626');
    px(c, x - 2, y - 2, 2, 2, '#fecaca');
  } else if (drop.itemId === 'wooden_sword' || drop.itemId === 'stone_sword') {
    px(c, x - 2, y - 6, 4, 10, drop.itemId === 'stone_sword' ? '#cbd5e1' : '#d4a373');
    px(c, x - 6, y + 2, 12, 2, '#5c3a1a');
    px(c, x - 2, y + 4, 4, 2, '#3b2416');
  } else if (drop.itemId === 'wooden_bow' || drop.itemId === 'reinforced_bow') {
    px(c, x - 4, y - 6, 4, 12, drop.itemId === 'reinforced_bow' ? '#86efac' : '#b45309');
    px(c, x + 2, y - 6, 2, 12, '#e2e8f0');
  } else if (drop.itemId === 'oak_staff') {
    px(c, x - 2, y - 2, 4, 8, '#713f12');
    px(c, x - 4, y - 6, 8, 6, '#c084fc');
    px(c, x - 2, y - 4, 2, 2, '#e0f2fe');
  } else {
    px(
      c,
      x - 6,
      y - 6,
      12,
      12,
      drop.itemId === 'apprentice_robe' ? '#7c3aed' : drop.itemId === 'archer_leather' ? '#16a34a' : '#b45309'
    );
  }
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

  if (cfg.kind === 'spider') {
    const step = m.alive && moving ? Math.floor(Math.sin(timeSec * 14) * 3) : 0;
    px(c, x - 16, y + 6, 32, 8, 'rgba(0,0,0,0.36)');

    const legCol = flash ? '#fca5a5' : '#0f172a';
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i += 1) {
        const yOff = -8 + i * 4;
        const w = (i % 2 === 0 ? 1 : -1) * step;
        px(c, x + side * 8, y + yOff, side * 6, 2, legCol);
        px(c, x + side * 14, y + yOff - 4 + w, side * 4, 6, legCol);
        px(c, x + side * 18, y + yOff + w, 2, 4, '#334155');
      }
    }

    px(c, x - 12, y - 12, 24, 16, flash ? '#fca5a5' : '#0f172a');
    px(c, x - 10, y - 10, 20, 12, flash ? '#fecaca' : cfg.bodyColor);
    px(c, x - 4, y - 8, 8, 2, '#ef4444');
    px(c, x - 2, y - 6, 4, 2, '#ef4444');
    px(c, x - 4, y - 4, 8, 2, '#ef4444');
    px(c, x - 6, y + 2, 12, 8, '#1e1b4b');
    px(c, x - 4, y + 10, 2, 4, '#e2e8f0');
    px(c, x + 2, y + 10, 2, 4, '#e2e8f0');
    if (m.alive) {
      px(c, x - 4, y + 4, 2, 2, m.aggro ? '#ff4444' : '#dc2626');
      px(c, x + 2, y + 4, 2, 2, m.aggro ? '#ff4444' : '#dc2626');
    }
  } else {
    const isD = cfg.tier === 'D';
    const hop = m.alive ? Math.round(Math.abs(Math.sin(m.hopPhase || 0)) * (moving ? 6 : 2)) : 0;
    const bodyW = isD ? 30 : 24;
    const bodyH = isD ? 22 : 18;
    const bx = x - bodyW / 2;
    const by = y + 8 - bodyH - hop;

    px(c, x - bodyW / 2, y + 6, bodyW, 8, 'rgba(0,0,0,0.34)');
    px(c, bx - 2, by + 2, bodyW + 4, bodyH - 2, flash ? '#fca5a5' : cfg.rimColor);
    px(c, bx, by, bodyW, bodyH, flash ? '#fecaca' : cfg.bodyColor);
    px(c, bx + 2, by + 2, bodyW - 4, bodyH - 4, flash ? '#ffffff' : cfg.bodyColor);
    if (isD && m.alive) {
      px(c, x - 6, by - 4, 4, 4, '#bae6fd');
      px(c, x - 2, by - 6, 4, 6, '#e0f2fe');
      px(c, x + 2, by - 4, 4, 4, '#bae6fd');
    }
    px(c, bx + 4, by + 4, 6, 4, cfg.glossColor);
    if (m.alive) {
      const lx = Math.max(-2, Math.min(2, Math.round((m.vx || 0) * 0.04)));
      px(c, x - 6 + lx, by + bodyH - 8, 4, 4, m.aggro ? '#991b1b' : '#0f172a');
      px(c, x + 2 + lx, by + bodyH - 8, 4, 4, m.aggro ? '#991b1b' : '#0f172a');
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
  px(c, x + 8, y + 30 + Math.round(stride * 0.5), 6, 8, '#3b2416');
  px(c, x + 18, y + 30 - Math.round(stride * 0.5), 6, 8, '#3b2416');

  if (cls.id === 'archer' && fall <= 0) {
    px(c, x + 2, y + 12, 6, 14, '#78350f');
    px(c, x + 2, y + 8, 2, 4, '#f8fafc');
    px(c, x + 6, y + 10, 2, 4, '#cbd5e1');
  }

  if (!armorId) {
    px(c, x + 6, y + 14, 20, 18, flash ? '#fda4af' : '#475569');
    px(c, x + 8, y + 16, 16, 12, flash ? '#fecaca' : '#64748b');
  } else if (armorId === 'apprentice_robe') {
    px(c, x + 6, y + 14, 20, 20, flash ? '#fda4af' : '#3b0764');
    px(c, x + 8, y + 16, 16, 16, flash ? '#fecaca' : '#581c87');
    px(c, x + 14, y + 14, 4, 20, '#facc15');
  } else {
    const outer = armorId === 'archer_leather' ? '#14532d' : '#5c3a1a';
    const inner = armorId === 'archer_leather' ? '#16a34a' : '#8b5a2b';
    px(c, x + 6, y + 14, 20, 18, flash ? '#fda4af' : outer);
    px(c, x + 8, y + 16, 16, 12, flash ? '#fecaca' : inner);
    px(c, x + 6, y + 26, 20, 4, '#3b2416');
    px(c, x + 14, y + 26, 4, 4, '#facc15');
  }

  px(c, x + 8, y + 2, 16, 14, flash ? '#fecaca' : '#f1c27d');
  px(c, x + 8, y + 12, 16, 2, '#d99b66');
  const blink = Math.sin(timeSec * 0.8 + x * 0.01) > 0.96;
  const eyeOff = p.facing === 'left' ? -2 : p.facing === 'right' ? 2 : 0;
  if (!blink && p.facing !== 'up') {
    px(c, x + 12 + eyeOff, y + 8, 2, 4, '#0f172a');
    px(c, x + 18 + eyeOff, y + 8, 2, 4, '#0f172a');
  }

  if (cls.id === 'wizard') {
    px(c, x + 4, y + 2, 24, 4, '#3b0764');
    px(c, x + 8, y - 6, 16, 8, '#4c1d95');
    px(c, x + 12, y - 12, 8, 6, '#581c87');
    px(c, x + 8, y, 16, 2, '#facc15');
  } else {
    px(c, x + 6, y, 20, 6, cls.id === 'archer' ? '#166534' : '#3b2416');
    px(c, x + 8, y - 2, 16, 4, cls.id === 'archer' ? '#15803d' : '#4a2d18');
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
    } else if (weaponId === 'wooden_sword' || weaponId === 'stone_sword') {
      const isStone = weaponId === 'stone_sword';
      const ba = getSwordsmanAngle(p);
      const sw = p.swingTimer || 0;
      if (sw > 0) {
        c.strokeStyle = isStone ? 'rgba(186, 230, 253, 0.8)' : 'rgba(254, 240, 138, 0.75)';
        c.lineWidth = 4;
        c.beginPath();
        c.arc(0, 0, isStone ? 30 : 27, ba - 0.85, ba + 0.85);
        c.stroke();
      }
      c.rotate(ba + (sw > 0 ? Math.sin((1 - sw / 0.2) * Math.PI) * 1.45 : 0) - 0.35);
      px(c, 8, -5, 4, 10, isStone ? '#334155' : '#4a2e14');
      px(c, 12, -2, isStone ? 20 : 18, 4, isStone ? '#94a3b8' : '#b8844c');
      px(c, 14, -2, isStone ? 16 : 14, 2, isStone ? '#e2e8f0' : '#f3d5a5');
    } else if (weaponId === 'wooden_bow' || weaponId === 'reinforced_bow') {
      const isReinf = weaponId === 'reinforced_bow';
      c.rotate(p.aimAngle || 0);
      px(c, 8, -12, 4, 24, isReinf ? '#475569' : '#92400e');
      if (isReinf) px(c, 10, -10, 2, 20, '#86efac');
      const pull = Math.round((Math.min(2.5, p.chargeSec || 0) / 2.5) * 6);
      c.strokeStyle = '#e2e8f0';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(10, -12);
      c.lineTo(10 - pull, 0);
      c.lineTo(10, 12);
      c.stroke();
      if ((p.chargeSec || 0) > 0) {
        px(c, 10 - pull, -2, 16, 4, isReinf ? '#cbd5e1' : '#b8844c');
        px(c, 26 - pull, -2, 4, 4, '#f8fafc');
      }
    } else if (weaponId === 'oak_staff') {
      c.rotate(p.aimAngle || 0);
      px(c, 4, -2, 20, 4, '#713f12');
      const rdy = (p.cooldownTimer || 0) <= 0;
      px(c, 22, -4, 8, 8, rdy ? '#c084fc' : '#475569');
      if (rdy) px(c, 24, -2, 4, 4, '#e0f2fe');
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

  // Archer line preview: Green -> Yellow (middle) -> Red (max charge)
  if (isBowWeapon(activeWeapon) && player.chargeSec > 0) {
    const maxC = activeWeapon.maxChargeSec || 2.5;
    const ratio = Math.min(1, player.chargeSec / maxC);
    const length = getBowRange(activeWeapon, player.chargeSec);

    let stroke = 'rgba(74, 222, 128, 0.85)';
    if (ratio >= 0.99) stroke = 'rgba(239, 68, 68, 0.92)';
    else if (ratio >= 0.42) stroke = 'rgba(250, 204, 21, 0.88)';

    for (let d = 14; d <= length; d += 12) {
      px(c, startX + Math.cos(shotAngle) * d - 2, startY + Math.sin(shotAngle) * d - 2, 4, 4, stroke);
    }
  } else if (touchMode && activeWeapon.id === 'oak_staff' && aimStickPulled && player.cooldownTimer <= 0 && !isSpawnProtected) {
    for (let d = 16; d <= activeWeapon.range; d += 14) {
      px(c, startX + Math.cos(shotAngle) * d - 2, startY + Math.sin(shotAngle) * d - 2, 4, 4, 'rgba(192, 132, 252, 0.8)');
    }
  }
}

function drawSpiderWebOverlay(c, cx, cy, webHp) {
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
  for (const r of [9, 16, 22]) {
    c.strokeRect(cx - r, cy - r, r * 2, r * 2);
  }
  c.restore();

  const barW = 46;
  const ratio = Math.max(0, Math.min(1, webHp / SPIDER_WEB_MAX_HP));
  c.fillStyle = 'rgba(15, 23, 42, 0.92)';
  c.fillRect(cx - barW / 2 - 1, cy + 24, barW + 2, 7);
  c.fillStyle = '#e2e8f0';
  c.fillRect(cx - barW / 2, cy + 25, barW * ratio, 5);
  c.font = 'bold 9.5px "Courier New", monospace';
  c.textAlign = 'center';
  c.fillStyle = '#fef08a';
  c.fillText(`WEB ${displayHp}/${SPIDER_WEB_MAX_HP}`, cx, cy + 42);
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
  const targetW = isCompact ? 620 : 1020;
  const targetH = isCompact ? 420 : 574;
  const screenScale = Math.max(0.65, Math.min(2.1, Math.min(canvas.width / targetW, canvas.height / targetH)));

  const pxBlock = canvas.width >= 1650 ? 3 : 2;
  const bufW = Math.max(200, Math.ceil(canvas.width / pxBlock));
  const bufH = Math.max(150, Math.ceil(canvas.height / pxBlock));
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

  // --- 1) Draw entire world onto low-res pixel buffer ---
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

  drawTileGround(pctx, minX, minY, maxX, maxY, state.inCombat, timeSec);

  if (state.isLoggedIn) {
    for (const c of state.droppedCoins.values()) {
      if (c.x >= minX && c.x <= maxX && c.y >= minY && c.y <= maxY) drawCoin(pctx, c, timeSec);
    }
    for (const d of state.droppedItems.values()) {
      if (d.x >= minX && d.x <= maxX && d.y >= minY && d.y <= maxY) drawDroppedItem(pctx, d, timeSec);
    }

    drawAimLine(pctx, state);

    const drawables = [];
    for (const shop of SHOPS) {
      drawables.push({ kind: 'shop', sortY: shop.y + shop.h, data: shop });
    }
    drawables.push({ kind: 'quest_master', sortY: QUEST_MASTER.y + QUEST_MASTER.h, data: QUEST_MASTER });

    for (let i = 0; i < TREES.length; i += 1) {
      const t = TREES[i];
      if (t.x + t.w >= minX && t.x <= maxX && t.y + t.h >= minY && t.y <= maxY) {
        drawables.push({ kind: 'tree', sortY: t.hit.oy + t.hit.h + t.y, data: t, idx: i });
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
      if (mx >= minX && mx <= maxX && my >= minY && my <= maxY) {
        drawables.push({ kind: 'mob', sortY: my + 12, data: m });
      }
    }
    for (const rp of state.remotePlayers.values()) {
      if (rp.dead && (rp.deathAnim ?? REMOTE_DEATH_ANIM_SEC) >= REMOTE_DEATH_ANIM_SEC) continue;
      drawables.push({ kind: 'remote', sortY: (rp.renderY ?? rp.y) + 37, data: rp });
    }
    drawables.push({ kind: 'player', sortY: state.player.hit.oy + state.player.hit.h + state.player.y, data: state.player });
    drawables.sort((a, b) => a.sortY - b.sortY);

    for (const item of drawables) {
      if (item.kind === 'shop') {
        draw25DShop(pctx, item.data, state.nearShop?.id === item.data.id, timeSec);
      } else if (item.kind === 'quest_master') {
        drawQuestMaster(pctx, item.data, state.nearQuestMaster, timeSec);
      } else if (item.kind === 'tree') {
        drawTree(pctx, item.data, timeSec, item.idx);
      } else if (item.kind === 'rock') {
        drawRock(pctx, item.data);
      } else if (item.kind === 'dummy') {
        drawDummy(pctx, item.data);
      } else if (item.kind === 'mob') {
        drawMobPixel(pctx, item.data, timeSec);
      } else if (item.kind === 'remote') {
        const rp = item.data;
        const cls = CLASSES[rp.classId] || CLASSES.basic_swordsman;
        drawPlayerPixel(
          pctx,
          {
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
          },
          {
            classObj: cls,
            weaponId: rp.weaponId !== undefined ? rp.weaponId : cls.starterWeapon,
            armorId: rp.armorId !== undefined ? rp.armorId : cls.starterArmor,
            blocking: Boolean(rp.block),
            shielded: Boolean(rp.spawnProtected),
            fallProgress: rp.dead ? Math.min(1, (rp.deathAnim || 0) / DEATH_ANIM_SEC) : 0,
          },
          timeSec
        );
      } else {
        drawPlayerPixel(
          pctx,
          { ...item.data, useAimAngle: state.touchMode && state.hasTouchAimed },
          {
            classObj: state.activeClass,
            weaponId: state.equippedWeaponId,
            armorId: state.equippedArmorId,
            blocking: state.isBlockingNow,
            shielded: !state.isDying && !state.isDead && state.isSpawnProtected,
            fallProgress: state.isDying ? Math.min(1, state.deathAnimElapsed / DEATH_ANIM_SEC) : state.isDead ? 1 : 0,
            hurtFlash: state.player.hurtFlashTimer > 0,
          },
          timeSec
        );
      }
    }

    for (const pr of state.projectiles) {
      pctx.save();
      pctx.translate(Math.round(pr.x), Math.round(pr.y));
      pctx.rotate(pr.angle);
      if (pr.kind === 'arrow') {
        px(pctx, -12, -2, 18, 4, '#b8844c');
        px(pctx, 6, -4, 6, 8, '#e2e8f0');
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
      if (state.attackBox) {
        pctx.strokeStyle = '#facc15';
        pctx.strokeRect(state.attackBox.x, state.attackBox.y, state.attackBox.w, state.attackBox.h);
      }
    }
  }

  pctx.restore();

  // --- 2) Blit pixel buffer cleanly onto display canvas with ZERO blur ---
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#070d16';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(pixelCanvas, 0, 0, bufW, bufH, 0, 0, bufW * pxBlock, bufH * pxBlock);

  // --- 3) Crisp readable text, shop/quest signs, HP bars, webs & damage popups ---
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

    // Shop floating sign labels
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

    // Quest Master floating label + bobbing ! / ? marker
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

    // Dropped item & coin tags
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

    // Mob HP bars & labels
    for (const m of state.mobs.values()) {
      if (!m.alive) continue;
      const mx = m.renderX ?? m.x;
      const my = m.renderY ?? m.y;
      if (mx < minX || mx > maxX || my < minY || my > maxY) continue;
      const cfg = MOB_VISUALS[m.typeKey] || MOB_VISUALS.slime_E;
      const lColor = cfg.kind === 'spider' ? '#fda4af' : cfg.tier === 'D' ? '#7dd3fc' : '#e2e8f0';
      drawEntityOverlayUI(
        ctx,
        toScreenX(mx),
        toScreenY(my - cfg.radius - 16),
        m.hp ?? cfg.maxHp,
        m.maxHp || cfg.maxHp,
        cfg.label,
        lColor,
        m.aggro ? '!' : ''
      );
    }

    // Remote player HP bars, names & webs
    for (const rp of state.remotePlayers.values()) {
      if (rp.dead) continue;
      const rx = (rp.renderX ?? rp.x) + state.player.w / 2;
      const ry = rp.renderY ?? rp.y;
      const name = rp.spawnProtected ? `${rp.username || 'Player'} [SHIELD]` : rp.username || 'Player';
      drawEntityOverlayUI(ctx, toScreenX(rx), toScreenY(ry - 24), rp.hp ?? rp.maxHp ?? 100, rp.maxHp ?? 100, name, '#f8fafc');
      if ((rp.webHp || 0) > 0) drawSpiderWebOverlay(ctx, toScreenX(rx), toScreenY(ry + 20), rp.webHp);
    }

    // Local player HP bar, name & web
    if (!state.isDying && !state.isDead) {
      const pxMid = state.player.x + state.player.w / 2;
      const pyTop = state.player.y;
      const name = state.isSpawnProtected ? `${state.username} [SHIELD]` : state.username;
      drawEntityOverlayUI(ctx, toScreenX(pxMid), toScreenY(pyTop - 24), state.player.hp, state.player.maxHp, name, '#ffffff');
      if ((state.player.webHp || 0) > 0) {
        drawSpiderWebOverlay(ctx, toScreenX(pxMid), toScreenY(pyTop + 20), state.player.webHp);
      }
    }

    // Floating damage, XP, coin & heal popups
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

    // Desktop reticle for ranged weapons
    if (!state.touchMode && !state.anyMenuOpen && !isMeleeWeapon(state.activeWeapon)) {
      const mx = Math.round(state.mouseWorldX * screenScale + offsetX);
      const my = Math.round(state.mouseWorldY * screenScale + offsetY);
      ctx.strokeStyle = state.activeWeapon.id === 'oak_staff' ? '#c084fc' : '#f8fafc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mx, my, 6, 0, Math.PI * 2);
      ctx.moveTo(mx - 11, my);
      ctx.lineTo(mx - 4, my);
      ctx.moveTo(mx + 4, my);
      ctx.lineTo(mx + 11, my);
      ctx.moveTo(mx, my - 11);
      ctx.lineTo(mx, my - 4);
      ctx.moveTo(mx, my + 4);
      ctx.lineTo(mx, my + 11);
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

  // Mid-wilds (D Slime) & Deep-wilds (Spider) subtle zone guide bands
  mctx.strokeStyle = 'rgba(244, 63, 94, 0.25)';
  mctx.lineWidth = 8;
  mctx.strokeRect(4, 4, mw - 8, mh - 8);

  mctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
  mctx.lineWidth = 1;
  mctx.strokeRect(
    Math.round((SAFE_ZONE.x - 180) * sx),
    Math.round((SAFE_ZONE.y - 180) * sy),
    Math.round((SAFE_ZONE.w + 360) * sx),
    Math.round((SAFE_ZONE.h + 360) * sy)
  );

  // Roads
  mctx.fillStyle = 'rgba(139, 107, 74, 0.55)';
  mctx.fillRect(0, Math.round(TOWN_CENTER.y * sy) - 1, mw, 3);
  mctx.fillRect(Math.round(TOWN_CENTER.x * sx) - 1, 0, 3, mh);

  // Safe Zone box
  mctx.fillStyle = 'rgba(74, 222, 128, 0.25)';
  mctx.fillRect(
    Math.round(SAFE_ZONE.x * sx),
    Math.round(SAFE_ZONE.y * sy),
    Math.round(SAFE_ZONE.w * sx),
    Math.round(SAFE_ZONE.h * sy)
  );
  mctx.strokeStyle = state.inCombat ? '#f87171' : '#4ade80';
  mctx.lineWidth = 1;
  mctx.strokeRect(
    Math.round(SAFE_ZONE.x * sx),
    Math.round(SAFE_ZONE.y * sy),
    Math.round(SAFE_ZONE.w * sx),
    Math.round(SAFE_ZONE.h * sy)
  );

  // Shop roofs inside town
  for (const shop of SHOPS) {
    mctx.fillStyle = shop.id === 'weapon_shop' ? '#60a5fa' : '#fb7185';
    mctx.fillRect(Math.round(shop.x * sx), Math.round(shop.y * sy), 4, 3);
  }

  // Quest Master dot (gold = quests / green = ready to turn in)
  mctx.fillStyle = state.questReady ? '#4ade80' : '#facc15';
  mctx.fillRect(Math.round((QUEST_MASTER.x + 42) * sx) - 2, Math.round((QUEST_MASTER.y + 21) * sy) - 2, 4, 4);

  // Dropped coins
  mctx.fillStyle = '#fbbf24';
  for (const c of state.droppedCoins.values()) {
    mctx.fillRect(Math.round(c.x * sx), Math.round(c.y * sy), 2, 2);
  }

  // Living mobs (green = E slime, cyan = D slime, rose = E spider)
  for (const m of state.mobs.values()) {
    if (!m.alive) continue;
    const cfg = MOB_VISUALS[m.typeKey] || MOB_VISUALS.slime_E;
    mctx.fillStyle = cfg.minimapColor;
    mctx.fillRect(Math.round((m.renderX ?? m.x) * sx) - 1, Math.round((m.renderY ?? m.y) * sy) - 1, 3, 3);
  }

  // Remote players
  mctx.fillStyle = '#f97316';
  for (const rp of state.remotePlayers.values()) {
    if (rp.dead) continue;
    mctx.fillRect(
      Math.round(((rp.renderX ?? rp.x) + 16) * sx) - 2,
      Math.round(((rp.renderY ?? rp.y) + 20) * sy) - 2,
      4,
      4
    );
  }

  // Local player marker
  if (state.isLoggedIn && !state.isDead) {
    const pxPos = Math.round((state.player.x + state.player.w / 2) * sx);
    const pyPos = Math.round((state.player.y + state.player.h / 2) * sy);
    mctx.fillStyle = '#0f172a';
    mctx.fillRect(pxPos - 3, pyPos - 3, 6, 6);
    mctx.fillStyle = '#ffffff';
    mctx.fillRect(pxPos - 2, pyPos - 2, 4, 4);
  }
}
