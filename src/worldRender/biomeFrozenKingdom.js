import { REGIONS } from '../gameData.js';
import { hash2D, px } from '../renderWorldObjects.js';
import { drawCliffPlateauEdges } from './wilderness.js';

function drawRoyalIceHighway(c, x1, y1, x2, y2, width, minX, minY, maxX, maxY) {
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

    px(c, rx - half - 5, ry - half - 5, width + 10, width + 10, '#1e3a52');
    px(c, rx - half, ry - half, width, width, '#476d8a');
    px(c, rx - half + 6, ry - half + 6, width - 12, width - 12, '#6c98b8');
    if (i % 2 === 0) {
      px(c, rx - 14, ry - 9, 12, 9, '#93c5fd');
      px(c, rx - 13, ry - 9, 10, 2, '#e0f2fe');
      px(c, rx + 3, ry + 1, 12, 8, '#7dd3fc');
    }
  }
}

function drawFrozenKingdomScenery(c, wx, wy, s1, s2, timeSec) {
  if (s1 > 0.78) {
    // Tall Snow-Laden Evergreen Pine with Frosted Boughs
    px(c, wx - 18, wy + 12, 36, 12, 'rgba(12, 30, 50, 0.36)');
    px(c, wx - 5, wy + 2, 10, 16, '#3b2416');
    px(c, wx - 3, wy + 2, 4, 14, '#5c3a1a');
    // 4 tiered conifer layers
    px(c, wx - 24, wy - 6, 48, 14, '#082f49');
    px(c, wx - 20, wy - 18, 40, 14, '#0c4a6e');
    px(c, wx - 15, wy - 30, 30, 14, '#0369a1');
    px(c, wx - 9, wy - 40, 18, 12, '#0284c7');
    // Thick white snow caps draping each bough
    px(c, wx - 22, wy - 7, 44, 5, '#bae6fd');
    px(c, wx - 20, wy - 7, 36, 2, '#f0f9ff');
    px(c, wx - 18, wy - 19, 36, 5, '#e0f2fe');
    px(c, wx - 13, wy - 31, 26, 4, '#f0f9ff');
    px(c, wx - 7, wy - 40, 14, 4, '#ffffff');
  } else if (s1 > 0.56) {
    // Mirror-Like Frozen Ice Lake Sheet with Deep Fracture Lines & Frost Glint
    px(c, wx - 34, wy - 16, 68, 32, '#0c4a6e');
    px(c, wx - 30, wy - 13, 60, 26, '#0284c7');
    px(c, wx - 24, wy - 10, 48, 20, '#38bdf8');
    px(c, wx - 18, wy - 7, 36, 14, '#7dd3fc');
    // Diagonal specular ice reflection stripes
    px(c, wx - 20, wy - 6, 18, 3, '#e0f2fe');
    px(c, wx - 14, wy - 3, 12, 2, '#ffffff');
    px(c, wx + 4, wy + 2, 16, 2, '#e0f2fe');
    // Dark fracture line beneath clear ice
    px(c, wx - 6, wy - 5, 2, 10, '#0369a1');
    px(c, wx - 4, wy, 10, 2, '#0369a1');
  } else if (s1 > 0.36) {
    // Ruined Snow-Capped Royal Castle Battlement & Frozen Knight Statue Fragment
    px(c, wx - 22, wy + 6, 44, 8, 'rgba(12, 30, 50, 0.35)');
    px(c, wx - 20, wy - 16, 40, 24, '#1e293b');
    px(c, wx - 18, wy - 14, 36, 20, '#475569');
    px(c, wx - 18, wy - 14, 16, 20, '#64748b');
    // Crenellations capped in snow
    px(c, wx - 20, wy - 20, 12, 6, '#94a3b8');
    px(c, wx + 8, wy - 20, 12, 6, '#94a3b8');
    px(c, wx - 20, wy - 21, 12, 3, '#f0f9ff');
    px(c, wx + 8, wy - 21, 12, 3, '#f0f9ff');
    // Hanging icicles along the broken parapet
    px(c, wx - 6, wy - 12, 2, 7, '#bae6fd');
    px(c, wx + 2, wy - 12, 2, 9, '#e0f2fe');
  } else if (s1 > 0.18) {
    // Sculpted Glacial Crystal Spire
    px(c, wx - 8, wy - 18, 16, 22, '#0369a1');
    px(c, wx - 6, wy - 20, 12, 22, '#38bdf8');
    px(c, wx - 3, wy - 18, 5, 14, '#bae6fd');
    px(c, wx - 2, wy - 16, 2, 6, '#ffffff');
  } else {
    // Wind-blown snowdrift & drifting snowflake
    const drift = Math.round(Math.sin(timeSec * 3.2 + wy * 0.05) * 6);
    px(c, wx - 10, wy + 4, 18, 5, '#bae6fd');
    px(c, wx - 8, wy + 4, 14, 2, '#f0f9ff');
    px(c, wx + drift, wy - 8, 3, 3, '#ffffff');
  }
}

function drawFrozenGateMonument(c, obj, completed, timeSec, b) {
  const x = Math.round(obj.x);
  const y = Math.round(obj.y);
  const col = completed ? '#4ade80' : '#38bdf8';

  // For Gate 1 & Gate 2, draw the full North-South Glacial Citadel Wall that shatters once completed!
  if ((obj.id === 'fk_gate_1' || obj.id === 'fk_gate_2') && !completed) {
    const wallX = x - 24;
    px(c, wallX, b.y + 18, 22, b.h - 36, '#0c4a6e');
    px(c, wallX + 3, b.y + 18, 16, b.h - 36, '#38bdf8');
    px(c, wallX + 7, b.y + 18, 6, b.h - 36, '#e0f2fe');
    for (let wy = b.y + 40; wy < b.y + b.h - 40; wy += 64) {
      px(c, wallX - 4, wy, 30, 14, '#334155');
      px(c, wallX - 2, wy + 2, 26, 6, '#bae6fd');
    }
  }

  // Twin Ice Fortress Gate Towers flanking the road
  c.fillStyle = `${col}26`;
  c.beginPath(); c.arc(x, y, 56, 0, Math.PI * 2); c.fill();

  for (const dy of [-52, 20]) {
    px(c, x - 22, y + dy, 44, 34, '#0f172a');
    px(c, x - 19, y + dy + 3, 38, 28, '#475569');
    px(c, x - 19, y + dy + 3, 38, 5, '#e0f2fe');
    px(c, x - 7, y + dy + 11, 14, 12, col);
    px(c, x - 3, y + dy + 14, 6, 6, '#ffffff');
  }

  // Center Runic Seal Emblem
  const pulse = Math.sin(timeSec * 4.5 + x) > 0;
  px(c, x - 10, y - 10, 20, 20, '#0f172a');
  px(c, x - 8, y - 8, 16, 16, col);
  px(c, x - 4, y - 4, 8, 8, pulse ? '#ffffff' : '#bae6fd');
}

export function drawFrozenKingdomBiome(c, minX, minY, maxX, maxY, state, timeSec) {
  const reg = REGIONS.frozen_kingdom;
  const b = reg.bounds[0];
  if (b.x + b.w < minX - 80 || b.x > maxX + 80 || b.y + b.h < minY - 80 || b.y > maxY + 80) return;

  const vx0 = Math.max(b.x, Math.floor(minX));
  const vy0 = Math.max(b.y, Math.floor(minY));
  const vx1 = Math.min(b.x + b.w, Math.ceil(maxX));
  const vy1 = Math.min(b.y + b.h, Math.ceil(maxY));

  // Crisp glacial snowfield floor
  px(c, vx0, vy0, vx1 - vx0, vy1 - vy0, reg.groundBase);

  // Layer 1: Snowdrifts, Ice Sheets, Evergreen Pines & Castle Ruins
  const cell = 94;
  const cx0 = Math.max(Math.floor(b.x / cell), Math.floor(vx0 / cell) - 1);
  const cy0 = Math.max(Math.floor(b.y / cell), Math.floor(vy0 / cell) - 1);
  const cx1 = Math.min(Math.floor((b.x + b.w) / cell), Math.ceil(vx1 / cell) + 1);
  const cy1 = Math.min(Math.floor((b.y + b.h) / cell), Math.ceil(vy1 / cell) + 1);
  const ar = reg.arena;

  for (let cy = cy0; cy <= cy1; cy += 1) {
    for (let cx = cx0; cx <= cx1; cx += 1) {
      const s1 = hash2D(cx * 3.3, cy * 5.9);
      const s2 = hash2D(cx * 7.1 + 3, cy * 2.7 + 9);
      const wx = cx * cell + 18 + Math.floor(hash2D(cx + 9, cy) * 56);
      const wy = cy * cell + 18 + Math.floor(hash2D(cx, cy + 11) * 56);
      if (wx < b.x + 28 || wx > b.x + b.w - 28 || wy < b.y + 28 || wy > b.y + b.h - 28) continue;

      const col = reg.groundPal[Math.floor(s1 * reg.groundPal.length) % reg.groundPal.length];
      px(c, wx - 36, wy - 24, 72, 48, col);
      px(c, wx - 24, wy - 30, 48, 60, col);

      if (wx >= ar.x - 16 && wx <= ar.x + ar.w + 16 && wy >= ar.y - 16 && wy <= ar.y + ar.h + 16) continue;
      if (Math.abs(wy - 1180) < 62 && wx >= 1560 && wx <= 5600) continue; // keep Royal Ice Highway clear
      drawFrozenKingdomScenery(c, wx, wy, s1, s2, timeSec);
    }
  }

  // Layer 2: Royal Ice Highway running from Glacial Bridge -> 3 Sequential Citadel Gates -> Throne Room
  drawRoyalIceHighway(c, 5120, 2240, 5400, 1180, 62, minX, minY, maxX, maxY);
  drawRoyalIceHighway(c, 5400, 1180, 1580, 1180, 68, minX, minY, maxX, maxY);

  // Layer 3: Forgotten Knight's Frozen Grand Cathedral Arena
  if (ar.x + ar.w >= minX - 40 && ar.x <= maxX + 40 && ar.y + ar.h >= minY - 40 && ar.y <= maxY + 40) {
    px(c, ar.x - 8, ar.y - 8, ar.w + 16, ar.h + 16, '#082f49');
    px(c, ar.x, ar.y, ar.w, ar.h, '#16354d');

    // Polished Frost-Marble Checkerboard Hall Floor
    for (let ay = ar.y + 20; ay < ar.y + ar.h - 24; ay += 48) {
      for (let ax = ar.x + 20; ax < ar.x + ar.w - 24; ax += 48) {
        const alt = ((Math.floor(ax / 48) + Math.floor(ay / 48)) % 2) === 0;
        px(c, ax, ay, 46, 46, alt ? '#1e4b6b' : '#265c82');
        px(c, ax, ay, 46, 2, 'rgba(224, 242, 254, 0.22)');
      }
    }

    // Royal Blue Carpet Runner leading to the Forgotten Knight's Dais
    px(c, ar.spawnX - 240, ar.spawnY - 44, 840, 88, '#1e3a8a');
    px(c, ar.spawnX - 240, ar.spawnY - 38, 840, 6, '#facc15');
    px(c, ar.spawnX - 240, ar.spawnY + 32, 840, 6, '#facc15');

    // Giant Snowflake Crest at Center of Arena
    c.save();
    c.strokeStyle = '#bae6fd';
    c.lineWidth = 3.5;
    c.beginPath(); c.arc(ar.spawnX, ar.spawnY, 165, 0, Math.PI * 2); c.stroke();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      c.beginPath();
      c.moveTo(ar.spawnX, ar.spawnY);
      c.lineTo(ar.spawnX + Math.cos(a) * 165, ar.spawnY + Math.sin(a) * 165);
      c.stroke();
    }
    c.restore();
  }

  // Layer 4: 3 Sequential Frozen Citadel Gates & Final Boss Chamber Barrier
  const rState = state.worldBosses?.regions?.frozen_kingdom;
  const objs = rState?.objectives || reg.objectives;
  for (const obj of objs) {
    if (obj.x >= minX - 110 && obj.x <= maxX + 110) {
      drawFrozenGateMonument(c, obj, Boolean(obj.completed), timeSec, b);
    }
  }

  const g = reg.gate;
  if (!rState?.gateOpen && g.x + g.w >= minX - 30 && g.x <= maxX + 30 && g.y + g.h >= minY - 30 && g.y <= maxY + 30) {
    const pulse = 0.72 + Math.sin(timeSec * 5) * 0.2;
    c.save();
    c.globalAlpha = pulse;
    px(c, g.x, g.y, g.w, g.h, '#0369a1');
    px(c, g.x + 6, g.y, g.w - 12, g.h, '#38bdf8');
    px(c, g.x + 13, g.y, g.w - 26, g.h, '#f0f9ff');
    c.restore();
  }

  // Layer 5: Towering Glacial Ice-Crusted Cliff Walls
  drawCliffPlateauEdges(
    c,
    b,
    minX,
    minY,
    maxX,
    maxY,
    {
      lipLight: '#f0f9ff',
      lipMid: '#bae6fd',
      rimHighlight: '#e0f2fe',
      rockTop: '#648da8',
      rockMid: '#3b627d',
      rockDark: '#213c52',
      rockDeep: '#0f1f2e',
      crackCol: '#07101a',
      vineCol: '#7dd3fc',
    },
    timeSec
  );
}
