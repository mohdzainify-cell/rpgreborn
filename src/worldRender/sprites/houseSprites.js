// Dedicated 2.5D Pixel-Art Medieval House Sprites (Cached Offscreen Canvases)
// Preserves exact 112x72 ground footprint & Y-sorting while rendering tall 2.5D roofs & rich detail.

const SPRITE_W = 164;
const SPRITE_H = 148;
// Anchor offset so the 112x72 ground footprint aligns at (ox, oy) inside the sprite
const OX = 14;
const OY = 64;

const spriteCache = new Map();

function p(g, x, y, w, h, col) {
  g.fillStyle = col;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function hash(a, b) {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function drawLeafCluster(g, cx, cy, seed) {
  const cols = ['#14532d', '#15803d', '#16a34a', '#22c55e', '#4ade80'];
  p(g, cx - 2, cy - 1, 5, 4, cols[0]);
  p(g, cx - 1, cy - 2, 4, 4, cols[1]);
  p(g, cx, cy - 1, 3, 2, cols[2 + (seed % 2)]);
  if (seed % 3 === 0) p(g, cx + 1, cy - 2, 1, 1, cols[4]);
}

function drawBarrel(g, bx, by) {
  p(g, bx - 1, by + 11, 12, 4, 'rgba(0,0,0,0.28)');
  p(g, bx, by + 1, 10, 12, '#29170e');
  p(g, bx + 1, by + 2, 8, 10, '#6b3e26');
  p(g, bx + 2, by + 2, 2, 10, '#8c5a32');
  p(g, bx + 6, by + 2, 2, 10, '#4a2816');
  // Iron hoops
  p(g, bx, by + 4, 10, 2, '#334155');
  p(g, bx + 1, by + 4, 4, 1, '#64748b');
  p(g, bx, by + 9, 10, 2, '#334155');
  // Top lid
  p(g, bx + 1, by, 8, 3, '#4a2816');
  p(g, bx + 2, by + 1, 6, 1, '#9a6338');
}

function drawRedTwoStoryHouse(g, w, h) {
  const x = OX;
  const y = OY;
  const baseY = y + h;

  // 1. Deep 2.5D ambient & directional ground shadow
  p(g, x - 7, baseY - 6, w + 26, 16, 'rgba(0,0,0,0.34)');
  p(g, x - 4, baseY - 3, w + 18, 10, 'rgba(0,0,0,0.22)');
  p(g, x + w - 2, y - 6, 12, h + 6, 'rgba(0,0,0,0.22)');

  // 2. LOWER STORY: Hand-laid 2.5D Cobblestone Masonry (y+36 .. baseY)
  const lowY = y + 36;
  const lowH = baseY - lowY;
  p(g, x + 4, lowY, w - 8, lowH, '#292624'); // dark mortar outline
  p(g, x + 6, lowY + 1, w - 12, lowH - 2, '#4a4743'); // mortar bed

  // Individually shaded rounded cobblestones
  for (let row = 0; row < 5; row += 1) {
    const sy = lowY + 2 + row * 7;
    if (sy >= baseY - 3) break;
    const off = (row % 2) * 5;
    for (let sx = x + 7 + off; sx < x + w - 13; sx += 11) {
      const rnd = hash(sx, sy);
      const sw = rnd > 0.5 ? 9 : 8;
      const sh = Math.min(6, baseY - sy - 2);
      const body = rnd > 0.66 ? '#7d7a73' : rnd > 0.33 ? '#6b6862' : '#5e5b56';
      p(g, sx, sy, sw, sh, '#3a3835');
      p(g, sx + 1, sy, sw - 2, sh - 1, body);
      p(g, sx + 1, sy, sw - 3, 1, '#a39f96'); // top light edge
      p(g, sx + 1, sy + sh - 2, sw - 2, 1, '#44403c'); // bottom bevel
    }
  }

  // Stone foundation plinth at ground contact
  p(g, x + 4, baseY - 4, w - 8, 4, '#33302d');
  p(g, x + 5, baseY - 3, w - 10, 2, '#57534e');

  // Heavy cast shadow from upper wooden overhang onto stone wall
  p(g, x + 5, lowY, w - 10, 6, 'rgba(0,0,0,0.42)');
  p(g, x + 5, lowY + 6, w - 10, 2, 'rgba(0,0,0,0.18)');

  // Heavy corner wooden/stone support pilasters
  p(g, x + 4, lowY, 6, lowH, '#2e1a10');
  p(g, x + 5, lowY, 4, lowH, '#5c3a1a');
  p(g, x + 6, lowY, 1, lowH, '#784e27');
  p(g, x + w - 10, lowY, 6, lowH, '#2e1a10');
  p(g, x + w - 9, lowY, 4, lowH, '#5c3a1a');

  // Left arched wooden shuttered window
  const lwX = x + 16, lwY = lowY + 9;
  p(g, lwX - 1, lwY - 1, 20, 20, '#292524'); // stone frame shadow
  p(g, lwX, lwY, 18, 18, '#3b2416');
  p(g, lwX + 2, lwY + 1, 14, 15, '#9a6338');
  p(g, lwX + 2, lwY + 1, 14, 2, '#b87a4b'); // highlight
  p(g, lwX + 8, lwY + 1, 2, 15, '#3b2416'); // center seam
  for (let sl = lwY + 4; sl < lwY + 15; sl += 3) {
    p(g, lwX + 2, sl, 6, 1, '#6b3e26');
    p(g, lwX + 10, sl, 6, 1, '#6b3e26');
  }
  p(g, lwX - 2, lwY + 17, 22, 3, '#78716c'); // protruding stone sill
  p(g, lwX - 1, lwY + 17, 20, 1, '#d6d3d1');

  // Right recessed wooden plank door with iron ring handle & stone frame
  const dX = x + w - 44, dY = lowY + 6, dW = 22, dH = lowH - 6;
  p(g, dX - 2, dY - 2, dW + 4, dH + 2, '#33302d');
  p(g, dX - 1, dY - 1, dW + 2, dH + 1, '#78716c'); // stone arch surround
  p(g, dX, dY, dW, dH, '#29170e'); // recessed doorway
  p(g, dX + 2, dY + 2, dW - 4, dH - 2, '#6b3e26');
  // Vertical planks
  p(g, dX + 6, dY + 2, 1, dH - 2, '#4a2816');
  p(g, dX + 11, dY + 2, 1, dH - 2, '#4a2816');
  p(g, dX + 16, dY + 2, 1, dH - 2, '#4a2816');
  // Plank highlights
  p(g, dX + 3, dY + 2, 1, dH - 2, '#8c5a32');
  p(g, dX + 12, dY + 2, 1, dH - 2, '#8c5a32');
  // Iron hinges & ring handle
  p(g, dX + 2, dY + 7, 5, 2, '#1e293b');
  p(g, dX + 2, dY + 20, 5, 2, '#1e293b');
  p(g, dX + 14, dY + 15, 4, 4, '#334155');
  p(g, dX + 15, dY + 16, 2, 2, '#e2e8f0');

  // 3-step 2.5D protruding stone staircase in front of door
  const stX = dX - 5, stY = baseY - 2;
  p(g, stX - 1, stY, 34, 12, 'rgba(0,0,0,0.30)');
  p(g, stX, stY - 1, 32, 11, '#44403c');
  // Step 1 (top)
  p(g, stX + 2, stY, 28, 3, '#a8a29e');
  p(g, stX + 2, stY, 28, 1, '#d6d3d1');
  // Step 2 (middle)
  p(g, stX + 1, stY + 4, 30, 3, '#94908a');
  p(g, stX + 1, stY + 4, 30, 1, '#cbd5e1');
  // Step 3 (bottom)
  p(g, stX, stY + 8, 32, 2, '#78716c');

  // Ceramic clay jar beside door
  p(g, dX - 12, baseY - 11, 8, 11, '#3f3b36');
  p(g, dX - 11, baseY - 10, 6, 9, '#d6d3d1');
  p(g, dX - 10, baseY - 9, 2, 7, '#f5f5f4');
  p(g, dX - 11, baseY - 12, 6, 2, '#78716c');
  p(g, dX - 10, baseY - 11, 4, 1, '#292524');

  // Climbing green ivy vines up right stone corner
  for (let i = 0; i < 7; i += 1) {
    drawLeafCluster(g, x + w - 13 + ((i % 2) * 3 - 1), baseY - 4 - i * 5, i);
  }

  // 3. WHITE CLOTH SIDE-AWNING ON WOODEN POSTS (right side, true 2.5D depth)
  const awX = x + w - 4;
  const awY = lowY - 6;
  // Ground shadow under awning
  p(g, awX, lowY + 4, 26, 30, 'rgba(0,0,0,0.24)');
  // Barrel & crate tucked underneath awning
  drawBarrel(g, awX + 2, lowY + 12);
  p(g, awX + 13, lowY + 18, 9, 9, '#451a03');
  p(g, awX + 14, lowY + 19, 7, 7, '#92400e');
  // Wooden support posts
  p(g, awX + 20, awY + 2, 4, 34, '#2e1a10');
  p(g, awX + 21, awY + 2, 2, 32, '#784e27');
  p(g, awX + 20, awY, 5, 3, '#a16207');
  // Draped white/cream cloth canopy with sagging folds
  p(g, awX - 2, awY + 1, 24, 16, '#94a3b8');
  p(g, awX - 1, awY + 2, 22, 13, '#e2e8f0');
  p(g, awX, awY + 3, 18, 9, '#f8fafc');
  // Cloth fold shadows
  p(g, awX + 4, awY + 11, 14, 2, '#cbd5e1');
  p(g, awX - 1, awY + 14, 22, 2, '#64748b');

  // 4. UPPER STORY: Dark-Wood Plank Facade (y+4 .. y+36)
  const upY = y + 4;
  const upH = 32;
  p(g, x + 3, upY, w - 6, upH, '#26140c');
  p(g, x + 5, upY + 1, w - 10, upH - 2, '#6b3e26');
  // Horizontal timber planks with subtle grain variation
  for (let py = upY + 4; py < upY + upH - 2; py += 5) {
    p(g, x + 5, py, w - 10, 1, '#4a2816');
    p(g, x + 5, py + 1, w - 10, 1, '#7d4a2d');
  }
  // Protruding horizontal floor divider beam (2.5D overhang lip)
  p(g, x + 2, lowY - 4, w - 4, 5, '#26140c');
  p(g, x + 3, lowY - 3, w - 6, 3, '#8c5a32');
  p(g, x + 3, lowY - 3, w - 6, 1, '#b87a4b');
  // Corner timber posts
  p(g, x + 4, upY, 6, upH, '#26140c');
  p(g, x + 5, upY, 4, upH, '#5c3a1a');
  p(g, x + w - 10, upY, 6, upH, '#26140c');
  p(g, x + w - 9, upY, 4, upH, '#5c3a1a');
  // Deep cast shadow from overhanging roof eaves
  p(g, x + 4, upY, w - 8, 7, 'rgba(0,0,0,0.44)');
  p(g, x + 4, upY + 7, w - 8, 2, 'rgba(0,0,0,0.20)');

  // Upper Left: Closed slatted wooden shutters
  const ulX = x + 17, ulY = upY + 10;
  p(g, ulX, ulY, 18, 15, '#26140c');
  p(g, ulX + 2, ulY + 1, 14, 13, '#a1683a');
  p(g, ulX + 8, ulY + 1, 2, 13, '#26140c');
  for (let sl = ulY + 4; sl < ulY + 13; sl += 3) {
    p(g, ulX + 2, sl, 6, 1, '#5c3a1a');
    p(g, ulX + 10, sl, 6, 1, '#5c3a1a');
  }
  p(g, ulX - 1, ulY + 14, 20, 2, '#4a2816');

  // Upper Right: Open multi-pane blue window with hinged wooden shutters
  const urX = x + w - 50, urY = upY + 10;
  p(g, urX, urY, 32, 15, '#26140c');
  // Left shutter
  p(g, urX + 1, urY + 1, 7, 13, '#a1683a');
  p(g, urX + 2, urY + 4, 5, 1, '#5c3a1a');
  p(g, urX + 2, urY + 8, 5, 1, '#5c3a1a');
  p(g, urX + 2, urY + 11, 5, 1, '#5c3a1a');
  // Right shutter
  p(g, urX + 24, urY + 1, 7, 13, '#a1683a');
  p(g, urX + 25, urY + 4, 5, 1, '#5c3a1a');
  p(g, urX + 25, urY + 8, 5, 1, '#5c3a1a');
  p(g, urX + 25, urY + 11, 5, 1, '#5c3a1a');
  // Multi-pane glass center
  p(g, urX + 9, urY + 1, 14, 13, '#1e3a8a');
  p(g, urX + 10, urY + 2, 12, 11, '#2563eb');
  p(g, urX + 10, urY + 2, 12, 4, '#60a5fa');
  p(g, urX + 11, urY + 3, 4, 2, '#bfdbfe');
  p(g, urX + 15, urY + 1, 2, 13, '#3b2316');
  p(g, urX + 9, urY + 7, 14, 2, '#3b2316');
  p(g, urX - 1, urY + 14, 34, 2, '#4a2816');

  // 5. TALL 2.5D OVERHANGING RED TERRACOTTA SHINGLE ROOF (y-52 .. y+8)
  const roofTop = y - 52;
  const roofH = 60;
  p(g, x - 6, roofTop, w + 12, roofH, '#2e0707');

  // 6 staggered rows of individually beveled terracotta tiles
  for (let row = 0; row < 6; row += 1) {
    const ry = roofTop + 5 + row * 9;
    const off = (row % 2) * 5;
    for (let tx = x - 4 + off; tx < x + w + 2; tx += 10) {
      const tw = Math.min(9, x + w + 4 - tx);
      const rnd = hash(tx, ry);
      const baseTile = rnd > 0.65 ? '#c82820' : rnd > 0.3 ? '#b0201a' : '#961914';
      const hiTile = rnd > 0.5 ? '#ef4444' : '#dc2626';
      p(g, tx, ry, tw, 8, '#3b0a0a');
      p(g, tx + 1, ry, tw - 1, 7, baseTile);
      p(g, tx + 1, ry, tw - 2, 2, hiTile); // top tile lip highlight
      p(g, tx + 1, ry + 6, tw - 1, 1, '#5c1111'); // bottom tile shadow
    }
    // Horizontal shadow line under each shingle course
    p(g, x - 4, ry + 8, w + 8, 1, '#3b0a0a');
  }

  // Top ridge cap with terracotta ridge tiles
  p(g, x - 5, roofTop + 1, w + 10, 5, '#450a0a');
  p(g, x - 4, roofTop + 2, w + 8, 3, '#dc2626');
  for (let rx = x - 2; rx < x + w + 2; rx += 8) {
    p(g, rx, roofTop + 2, 5, 2, '#f87171');
  }

  // Bottom roof eave fascia trim
  p(g, x - 6, roofTop + roofH - 3, w + 12, 3, '#450a0a');
  p(g, x - 5, roofTop + roofH - 2, w + 10, 1, '#7f1d1d');
}

function drawBluePlasterHouse(g, w, h) {
  const x = OX;
  const y = OY;
  const baseY = y + h;

  // 1. Deep 2.5D ground & right-side cast shadow
  p(g, x - 6, baseY - 6, w + 16, 15, 'rgba(0,0,0,0.34)');
  p(g, x + w - 2, y - 4, 10, h + 4, 'rgba(0,0,0,0.22)');

  // 2. CREAM PLASTER WALLS & COBBLESTONE FOUNDATION (y+12 .. baseY)
  const wallY = y + 12;
  const wallH = baseY - wallY;
  p(g, x + 4, wallY, w - 8, wallH, '#2e1a10');
  p(g, x + 6, wallY + 1, w - 12, wallH - 3, '#e8ddc7');

  // Subtle weathered plaster mottling
  for (let py = wallY + 6; py < baseY - 10; py += 6) {
    for (let px0 = x + 10; px0 < x + w - 14; px0 += 12) {
      if (hash(px0, py) > 0.6) p(g, px0, py, 8, 4, '#ddd0b6');
    }
  }

  // Stone foundation band at base
  p(g, x + 6, baseY - 8, w - 12, 6, '#57534e');
  p(g, x + 6, baseY - 8, w - 12, 2, '#8c857b');
  for (let sx = x + 8; sx < x + w - 12; sx += 10) {
    p(g, sx, baseY - 7, 1, 5, '#3f3d3a');
  }

  // Deep eave shadow from overhanging blue roof
  p(g, x + 6, wallY + 1, w - 12, 7, 'rgba(0,0,0,0.38)');
  p(g, x + 6, wallY + 8, w - 12, 2, 'rgba(0,0,0,0.16)');

  // Heavy dark-oak timber framing posts
  for (const tx of [x + 6, x + 43, x + w - 11]) {
    p(g, tx, wallY + 1, 5, wallH - 3, '#3b2316');
    p(g, tx + 1, wallY + 1, 3, wallH - 3, '#6b4226');
    p(g, tx + 1, wallY + 1, 1, wallH - 3, '#8c5a32');
  }

  // Arched wooden front door (left) + stone step
  const dX = x + 15, dY = wallY + 22, dW = 20, dH = wallH - 24;
  p(g, dX - 1, dY - 1, dW + 2, dH + 1, '#3b2316');
  p(g, dX, dY, dW, dH, '#5c3a1a');
  p(g, dX + 2, dY + 2, dW - 4, dH - 2, '#784e27');
  p(g, dX + 7, dY + 2, 1, dH - 2, '#4a2816');
  p(g, dX + 12, dY + 2, 1, dH - 2, '#4a2816');
  p(g, dX + 14, dY + 16, 3, 3, '#d4b464');
  // Stone door step
  p(g, dX - 2, baseY - 2, dW + 4, 6, '#57534e');
  p(g, dX - 1, baseY - 1, dW + 2, 3, '#a8a29e');

  // Wrought-iron wall lantern housing beside door
  p(g, x + 36, wallY + 20, 6, 10, '#1e293b');
  p(g, x + 37, wallY + 22, 4, 6, '#f59e0b');
  p(g, x + 38, wallY + 23, 2, 3, '#fef08a');

  // Three arched multi-pane blue windows (right side)
  for (const wx of [x + 53, x + 72, x + 91]) {
    p(g, wx, wallY + 18, 14, 21, '#4a2816');
    p(g, wx + 1, wallY + 19, 12, 19, '#784e27');
    p(g, wx + 2, wallY + 20, 10, 16, '#1e40af');
    p(g, wx + 3, wallY + 21, 8, 6, '#3b82f6');
    p(g, wx + 3, wallY + 21, 3, 3, '#93c5fd');
    // Mullions
    p(g, wx + 6, wallY + 20, 2, 16, '#4a2816');
    p(g, wx + 2, wallY + 27, 10, 2, '#4a2816');
    // Sill
    p(g, wx - 1, wallY + 38, 16, 2, '#78716c');
  }

  // Front flower boxes & potted plants
  p(g, x + 53, baseY - 10, 15, 7, '#78350f');
  p(g, x + 54, baseY - 14, 13, 5, '#15803d');
  p(g, x + 56, baseY - 15, 3, 3, '#f97316');
  p(g, x + 61, baseY - 14, 3, 3, '#facc15');
  p(g, x + 84, baseY - 10, 16, 7, '#1e3a8a');
  p(g, x + 85, baseY - 14, 14, 5, '#16a34a');
  p(g, x + 88, baseY - 15, 3, 3, '#facc15');
  p(g, x + 94, baseY - 14, 3, 3, '#f8fafc');

  // Climbing corner ivy on right timber post
  for (let i = 0; i < 6; i += 1) {
    drawLeafCluster(g, x + w - 10 + ((i % 2) * 2 - 1), baseY - 5 - i * 6, i + 2);
  }

  // 3. TALL 2.5D OVERHANGING COBALT-BLUE SHINGLE ROOF (y-44 .. y+15)
  const roofTop = y - 44;
  const roofH = 59;
  p(g, x - 6, roofTop, w + 12, roofH, '#0f172a');

  // 6 staggered rows of beveled cobalt-blue tiles
  for (let row = 0; row < 6; row += 1) {
    const ry = roofTop + 5 + row * 9;
    const off = (row % 2) * 5;
    for (let tx = x - 4 + off; tx < x + w + 2; tx += 10) {
      const tw = Math.min(9, x + w + 4 - tx);
      const rnd = hash(tx + 17, ry);
      const baseTile = rnd > 0.65 ? '#2563eb' : rnd > 0.3 ? '#1d4ed8' : '#1e40af';
      const hiTile = rnd > 0.5 ? '#60a5fa' : '#3b82f6';
      p(g, tx, ry, tw, 8, '#0f172a');
      p(g, tx + 1, ry, tw - 1, 7, baseTile);
      p(g, tx + 1, ry, tw - 2, 2, hiTile);
      p(g, tx + 1, ry + 6, tw - 1, 1, '#172554');
    }
    p(g, x - 4, ry + 8, w + 8, 1, '#0f172a');
  }

  // Mossy green weathered roof tiles (matching reference)
  for (const [mx, my] of [[x + 22, roofTop + 14], [x + 76, roofTop + 23], [x + 48, roofTop + 32]]) {
    p(g, mx, my, 9, 7, '#14532d');
    p(g, mx + 1, my, 7, 5, '#15803d');
    p(g, mx + 1, my, 6, 2, '#22c55e');
  }

  // Top ridge cap & bottom eave trim
  p(g, x - 5, roofTop + 1, w + 10, 5, '#172554');
  p(g, x - 4, roofTop + 2, w + 8, 3, '#3b82f6');
  for (let rx = x - 2; rx < x + w + 2; rx += 8) {
    p(g, rx, roofTop + 2, 5, 2, '#93c5fd');
  }
  p(g, x - 6, roofTop + roofH - 3, w + 12, 3, '#0f172a');
  p(g, x - 5, roofTop + roofH - 2, w + 10, 1, '#1e3a8a');
}

function getHouseSprite(isBlueStyle, w, h) {
  const key = `${isBlueStyle ? 'blue' : 'red'}_${w}x${h}`;
  if (spriteCache.has(key)) return spriteCache.get(key);
  const cv = document.createElement('canvas');
  cv.width = SPRITE_W;
  cv.height = SPRITE_H;
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  if (isBlueStyle) drawBluePlasterHouse(g, w, h);
  else drawRedTwoStoryHouse(g, w, h);
  spriteCache.set(key, cv);
  return cv;
}

export function drawMedievalHouse25D(c, x, y, w = 112, h = 72, isBlueStyle = false, timeSec = 0) {
  const sprite = getHouseSprite(isBlueStyle, w, h);
  c.drawImage(sprite, Math.round(x - OX), Math.round(y - OY));

  // Subtle live warm glow on the blue-cottage wall lantern
  if (isBlueStyle) {
    const lx = Math.round(x + 39);
    const ly = Math.round(y + 36);
    const pulse = 0.14 + 0.03 * Math.sin(timeSec * 6 + x);
    c.save();
    c.fillStyle = `rgba(251, 191, 36, ${pulse.toFixed(2)})`;
    c.beginPath();
    c.arc(lx, ly, 14, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
}
