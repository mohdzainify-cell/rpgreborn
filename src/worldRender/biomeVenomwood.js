import { REGIONS } from '../gameData.js';
import { hash2D, px } from '../renderWorldObjects.js';
import { drawCliffPlateauEdges } from './wilderness.js';

function drawForestTrailSegment(c, x1, y1, x2, y2, width, minX, minY, maxX, maxY) {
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
    px(c, rx - half - 4, ry - half - 4, width + 8, width + 8, '#0b1c12');
    px(c, rx - half, ry - half, width, width, '#293822');
    px(c, rx - half + 7, ry - half + 7, width - 14, width - 14, '#364a2b');
    if (i % 3 === 0) {
      // Exposed mossy tree root crossing the trail
      px(c, rx - 14, ry - 2, 28, 4, '#3b2416');
      px(c, rx - 10, ry - 2, 14, 2, '#15803d');
    }
  }
}

function drawVenomwoodScenery(c, wx, wy, s1, s2, timeSec) {
  if (s1 > 0.76) {
    // Colossal Gnarled Venomwood Canopy Tree with Hanging Spider Silk & Glowing Spores
    px(c, wx - 28, wy + 12, 56, 16, 'rgba(0, 0, 0, 0.42)');
    // Flared mossy root buttresses
    px(c, wx - 16, wy + 6, 32, 10, '#231912');
    px(c, wx - 12, wy + 2, 24, 12, '#36261b');
    px(c, wx - 8, wy - 20, 16, 30, '#2b1e15');
    px(c, wx - 5, wy - 18, 6, 26, '#473324');
    px(c, wx - 11, wy + 4, 8, 5, '#15803d'); // moss on roots

    // Multi-tier lush dark-emerald canopy
    const sway = Math.round(Math.sin(timeSec * 1.8 + wx * 0.03) * 1.4);
    px(c, wx - 32 + sway, wy - 42, 64, 30, '#042412');
    px(c, wx - 28 + sway, wy - 48, 56, 28, '#0f3d21');
    px(c, wx - 22 + sway, wy - 52, 44, 24, '#14532d');
    px(c, wx - 16 + sway, wy - 48, 28, 14, '#166534');
    px(c, wx - 10 + sway, wy - 46, 16, 6, '#22c55e');

    // Dangling spider silk threads & tiny glowing toxic berry
    px(c, wx - 20 + sway, wy - 16, 1, 22, 'rgba(226, 232, 240, 0.55)');
    px(c, wx + 18 + sway, wy - 18, 1, 26, 'rgba(226, 232, 240, 0.65)');
    px(c, wx + 17 + sway, wy + 7, 3, 4, '#cbd5e1');
  } else if (s1 > 0.56) {
    // Bubbling Neon-Green Venom Pool with Rising Acid Bubbles & Mist
    px(c, wx - 30, wy - 15, 60, 30, '#051f10');
    px(c, wx - 25, wy - 12, 50, 24, '#14532d');
    px(c, wx - 19, wy - 9, 38, 18, '#16a34a');
    px(c, wx - 13, wy - 6, 26, 12, '#22c55e');

    const b1 = Math.sin(timeSec * 4.5 + wx * 0.1);
    const b2 = Math.cos(timeSec * 3.8 + wy * 0.1);
    px(c, wx - 9, wy - 3 + (b1 > 0 ? -2 : 0), 6, 6, '#84cc16');
    px(c, wx - 8, wy - 2 + (b1 > 0 ? -2 : 0), 3, 3, '#ecfccb');
    px(c, wx + 7, wy + 2 + (b2 > 0 ? -2 : 0), 5, 5, '#a3e635');
    px(c, wx + 8, wy + 3 + (b2 > 0 ? -2 : 0), 2, 2, '#ffffff');
  } else if (s1 > 0.36) {
    // Stretched Ground Web Patch + Bioluminescent Toxic Shroom Cluster + Egg Sac
    c.save();
    c.strokeStyle = 'rgba(226, 232, 240, 0.44)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(wx - 24, wy - 14); c.lineTo(wx + 24, wy + 14);
    c.moveTo(wx + 24, wy - 14); c.lineTo(wx - 24, wy + 14);
    c.moveTo(wx, wy - 18); c.lineTo(wx, wy + 18);
    c.stroke();
    c.beginPath(); c.ellipse(wx, wy, 12, 8, 0, 0, Math.PI * 2); c.stroke();
    c.restore();

    // Glowing toxic mushrooms
    px(c, wx - 14, wy + 2, 4, 8, '#cbd5e1');
    px(c, wx - 18, wy - 4, 12, 6, '#65a30d');
    px(c, wx - 15, wy - 3, 3, 2, '#d9f99d');
    px(c, wx - 10, wy - 2, 2, 2, '#ecfccb');
    // Pulsing spider egg sac
    if (s2 > 0.45) {
      const throb = Math.sin(timeSec * 3.5 + wx) > 0 ? 1 : 0;
      px(c, wx + 8, wy - 6, 10 + throb, 12, '#94a3b8');
      px(c, wx + 10, wy - 4, 6 + throb, 8, '#f1f5f9');
      px(c, wx + 11, wy - 2, 3, 3, '#a855f7');
    }
  } else if (s1 > 0.18) {
    // Broad Jungle Ferns & Glowing Dewdrops
    px(c, wx - 12, wy, 10, 4, '#14532d');
    px(c, wx - 9, wy - 4, 10, 4, '#15803d');
    px(c, wx + 2, wy - 2, 10, 4, '#166534');
    px(c, wx - 3, wy - 7, 6, 4, '#22c55e');
  } else {
    // Drifting green toxic spore
    const sy = wy - Math.round((timeSec * 12 + wx) % 16);
    px(c, wx, sy, 2, 2, '#bef264');
  }
}

function drawWebNestObjective(c, obj, completed, timeSec) {
  const x = Math.round(obj.x);
  const y = Math.round(obj.y);
  const glowCol = completed ? '#4ade80' : '#a855f7';

  // Radial giant web anchor cables on the forest floor
  c.save();
  c.strokeStyle = completed ? 'rgba(74, 222, 128, 0.45)' : 'rgba(226, 232, 240, 0.58)';
  c.lineWidth = 2;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(a) * 58, y + Math.sin(a) * 44);
    c.stroke();
  }
  c.strokeStyle = 'rgba(226, 232, 240, 0.38)';
  c.beginPath(); c.ellipse(x, y, 42, 30, 0, 0, Math.PI * 2); c.stroke();
  c.restore();

  // Giant Woven Silk Brood Cocoon Mound
  c.fillStyle = `${glowCol}2a`;
  c.beginPath(); c.arc(x, y - 6, 42, 0, Math.PI * 2); c.fill();
  px(c, x - 26, y - 22, 52, 40, '#1e293b');
  px(c, x - 22, y - 26, 44, 42, '#cbd5e1');
  px(c, x - 18, y - 24, 36, 36, '#f1f5f9');
  // Chitinous ribs wrapping the nest
  px(c, x - 24, y - 12, 48, 4, '#3b0764');
  px(c, x - 20, y + 2, 40, 4, '#3b0764');
  px(c, x - 4, y - 28, 8, 44, '#4c1d95');

  // Pulsing Core Heart
  const pulse = Math.sin(timeSec * 5 + x) > 0;
  px(c, x - 9, y - 14, 18, 18, '#052e16');
  px(c, x - 6, y - 11, 12, 12, completed ? '#4ade80' : '#22c55e');
  px(c, x - 3, y - 8, 6, 6, pulse ? '#fef08a' : '#bef264');
}

export function drawVenomwoodBiome(c, minX, minY, maxX, maxY, state, timeSec) {
  const reg = REGIONS.venomwood;
  const b = reg.bounds[0];
  if (b.x + b.w < minX - 80 || b.x > maxX + 80 || b.y + b.h < minY - 80 || b.y > maxY + 80) return;

  const vx0 = Math.max(b.x, Math.floor(minX));
  const vy0 = Math.max(b.y, Math.floor(minY));
  const vx1 = Math.min(b.x + b.w, Math.ceil(maxX));
  const vy1 = Math.min(b.y + b.h, Math.ceil(maxY));

  // Rich deep-forest moss floor
  px(c, vx0, vy0, vx1 - vx0, vy1 - vy0, reg.groundBase);

  // Layer 1: Forest Canopy Shadows, Terrain Patches & Detailed Props
  const cell = 92;
  const cx0 = Math.max(Math.floor(b.x / cell), Math.floor(vx0 / cell) - 1);
  const cy0 = Math.max(Math.floor(b.y / cell), Math.floor(vy0 / cell) - 1);
  const cx1 = Math.min(Math.floor((b.x + b.w) / cell), Math.ceil(vx1 / cell) + 1);
  const cy1 = Math.min(Math.floor((b.y + b.h) / cell), Math.ceil(vy1 / cell) + 1);
  const ar = reg.arena;

  for (let cy = cy0; cy <= cy1; cy += 1) {
    for (let cx = cx0; cx <= cx1; cx += 1) {
      const s1 = hash2D(cx * 4.1, cy * 5.7);
      const s2 = hash2D(cx * 7.3 + 3, cy * 2.1 + 11);
      const wx = cx * cell + 18 + Math.floor(hash2D(cx + 11, cy) * 56);
      const wy = cy * cell + 18 + Math.floor(hash2D(cx, cy + 7) * 56);
      if (wx < b.x + 28 || wx > b.x + b.w - 28 || wy < b.y + 28 || wy > b.y + b.h - 28) continue;

      const col = reg.groundPal[Math.floor(s1 * reg.groundPal.length) % reg.groundPal.length];
      px(c, wx - 36, wy - 24, 72, 48, col);
      px(c, wx - 24, wy - 30, 48, 60, col);

      if (wx >= ar.x - 16 && wx <= ar.x + ar.w + 16 && wy >= ar.y - 16 && wy <= ar.y + ar.h + 16) continue;
      drawVenomwoodScenery(c, wx, wy, s1, s2, timeSec);
    }
  }

  // Layer 2: Winding Root-Lined Trails connecting Vine Bridge -> 3 Web Nests -> Venomfang Gate
  drawForestTrailSegment(c, 8900, 2220, 8300, 1120, 56, minX, minY, maxX, maxY);
  drawForestTrailSegment(c, 8300, 1120, 10050, 780, 52, minX, minY, maxX, maxY);
  drawForestTrailSegment(c, 10050, 780, 11650, 1360, 52, minX, minY, maxX, maxY);
  drawForestTrailSegment(c, 11650, 1360, 12460, 1200, 58, minX, minY, maxX, maxY);

  // Layer 3: Venomfang Spider Web-Cathedral Arena
  if (ar.x + ar.w >= minX - 40 && ar.x <= maxX + 40 && ar.y + ar.h >= minY - 40 && ar.y <= maxY + 40) {
    px(c, ar.x - 8, ar.y - 8, ar.w + 16, ar.h + 16, '#051f10');
    px(c, ar.x, ar.y, ar.w, ar.h, '#0d2217');

    // Colossal Arena Floor Spiderweb Spanning the Entire Pit
    c.save();
    c.strokeStyle = 'rgba(226, 232, 240, 0.28)';
    c.lineWidth = 2;
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      c.beginPath();
      c.moveTo(ar.spawnX, ar.spawnY);
      c.lineTo(ar.spawnX + Math.cos(a) * 560, ar.spawnY + Math.sin(a) * 560);
      c.stroke();
    }
    for (const rad of [110, 220, 340, 460]) {
      c.strokeStyle = rad === 220 ? 'rgba(74, 222, 128, 0.35)' : 'rgba(226, 232, 240, 0.22)';
      c.beginPath();
      c.arc(ar.spawnX, ar.spawnY, rad, 0, Math.PI * 2);
      c.stroke();
    }
    // 6 Toxic Venom Cauldrons around the outer arena rim
    for (let k = 0; k < 6; k += 1) {
      const a = (k / 6) * Math.PI * 2;
      const vx = ar.spawnX + Math.cos(a) * 430;
      const vy = ar.spawnY + Math.sin(a) * 430;
      px(c, vx - 24, vy - 16, 48, 32, '#052e16');
      px(c, vx - 18, vy - 11, 36, 22, '#22c55e');
      px(c, vx - 6, vy - 4, 8, 6, Math.sin(timeSec * 4 + k) > 0 ? '#bef264' : '#84cc16');
    }
    c.restore();
  }

  // Layer 4: 3 Web Nest Objectives & Locked Silk-Thorn Gate
  const rState = state.worldBosses?.regions?.venomwood;
  const objs = rState?.objectives || reg.objectives;
  for (const obj of objs) {
    if (obj.x >= minX - 90 && obj.x <= maxX + 90 && obj.y >= minY - 90 && obj.y <= maxY + 90) {
      drawWebNestObjective(c, obj, Boolean(obj.completed), timeSec);
    }
  }

  const g = reg.gate;
  if (!rState?.gateOpen && g.x + g.w >= minX - 30 && g.x <= maxX + 30 && g.y + g.h >= minY - 30 && g.y <= maxY + 30) {
    const pulse = 0.72 + Math.sin(timeSec * 5.5) * 0.2;
    c.save();
    c.globalAlpha = pulse;
    px(c, g.x, g.y, g.w, g.h, '#052e16');
    px(c, g.x + 5, g.y, g.w - 10, g.h, '#22c55e');
    // Criss-crossing silk web bars across the locked gate
    for (let gy = g.y + 10; gy < g.y + g.h - 10; gy += 28) {
      px(c, g.x + 2, gy, g.w - 4, 4, '#e2e8f0');
      px(c, g.x + 8, gy + 12, g.w - 16, 3, '#a855f7');
    }
    c.restore();
  }

  // Layer 5: Moss-Draped Jungle Cliff Walls dropping into the Chasm
  drawCliffPlateauEdges(
    c,
    b,
    minX,
    minY,
    maxX,
    maxY,
    {
      lipLight: '#22c55e',
      lipMid: '#14532d',
      rimHighlight: '#4ade80',
      rockTop: '#2d4a3a',
      rockMid: '#1e3328',
      rockDark: '#14241c',
      rockDeep: '#0a140f',
      crackCol: '#040a07',
      vineCol: '#16a34a',
    },
    timeSec
  );
}
