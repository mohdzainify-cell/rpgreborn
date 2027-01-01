// Stage 1 (Repaired): Seamless 32x32 Pixel-Art Grass Tile Atlas (Zero Square Seams)
import { hash2D } from '../../renderWorldObjects.js';

export const TILE_SIZE = 32;

let atlasCache = null;

function makeTile(drawFn) {
  const cv = document.createElement('canvas');
  cv.width = TILE_SIZE;
  cv.height = TILE_SIZE;
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  drawFn(g);
  return cv;
}

function dot(g, x, y, w, h, col) {
  g.fillStyle = col;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// Every tile shares the exact same continuous base color (#1f5432) so tile edges are invisible
function drawSeamlessGrass(g, seed) {
  dot(g, 0, 0, 32, 32, '#1f5432');

  // Subtle interior pixel dithering (kept soft so tiles blend continuously)
  for (let y = 0; y < 32; y += 2) {
    for (let x = 0; x < 32; x += 2) {
      const h = hash2D(x * 0.41 + seed * 13.7, y * 0.59 + seed * 7.3);
      if (h > 0.84) dot(g, x, y, 2, 2, '#245e38');
      else if (h < 0.14) dot(g, x, y, 2, 2, '#1a492b');
      else if (h > 0.72 && h < 0.76) dot(g, x, y, 2, 1, '#2b6b40');
    }
  }

  // Crisp pixel grass blades
  for (let i = 0; i < 5; i += 1) {
    const bx = 3 + Math.floor(hash2D(seed + i * 3.1, i * 5.7) * 24);
    const by = 4 + Math.floor(hash2D(i * 4.3, seed + i * 2.9) * 22);
    dot(g, bx, by, 1, 3, '#174227');
    dot(g, bx + 1, by - 1, 1, 4, '#26633b');
    if (i % 2 === 0) dot(g, bx + 2, by + 1, 1, 2, '#2f7546');
  }
}

function drawFlowerPixel(g, fx, fy, petal, center) {
  dot(g, fx, fy + 1, 1, 3, '#14532d');
  dot(g, fx - 1, fy + 2, 1, 1, '#16a34a');
  dot(g, fx, fy - 1, 1, 3, petal);
  dot(g, fx - 1, fy, 3, 1, petal);
  dot(g, fx, fy, 1, 1, center);
}

function ensureTerrainAtlas() {
  if (atlasCache) return atlasCache;

  const main = [0, 1, 2, 3, 4, 5].map((s) =>
    makeTile((g) => drawSeamlessGrass(g, s + 1))
  );

  const flowers = [
    makeTile((g) => {
      drawSeamlessGrass(g, 61);
      drawFlowerPixel(g, 9, 11, '#f8fafc', '#facc15');
      drawFlowerPixel(g, 20, 19, '#f8fafc', '#facc15');
      drawFlowerPixel(g, 23, 10, '#fde047', '#ca8a04');
    }),
    makeTile((g) => {
      drawSeamlessGrass(g, 62);
      drawFlowerPixel(g, 11, 15, '#f43f5e', '#1e293b');
      drawFlowerPixel(g, 21, 12, '#38bdf8', '#e0f2fe');
      drawFlowerPixel(g, 16, 23, '#f43f5e', '#1e293b');
    }),
    makeTile((g) => {
      drawSeamlessGrass(g, 63);
      drawFlowerPixel(g, 10, 20, '#c084fc', '#fef08a');
      drawFlowerPixel(g, 21, 14, '#fde047', '#a16207');
    }),
  ];

  const stones = [0, 1].map((s) =>
    makeTile((g) => {
      drawSeamlessGrass(g, s + 81);
      const sx = s === 0 ? 10 : 16;
      const sy = s === 0 ? 14 : 11;
      dot(g, sx - 1, sy + 3, 7, 2, 'rgba(0,0,0,0.20)');
      dot(g, sx, sy, 5, 4, '#57534e');
      dot(g, sx + 1, sy, 3, 2, '#a8a29e');
      dot(g, sx + 8, sy + 4, 3, 2, '#44403c');
    })
  );

  atlasCache = { main, flowers, stones };
  return atlasCache;
}

/**
 * Renders continuous, seamless 32x32 pixel-art grass clipped strictly to SAFE_ZONE.
 * Must be called BEFORE Colosseum, AFK Platform, Perimeter Fence, Roads, and Plaza.
 */
export function drawModularSafeTownTerrain(c, minX, minY, maxX, maxY, safeZone) {
  const atlas = ensureTerrainAtlas();
  const sz = safeZone;

  const tx0 = Math.max(Math.floor(sz.x / TILE_SIZE), Math.floor(minX / TILE_SIZE) - 1);
  const ty0 = Math.max(Math.floor(sz.y / TILE_SIZE), Math.floor(minY / TILE_SIZE) - 1);
  const tx1 = Math.min(Math.ceil((sz.x + sz.w) / TILE_SIZE), Math.ceil(maxX / TILE_SIZE) + 1);
  const ty1 = Math.min(Math.ceil((sz.y + sz.h) / TILE_SIZE), Math.ceil(maxY / TILE_SIZE) + 1);

  c.save();
  c.beginPath();
  c.rect(sz.x, sz.y, sz.w, sz.h);
  c.clip();

  for (let ty = ty0; ty < ty1; ty += 1) {
    const wy = ty * TILE_SIZE;
    for (let tx = tx0; tx < tx1; tx += 1) {
      const wx = tx * TILE_SIZE;
      const h1 = hash2D(tx * 1.37, ty * 2.19);
      const h2 = hash2D(ty * 1.91, tx * 2.73);

      let tile;
      if (h1 > 0.89) {
        tile = atlas.flowers[Math.floor(h2 * atlas.flowers.length) % atlas.flowers.length];
      } else if (h1 < 0.07) {
        tile = atlas.stones[Math.floor(h2 * atlas.stones.length) % atlas.stones.length];
      } else {
        tile = atlas.main[Math.floor(h2 * atlas.main.length) % atlas.main.length];
      }

      c.drawImage(tile, wx, wy);
    }
  }

  c.restore();
}
