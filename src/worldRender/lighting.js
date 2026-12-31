/**
 * Volumetric Pixel-RPG Light Scattering Engine (v13.0)
 * Replaces flat solid circles with multi-stop radial scatter gradients,
 * additive bloom, directional cones, flicker harmonics, and illuminated motes.
 */

function hexToRgb(hex) {
  const clean = String(hex || '#fbbf24').replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((ch) => ch + ch).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgba(rgb, a) {
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${Math.max(0, Math.min(1, a)).toFixed(3)})`;
}

/**
 * Multi-layered atmospheric light scatter (core bloom + mid scatter + wide soft falloff + ground bounce).
 */
export function drawScatteredLight(c, x, y, radius, colorHex, opts = {}) {
  const {
    intensity = 0.42,
    coreColor = '#fffbeb',
    flicker = 0,
    timeSec = 0,
    seed = x * 0.13 + y * 0.07,
    ellipticalY = 0.78,
    motes = 0,
    additive = true,
  } = opts;

  const wave =
    flicker > 0
      ? 1 +
        Math.sin(timeSec * 8.4 + seed) * flicker * 0.6 +
        Math.sin(timeSec * 19.3 + seed * 2.1) * flicker * 0.4
      : 1;

  const r = Math.max(8, radius * wave);
  const alpha = Math.max(0.02, Math.min(0.95, intensity * (0.92 + 0.08 * wave)));
  const mainRgb = hexToRgb(colorHex);
  const coreRgb = hexToRgb(coreColor);

  c.save();
  if (additive) c.globalCompositeOperation = 'lighter';

  // 1. Wide Elliptical Ground Bounce Scatter (simulates light skimming across floor tiles)
  c.save();
  c.translate(x, y + r * 0.12);
  c.scale(1.18, ellipticalY);
  const groundGrad = c.createRadialGradient(0, 0, r * 0.06, 0, 0, r);
  groundGrad.addColorStop(0, rgba(mainRgb, alpha * 0.55));
  groundGrad.addColorStop(0.32, rgba(mainRgb, alpha * 0.28));
  groundGrad.addColorStop(0.68, rgba(mainRgb, alpha * 0.09));
  groundGrad.addColorStop(1, rgba(mainRgb, 0));
  c.fillStyle = groundGrad;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
  c.restore();

  // 2. Volumetric Mid-Air Scattering Halo (non-linear inverse-square falloff)
  const haloR = r * 0.72;
  const haloGrad = c.createRadialGradient(x, y, 0, x, y, haloR);
  haloGrad.addColorStop(0, rgba(coreRgb, alpha * 0.85));
  haloGrad.addColorStop(0.18, rgba(coreRgb, alpha * 0.45));
  haloGrad.addColorStop(0.45, rgba(mainRgb, alpha * 0.24));
  haloGrad.addColorStop(0.78, rgba(mainRgb, alpha * 0.07));
  haloGrad.addColorStop(1, rgba(mainRgb, 0));
  c.fillStyle = haloGrad;
  c.beginPath();
  c.arc(x, y, haloR, 0, Math.PI * 2);
  c.fill();

  // 3. Subtle Volumetric Ray Streaks (breaks up circular symmetry completely)
  c.strokeStyle = rgba(coreRgb, alpha * 0.22);
  c.lineWidth = 1.5;
  const rayCount = 4;
  for (let i = 0; i < rayCount; i += 1) {
    const ang = (i / rayCount) * Math.PI + Math.sin(timeSec * 0.7 + seed + i) * 0.14;
    const len = r * (0.42 + ((i % 2) * 0.16));
    c.beginPath();
    c.moveTo(x - Math.cos(ang) * len, y - Math.sin(ang) * len * 0.75);
    c.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len * 0.75);
    c.stroke();
  }

  // 4. Optional Illuminated Motes / Sparks drifting inside the scatter volume
  if (motes > 0) {
    for (let i = 0; i < motes; i += 1) {
      const a = seed + i * 2.17 + timeSec * (0.55 + (i % 3) * 0.25);
      const dist = r * (0.18 + ((i * 0.29) % 0.48));
      const mx = Math.round(x + Math.cos(a) * dist);
      const my = Math.round(y + Math.sin(a * 1.2) * dist * 0.65 - ((timeSec * 9 + i * 7) % 14));
      c.fillStyle = rgba(coreRgb, alpha * 0.75);
      c.fillRect(mx, my, 2, 2);
    }
  }

  c.restore();
}

/**
 * Directional volumetric light beam (for beacons, crystal spires, windows, watchtowers, portals).
 */
export function drawLightCone(c, x, y, angle, length, spreadRad, colorHex, intensity = 0.28) {
  const rgb = hexToRgb(colorHex);
  const endX = x + Math.cos(angle) * length;
  const endY = y + Math.sin(angle) * length;
  const leftX = x + Math.cos(angle - spreadRad) * length;
  const leftY = y + Math.sin(angle - spreadRad) * length;
  const rightX = x + Math.cos(angle + spreadRad) * length;
  const rightY = y + Math.sin(angle + spreadRad) * length;

  c.save();
  c.globalCompositeOperation = 'lighter';
  const grad = c.createLinearGradient(x, y, endX, endY);
  grad.addColorStop(0, rgba(rgb, intensity));
  grad.addColorStop(0.55, rgba(rgb, intensity * 0.35));
  grad.addColorStop(1, rgba(rgb, 0));
  c.fillStyle = grad;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(leftX, leftY);
  c.lineTo(rightX, rightY);
  c.closePath();
  c.fill();
  c.restore();
}

/**
 * Ambient ground glow rim for lava cracks, arcane circles, and magic runes (no hard circular edge).
 */
export function drawRunicBloom(c, x, y, rx, ry, colorHex, intensity = 0.32, timeSec = 0) {
  const rgb = hexToRgb(colorHex);
  const pulse = 0.88 + Math.sin(timeSec * 3.4 + x * 0.03) * 0.12;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.translate(x, y);
  c.scale(1, ry / Math.max(1, rx));
  const grad = c.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
  grad.addColorStop(0, rgba(rgb, intensity * pulse));
  grad.addColorStop(0.5, rgba(rgb, intensity * 0.35 * pulse));
  grad.addColorStop(1, rgba(rgb, 0));
  c.fillStyle = grad;
  c.beginPath();
  c.arc(0, 0, rx, 0, Math.PI * 2);
  c.fill();
  c.restore();
}
