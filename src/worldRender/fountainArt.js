import { PLAZA_FOUNTAIN } from '../gameData.js';
import { hash2D, px } from '../renderWorldObjects.js';
import { drawFountainUplight } from './lighting.js';

export const FOUNTAIN_MOSAIC_RADIUS = 162;
export const FOUNTAIN_BASIN_RX = 62;
export const FOUNTAIN_BASIN_RY = 46;

// Solid collider box covering the fountain stone basin (leaves clean walking space at SPAWN_POS y+46)
export const FOUNTAIN_BASIN_COLLIDER = {
  x: PLAZA_FOUNTAIN.x - 56,
  y: PLAZA_FOUNTAIN.y - 38,
  w: 112,
  h: 76,
};

let mosaicTileCanvas = null;

function drawRadialTesseraRing(c, cx, cy, rInner, rOuter, count, palette, mortar = '#3f3833') {
  c.save();
  // Dark mortar bed underneath the radial bricks
  c.fillStyle = mortar;
  c.beginPath();
  c.arc(cx, cy, rOuter + 1, 0, Math.PI * 2);
  c.arc(cx, cy, Math.max(0, rInner - 1), 0, Math.PI * 2, true);
  c.fill();

  const step = (Math.PI * 2) / count;
  const gap = 0.014;
  for (let i = 0; i < count; i += 1) {
    const a0 = i * step + gap;
    const a1 = (i + 1) * step - gap;
    const col = palette[Math.floor(hash2D(i * 3.7, rOuter * 0.31) * palette.length) % palette.length];
    c.fillStyle = col;
    c.beginPath();
    c.arc(cx, cy, rOuter - 0.6, a0, a1);
    c.arc(cx, cy, rInner + 0.6, a1, a0, true);
    c.closePath();
    c.fill();

    // Subtle stone bevel highlight on top-left lit edge
    if (hash2D(i * 5.1, rInner) > 0.45) {
      c.strokeStyle = 'rgba(255, 250, 240, 0.22)';
      c.lineWidth = 0.8;
      c.beginPath();
      c.arc(cx, cy, rOuter - 1.2, a0 + 0.005, a1 - 0.005);
      c.stroke();
    }
  }
  c.restore();
}

/**
 * Pre-renders the ornate concentric stone mosaic plaza once onto an offscreen canvas
 * so it draws in a single ultra-fast GPU call at 60fps.
 */
function ensureMosaicTileCanvas() {
  if (mosaicTileCanvas) return mosaicTileCanvas;

  const size = FOUNTAIN_MOSAIC_RADIUS * 2 + 24;
  const cx = size / 2;
  const cy = size / 2;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const c = off.getContext('2d');

  // 0. Irregular pale limestone & travertine outer cobbles framing the circular mosaic
  const outerCobblePal = ['#ddd7cc', '#cfc8bb', '#e6e1d7', '#c2baa9', '#d6cfc2', '#b9b09f'];
  c.fillStyle = '#5c554c';
  c.beginPath();
  c.arc(cx, cy, FOUNTAIN_MOSAIC_RADIUS + 6, 0, Math.PI * 2);
  c.fill();

  for (let ring = 0; ring < 2; ring += 1) {
    const rMid = FOUNTAIN_MOSAIC_RADIUS - 2 + ring * 5;
    const count = 58 + ring * 10;
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + ring * 0.05;
      const sx = cx + Math.cos(a) * rMid;
      const sy = cy + Math.sin(a) * rMid;
      const sw = 7 + Math.floor(hash2D(i * 2.3, ring + 1) * 5);
      const sh = 6 + Math.floor(hash2D(i * 4.1, ring + 7) * 4);
      c.save();
      c.translate(sx, sy);
      c.rotate(a + (hash2D(i, ring) - 0.5) * 0.35);
      c.fillStyle = outerCobblePal[Math.floor(hash2D(i * 7.3, ring) * outerCobblePal.length) % outerCobblePal.length];
      c.fillRect(-sw / 2, -sh / 2, sw, sh);
      c.strokeStyle = '#6b6359';
      c.lineWidth = 0.8;
      c.strokeRect(-sw / 2, -sh / 2, sw, sh);
      c.restore();
    }
  }

  // 1. Outer pale travertine trim tessera ring (r: 148..156)
  drawRadialTesseraRing(c, cx, cy, 148, 156, 86, ['#e2dcd1', '#d4cdc0', '#c7bfb1', '#eae5dc'], '#524b43');

  // 2. Outer slate-grey ornamental band (r: 124..148) with 12 golden-ochre diamonds & white triangles
  c.fillStyle = '#4e5857';
  c.beginPath();
  c.arc(cx, cy, 148, 0, Math.PI * 2);
  c.arc(cx, cy, 124, 0, Math.PI * 2, true);
  c.fill();

  const outerCount = 12;
  const goldPal = ['#e2c086', '#cfa05e', '#d9b478', '#c08f4c', '#e8cfa0'];
  const slatePal = ['#5c6866', '#465150', '#677471', '#515c5a'];

  for (let i = 0; i < outerCount; i += 1) {
    const aCenter = (i / outerCount) * Math.PI * 2;
    const aNext = ((i + 0.5) / outerCount) * Math.PI * 2;

    // Dark slate faceted filler triangles between diamonds
    for (const side of [-1, 1]) {
      const aMid = aCenter + side * ((Math.PI * 2) / outerCount) * 0.28;
      c.fillStyle = slatePal[(i + (side > 0 ? 1 : 0)) % slatePal.length];
      c.beginPath();
      c.moveTo(cx + Math.cos(aCenter) * 147, cy + Math.sin(aCenter) * 147);
      c.lineTo(cx + Math.cos(aMid) * 147, cy + Math.sin(aMid) * 147);
      c.lineTo(cx + Math.cos(aMid) * 125, cy + Math.sin(aMid) * 125);
      c.closePath();
      c.fill();
      c.strokeStyle = '#333b3a';
      c.lineWidth = 0.8;
      c.stroke();
    }

    // Crisp white inward & outward accent triangles flanking each diamond
    c.fillStyle = '#f6f3ec';
    c.beginPath();
    c.moveTo(cx + Math.cos(aNext) * 146, cy + Math.sin(aNext) * 146);
    c.lineTo(cx + Math.cos(aNext - 0.1) * 126, cy + Math.sin(aNext - 0.1) * 126);
    c.lineTo(cx + Math.cos(aNext + 0.1) * 126, cy + Math.sin(aNext + 0.1) * 126);
    c.closePath();
    c.fill();
    c.strokeStyle = '#3d4544';
    c.lineWidth = 0.9;
    c.stroke();

    // Rotated warm golden-ochre diamond tile
    const dx = cx + Math.cos(aCenter) * 136;
    const dy = cy + Math.sin(aCenter) * 136;
    c.save();
    c.translate(dx, dy);
    c.rotate(aCenter + Math.PI / 4);
    c.fillStyle = goldPal[i % goldPal.length];
    c.fillRect(-7.5, -7.5, 15, 15);
    // Marble vein highlight across the golden tile
    c.fillStyle = 'rgba(255, 248, 232, 0.34)';
    c.fillRect(-6, -5, 12, 3);
    c.strokeStyle = '#3b332c';
    c.lineWidth = 1.1;
    c.strokeRect(-7.5, -7.5, 15, 15);
    c.restore();
  }

  // 3. Narrow pale-stone divider ring (r: 117..124)
  drawRadialTesseraRing(c, cx, cy, 117, 124, 74, ['#dcd6ca', '#cec7b9', '#e5e0d5', '#c2baa9'], '#49423b');

  // 4. Wide outer radial warm-taupe/brown stone brick band (r: 95..117)
  drawRadialTesseraRing(
    c,
    cx,
    cy,
    95,
    117,
    66,
    ['#8d7c73', '#7d6d65', '#9a8980', '#706058', '#87756c', '#918077'],
    '#463d37'
  );

  // 5. 12-point crisp white starburst triangle ring (r: 76..95) on dark slate
  c.fillStyle = '#4f5a58';
  c.beginPath();
  c.arc(cx, cy, 95, 0, Math.PI * 2);
  c.arc(cx, cy, 76, 0, Math.PI * 2, true);
  c.fill();

  const starTris = 12;
  for (let i = 0; i < starTris; i += 1) {
    const a0 = (i / starTris) * Math.PI * 2;
    const a1 = ((i + 1) / starTris) * Math.PI * 2;
    const aMid = (a0 + a1) / 2;

    // White outward-pointing triangle
    c.fillStyle = '#f8f6f0';
    c.beginPath();
    c.moveTo(cx + Math.cos(aMid) * 94, cy + Math.sin(aMid) * 94);
    c.lineTo(cx + Math.cos(a0 + 0.04) * 77, cy + Math.sin(a0 + 0.04) * 77);
    c.lineTo(cx + Math.cos(a1 - 0.04) * 77, cy + Math.sin(a1 - 0.04) * 77);
    c.closePath();
    c.fill();
    c.strokeStyle = '#3d4544';
    c.lineWidth = 1;
    c.stroke();

    // Subtle mortar divider on the dark slate inverted triangle
    c.strokeStyle = '#363f3e';
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(cx + Math.cos(a0) * 76, cy + Math.sin(a0) * 76);
    c.lineTo(cx + Math.cos(a0) * 95, cy + Math.sin(a0) * 95);
    c.stroke();
  }

  // 6. Inner radial taupe-brown brick band (r: 60..76)
  drawRadialTesseraRing(
    c,
    cx,
    cy,
    60,
    76,
    50,
    ['#8b7a71', '#7a6a62', '#97867c', '#6d5e57', '#86756d'],
    '#433a34'
  );

  // 7. Innermost crisp cream/white tessera border (r: 54..60)
  drawRadialTesseraRing(c, cx, cy, 54, 60, 42, ['#f4f1ea', '#e5dfd3', '#dad2c4', '#ffffff'], '#4c453e');

  // 8. Center 8-Pointed Woven Compass Star Medallion (r: 0..54, visible beneath the clear pool water!)
  c.fillStyle = '#4e5957';
  c.beginPath();
  c.arc(cx, cy, 54, 0, Math.PI * 2);
  c.fill();

  const petals = 8;
  for (let i = 0; i < petals; i += 1) {
    const a = (i / petals) * Math.PI * 2;
    const aMid = ((i + 0.5) / petals) * Math.PI * 2;

    // Outer warm banded cream/ochre tilted square between petals
    const sx = cx + Math.cos(aMid) * 35;
    const sy = cy + Math.sin(aMid) * 35;
    c.save();
    c.translate(sx, sy);
    c.rotate(aMid + Math.PI / 4);
    c.fillStyle = i % 2 === 0 ? '#e3c794' : '#d2ab6c';
    c.fillRect(-10, -10, 20, 20);
    c.fillStyle = 'rgba(255, 250, 236, 0.35)';
    c.fillRect(-9, -6, 18, 4);
    c.strokeStyle = '#3b332c';
    c.lineWidth = 1.2;
    c.strokeRect(-10, -10, 20, 20);
    c.restore();

    // Inner elongated brown & gold star petal
    c.fillStyle = i % 2 === 0 ? '#8c693b' : '#6c5346';
    c.beginPath();
    c.moveTo(cx, cy);
    c.lineTo(cx + Math.cos(a - 0.24) * 24, cy + Math.sin(a - 0.24) * 24);
    c.lineTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44);
    c.lineTo(cx + Math.cos(a + 0.24) * 24, cy + Math.sin(a + 0.24) * 24);
    c.closePath();
    c.fill();
    c.strokeStyle = '#332b24';
    c.lineWidth = 1.1;
    c.stroke();
  }

  mosaicTileCanvas = off;
  return off;
}

/**
 * Draws the circular mosaic plaza floor centered at PLAZA_FOUNTAIN.
 */
export function drawFountainMosaicPlaza(c, minX, minY, maxX, maxY) {
  const fx = PLAZA_FOUNTAIN.x;
  const fy = PLAZA_FOUNTAIN.y;
  const r = FOUNTAIN_MOSAIC_RADIUS + 14;
  if (fx + r < minX || fx - r > maxX || fy + r < minY || fy - r > maxY) return;

  const off = ensureMosaicTileCanvas();
  c.drawImage(off, Math.round(fx - off.width / 2), Math.round(fy - off.height / 2));
}

/**
 * Draws the Grand Illuminated Multi-Jet Water Fountain:
 * - Sculpted circular stone basin + dark reflective pool with visible underwater mosaic & glinting sunken coins
 * - Underwater golden uplight fan shafts + water surface reflection streaks (non-circular!)
 * - 12 graceful arching outer parabolic water jets + splash foam rings
 * - 1 towering central vertical water geyser with foamy crest & mist droplets
 */
export function drawGrandWaterFountain(c, timeSec, fountainStats = null) {
  const fx = Math.round(PLAZA_FOUNTAIN.x);
  const fy = Math.round(PLAZA_FOUNTAIN.y);
  const rx = FOUNTAIN_BASIN_RX;
  const ry = FOUNTAIN_BASIN_RY;
  const nozzleY = fy - 2;
  const totalCoins = Number(fountainStats?.totalCoins || 0);

  c.save();

  // 1. Soft architectural cast shadow beneath stone basin rim
  c.fillStyle = 'rgba(0, 0, 0, 0.36)';
  c.beginPath();
  c.ellipse(fx, fy + 8, rx + 9, ry + 8, 0, 0, Math.PI * 2);
  c.fill();

  // 2. Sculpted Multi-Tier Stone Basin Outer Wall & Beveled Rim
  c.fillStyle = '#334155';
  c.beginPath();
  c.ellipse(fx, fy + 5, rx + 6, ry + 5, 0, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = '#64748b';
  c.beginPath();
  c.ellipse(fx, fy, rx + 5, ry + 4, 0, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = '#cbd5e1';
  c.beginPath();
  c.ellipse(fx, fy - 1, rx + 3, ry + 2, 0, 0, Math.PI * 2);
  c.fill();

  // Carved stone rim joints around coping
  c.strokeStyle = '#475569';
  c.lineWidth = 1.2;
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    c.beginPath();
    c.moveTo(fx + Math.cos(a) * (rx - 4), fy + Math.sin(a) * (ry - 3));
    c.lineTo(fx + Math.cos(a) * (rx + 5), fy + Math.sin(a) * (ry + 4));
    c.stroke();
  }

  // 3. Deep Reflective Midnight-Teal Water Pool
  const waterGrad = c.createRadialGradient(fx, fy - 4, 6, fx, fy, rx - 3);
  waterGrad.addColorStop(0, '#1e3a4c');
  waterGrad.addColorStop(0.55, '#0f2738');
  waterGrad.addColorStop(1, '#081824');
  c.fillStyle = waterGrad;
  c.beginPath();
  c.ellipse(fx, fy, rx - 4, ry - 4, 0, 0, Math.PI * 2);
  c.fill();

  // Subtle underwater compass mosaic peek-through
  c.save();
  c.beginPath();
  c.ellipse(fx, fy, rx - 5, ry - 5, 0, 0, Math.PI * 2);
  c.clip();
  const mosaic = ensureMosaicTileCanvas();
  c.globalAlpha = 0.22;
  c.drawImage(mosaic, Math.round(fx - mosaic.width / 2), Math.round(fy - mosaic.height / 2));
  c.globalAlpha = 1;

  // Sunken Glinting Gold Coins resting on the pool floor (scales with lifetime donations!)
  const visibleCoins = Math.min(48, 8 + Math.floor(Math.sqrt(Math.max(0, totalCoins)) * 1.4));
  for (let i = 0; i < visibleCoins; i += 1) {
    const a = hash2D(i * 4.3, 19.7) * Math.PI * 2;
    const dist = 0.24 + hash2D(i * 7.1, 3.3) * 0.64;
    const cxPos = Math.round(fx + Math.cos(a) * (rx - 10) * dist);
    const cyPos = Math.round(fy + Math.sin(a) * (ry - 9) * dist);
    const glint = Math.sin(timeSec * 4.2 + i * 1.7) > 0.72;
    px(c, cxPos - 1, cyPos - 1, 3, 2, glint ? '#fef9c3' : '#eab308');
    if (glint) px(c, cxPos, cyPos - 2, 1, 4, '#ffffff');
  }

  // Animated Concentric Water Ripples
  for (let rIdx = 0; rIdx < 3; rIdx += 1) {
    const prog = (timeSec * 0.42 + rIdx / 3) % 1;
    const rRx = 12 + prog * (rx - 16);
    const rRy = 9 + prog * (ry - 13);
    c.strokeStyle = `rgba(186, 230, 253, ${(0.34 * (1 - prog)).toFixed(3)})`;
    c.lineWidth = 1.2;
    c.beginPath();
    c.ellipse(fx, fy, rRx, rRy, 0, 0, Math.PI * 2);
    c.stroke();
  }

  // 4. Underwater Golden Uplight Plume & Water Reflection Streaks
  drawFountainUplight(c, fx, nozzleY, 102, 58, timeSec);
  c.restore();

  // 5. Central Brass & Stone Nozzle Pedestal with 4 Warm Underwater LED Uplights
  c.fillStyle = '#1e293b';
  c.beginPath();
  c.ellipse(fx, nozzleY + 1, 13, 8, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#92400e';
  c.beginPath();
  c.ellipse(fx, nozzleY, 10, 6, 0, 0, Math.PI * 2);
  c.fill();
  for (const [lx, ly] of [[-7, 1], [7, 1], [-3, 3], [3, 3]]) {
    px(c, fx + lx - 1, nozzleY + ly - 1, 3, 2, '#fef08a');
    px(c, fx + lx, nozzleY + ly - 1, 1, 1, '#ffffff');
  }

  // 6. 12 Graceful Parabolic Arching Outer Water Jets (Rear half first, then Central Geyser, then Front half)
  const jetCount = 12;
  const drawJet = (i) => {
    const a = (i / jetCount) * Math.PI * 2 + 0.14;
    const landX = fx + Math.cos(a) * (rx * 0.72);
    const landY = fy + Math.sin(a) * (ry * 0.7);
    const pulse = Math.sin(timeSec * 5.8 + i * 0.9) * 3;
    const ctrlX = fx + Math.cos(a) * (rx * 0.34);
    const ctrlY = nozzleY - 56 - pulse + Math.sin(a) * 6;

    // Warm golden lower arc -> silvery-white misting outer arc
    const jetGrad = c.createLinearGradient(fx, nozzleY, landX, landY);
    jetGrad.addColorStop(0, 'rgba(254, 243, 199, 0.92)');
    jetGrad.addColorStop(0.32, 'rgba(251, 191, 36, 0.78)');
    jetGrad.addColorStop(0.68, 'rgba(224, 242, 254, 0.62)');
    jetGrad.addColorStop(1, 'rgba(240, 249, 255, 0.25)');

    c.strokeStyle = jetGrad;
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(fx + Math.cos(a) * 3, nozzleY - 1);
    c.quadraticCurveTo(ctrlX, ctrlY, landX, landY);
    c.stroke();

    // Fine bright filament stream inside each arc
    c.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(fx + Math.cos(a) * 2, nozzleY - 2);
    c.quadraticCurveTo(ctrlX, ctrlY - 2, landX, landY);
    c.stroke();

    // Animated water droplets flying along the parabola
    for (let d = 0; d < 3; d += 1) {
      const t = (timeSec * 1.15 + i * 0.19 + d / 3) % 1;
      const omt = 1 - t;
      const dx = omt * omt * fx + 2 * omt * t * ctrlX + t * t * landX;
      const dy = omt * omt * nozzleY + 2 * omt * t * ctrlY + t * t * landY;
      px(c, Math.round(dx), Math.round(dy), 2, 2, t < 0.4 ? '#fef08a' : '#f0f9ff');
    }

    // White aerated splash foam ring where each jet hits the pool
    const spPulse = (timeSec * 2.4 + i * 0.37) % 1;
    c.fillStyle = `rgba(224, 242, 254, ${(0.55 - spPulse * 0.35).toFixed(3)})`;
    c.beginPath();
    c.ellipse(landX, landY, 5 + spPulse * 7, 2.5 + spPulse * 3.5, 0, 0, Math.PI * 2);
    c.fill();
    px(c, Math.round(landX - 2), Math.round(landY - 1), 4, 2, '#ffffff');
  };

  // Draw rear outer jets (sin(a) < 0)
  for (let i = 0; i < jetCount; i += 1) {
    const a = (i / jetCount) * Math.PI * 2 + 0.14;
    if (Math.sin(a) < 0) drawJet(i);
  }

  // 7. Towering Central Vertical Water Geyser (tall dense illuminated column!)
  const geyserH = 98 + Math.sin(timeSec * 7.4) * 5;
  const geyserGrad = c.createLinearGradient(fx, nozzleY, fx, nozzleY - geyserH);
  geyserGrad.addColorStop(0, 'rgba(255, 251, 235, 0.98)');
  geyserGrad.addColorStop(0.26, 'rgba(253, 224, 71, 0.88)');
  geyserGrad.addColorStop(0.58, 'rgba(224, 242, 254, 0.82)');
  geyserGrad.addColorStop(0.88, 'rgba(248, 250, 252, 0.72)');
  geyserGrad.addColorStop(1, 'rgba(255, 255, 255, 0.15)');

  // Outer mist envelope of central plume
  c.fillStyle = geyserGrad;
  c.beginPath();
  c.moveTo(fx - 7, nozzleY);
  c.quadraticCurveTo(fx - 11, nozzleY - geyserH * 0.45, fx - 5, nozzleY - geyserH + 6);
  c.quadraticCurveTo(fx, nozzleY - geyserH - 6, fx + 5, nozzleY - geyserH + 6);
  c.quadraticCurveTo(fx + 11, nozzleY - geyserH * 0.45, fx + 7, nozzleY);
  c.closePath();
  c.fill();

  // Dense inner pressurized core column
  const coreGrad = c.createLinearGradient(fx, nozzleY, fx, nozzleY - geyserH);
  coreGrad.addColorStop(0, '#ffffff');
  coreGrad.addColorStop(0.3, '#fef08a');
  coreGrad.addColorStop(0.7, '#f0f9ff');
  coreGrad.addColorStop(1, 'rgba(255,255,255,0.45)');
  c.fillStyle = coreGrad;
  c.beginPath();
  c.moveTo(fx - 3.5, nozzleY);
  c.lineTo(fx - 2, nozzleY - geyserH + 4);
  c.lineTo(fx + 2, nozzleY - geyserH + 4);
  c.lineTo(fx + 3.5, nozzleY);
  c.closePath();
  c.fill();

  // Rising pressurized spray streaks & frothy peak crown droplets
  for (let s = 0; s < 12; s += 1) {
    const p = (timeSec * 1.9 + s / 12) % 1;
    const sy = Math.round(nozzleY - p * geyserH);
    const sx = Math.round(fx + Math.sin(s * 2.7 + timeSec * 5) * (2 + p * 6));
    px(c, sx, sy, 2, 4, p < 0.35 ? '#fef08a' : '#ffffff');
  }
  // Peak spray mist falling down around the top of the column
  for (let m = 0; m < 8; m += 1) {
    const fall = (timeSec * 1.4 + m * 0.17) % 1;
    const side = m % 2 === 0 ? -1 : 1;
    const mx = Math.round(fx + side * (3 + fall * 11));
    const my = Math.round(nozzleY - geyserH + 2 + fall * fall * 38);
    px(c, mx, my, 2, 2, 'rgba(240, 249, 255, 0.85)');
  }

  // Draw front outer jets (sin(a) >= 0) so they overlap cleanly in front of the central column
  for (let i = 0; i < jetCount; i += 1) {
    const a = (i / jetCount) * Math.PI * 2 + 0.14;
    if (Math.sin(a) >= 0) drawJet(i);
  }

  c.restore();
}

/**
 * Animates tossed wishing coins arcing through the air into the fountain water + golden splash!
 */
export function drawTossedCoinsArc(c, tosses, nowMs) {
  if (!Array.isArray(tosses) || tosses.length === 0) return;
  for (const t of tosses) {
    const elapsed = (nowMs - t.startMs) / 1000;
    if (elapsed < 0 || elapsed > t.duration + 0.45) continue;

    if (elapsed <= t.duration) {
      const p = elapsed / t.duration;
      const omt = 1 - p;
      const midX = (t.fromX + t.toX) / 2;
      const midY = Math.min(t.fromY, t.toY) - 62;
      const x = Math.round(omt * omt * t.fromX + 2 * omt * p * midX + p * p * t.toX);
      const y = Math.round(omt * omt * t.fromY + 2 * omt * p * midY + p * p * t.toY);

      // Spinning pixel coin width
      const spinW = Math.max(2, Math.round(Math.abs(Math.cos(elapsed * 22)) * 7));
      // Sparkle trail behind coin
      px(c, x - 2, y + 4, 2, 2, 'rgba(254, 240, 138, 0.7)');
      px(c, x - Math.floor(spinW / 2) - 1, y - 4, spinW + 2, 8, '#78350f');
      px(c, x - Math.floor(spinW / 2), y - 3, spinW, 6, '#facc15');
      px(c, x - Math.floor(spinW / 4), y - 2, Math.max(1, Math.floor(spinW / 2)), 3, '#fef9c3');
    } else {
      // Golden water splash burst upon landing
      const sp = (elapsed - t.duration) / 0.45;
      c.save();
      c.strokeStyle = `rgba(253, 224, 71, ${(1 - sp).toFixed(3)})`;
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(t.toX, t.toY, 6 + sp * 22, 3 + sp * 12, 0, 0, Math.PI * 2);
      c.stroke();
      for (let k = 0; k < 5; k += 1) {
        const ang = (k / 5) * Math.PI * 2 + sp;
        const dx = Math.round(t.toX + Math.cos(ang) * sp * 18);
        const dy = Math.round(t.toY + Math.sin(ang) * sp * 10 - (1 - sp) * 14);
        px(c, dx, dy, 2, 2, k % 2 === 0 ? '#fef08a' : '#e0f2fe');
      }
      c.restore();
    }
  }
}
