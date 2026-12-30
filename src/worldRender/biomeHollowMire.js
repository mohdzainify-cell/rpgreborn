import { REGIONS } from '../gameData.js';
import { hash2D, px } from '../renderWorldObjects.js';
import { drawCliffPlateauEdges } from './wilderness.js';

function drawMireBoardwalkSegment(c, x1, y1, x2, y2, width, minX, minY, maxX, maxY) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(dist / 24));
  const half = width / 2;

  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const rx = Math.round(x1 + dx * t);
    const ry = Math.round(y1 + dy * t);
    if (rx + half < minX || rx - half > maxX || ry + half < minY || ry - half > maxY) continue;

    px(c, rx - half - 4, ry - half - 4, width + 8, width + 8, '#140c1f');
    px(c, rx - half, ry - half, width, width, '#382947');
    // Aged rotting boardwalk planks & brass nails
    if (i % 2 === 0) {
      px(c, rx - half + 4, ry - 6, width - 8, 10, '#4c3a5e');
      px(c, rx - half + 4, ry - 6, width - 8, 2, '#6d5685');
      px(c, rx - half + 7, ry - 2, 2, 2, '#1e1b4b');
      px(c, rx + half - 9, ry - 2, 2, 2, '#1e1b4b');
    }
  }
}

function drawHollowMireScenery(c, wx, wy, s1, s2, timeSec) {
  if (s1 > 0.82) {
    // Haunted Abandoned Village Cottage Ruin with Flickering Violet Window
    px(c, wx - 28, wy + 12, 56, 12, 'rgba(0, 0, 0, 0.45)');
    px(c, wx - 26, wy - 20, 52, 36, '#151021');
    px(c, wx - 23, wy - 17, 46, 30, '#2a223d');
    // Crumbling timber framing & broken roof rafters
    px(c, wx - 27, wy - 24, 38, 8, '#1b1429');
    px(c, wx - 25, wy - 22, 34, 4, '#3b2d54');
    px(c, wx + 12, wy - 22, 14, 4, '#241a36');
    px(c, wx - 23, wy - 17, 4, 30, '#1e162e');
    px(c, wx + 19, wy - 17, 4, 30, '#1e162e');
    // Dark crooked doorway & haunted glowing window
    px(c, wx - 12, wy - 4, 11, 17, '#090612');
    const eerie = Math.sin(timeSec * 3.2 + wx * 0.07) > -0.2;
    px(c, wx + 5, wy - 10, 10, 10, '#090612');
    px(c, wx + 6, wy - 9, 8, 8, eerie ? '#9333ea' : '#4c1d95');
    if (eerie) px(c, wx + 8, wy - 7, 4, 4, '#f0abfc');
    // Creeping purple ivy
    px(c, wx - 22, wy + 4, 8, 8, '#581c87');
    px(c, wx - 20, wy + 2, 4, 6, '#7e22ce');
  } else if (s1 > 0.64) {
    // Iron-Fenced Haunted Graveyard Plot, Leaning Headstones & Floating Spirit Wisp
    px(c, wx - 24, wy - 10, 48, 26, '#171024');
    // Crooked wrought-iron fence posts
    px(c, wx - 22, wy - 12, 44, 2, '#475569');
    for (let fx = wx - 20; fx <= wx + 20; fx += 10) {
      px(c, fx, wy - 16, 2, 10, '#64748b');
    }
    // Two weathered tombstones with glowing rune cracks
    px(c, wx - 14, wy - 6, 12, 18, '#334155');
    px(c, wx - 12, wy - 8, 8, 4, '#64748b');
    px(c, wx - 11, wy - 2, 6, 2, '#c084fc');
    px(c, wx + 4, wy - 3, 11, 15, '#475569');
    px(c, wx + 6, wy - 5, 7, 3, '#94a3b8');
    // Floating spirit wisp bobbing over the grave
    const wispY = wy - 18 + Math.round(Math.sin(timeSec * 3.8 + wx) * 4);
    const wispX = wx + 8 + Math.round(Math.cos(timeSec * 2.1 + wy) * 3);
    c.fillStyle = 'rgba(216, 180, 254, 0.25)';
    c.beginPath(); c.arc(wispX, wispY, 10, 0, Math.PI * 2); c.fill();
    px(c, wispX - 2, wispY - 2, 4, 4, '#e879f9');
    px(c, wispX - 1, wispY - 1, 2, 2, '#ffffff');
  } else if (s1 > 0.44) {
    // Swirling Cursed Mire Pool with Sunken Ritual Candles
    px(c, wx - 28, wy - 14, 56, 28, '#130b1f');
    px(c, wx - 24, wy - 11, 48, 22, '#2e1065');
    px(c, wx - 17, wy - 7, 34, 14, '#581c87');
    const swirl = Math.round(Math.sin(timeSec * 3 + wx * 0.08) * 3);
    px(c, wx - 10 + swirl, wy - 3, 14, 5, 'rgba(216, 180, 254, 0.45)');
    px(c, wx + 2 - swirl, wy + 2, 10, 3, 'rgba(192, 132, 252, 0.35)');
    if (s2 > 0.45) {
      // Glowing wax candle on mossy stone edge
      px(c, wx - 22, wy - 12, 4, 7, '#e2e8f0');
      px(c, wx - 21, wy - 15, 2, 3, '#f0abfc');
      px(c, wx + 18, wy + 4, 4, 7, '#e2e8f0');
      px(c, wx + 19, wy + 1, 2, 3, '#f0abfc');
    }
  } else if (s1 > 0.24) {
    // Twisted Dead Swamp Willow & Hanging Violet Moss
    px(c, wx - 14, wy + 8, 28, 8, 'rgba(0, 0, 0, 0.36)');
    px(c, wx - 5, wy - 18, 10, 28, '#271e30');
    px(c, wx - 3, wy - 16, 4, 24, '#3e304d');
    px(c, wx - 18, wy - 24, 16, 4, '#271e30');
    px(c, wx + 3, wy - 22, 15, 4, '#271e30');
    const sway = Math.round(Math.sin(timeSec * 2 + wx) * 1.4);
    px(c, wx - 16 + sway, wy - 20, 3, 14, '#7e22ce');
    px(c, wx + 13 + sway, wy - 18, 3, 16, '#9333ea');
    px(c, wx - 6 + sway, wy - 22, 3, 12, '#6b21a8');
  } else {
    // Misty swamp reeds & pale lavender spore
    px(c, wx - 6, wy - 8, 2, 12, '#4c1d95');
    px(c, wx - 2, wy - 11, 2, 15, '#6b21a8');
    px(c, wx + 3, wy - 7, 2, 11, '#581c87');
    px(c, wx + 7, wy - 5 + Math.round(Math.sin(timeSec * 4 + wy) * 2), 2, 2, '#f0abfc');
  }
}

function drawCursedShrineObjective(c, obj, completed, timeSec) {
  const x = Math.round(obj.x);
  const y = Math.round(obj.y);
  const col = completed ? '#4ade80' : '#c084fc';
  const hi = completed ? '#dcfce7' : '#fae8ff';

  // Glowing arcane summoning circle etched beneath the shrine
  c.save();
  c.fillStyle = `${col}24`;
  c.beginPath(); c.arc(x, y, 54, 0, Math.PI * 2); c.fill();
  c.strokeStyle = col;
  c.lineWidth = 2;
  c.beginPath(); c.arc(x, y, 48, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.arc(x, y, 36, 0, Math.PI * 2); c.stroke();
  c.restore();

  // Stepped Obsidian Shrine Dais
  px(c, x - 30, y - 14, 60, 38, '#0f0a1a');
  px(c, x - 26, y - 10, 52, 30, '#2e1f42');
  px(c, x - 24, y - 10, 48, 3, '#6b4c8f');

  // Curved Twin Archway & Floating Cursed Relic Orb
  px(c, x - 20, y - 48, 10, 44, '#1e162e');
  px(c, x - 18, y - 46, 6, 40, '#4c3a5e');
  px(c, x + 10, y - 48, 10, 44, '#1e162e');
  px(c, x + 12, y - 46, 6, 40, '#4c3a5e');
  px(c, x - 22, y - 54, 44, 10, '#2e1f42');
  px(c, x - 20, y - 52, 40, 4, '#7e22ce');

  const bob = Math.round(Math.sin(timeSec * 4.5 + x) * 3);
  c.fillStyle = `${col}44`;
  c.beginPath(); c.arc(x, y - 28 + bob, 16, 0, Math.PI * 2); c.fill();
  px(c, x - 7, y - 35 + bob, 14, 14, '#090612');
  px(c, x - 5, y - 33 + bob, 10, 10, col);
  px(c, x - 2, y - 30 + bob, 4, 4, hi);

  // 4 Lit Shrine Braziers at Corners
  const fl = Math.sin(timeSec * 9 + x) > 0;
  for (const [bx, by] of [[x - 24, y - 12], [x + 20, y - 12], [x - 24, y + 14], [x + 20, y + 14]]) {
    px(c, bx, by, 6, 6, '#1e162e');
    px(c, bx + 1, by - (fl ? 3 : 2), 4, 5, col);
  }
}

export function drawHollowMireBiome(c, minX, minY, maxX, maxY, state, timeSec) {
  const reg = REGIONS.hollow_mire;
  const b = reg.bounds[0];
  if (b.x + b.w < minX - 80 || b.x > maxX + 80 || b.y + b.h < minY - 80 || b.y > maxY + 80) return;

  const vx0 = Math.max(b.x, Math.floor(minX));
  const vy0 = Math.max(b.y, Math.floor(minY));
  const vx1 = Math.min(b.x + b.w, Math.ceil(maxX));
  const vy1 = Math.min(b.y + b.h, Math.ceil(maxY));

  px(c, vx0, vy0, vx1 - vx0, vy1 - vy0, reg.groundBase);

  // Layer 1: Haunted Violet Bog Patches & Scenery
  const cell = 94;
  const cx0 = Math.max(Math.floor(b.x / cell), Math.floor(vx0 / cell) - 1);
  const cy0 = Math.max(Math.floor(b.y / cell), Math.floor(vy0 / cell) - 1);
  const cx1 = Math.min(Math.floor((b.x + b.w) / cell), Math.ceil(vx1 / cell) + 1);
  const cy1 = Math.min(Math.floor((b.y + b.h) / cell), Math.ceil(vy1 / cell) + 1);
  const ar = reg.arena;

  for (let cy = cy0; cy <= cy1; cy += 1) {
    for (let cx = cx0; cx <= cx1; cx += 1) {
      const s1 = hash2D(cx * 3.9, cy * 5.1);
      const s2 = hash2D(cx * 6.7 + 5, cy * 2.5 + 11);
      const wx = cx * cell + 18 + Math.floor(hash2D(cx + 7, cy) * 56);
      const wy = cy * cell + 18 + Math.floor(hash2D(cx, cy + 13) * 56);
      if (wx < b.x + 28 || wx > b.x + b.w - 28 || wy < b.y + 28 || wy > b.y + b.h - 28) continue;

      const col = reg.groundPal[Math.floor(s1 * reg.groundPal.length) % reg.groundPal.length];
      px(c, wx - 36, wy - 22, 72, 44, col);
      px(c, wx - 24, wy - 28, 48, 56, col);

      if (wx >= ar.x - 16 && wx <= ar.x + ar.w + 16 && wy >= ar.y - 16 && wy <= ar.y + ar.h + 16) continue;
      drawHollowMireScenery(c, wx, wy, s1, s2, timeSec);
    }
  }

  // Layer 2: Rotting Swamp Boardwalk Trails connecting Timber Bridge -> 4 Cursed Shrines -> Marsh Witch Coven
  drawMireBoardwalkSegment(c, 5120, 7740, 5650, 8780, 54, minX, minY, maxX, maxY);
  drawMireBoardwalkSegment(c, 5650, 8780, 4450, 8260, 50, minX, minY, maxX, maxY);
  drawMireBoardwalkSegment(c, 4450, 8260, 3350, 9240, 50, minX, minY, maxX, maxY);
  drawMireBoardwalkSegment(c, 3350, 9240, 2280, 8680, 50, minX, minY, maxX, maxY);
  drawMireBoardwalkSegment(c, 2280, 8680, 1580, 8780, 58, minX, minY, maxX, maxY);

  // Layer 3: Marsh Witch's Arcane Coven Sanctum Arena
  if (ar.x + ar.w >= minX - 40 && ar.x <= maxX + 40 && ar.y + ar.h >= minY - 40 && ar.y <= maxY + 40) {
    px(c, ar.x - 8, ar.y - 8, ar.w + 16, ar.h + 16, '#0d0717');
    px(c, ar.x, ar.y, ar.w, ar.h, '#160d26');

    // Giant Glowing Hexagram Ritual Circle on the Coven Floor
    c.save();
    c.strokeStyle = 'rgba(192, 132, 252, 0.52)';
    c.lineWidth = 4;
    c.beginPath(); c.arc(ar.spawnX, ar.spawnY, 410, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(232, 121, 249, 0.35)';
    c.lineWidth = 2.5;
    c.beginPath(); c.arc(ar.spawnX, ar.spawnY, 220, 0, Math.PI * 2); c.stroke();

    // 6-pointed star etched across the floor
    for (let t = 0; t < 2; t += 1) {
      c.beginPath();
      for (let i = 0; i <= 3; i += 1) {
        const a = (i * (Math.PI * 2)) / 3 + (t * Math.PI) / 3 + timeSec * 0.05;
        const pxPos = ar.spawnX + Math.cos(a) * 390;
        const pyPos = ar.spawnY + Math.sin(a) * 390;
        if (i === 0) c.moveTo(pxPos, pyPos);
        else c.lineTo(pxPos, pyPos);
      }
      c.stroke();
    }

    // 6 Bubbling Witch Cauldrons around the ritual circle
    for (let k = 0; k < 6; k += 1) {
      const a = (k / 6) * Math.PI * 2;
      const cxPos = ar.spawnX + Math.cos(a) * 425;
      const cyPos = ar.spawnY + Math.sin(a) * 425;
      px(c, cxPos - 16, cyPos - 14, 32, 28, '#090612');
      px(c, cxPos - 13, cyPos - 11, 26, 20, '#334155');
      px(c, cxPos - 10, cyPos - 8, 20, 10, Math.sin(timeSec * 5 + k) > 0 ? '#a855f7' : '#e879f9');
    }
    c.restore();
  }

  // Layer 4: 4 Cursed Shrine Objectives & Locked Violet Ward Gate
  const rState = state.worldBosses?.regions?.hollow_mire;
  const objs = rState?.objectives || reg.objectives;
  for (const obj of objs) {
    if (obj.x >= minX - 90 && obj.x <= maxX + 90 && obj.y >= minY - 90 && obj.y <= maxY + 90) {
      drawCursedShrineObjective(c, obj, Boolean(obj.completed), timeSec);
    }
  }

  const g = reg.gate;
  if (!rState?.gateOpen && g.x + g.w >= minX - 30 && g.x <= maxX + 30 && g.y + g.h >= minY - 30 && g.y <= maxY + 30) {
    const pulse = 0.70 + Math.sin(timeSec * 5.2) * 0.22;
    c.save();
    c.globalAlpha = pulse;
    px(c, g.x, g.y, g.w, g.h, '#3b0764');
    px(c, g.x + 6, g.y, g.w - 12, g.h, '#a855f7');
    px(c, g.x + 13, g.y, g.w - 26, g.h, '#f5d0fe');
    c.restore();
  }

  // Layer 5: Dark Amethyst-Veined Cliff Plateau Walls
  drawCliffPlateauEdges(
    c,
    b,
    minX,
    minY,
    maxX,
    maxY,
    {
      lipLight: '#a855f7',
      lipMid: '#3b1c57',
      rimHighlight: '#d8b4fe',
      rockTop: '#4c3a5e',
      rockMid: '#322440',
      rockDark: '#20162b',
      rockDeep: '#100a17',
      crackCol: '#07040a',
      vineCol: '#6b21a8',
    },
    timeSec
  );
}
