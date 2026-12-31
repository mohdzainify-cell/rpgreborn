import { PLAZA_FOUNTAIN } from '../gameData.js';
import { hash2D, px } from '../renderWorldObjects.js';
import { drawFountainUplight } from './lighting.js';

// Sized to leave clean cobblestone walkways between the mosaic and Weapons / Armoury shops
export const FOUNTAIN_MOSAIC_RADIUS = 108;
export const FOUNTAIN_BASIN_RX = 46;
export const FOUNTAIN_BASIN_RY = 34;

// Solid collider covering the fountain stone basin
export const FOUNTAIN_BASIN_COLLIDER = {
  x: PLAZA_FOUNTAIN.x - 42,
  y: PLAZA_FOUNTAIN.y - 28,
  w: 84,
  h: 56,
};

let mosaicTileCanvas = null;

function drawRadialTesseraRing(c, cx, cy, rInner, rOuter, count, palette, mortar = '#3f3833') {
  c.save();
  c.fillStyle = mortar;
  c.beginPath();
  c.arc(cx, cy, rOuter + 0.8, 0, Math.PI * 2);
  c.arc(cx, cy, Math.max(0, rInner - 0.8), 0, Math.PI * 2, true);
  c.fill();

  const step = (Math.PI * 2) / count;
  const gap = 0.016;
  for (let i = 0; i < count; i += 1) {
    const a0 = i * step + gap;
    const a1 = (i + 1) * step - gap;
    const col = palette[Math.floor(hash2D(i * 3.7, rOuter * 0.31) * palette.length) % palette.length];
    c.fillStyle = col;
    c.beginPath();
    c.arc(cx, cy, rOuter - 0.5, a0, a1);
    c.arc(cx, cy, rInner + 0.5, a1, a0, true);
    c.closePath();
    c.fill();

    if (hash2D(i * 5.1, rInner) > 0.45) {
      c.strokeStyle = 'rgba(255, 250, 240, 0.22)';
      c.lineWidth = 0.7;
      c.beginPath();
      c.arc(cx, cy, rOuter - 1, a0 + 0.005, a1 - 0.005);
      c.stroke();
    }
  }
  c.restore();
}

function ensureMosaicTileCanvas() {
  if (mosaicTileCanvas) return mosaicTileCanvas;

  const size = FOUNTAIN_MOSAIC_RADIUS * 2 + 20;
  const cx = size / 2;
  const cy = size / 2;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const c = off.getContext('2d');

  // 0. Irregular pale limestone cobble surround (r: 102..110)
  const outerCobblePal = ['#ddd7cc', '#cfc8bb', '#e6e1d7', '#c2baa9', '#d6cfc2', '#b9b09f'];
  c.fillStyle = '#5c554c';
  c.beginPath();
  c.arc(cx, cy, FOUNTAIN_MOSAIC_RADIUS + 4, 0, Math.PI * 2);
  c.fill();

  for (let ring = 0; ring < 2; ring += 1) {
    const rMid = FOUNTAIN_MOSAIC_RADIUS - 2 + ring * 3.8;
    const count = 48 + ring * 8;
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + ring * 0.06;
      const sx = cx + Math.cos(a) * rMid;
      const sy = cy + Math.sin(a) * rMid;
      const sw = 5 + Math.floor(hash2D(i * 2.3, ring + 1) * 4);
      const sh = 4 + Math.floor(hash2D(i * 4.1, ring + 7) * 3);
      c.save();
      c.translate(sx, sy);
      c.rotate(a + (hash2D(i, ring) - 0.5) * 0.35);
      c.fillStyle = outerCobblePal[Math.floor(hash2D(i * 7.3, ring) * outerCobblePal.length) % outerCobblePal.length];
      c.fillRect(-sw / 2, -sh / 2, sw, sh);
      c.strokeStyle = '#6b6359';
      c.lineWidth = 0.7;
      c.strokeRect(-sw / 2, -sh / 2, sw, sh);
      c.restore();
    }
  }

  // 1. Outer pale travertine trim ring (r: 97..103)
  drawRadialTesseraRing(c, cx, cy, 97, 103, 68, ['#e2dcd1', '#d4cdc0', '#c7bfb1', '#eae5dc'], '#524b43');

  // 2. Outer slate ornamental ring with 12 golden diamonds & white triangles (r: 81..97)
  c.fillStyle = '#4e5857';
  c.beginPath();
  c.arc(cx, cy, 97, 0, Math.PI * 2);
  c.arc(cx, cy, 81, 0, Math.PI * 2, true);
  c.fill();

  const outerCount = 12;
  const goldPal = ['#e2c086', '#cfa05e', '#d9b478', '#c08f4c', '#e8cfa0'];
  const slatePal = ['#5c6866', '#465150', '#677471', '#515c5a'];

  for (let i = 0; i < outerCount; i += 1) {
    const aCenter = (i / outerCount) * Math.PI * 2;
    const aNext = ((i + 0.5) / outerCount) * Math.PI * 2;

    for (const side of [-1, 1]) {
      const aMid = aCenter + side * ((Math.PI * 2) / outerCount) * 0.28;
      c.fillStyle = slatePal[(i + (side > 0 ? 1 : 0)) % slatePal.length];
      c.beginPath();
      c.moveTo(cx + Math.cos(aCenter) * 96, cy + Math.sin(aCenter) * 96);
      c.lineTo(cx + Math.cos(aMid) * 96, cy + Math.sin(aMid) * 96);
      c.lineTo(cx + Math.cos(aMid) * 82, cy + Math.sin(aMid) * 82);
      c.closePath();
      c.fill();
      c.strokeStyle = '#333b3a';
      c.lineWidth = 0.7;
      c.stroke();
    }

    c.fillStyle = '#f6f3ec';
    c.beginPath();
    c.moveTo(cx + Math.cos(aNext) * 96, cy + Math.sin(aNext) * 96);
    c.lineTo(cx + Math.cos(aNext - 0.1) * 82, cy + Math.sin(aNext - 0.1) * 82);
    c.lineTo(cx + Math.cos(aNext + 0.1) * 82, cy + Math.sin(aNext + 0.1) * 82);
    c.closePath();
    c.fill();
    c.strokeStyle = '#3d4544';
    c.lineWidth = 0.8;
    c.stroke();

    const dx = cx + Math.cos(aCenter) * 89;
    const dy = cy + Math.sin(aCenter) * 89;
    c.save();
    c.translate(dx, dy);
    c.rotate(aCenter + Math.PI / 4);
    c.fillStyle = goldPal[i % goldPal.length];
    c.fillRect(-5, -5, 10, 10);
    c.fillStyle = 'rgba(255, 248, 232, 0.34)';
    c.fillRect(-4, -3, 8, 2);
    c.strokeStyle = '#3b332c';
    c.lineWidth = 0.9;
    c.strokeRect(-5, -5, 10, 10);
    c.restore();
  }

  // 3. Pale stone divider ring (r: 76..81)
  drawRadialTesseraRing(c, cx, cy, 76, 81, 58, ['#dcd6ca', '#cec7b9', '#e5e0d5', '#c2baa9'], '#49423b');

  // 4. Wide outer radial taupe stone brick band (r: 62..76)
  drawRadialTesseraRing(
    c,
    cx,
    cy,
    62,
    76,
    54,
    ['#8d7c73', '#7d6d65', '#9a8980', '#706058', '#87756c', '#918077'],
    '#463d37'
  );

  // 5. 12-point white starburst triangle ring (r: 49..62)
  c.fillStyle = '#4f5a58';
  c.beginPath();
  c.arc(cx, cy, 62, 0, Math.PI * 2);
  c.arc(cx, cy, 49, 0, Math.PI * 2, true);
  c.fill();

  for (let i = 0; i < 12; i += 1) {
    const a0 = (i / 12) * Math.PI * 2;
    const a1 = ((i + 1) / 12) * Math.PI * 2;
    const aMid = (a0 + a1) / 2;

    c.fillStyle = '#f8f6f0';
    c.beginPath();
    c.moveTo(cx + Math.cos(aMid) * 61, cy + Math.sin(aMid) * 61);
    c.lineTo(cx + Math.cos(a0 + 0.04) * 50, cy + Math.sin(a0 + 0.04) * 50);
    c.lineTo(cx + Math.cos(a1 - 0.04) * 50, cy + Math.sin(a1 - 0.04) * 50);
    c.closePath();
    c.fill();
    c.strokeStyle = '#3d4544';
    c.lineWidth = 0.85;
    c.stroke();
  }

  // 6. Inner radial taupe brick band (r: 39..49)
  drawRadialTesseraRing(
    c,
    cx,
    cy,
    39,
    49,
    42,
    ['#8b7a71', '#7a6a62', '#97867c', '#6d5e57', '#86756d'],
    '#433a34'
  );

  // 7. Innermost cream border (r: 35..39)
  drawRadialTesseraRing(c, cx, cy, 35, 39, 34, ['#f4f1ea', '#e5dfd3', '#dad2c4', '#ffffff'], '#4c453e');

  // 8. Center 8-pointed compass star medallion (visible beneath the pool water)
  c.fillStyle = '#4e5957';
  c.beginPath();
  c.arc(cx, cy, 35, 0, Math.PI * 2);
  c.fill();

  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const aMid = ((i + 0.5) / 8) * Math.PI * 2;

    const sx = cx + Math.cos(aMid) * 23;
    const sy = cy + Math.sin(aMid) * 23;
    c.save();
    c.translate(sx, sy);
    c.rotate(aMid + Math.PI / 4);
    c.fillStyle = i % 2 === 0 ? '#e3c794' : '#d2ab6c';
    c.fillRect(-6.5, -6.5, 13, 13);
    c.strokeStyle = '#3b332c';
    c.lineWidth = 0.9;
    c.strokeRect(-6.5, -6.5, 13, 13);
    c.restore();

    c.fillStyle = i % 2 === 0 ? '#8c693b' : '#6c5346';
    c.beginPath();
    c.moveTo(cx, cy);
    c.lineTo(cx + Math.cos(a - 0.24) * 16, cy + Math.sin(a - 0.24) * 16);
    c.lineTo(cx + Math.cos(a) * 29, cy + Math.sin(a) * 29);
    c.lineTo(cx + Math.cos(a + 0.24) * 16, cy + Math.sin(a + 0.24) * 16);
    c.closePath();
    c.fill();
    c.strokeStyle = '#332b24';
    c.lineWidth = 0.9;
    c.stroke();
  }

  mosaicTileCanvas = off;
  return off;
}

export function drawFountainMosaicPlaza(c, minX, minY, maxX, maxY) {
  const fx = PLAZA_FOUNTAIN.x;
  const fy = PLAZA_FOUNTAIN.y;
  const r = FOUNTAIN_MOSAIC_RADIUS + 14;
  if (fx + r < minX || fx - r > maxX || fy + r < minY || fy - r > maxY) return;

  const off = ensureMosaicTileCanvas();
  c.drawImage(off, Math.round(fx - off.width / 2), Math.round(fy - off.height / 2));
}

export function drawGrandWaterFountain(c, timeSec, fountainStats = null) {
  const fx = Math.round(PLAZA_FOUNTAIN.x);
  const fy = Math.round(PLAZA_FOUNTAIN.y);
  const rx = FOUNTAIN_BASIN_RX;
  const ry = FOUNTAIN_BASIN_RY;
  const nozzleY = fy - 2;
  const totalCoins = Number(fountainStats?.totalCoins || 0);

  c.save();

  // 1. Cast shadow beneath stone basin rim
  c.fillStyle = 'rgba(0, 0, 0, 0.36)';
  c.beginPath();
  c.ellipse(fx, fy + 7, rx + 7, ry + 6, 0, 0, Math.PI * 2);
  c.fill();

  // 2. Sculpted Multi-Tier Stone Basin Rim
  c.fillStyle = '#334155';
  c.beginPath();
  c.ellipse(fx, fy + 4, rx + 5, ry + 4, 0, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = '#64748b';
  c.beginPath();
  c.ellipse(fx, fy, rx + 4, ry + 3, 0, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = '#cbd5e1';
  c.beginPath();
  c.ellipse(fx, fy - 1, rx + 2, ry + 1.5, 0, 0, Math.PI * 2);
  c.fill();

  c.strokeStyle = '#475569';
  c.lineWidth = 1.1;
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    c.beginPath();
    c.moveTo(fx + Math.cos(a) * (rx - 3), fy + Math.sin(a) * (ry - 2));
    c.lineTo(fx + Math.cos(a) * (rx + 4), fy + Math.sin(a) * (ry + 3));
    c.stroke();
  }

  // 3. Reflective Midnight-Teal Water Pool
  const waterGrad = c.createRadialGradient(fx, fy - 3, 4, fx, fy, rx - 3);
  waterGrad.addColorStop(0, '#1e3a4c');
  waterGrad.addColorStop(0.55, '#0f2738');
  waterGrad.addColorStop(1, '#081824');
  c.fillStyle = waterGrad;
  c.beginPath();
  c.ellipse(fx, fy, rx - 3, ry - 3, 0, 0, Math.PI * 2);
  c.fill();

  c.save();
  c.beginPath();
  c.ellipse(fx, fy, rx - 4, ry - 4, 0, 0, Math.PI * 2);
  c.clip();
  const mosaic = ensureMosaicTileCanvas();
  c.globalAlpha = 0.22;
  c.drawImage(mosaic, Math.round(fx - mosaic.width / 2), Math.round(fy - mosaic.height / 2));
  c.globalAlpha = 1;

  // Sunken Glinting Gold Coins
  const visibleCoins = Math.min(40, 6 + Math.floor(Math.sqrt(Math.max(0, totalCoins)) * 1.4));
  for (let i = 0; i < visibleCoins; i += 1) {
    const a = hash2D(i * 4.3, 19.7) * Math.PI * 2;
    const dist = 0.25 + hash2D(i * 7.1, 3.3) * 0.62;
    const cxPos = Math.round(fx + Math.cos(a) * (rx - 8) * dist);
    const cyPos = Math.round(fy + Math.sin(a) * (ry - 7) * dist);
    const glint = Math.sin(timeSec * 4.2 + i * 1.7) > 0.72;
    px(c, cxPos - 1, cyPos - 1, 3, 2, glint ? '#fef9c3' : '#eab308');
    if (glint) px(c, cxPos, cyPos - 2, 1, 4, '#ffffff');
  }

  // Water Ripples
  for (let rIdx = 0; rIdx < 3; rIdx += 1) {
    const prog = (timeSec * 0.42 + rIdx / 3) % 1;
    c.strokeStyle = `rgba(186, 230, 253, ${(0.34 * (1 - prog)).toFixed(3)})`;
    c.lineWidth = 1.1;
    c.beginPath();
    c.ellipse(fx, fy, 10 + prog * (rx - 13), 7 + prog * (ry - 10), 0, 0, Math.PI * 2);
    c.stroke();
  }

  // 4. Underwater Golden Uplight Plume
  drawFountainUplight(c, fx, nozzleY, 84, 46, timeSec);
  c.restore();

  // 5. Central Brass Nozzle Pedestal + 4 Underwater Warm Lights
  c.fillStyle = '#1e293b';
  c.beginPath();
  c.ellipse(fx, nozzleY + 1, 10, 6, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#92400e';
  c.beginPath();
  c.ellipse(fx, nozzleY, 8, 5, 0, 0, Math.PI * 2);
  c.fill();
  for (const [lx, ly] of [[-5, 1], [5, 1], [-2, 2], [2, 2]]) {
    px(c, fx + lx - 1, nozzleY + ly - 1, 2, 2, '#fef08a');
  }

  // 6. 12 Graceful Parabolic Outer Water Jets
  const jetCount = 12;
  const drawJet = (i) => {
    const a = (i / jetCount) * Math.PI * 2 + 0.14;
    const landX = fx + Math.cos(a) * (rx * 0.72);
    const landY = fy + Math.sin(a) * (ry * 0.7);
    const pulse = Math.sin(timeSec * 5.8 + i * 0.9) * 2.5;
    const ctrlX = fx + Math.cos(a) * (rx * 0.34);
    const ctrlY = nozzleY - 46 - pulse + Math.sin(a) * 5;

    const jetGrad = c.createLinearGradient(fx, nozzleY, landX, landY);
    jetGrad.addColorStop(0, 'rgba(254, 243, 199, 0.92)');
    jetGrad.addColorStop(0.32, 'rgba(251, 191, 36, 0.78)');
    jetGrad.addColorStop(0.68, 'rgba(224, 242, 254, 0.62)');
    jetGrad.addColorStop(1, 'rgba(240, 249, 255, 0.25)');

    c.strokeStyle = jetGrad;
    c.lineWidth = 2.1;
    c.beginPath();
    c.moveTo(fx + Math.cos(a) * 2, nozzleY - 1);
    c.quadraticCurveTo(ctrlX, ctrlY, landX, landY);
    c.stroke();

    c.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(fx + Math.cos(a) * 1.5, nozzleY - 2);
    c.quadraticCurveTo(ctrlX, ctrlY - 1.5, landX, landY);
    c.stroke();

    for (let d = 0; d < 2; d += 1) {
      const t = (timeSec * 1.15 + i * 0.19 + d / 2) % 1;
      const omt = 1 - t;
      const dx = omt * omt * fx + 2 * omt * t * ctrlX + t * t * landX;
      const dy = omt * omt * nozzleY + 2 * omt * t * ctrlY + t * t * landY;
      px(c, Math.round(dx), Math.round(dy), 2, 2, t < 0.4 ? '#fef08a' : '#f0f9ff');
    }

    const spPulse = (timeSec * 2.4 + i * 0.37) % 1;
    c.fillStyle = `rgba(224, 242, 254, ${(0.55 - spPulse * 0.35).toFixed(3)})`;
    c.beginPath();
    c.ellipse(landX, landY, 4 + spPulse * 5, 2 + spPulse * 2.5, 0, 0, Math.PI * 2);
    c.fill();
    px(c, Math.round(landX - 1), Math.round(landY - 1), 3, 2, '#ffffff');
  };

  for (let i = 0; i < jetCount; i += 1) {
    if (Math.sin((i / jetCount) * Math.PI * 2 + 0.14) < 0) drawJet(i);
  }

  // 7. Towering Central Vertical Geyser
  const geyserH = 82 + Math.sin(timeSec * 7.4) * 4;
  const geyserGrad = c.createLinearGradient(fx, nozzleY, fx, nozzleY - geyserH);
  geyserGrad.addColorStop(0, 'rgba(255, 251, 235, 0.98)');
  geyserGrad.addColorStop(0.28, 'rgba(253, 224, 71, 0.88)');
  geyserGrad.addColorStop(0.6, 'rgba(224, 242, 254, 0.82)');
  geyserGrad.addColorStop(0.88, 'rgba(248, 250, 252, 0.72)');
  geyserGrad.addColorStop(1, 'rgba(255, 255, 255, 0.15)');

  c.fillStyle = geyserGrad;
  c.beginPath();
  c.moveTo(fx - 6, nozzleY);
  c.quadraticCurveTo(fx - 9, nozzleY - geyserH * 0.45, fx - 4, nozzleY - geyserH + 5);
  c.quadraticCurveTo(fx, nozzleY - geyserH - 5, fx + 4, nozzleY - geyserH + 5);
  c.quadraticCurveTo(fx + 9, nozzleY - geyserH * 0.45, fx + 6, nozzleY);
  c.closePath();
  c.fill();

  const coreGrad = c.createLinearGradient(fx, nozzleY, fx, nozzleY - geyserH);
  coreGrad.addColorStop(0, '#ffffff');
  coreGrad.addColorStop(0.3, '#fef08a');
  coreGrad.addColorStop(0.7, '#f0f9ff');
  coreGrad.addColorStop(1, 'rgba(255,255,255,0.45)');
  c.fillStyle = coreGrad;
  c.beginPath();
  c.moveTo(fx - 3, nozzleY);
  c.lineTo(fx - 1.5, nozzleY - geyserH + 3);
  c.lineTo(fx + 1.5, nozzleY - geyserH + 3);
  c.lineTo(fx + 3, nozzleY);
  c.closePath();
  c.fill();

  for (let s = 0; s < 10; s += 1) {
    const p = (timeSec * 1.9 + s / 10) % 1;
    const sy = Math.round(nozzleY - p * geyserH);
    const sx = Math.round(fx + Math.sin(s * 2.7 + timeSec * 5) * (1.5 + p * 5));
    px(c, sx, sy, 2, 3, p < 0.35 ? '#fef08a' : '#ffffff');
  }

  for (let i = 0; i < jetCount; i += 1) {
    if (Math.sin((i / jetCount) * Math.PI * 2 + 0.14) >= 0) drawJet(i);
  }

  c.restore();
}

export function drawTossedCoinsArc(c, tosses, nowMs) {
  if (!Array.isArray(tosses) || tosses.length === 0) return;
  for (const t of tosses) {
    const elapsed = (nowMs - t.startMs) / 1000;
    if (elapsed < 0 || elapsed > t.duration + 0.45) continue;

    if (elapsed <= t.duration) {
      const p = elapsed / t.duration;
      const omt = 1 - p;
      const midX = (t.fromX + t.toX) / 2;
      const midY = Math.min(t.fromY, t.toY) - 56;
      const x = Math.round(omt * omt * t.fromX + 2 * omt * p * midX + p * p * t.toX);
      const y = Math.round(omt * omt * t.fromY + 2 * omt * p * midY + p * p * t.toY);

      const spinW = Math.max(2, Math.round(Math.abs(Math.cos(elapsed * 22)) * 7));
      px(c, x - 2, y + 4, 2, 2, 'rgba(254, 240, 138, 0.7)');
      px(c, x - Math.floor(spinW / 2) - 1, y - 4, spinW + 2, 8, '#78350f');
      px(c, x - Math.floor(spinW / 2), y - 3, spinW, 6, '#facc15');
      px(c, x - Math.floor(spinW / 4), y - 2, Math.max(1, Math.floor(spinW / 2)), 3, '#fef9c3');
    } else {
      const sp = (elapsed - t.duration) / 0.45;
      c.save();
      c.strokeStyle = `rgba(253, 224, 71, ${(1 - sp).toFixed(3)})`;
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(t.toX, t.toY, 5 + sp * 18, 2.5 + sp * 10, 0, 0, Math.PI * 2);
      c.stroke();
      for (let k = 0; k < 5; k += 1) {
        const ang = (k / 5) * Math.PI * 2 + sp;
        const dx = Math.round(t.toX + Math.cos(ang) * sp * 15);
        const dy = Math.round(t.toY + Math.sin(ang) * sp * 8 - (1 - sp) * 12);
        px(c, dx, dy, 2, 2, k % 2 === 0 ? '#fef08a' : '#e0f2fe');
      }
      c.restore();
    }
  }
}
