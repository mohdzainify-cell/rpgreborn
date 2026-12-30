import {
  BRIDGES,
  MAINLAND_RECT,
  SAFE_ZONE,
  TOWN_CENTER,
  distanceOutsideSafeZone,
  rectContains,
} from '../gameData.js';
import { hash2D, px } from '../renderWorldObjects.js';

// ============================================================================
// 1. DEEP CLIFF CHASM & CANYON BACKDROP (Between Mainland & the 5 Lost Regions)
// ============================================================================
export function drawChasmBackdrop(c, minX, minY, maxX, maxY, timeSec) {
  const vx0 = Math.floor(minX);
  const vy0 = Math.floor(minY);
  const vw = Math.ceil(maxX - minX);
  const vh = Math.ceil(maxY - minY);

  // Deep abyssal gorge floor
  px(c, vx0, vy0, vw, vh, '#070b14');

  // Distant canyon rock shelves far below the cliffs
  const shelfCell = 160;
  const sx0 = Math.floor(minX / shelfCell) - 1;
  const sy0 = Math.floor(minY / shelfCell) - 1;
  const sx1 = Math.ceil(maxX / shelfCell) + 1;
  const sy1 = Math.ceil(maxY / shelfCell) + 1;

  for (let sy = sy0; sy <= sy1; sy += 1) {
    for (let sx = sx0; sx <= sx1; sx += 1) {
      const seed = hash2D(sx * 3.17, sy * 4.91);
      const wx = sx * shelfCell + Math.floor(seed * 70);
      const wy = sy * shelfCell + Math.floor(hash2D(sx + 7, sy) * 70);

      if (seed > 0.34) {
        const rw = 52 + Math.floor(seed * 54);
        const rh = 28 + Math.floor(hash2D(sx, sy + 11) * 34);
        px(c, wx - 4, wy + 6, rw + 8, rh, '#04070d');
        px(c, wx, wy, rw, rh, '#0d1422');
        px(c, wx + 4, wy + 2, rw - 8, Math.max(8, rh - 10), '#141e30');
        px(c, wx + 6, wy + 2, rw - 14, 3, '#1e2c42');
      }

      // Faint canyon ravine crack / deep glowing mineral vein far below
      if (seed > 0.78) {
        px(c, wx + 10, wy + 12, 26, 2, '#1e293b');
        px(c, wx + 16, wy + 13, 12, 1, '#334155');
      }
    }
  }

  // Slow-drifting chasm mist ribbons suspended in the gorge
  const mistCell = 220;
  const mx0 = Math.floor(minX / mistCell) - 1;
  const my0 = Math.floor(minY / mistCell) - 1;
  const mx1 = Math.ceil(maxX / mistCell) + 1;
  const my1 = Math.ceil(maxY / mistCell) + 1;
  const driftX = Math.round((timeSec * 14) % mistCell);

  for (let my = my0; my <= my1; my += 1) {
    for (let mx = mx0; mx <= mx1; mx += 1) {
      const s = hash2D(mx * 5.3, my * 2.7);
      if (s < 0.42) continue;
      const fx = mx * mistCell + driftX + Math.floor(s * 60);
      const fy = my * mistCell + Math.floor(hash2D(mx + 3, my + 9) * 140);
      const mw = 84 + Math.floor(s * 76);
      px(c, fx, fy, mw, 14, 'rgba(148, 163, 184, 0.045)');
      px(c, fx + 14, fy + 4, mw - 28, 7, 'rgba(203, 213, 225, 0.055)');
    }
  }
}

// ============================================================================
// 2. REUSABLE 2.5D STRATIFIED CLIFF WALLS (Used by Mainland + all 5 Biomes)
// ============================================================================
function overlapsHorizontalBridge(x, y, span) {
  for (const b of BRIDGES) {
    if (b.dir !== 'vertical') continue;
    if (x + span > b.x + 8 && x < b.x + b.w - 8 && Math.abs(y - b.y) < 360) return true;
  }
  return false;
}

function overlapsVerticalBridge(x, y, span) {
  for (const b of BRIDGES) {
    if (b.dir !== 'horizontal') continue;
    if (y + span > b.y + 8 && y < b.y + b.h - 8 && Math.abs(x - b.x) < 360) return true;
  }
  return false;
}

export function drawCliffPlateauEdges(c, rect, minX, minY, maxX, maxY, palette, timeSec) {
  const {
    lipLight = '#4ade80',
    lipMid = '#1f5434',
    rimHighlight = '#94a3b8',
    rockTop = '#64748b',
    rockMid = '#475569',
    rockDark = '#2d3748',
    rockDeep = '#1a202c',
    crackCol = '#0f172a',
    vineCol = '#15803d',
  } = palette || {};

  const left = rect.x;
  const right = rect.x + rect.w;
  const top = rect.y;
  const bottom = rect.y + rect.h;
  const cliffH = 44;

  // --- SOUTH EDGE (Tall dramatic 2.5D vertical cliff wall dropping into the chasm) ---
  if (bottom + cliffH + 20 >= minY && bottom - 20 <= maxY && right >= minX - 40 && left <= maxX + 40) {
    const segW = 24;
    const xStart = Math.max(left, Math.floor((minX - 24) / segW) * segW);
    const xEnd = Math.min(right, Math.ceil(maxX + 24));

    for (let x = xStart; x < xEnd; x += segW) {
      const w = Math.min(segW, right - x);
      if (w <= 2 || overlapsHorizontalBridge(x, bottom, w)) continue;
      const s = hash2D(x * 0.13, bottom * 0.17);
      const s2 = hash2D(x * 0.29 + 7, bottom * 0.11);
      const drop = cliffH + Math.floor(s * 12);

      // Deep drop shadow into chasm below cliff base
      px(c, x, bottom + drop - 2, w, 16, 'rgba(2, 6, 16, 0.72)');

      // Stratified cliff rock layers
      px(c, x, bottom - 2, w, 8, rockTop);
      px(c, x, bottom + 6, w, 12, rockMid);
      px(c, x, bottom + 18, w, 14, rockDark);
      px(c, x, bottom + 32, w, Math.max(8, drop - 32), rockDeep);

      // Sunlit rock facets & vertical crevices
      px(c, x + 2, bottom, w - 4, 2, rimHighlight);
      px(c, x + Math.floor(s * 10), bottom + 10, 8, 3, rockTop);
      px(c, x + Math.floor(s2 * 12), bottom + 22, 6, 4, rockMid);
      px(c, x + Math.floor(s * 14) + 2, bottom + 4, 2, drop - 10, crackCol);
      if (s2 > 0.55) {
        px(c, x + 4, bottom + 16, w - 8, 2, crackCol);
      }

      // Overhanging turf / biome rim lip + occasional dangling vines
      const overhang = 3 + Math.floor(s * 4);
      px(c, x, bottom - 6, w, overhang + 4, lipMid);
      px(c, x + 2, bottom - 5, w - 4, 2, lipLight);
      if (vineCol && s > 0.74) {
        const vLen = 14 + Math.floor(s2 * 18);
        const sway = Math.round(Math.sin(timeSec * 2.2 + x * 0.04) * 1.2);
        px(c, x + 8, bottom - 1, 3, Math.floor(vLen * 0.55), vineCol);
        px(c, x + 8 + sway, bottom + Math.floor(vLen * 0.5), 2, Math.floor(vLen * 0.5), lipLight);
      }
    }
  }

  // --- NORTH EDGE (Weathered craggy stone rim overlooking the northern chasm) ---
  if (top + 20 >= minY && top - 28 <= maxY && right >= minX - 40 && left <= maxX + 40) {
    const segW = 24;
    const xStart = Math.max(left, Math.floor((minX - 24) / segW) * segW);
    const xEnd = Math.min(right, Math.ceil(maxX + 24));

    for (let x = xStart; x < xEnd; x += segW) {
      const w = Math.min(segW, right - x);
      if (w <= 2 || overlapsHorizontalBridge(x, top, w)) continue;
      const s = hash2D(x * 0.19, top * 0.13);
      const crag = Math.floor(s * 5);

      px(c, x, top - 14 - crag, w, 10, rockDeep);
      px(c, x, top - 7 - crag, w, 8, rockMid);
      px(c, x, top - 3, w, 7, rockTop);
      px(c, x + 2, top - 2, w - 4, 2, rimHighlight);
      px(c, x + 4, top + 2, w - 6, 4, lipMid);
      if (s > 0.52) px(c, x + Math.floor(s * 12), top - 6, 2, 9, crackCol);
    }
  }

  // --- WEST EDGE (Terraced rocky cliff face facing west) ---
  if (left + 24 >= minX && left - 34 <= maxX && bottom >= minY - 40 && top <= maxY + 40) {
    const segH = 24;
    const yStart = Math.max(top, Math.floor((minY - 24) / segH) * segH);
    const yEnd = Math.min(bottom, Math.ceil(maxY + 24));

    for (let y = yStart; y < yEnd; y += segH) {
      const h = Math.min(segH, bottom - y);
      if (h <= 2 || overlapsVerticalBridge(left, y, h)) continue;
      const s = hash2D(left * 0.11, y * 0.17);
      const jut = Math.floor(s * 6);

      px(c, left - 22 - jut, y, 10, h, rockDeep);
      px(c, left - 14 - jut, y, 10, h, rockDark);
      px(c, left - 7, y, 9, h, rockMid);
      px(c, left - 2, y, 5, h, rockTop);
      px(c, left, y + 2, 2, h - 4, rimHighlight);
      px(c, left + 3, y, 4, h, lipMid);
      if (s > 0.48) px(c, left - 12, y + Math.floor(s * 14), 13, 2, crackCol);
    }
  }

  // --- EAST EDGE (Terraced rocky cliff face facing east) ---
  if (right + 34 >= minX && right - 24 <= maxX && bottom >= minY - 40 && top <= maxY + 40) {
    const segH = 24;
    const yStart = Math.max(top, Math.floor((minY - 24) / segH) * segH);
    const yEnd = Math.min(bottom, Math.ceil(maxY + 24));

    for (let y = yStart; y < yEnd; y += segH) {
      const h = Math.min(segH, bottom - y);
      if (h <= 2 || overlapsVerticalBridge(right, y, h)) continue;
      const s = hash2D(right * 0.13, y * 0.21);
      const jut = Math.floor(s * 6);

      px(c, right + 12, y, 10 + jut, h, rockDeep);
      px(c, right + 5, y, 10, h, rockDark);
      px(c, right - 1, y, 8, h, rockMid);
      px(c, right - 3, y, 4, h, rockTop);
      px(c, right - 2, y + 2, 2, h - 4, rimHighlight);
      px(c, right - 6, y, 4, h, lipMid);
      if (s > 0.48) px(c, right - 1, y + Math.floor(s * 14), 13, 2, crackCol);
    }
  }
}

// ============================================================================
// 3. MAINLAND WILDERNESS PROP PAINTERS (5 Distinct Zones Outside Safe Town)
// ============================================================================
function drawMeadowDetail(c, wx, wy, s1, s2, timeSec) {
  const sway = Math.round(Math.sin(timeSec * 2.4 + wx * 0.04) * 1.2);
  if (s1 > 0.72) {
    // Rich wildflower cluster & clover tuft
    const cols = ['#fef08a', '#f472b6', '#93c5fd', '#ffffff', '#fb923c'];
    const cA = cols[Math.floor(s2 * cols.length) % cols.length];
    const cB = cols[Math.floor((s1 * 13) % cols.length)];
    px(c, wx - 10, wy + 2, 20, 8, '#194a2d');
    px(c, wx - 8 + sway, wy - 4, 2, 7, '#22c55e');
    px(c, wx - 9 + sway, wy - 6, 4, 4, cA);
    px(c, wx - 8 + sway, wy - 5, 2, 2, '#ffffff');
    px(c, wx + 2 + sway, wy - 2, 2, 6, '#16a34a');
    px(c, wx + 1 + sway, wy - 4, 4, 4, cB);
    px(c, wx + 8, wy, 2, 5, '#4ade80');
    px(c, wx + 11, wy + 1, 2, 4, '#22c55e');
  } else if (s1 > 0.44) {
    // Lush swaying grass tuft + smooth mossy pebble
    px(c, wx - 6 + sway, wy - 5, 2, 8, '#34d399');
    px(c, wx - 3 + sway, wy - 8, 2, 11, '#4ade80');
    px(c, wx + sway, wy - 4, 2, 7, '#22c55e');
    px(c, wx + 8, wy + 3, 7, 5, '#475569');
    px(c, wx + 9, wy + 3, 5, 2, '#94a3b8');
    px(c, wx + 8, wy + 6, 4, 2, '#15803d');
  } else if (s1 > 0.22) {
    // Wild meadow fern & tiny yellow dandelion
    px(c, wx - 8, wy, 6, 3, '#15803d');
    px(c, wx - 6, wy - 3, 6, 3, '#22c55e');
    px(c, wx + 1, wy - 1, 6, 3, '#15803d');
    px(c, wx + 6, wy - 5, 3, 3, '#facc15');
  } else {
    // Floating meadow butterfly / sunlit pollen speck
    const bx = wx + Math.round(Math.cos(timeSec * 3 + wy) * 8);
    const by = wy - 6 + Math.round(Math.sin(timeSec * 5 + wx) * 4);
    px(c, bx, by, 3, 2, s2 > 0.5 ? '#fef08a' : '#bae6fd');
    px(c, bx + 2, by + 1, 2, 2, '#ffffff');
  }
}

function drawMidWildsDetail(c, wx, wy, s1, s2, timeSec) {
  if (s1 > 0.78) {
    // Mossy fallen hollow log with bracket mushrooms
    px(c, wx - 20, wy + 5, 40, 6, 'rgba(0,0,0,0.32)');
    px(c, wx - 20, wy - 4, 38, 12, '#3b2416');
    px(c, wx - 18, wy - 2, 34, 8, '#5c3a1a');
    px(c, wx - 18, wy - 2, 34, 2, '#784e27');
    // Hollow dark end
    px(c, wx + 14, wy - 2, 5, 8, '#1c1008');
    // Lush green moss & tiny amber shelf fungi
    px(c, wx - 12, wy - 4, 14, 4, '#15803d');
    px(c, wx - 10, wy - 4, 10, 2, '#4ade80');
    px(c, wx + 4, wy + 1, 6, 3, '#d97706');
    px(c, wx + 5, wy + 1, 4, 1, '#fde68a');
  } else if (s1 > 0.54) {
    // Weathered tree stump with concentric rings
    px(c, wx - 10, wy + 5, 22, 6, 'rgba(0,0,0,0.32)');
    px(c, wx - 9, wy - 6, 18, 14, '#3b2416');
    px(c, wx - 7, wy - 4, 14, 10, '#5c3a1a');
    px(c, wx - 8, wy - 8, 16, 6, '#b48a5a');
    px(c, wx - 5, wy - 7, 10, 4, '#d6b285');
    px(c, wx - 2, wy - 6, 4, 2, '#8c6239');
    px(c, wx - 11, wy + 2, 4, 4, '#15803d');
  } else if (s1 > 0.28) {
    // Wild berry bush
    px(c, wx - 12, wy + 4, 24, 6, 'rgba(0,0,0,0.28)');
    px(c, wx - 12, wy - 8, 24, 15, '#0d3b26');
    px(c, wx - 10, wy - 10, 20, 12, '#14532d');
    px(c, wx - 7, wy - 9, 14, 6, '#166534');
    const berry = s2 > 0.5 ? '#f43f5e' : '#38bdf8';
    px(c, wx - 6, wy - 5, 3, 3, berry);
    px(c, wx + 3, wy - 7, 3, 3, berry);
    px(c, wx + 1, wy - 2, 3, 3, berry);
  } else {
    const sway = Math.round(Math.sin(timeSec * 2 + wx) * 1);
    px(c, wx - 5 + sway, wy - 4, 2, 7, '#2dd4bf');
    px(c, wx + sway, wy - 6, 2, 9, '#10b981');
    px(c, wx + 5, wy - 2, 2, 5, '#047857');
  }
}

function drawDeepWildsDetail(c, wx, wy, s1, s2, timeSec) {
  if (s1 > 0.74) {
    // Giant stretched ground spiderweb with glistening dew & egg sac
    c.save();
    c.strokeStyle = 'rgba(226, 232, 240, 0.42)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(wx - 22, wy - 14); c.lineTo(wx + 22, wy + 14);
    c.moveTo(wx + 22, wy - 14); c.lineTo(wx - 22, wy + 14);
    c.moveTo(wx, wy - 18); c.lineTo(wx, wy + 18);
    c.moveTo(wx - 24, wy); c.lineTo(wx + 24, wy);
    c.stroke();
    c.beginPath(); c.ellipse(wx, wy, 10, 7, 0, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.ellipse(wx, wy, 18, 12, 0, 0, Math.PI * 2); c.stroke();
    c.restore();
    if (s2 > 0.45) {
      px(c, wx + 8, wy - 4, 7, 9, '#cbd5e1');
      px(c, wx + 9, wy - 3, 5, 5, '#f8fafc');
    }
  } else if (s1 > 0.48) {
    // Glowing forest mushroom ring & gnarled roots
    px(c, wx - 16, wy + 2, 32, 4, '#29170d');
    px(c, wx - 10, wy - 2, 5, 6, '#e2e8f0');
    px(c, wx - 13, wy - 6, 11, 5, '#dc2626');
    px(c, wx - 10, wy - 5, 2, 2, '#ffffff');
    px(c, wx - 5, wy - 4, 2, 2, '#ffffff');
    px(c, wx + 5, wy, 4, 5, '#cbd5e1');
    px(c, wx + 3, wy - 4, 8, 4, '#b91c1c');
    px(c, wx + 6, wy - 3, 2, 2, '#fef2f2');
  } else if (s1 > 0.25) {
    // Dark thorny brambles & ancient weathered skull
    px(c, wx - 12, wy - 2, 24, 5, '#1e293b');
    px(c, wx - 9, wy - 5, 18, 4, '#0f2922');
    if (s2 > 0.6) {
      px(c, wx + 8, wy + 1, 7, 6, '#cbd5e1');
      px(c, wx + 9, wy + 3, 2, 2, '#0f172a');
      px(c, wx + 12, wy + 3, 2, 2, '#0f172a');
    }
  } else {
    const glow = Math.sin(timeSec * 3.5 + wx) > 0;
    px(c, wx, wy - 3, 2, 2, glow ? '#a7f3d0' : '#059669');
  }
}

function drawStoneRuinsDetail(c, wx, wy, s1, s2, timeSec) {
  if (s1 > 0.74) {
    // Ancient cracked flagstones with pulsing arcane floor rune
    px(c, wx - 24, wy - 16, 48, 32, '#1e242b');
    px(c, wx - 22, wy - 14, 21, 14, '#3e4754');
    px(c, wx + 1, wy - 14, 21, 14, '#343c47');
    px(c, wx - 22, wy + 2, 18, 12, '#343c47');
    px(c, wx - 2, wy + 2, 24, 12, '#475261');
    // Chiseled top highlights
    px(c, wx - 22, wy - 14, 21, 2, '#64748b');
    px(c, wx - 2, wy + 2, 24, 2, '#64748b');
    // Faint glowing ancient rune in center
    const pulse = Math.sin(timeSec * 2.8 + wx * 0.05) > 0;
    px(c, wx - 4, wy - 4, 8, 8, '#1e293b');
    px(c, wx - 2, wy - 2, 4, 4, pulse ? '#38bdf8' : '#0284c7');
    // Moss creeping across corner
    px(c, wx - 20, wy + 8, 8, 4, '#15803d');
  } else if (s1 > 0.46) {
    // Fallen carved stone column drum & rubble
    px(c, wx - 16, wy + 6, 32, 6, 'rgba(0,0,0,0.34)');
    px(c, wx - 14, wy - 6, 28, 14, '#334155');
    px(c, wx - 12, wy - 5, 24, 10, '#64748b');
    px(c, wx - 12, wy - 5, 24, 3, '#94a3b8');
    px(c, wx - 6, wy - 4, 2, 10, '#475569');
    px(c, wx + 4, wy - 4, 2, 10, '#475569');
    px(c, wx + 15, wy + 3, 6, 5, '#475569');
    px(c, wx - 20, wy + 2, 5, 4, '#64748b');
  } else if (s1 > 0.22) {
    // Cracked mosaic tiles & overgrown ivy
    px(c, wx - 14, wy - 8, 13, 10, '#475569');
    px(c, wx + 2, wy - 4, 12, 9, '#334155');
    px(c, wx - 14, wy - 8, 13, 2, '#94a3b8');
    px(c, wx - 4, wy + 2, 10, 4, '#166534');
  } else {
    px(c, wx - 4, wy, 4, 3, '#64748b');
    px(c, wx + 4, wy - 3, 3, 3, '#475569');
  }
}

function drawCursedMarshDetail(c, wx, wy, s1, s2, timeSec) {
  if (s1 > 0.68) {
    // Bubbling toxic bog pool with glowing acid surface & rising bubbles
    px(c, wx - 28, wy - 14, 56, 28, '#0f170f');
    px(c, wx - 24, wy - 11, 48, 22, '#1f3318');
    px(c, wx - 18, wy - 8, 36, 16, '#365314');
    px(c, wx - 12, wy - 5, 24, 10, '#4d7c0f');
    const bPhase = Math.sin(timeSec * 4.5 + wx * 0.1);
    px(c, wx - 8, wy - 2 + (bPhase > 0 ? -1 : 0), 5, 5, '#a3e635');
    px(c, wx - 7, wy - 1 + (bPhase > 0 ? -1 : 0), 2, 2, '#ecfccb');
    if (bPhase < 0.2) {
      px(c, wx + 7, wy + 2, 4, 4, '#84cc16');
      px(c, wx + 8, wy + 3, 2, 1, '#f7fee7');
    }
  } else if (s1 > 0.42) {
    // Swaying swamp cattails, reeds & eerie floating will-o'-wisp
    const sway = Math.round(Math.sin(timeSec * 2.5 + wx) * 1.4);
    px(c, wx - 10, wy + 2, 20, 6, '#142214');
    px(c, wx - 7 + sway, wy - 14, 2, 18, '#365314');
    px(c, wx - 8 + sway, wy - 14, 4, 6, '#5c3a1a');
    px(c, wx - 1 + sway, wy - 10, 2, 14, '#4d7c0f');
    px(c, wx + 5 + sway, wy - 16, 2, 20, '#365314');
    px(c, wx + 4 + sway, wy - 15, 4, 6, '#713f12');
    if (s2 > 0.55) {
      const wyOff = Math.round(Math.sin(timeSec * 3.8 + wy) * 4);
      c.fillStyle = 'rgba(163, 230, 53, 0.22)';
      c.beginPath(); c.arc(wx + 14, wy - 14 + wyOff, 9, 0, Math.PI * 2); c.fill();
      px(c, wx + 13, wy - 15 + wyOff, 3, 3, '#d9f99d');
      px(c, wx + 14, wy - 14 + wyOff, 1, 1, '#ffffff');
    }
  } else if (s1 > 0.20) {
    // Half-sunken rotting boardwalk planks & crooked dead branch
    px(c, wx - 14, wy - 4, 28, 5, '#291f18');
    px(c, wx - 12, wy + 3, 22, 5, '#3b2416');
    px(c, wx - 10, wy - 4, 20, 1, '#5c3a1a');
    px(c, wx + 8, wy - 9, 3, 12, '#3b2416');
    px(c, wx + 10, wy - 8, 6, 2, '#291f18');
  } else {
    px(c, wx - 4, wy, 3, 4, '#65a30d');
    px(c, wx + 3, wy - 2, 2, 5, '#3f6212');
  }
}

// ============================================================================
// 4. MAINLAND WILDERNESS GROUND, CROSSROADS & CLIFF EDGES
// ============================================================================
export function drawMainlandWildernessGround(c, minX, minY, maxX, maxY, timeSec) {
  const mLeft = MAINLAND_RECT.x;
  const mTop = MAINLAND_RECT.y;
  const mRight = MAINLAND_RECT.x + MAINLAND_RECT.w;
  const mBottom = MAINLAND_RECT.y + MAINLAND_RECT.h;

  if (mRight < minX - 60 || mLeft > maxX + 60 || mBottom < minY - 60 || mTop > maxY + 60) return;

  const padMinX = Math.max(mLeft, Math.floor(minX));
  const padMinY = Math.max(mTop, Math.floor(minY));
  const padMaxX = Math.min(mRight, Math.ceil(maxX));
  const padMaxY = Math.min(mBottom, Math.ceil(maxY));

  // Base meadow floor
  px(c, padMinX, padMinY, padMaxX - padMinX, padMaxY - padMinY, '#1f5434');

  // Layer 1: Organic Multi-Biome Patches & Rich Environmental Details
  const cell = 96;
  const cxStart = Math.max(Math.floor(mLeft / cell), Math.floor(padMinX / cell) - 1);
  const cyStart = Math.max(Math.floor(mTop / cell), Math.floor(padMinY / cell) - 1);
  const cxEnd = Math.min(Math.floor(mRight / cell), Math.ceil(padMaxX / cell) + 1);
  const cyEnd = Math.min(Math.floor(mBottom / cell), Math.ceil(padMaxY / cell) + 1);

  const grassPal = ['#1d4f31', '#235e3b', '#276a42', '#19452a', '#2b7247'];
  const midPal = ['#174038', '#1b4a41', '#143831', '#1f5248', '#163d35'];
  const deepPal = ['#11251f', '#152e26', '#0e1f1a', '#18352c', '#10221c'];
  const ruinsPal = ['#2b3139', '#343b45', '#23282f', '#3c4450', '#1e2329'];
  const marshPal = ['#182219', '#202b1e', '#141b15', '#263122', '#1b251a'];

  const roadW = 64;
  const roadY = TOWN_CENTER.y - roadW / 2;
  const roadX = TOWN_CENTER.x - roadW / 2;

  for (let cy = cyStart; cy <= cyEnd; cy += 1) {
    for (let cx = cxStart; cx <= cxEnd; cx += 1) {
      const seed = hash2D(cx * 3.1, cy * 4.7);
      const seed2 = hash2D(cx * 6.3 + 5, cy * 2.9 + 11);
      const wx = cx * cell + cell / 2 + (hash2D(cx + 11, cy) - 0.5) * 52;
      const wy = cy * cell + cell / 2 + (hash2D(cx, cy + 17) - 0.5) * 52;
      if (wx < mLeft + 24 || wx > mRight - 24 || wy < mTop + 24 || wy > mBottom - 24) continue;

      // Safe Town draws its own manicured ground on top
      if (rectContains(SAFE_ZONE, wx, wy, -16)) continue;

      const dOut = distanceOutsideSafeZone(wx, wy);
      const isMarsh = dOut >= 1300;
      const isRuins = !isMarsh && dOut >= 820;
      const isDeep = !isMarsh && !isRuins && dOut >= 500;
      const isMid = !isMarsh && !isRuins && !isDeep && dOut >= 220;
      const pal = isMarsh ? marshPal : isRuins ? ruinsPal : isDeep ? deepPal : isMid ? midPal : grassPal;
      const col = pal[Math.floor(seed * pal.length) % pal.length];

      // Irregular multi-layered organic terrain patch
      const rx = 42 + seed * 36;
      const ry = 30 + seed2 * 30;
      px(c, wx - rx * 0.72, wy - ry, rx * 1.44, ry * 2, col);
      px(c, wx - rx, wy - ry * 0.68, rx * 2, ry * 1.36, col);

      // Keep road surface clear of foliage/props
      const onRoad =
        (wy >= roadY - 22 && wy <= roadY + roadW + 22) ||
        (wx >= roadX - 22 && wx <= roadX + roadW + 22);
      if (onRoad) continue;

      if (isMarsh) drawCursedMarshDetail(c, wx, wy, seed, seed2, timeSec);
      else if (isRuins) drawStoneRuinsDetail(c, wx, wy, seed, seed2, timeSec);
      else if (isDeep) drawDeepWildsDetail(c, wx, wy, seed, seed2, timeSec);
      else if (isMid) drawMidWildsDetail(c, wx, wy, seed, seed2, timeSec);
      else drawMeadowDetail(c, wx, wy, seed, seed2, timeSec);
    }
  }

  // Layer 2: Detailed Crossroads Highway (Wagon Tracks, Stepping Stones & Roadside Milestones)
  const rx = mLeft + 6;
  const ry = roadY;
  const vx = roadX;
  const vy = mTop + 6;

  // Dirt verge & curb shadows
  px(c, rx, ry - 5, MAINLAND_RECT.w - 12, roadW + 10, '#36271a');
  px(c, vx - 5, vy, roadW + 10, MAINLAND_RECT.h - 12, '#36271a');
  px(c, rx, ry, MAINLAND_RECT.w - 12, roadW, '#6b4f35');
  px(c, vx, vy, roadW, MAINLAND_RECT.h - 12, '#6b4f35');
  px(c, rx, ry + 7, MAINLAND_RECT.w - 12, roadW - 14, '#876747');
  px(c, vx + 7, vy, roadW - 14, MAINLAND_RECT.h - 12, '#876747');

  // Subtle cartwheel ruts running down the highway
  px(c, rx, ry + 16, MAINLAND_RECT.w - 12, 4, 'rgba(69, 44, 24, 0.45)');
  px(c, rx, ry + roadW - 20, MAINLAND_RECT.w - 12, 4, 'rgba(69, 44, 24, 0.45)');
  px(c, vx + 16, vy, 4, MAINLAND_RECT.h - 12, 'rgba(69, 44, 24, 0.45)');
  px(c, vx + roadW - 20, vy, 4, MAINLAND_RECT.h - 12, 'rgba(69, 44, 24, 0.45)');

  // Visible highway stepping stones & stone mile-markers
  if (ry + roadW + 30 >= minY && ry - 30 <= maxY) {
    const startX = Math.max(rx + 24, Math.floor(minX / 36) * 36);
    const endX = Math.min(mRight - 24, Math.ceil(maxX));
    for (let x = startX; x < endX; x += 36) {
      if (x >= SAFE_ZONE.x && x <= SAFE_ZONE.x + SAFE_ZONE.w) continue;
      const s = hash2D(x * 0.23, ry);
      px(c, x, ry + 10 + Math.floor(s * 30), 14, 8, s > 0.5 ? '#9c7c58' : '#7a5c3f');
      px(c, x + 2, ry + 10 + Math.floor(s * 30), 10, 2, '#b8966e');
      if (x % 360 === 0) {
        // Carved stone roadside milestone
        px(c, x, ry - 16, 10, 12, '#334155');
        px(c, x + 1, ry - 17, 8, 9, '#94a3b8');
        px(c, x + 2, ry - 15, 6, 2, '#e2e8f0');
      }
    }
  }
  if (vx + roadW + 30 >= minX && vx - 30 <= maxX) {
    const startY = Math.max(vy + 24, Math.floor(minY / 36) * 36);
    const endY = Math.min(mBottom - 24, Math.ceil(maxY));
    for (let y = startY; y < endY; y += 36) {
      if (y >= SAFE_ZONE.y && y <= SAFE_ZONE.y + SAFE_ZONE.h) continue;
      const s = hash2D(vx, y * 0.23);
      px(c, vx + 10 + Math.floor(s * 30), y, 10, 12, s > 0.5 ? '#9c7c58' : '#7a5c3f');
      px(c, vx + 11 + Math.floor(s * 30), y, 8, 2, '#b8966e');
      if (y % 360 === 0) {
        px(c, vx - 16, y, 10, 12, '#334155');
        px(c, vx - 15, y - 1, 8, 9, '#94a3b8');
        px(c, vx - 14, y + 1, 6, 2, '#e2e8f0');
      }
    }
  }

  // Layer 3: Mainland Towering Stratified Cliff Walls dropping into the Chasm
  drawCliffPlateauEdges(
    c,
    MAINLAND_RECT,
    minX,
    minY,
    maxX,
    maxY,
    {
      lipLight: '#365314',
      lipMid: '#1d2b1c',
      rimHighlight: '#94a3b8',
      rockTop: '#64748b',
      rockMid: '#475569',
      rockDark: '#2c3645',
      rockDeep: '#171d28',
      crackCol: '#090d16',
      vineCol: '#3f6212',
    },
    timeSec
  );
}

// ============================================================================
// 5. FIVE CUSTOM-THEMED GRAND BRIDGES SPANNING THE CLIFF CHASM
// ============================================================================
export function drawGrandBridges(c, minX, minY, maxX, maxY, timeSec) {
  for (const br of BRIDGES) {
    if (br.x + br.w < minX - 40 || br.x > maxX + 40 || br.y + br.h < minY - 40 || br.y > maxY + 40) continue;

    // Deep canyon shadow cast by the bridge span into the abyss below
    px(c, br.x - 10, br.y + 18, br.w + 20, br.h + 18, 'rgba(2, 6, 16, 0.70)');

    // Massive Stone Support Buttresses plunging down into the gorge (horizontal bridges)
    if (br.dir === 'horizontal') {
      const archCols = [br.x + 56, br.x + br.w / 2 - 14, br.x + br.w - 84];
      for (const ax of archCols) {
        px(c, ax, br.y + br.h - 4, 28, 34, '#1e293b');
        px(c, ax + 3, br.y + br.h - 2, 22, 28, '#334155');
        px(c, ax + 6, br.y + br.h, 8, 22, '#475569');
      }
    }

    // Outer bridge masonry rim
    px(c, br.x - 4, br.y - 4, br.w + 8, br.h + 8, '#0f172a');
    px(c, br.x, br.y, br.w, br.h, br.deck);

    // Biome-specific bridge deck craftsmanship
    if (br.dir === 'horizontal') {
      for (let x = br.x + 10; x < br.x + br.w - 10; x += 20) {
        px(c, x, br.y + 16, 16, br.h - 32, 'rgba(255, 255, 255, 0.07)');
        px(c, x + 16, br.y + 16, 4, br.h - 32, 'rgba(0, 0, 0, 0.32)');
        if (br.id === 'bridge_ashen') {
          // Glowing magma grates running down the Obsidian Lava Bridge
          const glow = Math.sin(timeSec * 4 + x * 0.05) > 0 ? '#f97316' : '#dc2626';
          px(c, x + 5, br.y + br.h / 2 - 12, 6, 24, '#18181b');
          px(c, x + 6, br.y + br.h / 2 - 10, 4, 20, glow);
        } else if (br.id === 'bridge_highlands') {
          // Dwarven inlaid center runway stripe
          px(c, x + 2, br.y + br.h / 2 - 4, 12, 8, 'rgba(251, 146, 60, 0.25)');
        }
      }
      // Heavy sculpted parapets top & bottom
      px(c, br.x, br.y, br.w, 16, '#1e293b');
      px(c, br.x, br.y + 2, br.w, 10, '#475569');
      px(c, br.x, br.y + 3, br.w, 4, br.trim);
      px(c, br.x, br.y + br.h - 16, br.w, 16, '#1e293b');
      px(c, br.x, br.y + br.h - 14, br.w, 10, '#475569');
      px(c, br.x, br.y + br.h - 12, br.w, 4, br.trim);
    } else {
      for (let y = br.y + 10; y < br.y + br.h - 10; y += 20) {
        px(c, br.x + 16, y, br.w - 32, 16, 'rgba(255, 255, 255, 0.07)');
        px(c, br.x + 16, y + 16, br.w - 32, 4, 'rgba(0, 0, 0, 0.32)');
        if (br.id === 'bridge_venomwood') {
          // Living emerald vines & cobwebs braided across planks
          px(c, br.x + 18, y + 6, 12, 3, '#22c55e');
          px(c, br.x + br.w - 30, y + 10, 12, 3, '#16a34a');
        } else if (br.id === 'bridge_frozen') {
          // Reflective ice sheen stripes
          px(c, br.x + 36, y + 4, br.w - 72, 4, 'rgba(224, 242, 254, 0.28)');
        } else if (br.id === 'bridge_mire') {
          // Purple rune markings on weathered swamp timber
          px(c, br.x + br.w / 2 - 8, y + 5, 16, 4, 'rgba(192, 132, 252, 0.25)');
        }
      }
      // Heavy sculpted parapets left & right
      px(c, br.x, br.y, 16, br.h, '#1e293b');
      px(c, br.x + 2, br.y, 10, br.h, '#475569');
      px(c, br.x + 3, br.y, 4, br.h, br.trim);
      px(c, br.x + br.w - 16, br.y, 16, br.h, '#1e293b');
      px(c, br.x + br.w - 14, br.y, 10, br.h, '#475569');
      px(c, br.x + br.w - 12, br.y, 4, br.h, br.trim);
    }

    // 4 Corner Gate Pillars with Animated Biome-Colored Braziers
    const flicker = Math.sin(timeSec * 9.5 + br.x) > 0;
    const pillars = [
      [br.x + 2, br.y + 2],
      [br.x + br.w - 20, br.y + 2],
      [br.x + 2, br.y + br.h - 20],
      [br.x + br.w - 20, br.y + br.h - 20],
    ];
    for (const [pxPos, pyPos] of pillars) {
      c.fillStyle = `${br.color}36`;
      c.beginPath();
      c.arc(pxPos + 9, pyPos + 9, 28, 0, Math.PI * 2);
      c.fill();
      px(c, pxPos, pyPos, 18, 18, '#0f172a');
      px(c, pxPos + 2, pyPos + 2, 14, 14, '#334155');
      px(c, pxPos + 3, pyPos + 3, 12, 3, '#94a3b8');
      px(c, pxPos + 5, pyPos + 5, 8, 8, br.color);
      px(c, pxPos + 6, pyPos + (flicker ? 4 : 5), 6, 6, '#fef08a');
      px(c, pxPos + 8, pyPos + (flicker ? 5 : 6), 2, 3, '#ffffff');
    }
  }
}
