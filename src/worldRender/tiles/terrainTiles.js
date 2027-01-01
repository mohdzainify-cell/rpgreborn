// Stage 1: Modular 32x32 Pixel-Art Terrain Tile Atlas (Cached Offscreen Canvases)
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

function drawBaseGrass(g, base, mid, dark, light, seed) {
  dot(g, 0, 0, 32, 32, base);
  // Subtle organic pixel dither (seamless across 32x32 edges)
  for (let y = 0; y < 32; y += 2) {
    for (let x = 0; x < 32; x += 2) {
      const h = hash2D(x * 0.37 + seed * 11.3, y * 0.53 + seed * 7.1);
      if (h > 0.78) dot(g, x, y, 2, 2, mid);
      else if (h < 0.16) dot(g, x, y, 2, 2, dark);
      else if (h > 0.68 && h < 0.73) dot(g, x, y, 2, 1, light);
    }
  }
  // Small crisp pixel grass blades
  for (let i = 0; i < 6; i += 1) {
    const bx = 2 + Math.floor(hash2D(seed + i * 3.1, i * 5.7) * 26);
    const by = 4 + Math.floor(hash2D(i * 4.3, seed + i * 2.9) * 24);
    dot(g, bx, by, 1, 3, dark);
    dot(g, bx + 1, by - 1, 1, 4, mid);
    dot(g, bx + 2, by + 1, 1, 2, light);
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

  const main = [0, 1, 2, 3].map((s) =>
    makeTile((g) => drawBaseGrass(g, '#1f5432', '#26633b', '#174227', '#2f7546', s + 1))
  );

  const dark = [0, 1].map((s) =>
    makeTile((g) => drawBaseGrass(g, '#184428', '#1f5432', '#11331d', '#26633b', s + 21))
  );

  const light = [0, 1].map((s) =>
    makeTile((g) => drawBaseGrass(g, '#256139', '#2e7545', '#1d4f2e', '#3c8a54', s + 41))
  );

  const flowers = [
    makeTile((g) => {
      drawBaseGrass(g, '#1f5432', '#26633b', '#174227', '#2f7546', 61);
      drawFlowerPixel(g, 8, 10, '#f8fafc', '#facc15');
      drawFlowerPixel(g, 19, 18, '#f8fafc', '#facc15');
      drawFlowerPixel(g, 24, 9, '#fde047', '#ca8a04');
    }),
    makeTile((g) => {
      drawBaseGrass(g, '#1f5432', '#26633b', '#174227', '#2f7546', 62);
      drawFlowerPixel(g, 10, 14, '#f43f5e', '#1e293b');
      drawFlowerPixel(g, 22, 11, '#38bdf8', '#e0f2fe');
      drawFlowerPixel(g, 16, 24, '#f43f5e', '#1e293b');
    }),
    makeTile((g) => {
      drawBaseGrass(g, '#256139', '#2e7545', '#1d4f2e', '#3c8a54', 63);
      drawFlowerPixel(g, 9, 20, '#c084fc', '#fef08a');
      drawFlowerPixel(g, 21, 13, '#fde047', '#a16207');
      drawFlowerPixel(g, 14, 8, '#f8fafc', '#facc15');
    }),
  ];

  const stones = [0, 1].map((s) =>
    makeTile((g) => {
      drawBaseGrass(g, '#1f5432', '#26633b', '#174227', '#2f7546', s + 81);
      const sx = s === 0 ? 9 : 16;
      const sy = s === 0 ? 14 : 10;
      dot(g, sx - 1, sy + 3, 8, 3, 'rgba(0,0,0,0.22)');
      dot(g, sx, sy, 6, 4, '#57534e');
      dot(g, sx + 1, sy, 4, 2, '#a8a29e');
      dot(g, sx + 9, sy + 5, 4, 3, '#44403c');
      dot(g, sx + 10, sy + 5, 2, 1, '#78716c');
    })
  );

  const dirt = [0, 1].map((s) =>
    makeTile((g) => {
      drawBaseGrass(g, '#1f5432', '#26633b', '#174227', '#2f7546', s + 101);
      dot(g, 6, 9, 18, 12, 'rgba(101, 74, 48, 0.42)');
      dot(g, 9, 11, 12, 8, 'rgba(128, 96, 64, 0.36)');
      dot(g, 12, 13, 4, 2, '#78716c');
    })
  );

  atlasCache = { main, dark, light, flowers, stones, dirt };
  return atlasCache;
}

/**
 * Renders the modular 32x32 pixel-art grass terrain over Safe Town.
 * Strictly culled to the active camera viewport (minX..maxX, minY..maxY).
 */
export function drawModularSafeTownTerrain(c, minX, minY, maxX, maxY, safeZone) {
  const atlas = ensureTerrainAtlas();
  const sz = safeZone;

  const tx0 = Math.max(Math.floor(sz.x / TILE_SIZE), Math.floor(minX / TILE_SIZE) - 1);
  const ty0 = Math.max(Math.floor(sz.y / TILE_SIZE), Math.floor(minY / TILE_SIZE) - 1);
  const tx1 = Math.min(Math.ceil((sz.x + sz.w) / TILE_SIZE), Math.ceil(maxX / TILE_SIZE) + 1);
  const ty1 = Math.min(Math.ceil((sz.y + sz.h) / TILE_SIZE), Math.ceil(maxY / TILE_SIZE) + 1);

  for (let ty = ty0; ty < ty1; ty += 1) {
    const wy = ty * TILE_SIZE;
    for (let tx = tx0; tx < tx1; tx += 1) {
      const wx = tx * TILE_SIZE;
      const h1 = hash2D(tx * 1.37, ty * 2.19);
      const h2 = hash2D(ty * 1.91, tx * 2.73);
      const zone = hash2D(Math.floor(tx / 4) * 2.31, Math.floor(ty / 4) * 1.79);

      let tile;
      if (h1 > 0.87 && zone > 0.38) {
        tile = atlas.flowers[Math.floor(h2 * atlas.flowers.length) % atlas.flowers.length];
      } else if (h1 < 0.08) {
        tile = atlas.stones[Math.floor(h2 * atlas.stones.length) % atlas.stones.length];
      } else if (h1 > 0.78 && h1 <= 0.83 && zone < 0.35) {
        tile = atlas.dirt[Math.floor(h2 * atlas.dirt.length) % atlas.dirt.length];
      } else if (zone > 0.68) {
        tile = atlas.light[Math.floor(h2 * atlas.light.length) % atlas.light.length];
      } else if (zone < 0.24) {
        tile = atlas.dark[Math.floor(h2 * atlas.dark.length) % atlas.dark.length];
      } else {
        tile = atlas.main[Math.floor(h2 * atlas.main.length) % atlas.main.length];
      }

      c.drawImage(tile, wx, wy);
    }
  }
}
