/**
 * Non-Circular Volumetric Pixel-RPG Lighting Engine (v13.1)
 * Uses asymmetric ground pools, directional cones, multi-shaft fan plumes,
 * shadow wedges, water reflection streaks, and specular stone glints —
 * never a flat circular sticker.
 */

function hexToRgb(hex) {
  const clean = String(hex || '#fbbf24').replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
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
 * Casts realistic downward lantern light:
 * - Warm flared hood beam dropping onto the ground
 * - Asymmetric multi-lobe cobblestone bounce (stretched horizontally, clipped behind post)
 * - Starburst filament glint + drifting illuminated dust motes
 */
export function drawLanternLight(c, lampX, lampY, groundY, colorHex = '#f59e0b', opts = {}) {
  const {
    intensity = 0.42,
    coreColor = '#fffbeb',
    spread = 66,
    timeSec = 0,
    seed = lampX * 0.17 + lampY * 0.11,
  } = opts;

  const flicker =
    1 +
    Math.sin(timeSec * 7.2 + seed) * 0.06 +
    Math.sin(timeSec * 16.5 + seed * 1.9) * 0.035;
  const rgb = hexToRgb(colorHex);
  const coreRgb = hexToRgb(coreColor);
  const a = intensity * flicker;
  const dropH = Math.max(18, groundY - lampY);

  c.save();
  c.globalCompositeOperation = 'lighter';

  // 1. Flared volumetric light cone pouring down from the lantern hood onto the flagstones
  const coneGrad = c.createLinearGradient(lampX, lampY, lampX, groundY + 26);
  coneGrad.addColorStop(0, rgba(coreRgb, a * 0.62));
  coneGrad.addColorStop(0.28, rgba(rgb, a * 0.34));
  coneGrad.addColorStop(0.75, rgba(rgb, a * 0.14));
  coneGrad.addColorStop(1, rgba(rgb, 0));

  c.fillStyle = coneGrad;
  c.beginPath();
  c.moveTo(lampX - 4, lampY + 2);
  c.lineTo(lampX + 4, lampY + 2);
  c.lineTo(lampX + spread * 0.92, groundY + 22);
  c.lineTo(lampX + spread * 0.38, groundY + 34);
  c.lineTo(lampX - spread * 0.38, groundY + 34);
  c.lineTo(lampX - spread * 0.92, groundY + 22);
  c.closePath();
  c.fill();

  // 2. Narrow inner hot beam shaft inside the wider scatter cone
  const innerGrad = c.createLinearGradient(lampX, lampY, lampX, groundY + 14);
  innerGrad.addColorStop(0, rgba(coreRgb, a * 0.72));
  innerGrad.addColorStop(0.45, rgba(rgb, a * 0.28));
  innerGrad.addColorStop(1, rgba(rgb, 0));
  c.fillStyle = innerGrad;
  c.beginPath();
  c.moveTo(lampX - 2, lampY + 2);
  c.lineTo(lampX + 2, lampY + 2);
  c.lineTo(lampX + spread * 0.42, groundY + 14);
  c.lineTo(lampX - spread * 0.42, groundY + 14);
  c.closePath();
  c.fill();

  // 3. Asymmetric diamond/trapezoid ground bounce across cobblestones (no circle!)
  const poolGrad = c.createLinearGradient(lampX - spread, groundY + 8, lampX + spread, groundY + 8);
  poolGrad.addColorStop(0, rgba(rgb, 0));
  poolGrad.addColorStop(0.28, rgba(rgb, a * 0.24));
  poolGrad.addColorStop(0.5, rgba(coreRgb, a * 0.36));
  poolGrad.addColorStop(0.72, rgba(rgb, a * 0.24));
  poolGrad.addColorStop(1, rgba(rgb, 0));

  c.fillStyle = poolGrad;
  c.beginPath();
  c.moveTo(lampX, groundY - 6);
  c.lineTo(lampX + spread * 0.96, groundY + 11);
  c.lineTo(lampX + spread * 0.46, groundY + 27);
  c.lineTo(lampX - spread * 0.46, groundY + 27);
  c.lineTo(lampX - spread * 0.96, groundY + 11);
  c.closePath();
  c.fill();

  // 4. Individual illuminated stone-edge glints (breaks up smooth gradients into crisp pixel texture)
  for (let i = -3; i <= 3; i += 1) {
    const gx = Math.round(lampX + i * 11 + Math.sin(seed + i * 2.3) * 4);
    const gy = Math.round(groundY + 6 + Math.abs(i) * 3 + ((i * 7) % 5));
    const glintA = a * (0.34 - Math.abs(i) * 0.065);
    if (glintA > 0.02) {
      c.fillStyle = rgba(coreRgb, glintA);
      c.fillRect(gx, gy, 5, 2);
    }
  }

  // 5. Crisp anisotropic cross-star flare right on the lantern flame
  c.strokeStyle = rgba(coreRgb, a * 0.65);
  c.lineWidth = 1.5;
  const fLen = 9 * flicker;
  c.beginPath();
  c.moveTo(lampX - fLen, lampY);
  c.lineTo(lampX + fLen, lampY);
  c.moveTo(lampX, lampY - fLen * 0.7);
  c.lineTo(lampX, lampY + fLen * 0.9);
  c.stroke();

  // 6. Subtle floating moths / warm dust motes inside the downward shaft
  for (let m = 0; m < 3; m += 1) {
    const phase = timeSec * (1.2 + m * 0.45) + seed + m * 2.1;
    const mx = Math.round(lampX + Math.sin(phase) * (8 + m * 6));
    const my = Math.round(lampY + 6 + ((phase * 7) % Math.max(12, dropH - 4)));
    c.fillStyle = rgba(coreRgb, a * 0.68);
    c.fillRect(mx, my, 2, 2);
  }

  c.restore();
}

/**
 * Upward-fanning golden underwater uplights + shimmering vertical water reflection streaks
 * modeled after illuminated multi-jet fountains.
 */
export function drawFountainUplight(c, cx, nozzleY, plumeHeight, spreadW, timeSec = 0) {
  const gold = hexToRgb('#f59e0b');
  const warmWhite = hexToRgb('#fef3c7');
  const flicker = 0.93 + Math.sin(timeSec * 8.5) * 0.045 + Math.sin(timeSec * 17.2) * 0.025;

  c.save();
  c.globalCompositeOperation = 'lighter';

  // 1. Central upward triangular golden light shaft piercing the main geyser
  const mainGrad = c.createLinearGradient(cx, nozzleY + 4, cx, nozzleY - plumeHeight);
  mainGrad.addColorStop(0, rgba(warmWhite, 0.72 * flicker));
  mainGrad.addColorStop(0.24, rgba(gold, 0.48 * flicker));
  mainGrad.addColorStop(0.65, rgba(gold, 0.16 * flicker));
  mainGrad.addColorStop(1, rgba(gold, 0));

  c.fillStyle = mainGrad;
  c.beginPath();
  c.moveTo(cx - 11, nozzleY + 3);
  c.lineTo(cx + 11, nozzleY + 3);
  c.lineTo(cx + 22, nozzleY - plumeHeight * 0.78);
  c.lineTo(cx, nozzleY - plumeHeight);
  c.lineTo(cx - 22, nozzleY - plumeHeight * 0.78);
  c.closePath();
  c.fill();

  // 2. Symmetrical fanned side-beam shafts illuminating the arching outer water streams
  const fanAngles = [-0.72, -0.44, -0.2, 0.2, 0.44, 0.72];
  for (let i = 0; i < fanAngles.length; i += 1) {
    const ang = -Math.PI / 2 + fanAngles[i];
    const len = spreadW * (0.78 + (i % 2) * 0.16);
    const ex = cx + Math.cos(ang) * len;
    const ey = nozzleY + Math.sin(ang) * len * 0.86;
    const perpX = -Math.sin(ang) * 10;
    const perpY = Math.cos(ang) * 10;

    const beamGrad = c.createLinearGradient(cx, nozzleY, ex, ey);
    beamGrad.addColorStop(0, rgba(warmWhite, 0.46 * flicker));
    beamGrad.addColorStop(0.42, rgba(gold, 0.24 * flicker));
    beamGrad.addColorStop(1, rgba(gold, 0));

    c.fillStyle = beamGrad;
    c.beginPath();
    c.moveTo(cx - 4, nozzleY + 2);
    c.lineTo(cx + 4, nozzleY + 2);
    c.lineTo(ex + perpX, ey + perpY);
    c.lineTo(ex - perpX, ey - perpY);
    c.closePath();
    c.fill();
  }

  // 3. Shimmering horizontal golden reflection streaks rippling downward on the dark pool
  for (let row = 0; row < 10; row += 1) {
    const ry = Math.round(nozzleY + 5 + row * 4);
    const waveShift = Math.round(Math.sin(timeSec * 5.2 + row * 1.15) * (3 + row * 0.35));
    const barW = Math.max(8, Math.round(30 - row * 2.1 + Math.cos(timeSec * 4 + row) * 4));
    const barA = Math.max(0.04, (0.48 - row * 0.042) * flicker);
    c.fillStyle = row < 3 ? rgba(warmWhite, barA) : rgba(gold, barA);
    c.fillRect(Math.round(cx - barW / 2 + waveShift), ry, barW, 2);
  }

  c.restore();
}

/**
 * Multi-shaft non-circular scattered light (backwards-compatible upgrade for crystals, beacons, fires).
 * Uses intersecting directional rays + faceted diamond scatter instead of a circle.
 */
export function drawScatteredLight(c, x, y, radius, colorHex, opts = {}) {
  const {
    intensity = 0.38,
    coreColor = '#fffbeb',
    flicker = 0,
    timeSec = 0,
    seed = x * 0.13 + y * 0.07,
    motes = 0,
    additive = true,
  } = opts;

  const wave =
    flicker > 0
      ? 1 +
        Math.sin(timeSec * 8.4 + seed) * flicker * 0.6 +
        Math.sin(timeSec * 19.3 + seed * 2.1) * flicker * 0.4
      : 1;

  const r = Math.max(10, radius * wave);
  const alpha = Math.max(0.02, Math.min(0.92, intensity * (0.92 + 0.08 * wave)));
  const mainRgb = hexToRgb(colorHex);
  const coreRgb = hexToRgb(coreColor);

  c.save();
  if (additive) c.globalCompositeOperation = 'lighter';

  // 1. Directional volumetric rays (6 uneven triangular shafts radiating from source)
  const shafts = 6;
  for (let i = 0; i < shafts; i += 1) {
    const baseAng = (i / shafts) * Math.PI * 2 + (seed % 1.2) + Math.sin(timeSec * 0.65 + i) * 0.08;
    const len = r * (i % 2 === 0 ? 1.04 : 0.74);
    const spreadRad = i % 2 === 0 ? 0.22 : 0.16;
    const ex = x + Math.cos(baseAng) * len;
    const ey = y + Math.sin(baseAng) * len * 0.76;
    const lx = x + Math.cos(baseAng - spreadRad) * len;
    const ly = y + Math.sin(baseAng - spreadRad) * len * 0.76;
    const rx = x + Math.cos(baseAng + spreadRad) * len;
    const ry = y + Math.sin(baseAng + spreadRad) * len * 0.76;

    const grad = c.createLinearGradient(x, y, ex, ey);
    grad.addColorStop(0, rgba(coreRgb, alpha * 0.52));
    grad.addColorStop(0.35, rgba(mainRgb, alpha * 0.22));
    grad.addColorStop(1, rgba(mainRgb, 0));

    c.fillStyle = grad;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(lx, ly);
    c.lineTo(rx, ry);
    c.closePath();
    c.fill();
  }

  // 2. Faceted horizontal ground scatter diamond (flat bottom, never a round orb)
  const gGrad = c.createLinearGradient(x - r * 0.9, y + 6, x + r * 0.9, y + 6);
  gGrad.addColorStop(0, rgba(mainRgb, 0));
  gGrad.addColorStop(0.5, rgba(mainRgb, alpha * 0.34));
  gGrad.addColorStop(1, rgba(mainRgb, 0));
  c.fillStyle = gGrad;
  c.beginPath();
  c.moveTo(x, y - r * 0.32);
  c.lineTo(x + r * 0.92, y + r * 0.1);
  c.lineTo(x, y + r * 0.44);
  c.lineTo(x - r * 0.92, y + r * 0.1);
  c.closePath();
  c.fill();

  // 3. Crisp cross-flare at core
  c.strokeStyle = rgba(coreRgb, alpha * 0.75);
  c.lineWidth = 1.5;
  const cr = r * 0.28;
  c.beginPath();
  c.moveTo(x - cr, y);
  c.lineTo(x + cr, y);
  c.moveTo(x, y - cr * 0.8);
  c.lineTo(x, y + cr * 0.8);
  c.stroke();

  if (motes > 0) {
    for (let i = 0; i < motes; i += 1) {
      const a = seed + i * 2.17 + timeSec * (0.55 + (i % 3) * 0.25);
      const dist = r * (0.18 + ((i * 0.29) % 0.48));
      const mx = Math.round(x + Math.cos(a) * dist);
      const my = Math.round(y + Math.sin(a * 1.2) * dist * 0.65 - ((timeSec * 9 + i * 7) % 14));
      c.fillStyle = rgba(coreRgb, alpha * 0.78);
      c.fillRect(mx, my, 2, 2);
    }
  }

  c.restore();
}

/**
 * Directional volumetric light beam (for beacons, windows, watchtowers, portals).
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
 * Polygonal runic ground bloom for shrines & altars.
 */
export function drawRunicBloom(c, x, y, rx, ry, colorHex, intensity = 0.3, timeSec = 0) {
  const rgb = hexToRgb(colorHex);
  const pulse = 0.88 + Math.sin(timeSec * 3.4 + x * 0.03) * 0.12;
  c.save();
  c.globalCompositeOperation = 'lighter';
  const grad = c.createLinearGradient(x - rx, y, x + rx, y);
  grad.addColorStop(0, rgba(rgb, 0));
  grad.addColorStop(0.5, rgba(rgb, intensity * pulse));
  grad.addColorStop(1, rgba(rgb, 0));
  c.fillStyle = grad;
  c.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + timeSec * 0.12;
    const vx = x + Math.cos(a) * rx;
    const vy = y + Math.sin(a) * ry;
    if (i === 0) c.moveTo(vx, vy);
    else c.lineTo(vx, vy);
  }
  c.closePath();
  c.fill();
  c.restore();
}
