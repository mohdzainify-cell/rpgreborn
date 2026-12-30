import { REGIONS } from '../gameData.js';
import { hash2D, px } from '../renderWorldObjects.js';
import { drawCliffPlateauEdges } from './wilderness.js';

function drawCanyonRoadSegment(c, x1, y1, x2, y2, width, minX, minY, maxX, maxY) {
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
    px(c, rx - half - 4, ry - half - 4, width + 8, width + 8, '#291e18');
    px(c, rx - half, ry - half, width, width, '#5c4636');
    px(c, rx - half + 6, ry - half + 6, width - 12, width - 12, '#735844');
    // Dwarven paving flagstones along the trail
    if (i % 2 === 0) {
      px(c, rx - 14, ry - 8, 12, 8, '#8c6d54');
      px(c, rx - 13, ry - 8, 10, 2, '#a8876c');
      px(c, rx + 3, ry + 1, 11, 7, '#80624b');
    }
  }
}

function drawHighlandsScenery(c, wx, wy, s1, s2, timeSec) {
  if (s1 > 0.84) {
    // Towering Glowing Amber & Amethyst Crystal Spire on Basalt Mound
    px(c, wx - 22, wy + 8, 44, 10, 'rgba(0,0,0,0.38)');
    px(c, wx - 20, wy - 6, 40, 20, '#292524');
    px(c, wx - 16, wy - 10, 32, 16, '#44403c');
    px(c, wx - 13, wy - 10, 26, 4, '#78716c');

    const pulse = Math.sin(timeSec * 3.8 + wx * 0.05) > 0;
    c.fillStyle = pulse ? 'rgba(249, 115, 22, 0.22)' : 'rgba(168, 85, 247, 0.18)';
    c.beginPath();
    c.arc(wx, wy - 14, 26, 0, Math.PI * 2);
    c.fill();

    // Left orange crystal shard
    px(c, wx - 13, wy - 24, 9, 20, '#7c2d12');
    px(c, wx - 12, wy - 27, 7, 21, '#ea580c');
    px(c, wx - 10, wy - 24, 3, 12, '#fb923c');
    px(c, wx - 9, wy - 23, 2, 5, '#fef08a');
    // Center tall corrupted amethyst crystal
    px(c, wx - 4, wy - 34, 10, 28, '#4c1d95');
    px(c, wx - 3, wy - 37, 8, 29, '#9333ea');
    px(c, wx - 1, wy - 33, 4, 16, '#c084fc');
    px(c, wx, wy - 31, 2, 6, '#f3e8ff');
    // Right small glowing crystal
    px(c, wx + 6, wy - 20, 8, 16, '#9a3412');
    px(c, wx + 7, wy - 22, 6, 16, '#f97316');
    px(c, wx + 9, wy - 19, 2, 7, '#fed7aa');
  } else if (s1 > 0.70) {
    // Broken Minecart Track & Spilled Ore Cart
    px(c, wx - 28, wy - 2, 56, 3, '#3f3f46');
    px(c, wx - 28, wy + 7, 56, 3, '#3f3f46');
    for (let tx = wx - 24; tx <= wx + 22; tx += 10) {
      px(c, tx, wy - 5, 4, 18, '#5c3a1a');
      px(c, tx + 1, wy - 4, 2, 16, '#784e27');
    }
    if (s2 > 0.48) {
      // Tilted iron ore cart overflowing with orange crystal chunks
      px(c, wx - 10, wy - 12, 22, 16, '#1e293b');
      px(c, wx - 8, wy - 10, 18, 12, '#475569');
      px(c, wx - 8, wy - 10, 18, 2, '#94a3b8');
      px(c, wx - 5, wy - 14, 6, 5, '#f97316');
      px(c, wx + 1, wy - 15, 5, 6, '#a855f7');
      px(c, wx - 4, wy - 13, 2, 2, '#fef08a');
      px(c, wx - 7, wy + 3, 5, 5, '#0f172a');
      px(c, wx + 4, wy + 3, 5, 5, '#0f172a');
    }
  } else if (s1 > 0.52) {
    // Stepped Mesa Rock Formation with Glowing Tectonic Fault Crack
    px(c, wx - 24, wy - 10, 48, 24, '#2e221b');
    px(c, wx - 20, wy - 14, 40, 20, '#4a362a');
    px(c, wx - 14, wy - 18, 28, 14, '#634838');
    px(c, wx - 12, wy - 18, 24, 3, '#8c6952');
    // Glowing orange fissure cutting across rock
    px(c, wx - 10, wy - 8, 20, 3, '#1c1917');
    px(c, wx - 8, wy - 7, 16, 1, Math.sin(timeSec * 4 + wy) > 0 ? '#fb923c' : '#c2410c');
  } else if (s1 > 0.32) {
    // Ancient Cracked Dwarven Flagstone Ruin Slab & Rubble
    px(c, wx - 18, wy - 11, 36, 22, '#292524');
    px(c, wx - 16, wy - 9, 16, 10, '#57534e');
    px(c, wx + 2, wy - 9, 14, 10, '#44403c');
    px(c, wx - 14, wy + 2, 28, 8, '#57534e');
    px(c, wx - 16, wy - 9, 15, 2, '#a8a29e');
    px(c, wx + 18, wy + 4, 6, 4, '#78716c');
  } else {
    // Dry canyon scrub grass, pebbles & drifting dust mote
    px(c, wx - 8, wy, 5, 4, '#78716c');
    px(c, wx + 4, wy + 4, 4, 3, '#57534e');
    px(c, wx - 2, wy - 5, 2, 7, '#a16207');
    px(c, wx + 1, wy - 7, 2, 9, '#ca8a04');
    px(c, wx + 4, wy - 4, 2, 6, '#854d0e');
  }
}

function drawWatchtowerObjective(c, obj, completed, timeSec) {
  const x = Math.round(obj.x);
  const y = Math.round(obj.y);
  const beaconCol = completed ? '#4ade80' : '#f97316';
  const coreCol = completed ? '#dcfce7' : '#fef08a';

  // Ground shadow & stone foundation dais
  c.fillStyle = `${beaconCol}26`;
  c.beginPath();
  c.arc(x, y, 54, 0, Math.PI * 2);
  c.fill();

  px(c, x - 34, y - 16, 68, 44, '#1c1917');
  px(c, x - 30, y - 12, 60, 36, '#44403c');
  px(c, x - 28, y - 12, 56, 4, '#78716c');

  // Fortified Stone Watchtower Body with Wooden Scaffolding
  px(c, x - 22, y - 46, 44, 62, '#1e293b');
  px(c, x - 19, y - 43, 38, 56, '#57534e');
  px(c, x - 19, y - 43, 14, 56, '#78716c'); // sunlit left masonry
  for (let by = y - 34; by < y + 10; by += 12) {
    px(c, x - 19, by, 38, 2, '#292524');
  }

  // Timber support beams
  px(c, x - 25, y - 32, 4, 42, '#5c3a1a');
  px(c, x + 21, y - 32, 4, 42, '#5c3a1a');
  px(c, x - 25, y - 18, 50, 4, '#784e27');

  // Crenellated Battlement Crown
  px(c, x - 26, y - 52, 52, 10, '#292524');
  px(c, x - 24, y - 50, 48, 6, '#78716c');
  for (let bx = x - 24; bx <= x + 16; bx += 12) {
    px(c, bx, y - 57, 8, 7, '#a8a29e');
    px(c, bx, y - 57, 8, 2, '#d6d3d1');
  }

  // Floating Crystal Beacon atop the Watchtower
  const bob = Math.round(Math.sin(timeSec * 4.2 + x) * 3);
  c.fillStyle = `${beaconCol}40`;
  c.beginPath();
  c.arc(x, y - 66 + bob, 18, 0, Math.PI * 2);
  c.fill();
  px(c, x - 7, y - 74 + bob, 14, 16, '#0f172a');
  px(c, x - 5, y - 72 + bob, 10, 12, beaconCol);
  px(c, x - 2, y - 69 + bob, 4, 6, coreCol);
}

export function drawHighlandsBiome(c, minX, minY, maxX, maxY, state, timeSec) {
  const reg = REGIONS.shattered_highlands;
  const b = reg.bounds[0];
  if (b.x + b.w < minX - 80 || b.x > maxX + 80 || b.y + b.h < minY - 80 || b.y > maxY + 80) return;

  const vx0 = Math.max(b.x, Math.floor(minX));
  const vy0 = Math.max(b.y, Math.floor(minY));
  const vx1 = Math.min(b.x + b.w, Math.ceil(maxX));
  const vy1 = Math.min(b.y + b.h, Math.ceil(maxY));

  // Base terracotta canyon rock floor
  px(c, vx0, vy0, vx1 - vx0, vy1 - vy0, reg.groundBase);

  // Layer 1: Organic Multi-Shade Canyon Mesa Patches & Props
  const cell = 92;
  const cx0 = Math.max(Math.floor(b.x / cell), Math.floor(vx0 / cell) - 1);
  const cy0 = Math.max(Math.floor(b.y / cell), Math.floor(vy0 / cell) - 1);
  const cx1 = Math.min(Math.floor((b.x + b.w) / cell), Math.ceil(vx1 / cell) + 1);
  const cy1 = Math.min(Math.floor((b.y + b.h) / cell), Math.ceil(vy1 / cell) + 1);
  const ar = reg.arena;

  for (let cy = cy0; cy <= cy1; cy += 1) {
    for (let cx = cx0; cx <= cx1; cx += 1) {
      const s1 = hash2D(cx * 3.7, cy * 5.3);
      const s2 = hash2D(cx * 6.9 + 5, cy * 2.3 + 9);
      const wx = cx * cell + 18 + Math.floor(hash2D(cx + 9, cy) * 56);
      const wy = cy * cell + 18 + Math.floor(hash2D(cx, cy + 13) * 56);
      if (wx < b.x + 28 || wx > b.x + b.w - 28 || wy < b.y + 28 || wy > b.y + b.h - 28) continue;

      const col = reg.groundPal[Math.floor(s1 * reg.groundPal.length) % reg.groundPal.length];
      px(c, wx - 36, wy - 22, 72, 44, col);
      px(c, wx - 24, wy - 28, 48, 56, col);

      if (wx >= ar.x - 16 && wx <= ar.x + ar.w + 16 && wy >= ar.y - 16 && wy <= ar.y + ar.h + 16) continue;
      drawHighlandsScenery(c, wx, wy, s1, s2, timeSec);
    }
  }

  // Layer 2: Winding Dwarven Quarry Roads connecting Bridge -> Watchtowers -> Golem Gate
  drawCanyonRoadSegment(c, 2900, 5000, 1620, 5000, 62, minX, minY, maxX, maxY);
  drawCanyonRoadSegment(c, 1620, 5000, 960, 5000, 62, minX, minY, maxX, maxY);
  drawCanyonRoadSegment(c, 2240, 5000, 2080, 3420, 48, minX, minY, maxX, maxY);
  drawCanyonRoadSegment(c, 2240, 5000, 2080, 6580, 48, minX, minY, maxX, maxY);

  // Layer 3: Corrupted Stone Golem Excavation Arena
  if (ar.x + ar.w >= minX - 40 && ar.x <= maxX + 40 && ar.y + ar.h >= minY - 40 && ar.y <= maxY + 40) {
    px(c, ar.x - 8, ar.y - 8, ar.w + 16, ar.h + 16, '#1c1917');
    px(c, ar.x, ar.y, ar.w, ar.h, '#29221e');
    // Chiseled quarry floor grid
    for (let ay = ar.y + 18; ay < ar.y + ar.h - 24; ay += 46) {
      for (let ax = ar.x + 18; ax < ar.x + ar.w - 24; ax += 46) {
        const sh = hash2D(ax, ay);
        px(c, ax, ay, 40, 40, sh > 0.5 ? '#3b312b' : '#322924');
        px(c, ax, ay, 40, 2, 'rgba(251, 146, 60, 0.14)');
      }
    }
    // Concentric Rune Rings & Crystal Power Conduits feeding the center pedestal
    c.save();
    c.strokeStyle = '#a855f7';
    c.lineWidth = 4;
    c.beginPath(); c.arc(ar.spawnX, ar.spawnY, 210, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#f97316';
    c.lineWidth = 3;
    c.beginPath(); c.arc(ar.spawnX, ar.spawnY, 125, 0, Math.PI * 2); c.stroke();
    for (let k = 0; k < 4; k += 1) {
      const ang = (k * Math.PI) / 2 + Math.PI / 4;
      const ox = ar.spawnX + Math.cos(ang) * 240;
      const oy = ar.spawnY + Math.sin(ang) * 240;
      c.strokeStyle = Math.sin(timeSec * 4 + k) > 0 ? '#f97316' : '#a855f7';
      c.lineWidth = 3;
      c.beginPath(); c.moveTo(ar.spawnX, ar.spawnY); c.lineTo(ox, oy); c.stroke();
      px(c, ox - 14, oy - 20, 28, 34, '#1c1917');
      px(c, ox - 10, oy - 16, 20, 26, '#57534e');
      px(c, ox - 5, oy - 22, 10, 12, k % 2 === 0 ? '#f97316' : '#a855f7');
    }
    c.restore();
  }

  // Layer 4: Watchtower Objectives & Locked Golem Gate
  const rState = state.worldBosses?.regions?.shattered_highlands;
  const objs = rState?.objectives || reg.objectives;
  for (const obj of objs) {
    if (obj.x >= minX - 90 && obj.x <= maxX + 90 && obj.y >= minY - 90 && obj.y <= maxY + 90) {
      drawWatchtowerObjective(c, obj, Boolean(obj.completed), timeSec);
    }
  }

  const g = reg.gate;
  if (!rState?.gateOpen && g.x + g.w >= minX - 30 && g.x <= maxX + 30 && g.y + g.h >= minY - 30 && g.y <= maxY + 30) {
    const pulse = 0.72 + Math.sin(timeSec * 6) * 0.2;
    c.save();
    c.globalAlpha = pulse;
    px(c, g.x, g.y, g.w, g.h, '#7c2d12');
    px(c, g.x + 6, g.y, g.w - 12, g.h, '#f97316');
    px(c, g.x + 13, g.y, g.w - 26, g.h, '#fef08a');
    c.restore();
    // Gate pillars top & bottom
    for (const py of [g.y - 10, g.y + g.h - 20]) {
      px(c, g.x - 10, py, 56, 30, '#1c1917');
      px(c, g.x - 6, py + 4, 48, 22, '#57534e');
      px(c, g.x + 10, py + 8, 16, 12, '#a855f7');
    }
  }

  // Layer 5: Layered Warm Sandstone & Basalt Plateau Cliffs
  drawCliffPlateauEdges(
    c,
    b,
    minX,
    minY,
    maxX,
    maxY,
    {
      lipLight: '#b45309',
      lipMid: '#543f32',
      rimHighlight: '#fdba74',
      rockTop: '#785a46',
      rockMid: '#574133',
      rockDark: '#3b2c23',
      rockDeep: '#1f1713',
      crackCol: '#120d0a',
      vineCol: '#78350f',
    },
    timeSec
  );
}
