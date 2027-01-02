// Dedicated 2.5D Pixel-Art Garden Sprites (Cached Offscreen Canvases)
// Replaces flat rectangles with detailed raised flower beds, vegetable patches,
// 2.5D post-and-rail fences, and weathered flagstone walkways.

const cache = new Map();

function p(g, x, y, w, h, col) {
  g.fillStyle = col;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function hash(a, b) {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function makeCanvas(w, h, drawFn) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  drawFn(g);
  return cv;
}

// --- 1. 2.5D RAISED FLOWER BED ---
function getFlowerBedSprite(w, c1, c2) {
  const key = `fb_${w}_${c1}_${c2}`;
  if (cache.has(key)) return cache.get(key);

  const h = 22;
  const cv = makeCanvas(w + 6, h + 6, (g) => {
    const ox = 3, oy = 3;
    // Soft ground drop shadow
    p(g, ox - 2, oy + 4, w + 4, h - 2, 'rgba(0,0,0,0.28)');

    // Stone-and-timber raised border (2.5D front lip)
    p(g, ox, oy, w, h - 3, '#292524');
    p(g, ox + 1, oy + 1, w - 2, h - 5, '#57534e');
    // Top rim highlight & stone joints
    p(g, ox + 1, oy + 1, w - 2, 2, '#a8a29e');
    for (let sx = ox + 8; sx < ox + w - 4; sx += 10) {
      p(g, sx, oy + 1, 1, 3, '#292524');
      p(g, sx, oy + h - 7, 1, 4, '#292524');
    }
    // Front 2.5D vertical stone face
    p(g, ox, oy + h - 6, w, 4, '#3f3b36');
    p(g, ox + 1, oy + h - 5, w - 2, 2, '#6b655d');

    // Rich dark tilled loam soil inside
    const ix = ox + 3, iy = oy + 4, iw = w - 6, ih = h - 10;
    p(g, ix, iy, iw, ih, '#2e1a10');
    p(g, ix + 1, iy + 1, iw - 2, ih - 2, '#452818');
    for (let sx = ix + 2; sx < ix + iw - 2; sx += 4) {
      for (let sy = iy + 1; sy < iy + ih - 2; sy += 3) {
        if (hash(sx, sy) > 0.55) p(g, sx, sy, 2, 1, '#5c3a1a');
      }
    }

    // Lush layered foliage & distinct multi-pixel flowers
    for (let fx = ix + 4; fx < ix + iw - 5; fx += 9) {
      const rnd = hash(fx, w);
      const fy = iy + 2 + (rnd > 0.5 ? 0 : 2);
      // Leafy bush mound
      p(g, fx - 3, fy + 2, 8, 5, '#0d3b26');
      p(g, fx - 2, fy + 1, 7, 4, '#15803d');
      p(g, fx - 1, fy, 5, 3, '#16a34a');
      p(g, fx, fy, 3, 1, '#4ade80');

      // Flower cluster (alternating c1 & c2 with centers)
      const col = (Math.floor(fx / 9) % 2 === 0) ? c1 : c2;
      p(g, fx, fy - 2, 3, 3, col);
      p(g, fx + 1, fy - 1, 1, 1, '#fef9c3');
      if (rnd > 0.35) {
        p(g, fx + 3, fy + 1, 3, 2, col);
        p(g, fx + 4, fy + 1, 1, 1, '#ffffff');
      }
    }
  });

  cache.set(key, cv);
  return cv;
}

export function drawDetailedFlowerBed(c, x, y, w, c1, c2) {
  const sp = getFlowerBedSprite(w, c1, c2);
  c.drawImage(sp, Math.round(x - 3), Math.round(y - 5));
}

// --- 2. 2.5D RAISED VEGETABLE PATCH ---
function getVegPatchSprite(w, h) {
  const key = `vp_${w}x${h}`;
  if (cache.has(key)) return cache.get(key);

  const cv = makeCanvas(w + 6, h + 8, (g) => {
    const ox = 3, oy = 4;
    // Drop shadow
    p(g, ox - 2, oy + 4, w + 4, h, 'rgba(0,0,0,0.28)');

    // 2.5D Timber planter frame
    p(g, ox, oy, w, h, '#26140c');
    p(g, ox + 1, oy + 1, w - 2, h - 2, '#6b3e26');
    p(g, ox + 1, oy + 1, w - 2, 2, '#9a6338'); // top highlight
    // Front 2.5D plank face
    p(g, ox + 1, oy + h - 4, w - 2, 3, '#4a2816');
    // Corner timber pegs
    for (const [cx, cy] of [[ox, oy], [ox + w - 4, oy], [ox, oy + h - 5], [ox + w - 4, oy + h - 5]]) {
      p(g, cx, cy, 4, 5, '#3b2316');
      p(g, cx + 1, cy + 1, 2, 2, '#b87a4b');
    }

    // Furrowed dark soil interior
    const ix = ox + 3, iy = oy + 3, iw = w - 6, ih = h - 7;
    p(g, ix, iy, iw, ih, '#3b2416');
    p(g, ix + 1, iy + 1, iw - 2, ih - 2, '#4f3220');

    // Soil furrows & varied pixel crops (cabbages, carrots, staked tomatoes)
    let rowIdx = 0;
    for (let ry = iy + 3; ry < iy + ih - 4; ry += 7) {
      p(g, ix + 2, ry + 2, iw - 4, 2, '#2e1a10'); // furrow shadow
      p(g, ix + 2, ry, iw - 4, 2, '#6b442a');     // soil ridge

      for (let cx = ix + 4; cx < ix + iw - 6; cx += 9) {
        if (rowIdx % 3 === 0) {
          // Leafy green cabbage
          p(g, cx, ry - 2, 6, 5, '#14532d');
          p(g, cx + 1, ry - 2, 4, 4, '#22c55e');
          p(g, cx + 2, ry - 1, 2, 2, '#86efac');
        } else if (rowIdx % 3 === 1) {
          // Orange carrot peeking out with feathery green top
          p(g, cx + 1, ry, 4, 2, '#ea580c');
          p(g, cx + 2, ry, 2, 1, '#fb923c');
          p(g, cx + 1, ry - 3, 1, 3, '#15803d');
          p(g, cx + 3, ry - 4, 1, 4, '#22c55e');
          p(g, cx + 4, ry - 2, 1, 2, '#16a34a');
        } else {
          // Staked red tomato vine
          p(g, cx + 2, ry - 5, 1, 7, '#784e27');
          p(g, cx, ry - 3, 5, 4, '#15803d');
          p(g, cx + 1, ry - 2, 2, 2, '#ef4444');
          p(g, cx + 3, ry - 4, 2, 2, '#dc2626');
        }
      }
      rowIdx += 1;
    }
  });

  cache.set(key, cv);
  return cv;
}

export function drawDetailedVegPatch(c, x, y, w, h) {
  const sp = getVegPatchSprite(w, h);
  c.drawImage(sp, Math.round(x - 3), Math.round(y - 4));
}

// --- 3. 2.5D POST-AND-RAIL WOODEN GARDEN FENCE ---
export function drawDetailedFenceH(c, x0, x1, y, minX, minY, maxX, maxY) {
  if (x1 < minX - 16 || x0 > maxX + 16 || y + 18 < minY || y - 10 > maxY) return;
  const len = Math.max(0, x1 - x0);
  if (len <= 0) return;

  // Ground shadow beneath fence
  p(c, x0 - 1, y + 10, len + 4, 4, 'rgba(0,0,0,0.26)');

  // Double horizontal wooden rails with top bevel & bottom shadow
  p(c, x0, y + 3, len, 3, '#3b2316');
  p(c, x0, y + 3, len, 1, '#8c5a32');
  p(c, x0, y + 8, len, 3, '#3b2316');
  p(c, x0, y + 8, len, 1, '#784e27');

  // Chunky 2.5D fence posts every 14px with caps, grain & base grass tufts
  for (let px0 = x0; px0 <= x1; px0 += 14) {
    p(c, px0 - 1, y - 2, 6, 15, '#26140c');
    p(c, px0, y - 1, 4, 13, '#6b3e26');
    p(c, px0, y - 1, 2, 12, '#8c5a32');
    // Rounded sunlit post cap
    p(c, px0, y - 2, 4, 2, '#b87a4b');
    p(c, px0 + 1, y - 2, 2, 1, '#d6a472');
    // Iron nail dots on rails
    p(c, px0 + 1, y + 4, 1, 1, '#1e293b');
    p(c, px0 + 1, y + 9, 1, 1, '#1e293b');
    // Occasional grass tuft hugging post base
    if (hash(px0, y) > 0.45) {
      p(c, px0 - 2, y + 10, 2, 3, '#14532d');
      p(c, px0 + 4, y + 11, 2, 2, '#16a34a');
    }
  }
}

// --- 4. WEATHERED FLAGSTONE WALKWAY ---
export function drawDetailedFlagstone(c, x, y, w = 14, h = 9, seed = 0) {
  const rnd = hash(x + seed, y);
  // Recessed grass/mortar shadow
  p(c, x - 1, y + 1, w + 2, h + 1, 'rgba(0,0,0,0.24)');
  p(c, x, y, w, h, '#3f3b36');
  const tone = rnd > 0.65 ? '#9c9486' : rnd > 0.3 ? '#8b8375' : '#78716c';
  p(c, x + 1, y + 1, w - 2, h - 2, tone);
  // Top-left beveled light edge
  p(c, x + 1, y + 1, w - 3, 2, '#c2bab0');
  // Subtle crack or moss speck
  if (rnd > 0.72) p(c, x + 3, y + 4, 4, 1, '#4a463f');
  else if (rnd < 0.22) p(c, x + w - 4, y + h - 3, 3, 2, '#3f6212');
}
