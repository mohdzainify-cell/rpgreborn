import { ITEM_DEFS } from '../../gameData.js';
import { drawScatteredLight } from '../../worldRender/lighting.js';
import { BLACKSMITH_CONFIG } from './config.js';

const MIN_BLACKSMITH_LEVEL = BLACKSMITH_CONFIG.minLevel || 5;
const SCENE_W = 320;
const SCENE_H = 180;

const SPECIAL_EFFECTS = [
  { id: 'ember_edge', label: 'Ember Edge (+Burn)', cost: 90, color: '#f97316' },
  { id: 'frost_bite', label: 'Frost Bite (+Slow)', cost: 110, color: '#38bdf8' },
  { id: 'vital_ward', label: 'Vital Ward (+Regen)', cost: 120, color: '#4ade80' },
];

function px(c, x, y, w, h, col) {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function isGearItem(item) {
  if (!item || typeof item !== 'object') return false;
  if (item.type === 'weapon' || item.type === 'armor' || item.slot === 'weapon' || item.slot === 'armor') {
    return true;
  }
  return /sword|bow|staff|mace|dagger|blade|hammer|plate|tunic|robe|cloak|armor|aegis|crown|shroud|garb|wrap|cuirass|harness|mantle|regalia|vestment|hide/i.test(
    String(item.itemId || '')
  );
}

function getItemLabel(item) {
  if (!item) return '';
  return ITEM_DEFS?.[item.itemId]?.name || String(item.itemId || '').replace(/_/g, ' ');
}

function getItemColor(item) {
  return ITEM_DEFS?.[item?.itemId]?.color || '#fbbf24';
}

function drawSoftLanternRays(c, lx, ly, radius, timeSec, seed) {
  const flicker = 0.96 + Math.sin(timeSec * 6.2 + seed) * 0.03 + Math.sin(timeSec * 13.4 + seed * 1.7) * 0.02;
  const r = radius * flicker;
  c.save();
  c.globalCompositeOperation = 'lighter';

  const halo = c.createRadialGradient(lx, ly, 2, lx, ly, r);
  halo.addColorStop(0, `rgba(255, 248, 220, ${(0.15 * flicker).toFixed(3)})`);
  halo.addColorStop(0.32, `rgba(245, 158, 11, ${(0.085 * flicker).toFixed(3)})`);
  halo.addColorStop(0.68, `rgba(245, 158, 11, ${(0.028 * flicker).toFixed(3)})`);
  halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
  c.fillStyle = halo;
  c.beginPath();
  c.arc(lx, ly, r, 0, Math.PI * 2);
  c.fill();

  const rays = 10;
  for (let i = 0; i < rays; i += 1) {
    const baseAng = (i / rays) * Math.PI * 2 + Math.sin(timeSec * 0.6 + seed + i) * 0.04;
    const downBias = Math.sin(baseAng) > 0 ? 1.06 : 0.92;
    const len = r * (i % 2 === 0 ? 1.04 : 0.84) * downBias;
    const halfW = 0.28;
    const ex = lx + Math.cos(baseAng) * len;
    const ey = ly + Math.sin(baseAng) * len;
    const x1 = lx + Math.cos(baseAng - halfW) * len;
    const y1 = ly + Math.sin(baseAng - halfW) * len;
    const x2 = lx + Math.cos(baseAng + halfW) * len;
    const y2 = ly + Math.sin(baseAng + halfW) * len;

    const g = c.createLinearGradient(lx, ly, ex, ey);
    g.addColorStop(0, `rgba(255, 251, 235, ${(0.075 * flicker).toFixed(3)})`);
    g.addColorStop(0.45, `rgba(245, 158, 11, ${(0.036 * flicker).toFixed(3)})`);
    g.addColorStop(1, 'rgba(245, 158, 11, 0)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(lx, ly);
    c.lineTo(x1, y1);
    c.lineTo(x2, y2);
    c.closePath();
    c.fill();
  }

  for (let m = 0; m < 2; m += 1) {
    const a = timeSec * (0.9 + m * 0.45) + seed + m * 2.7;
    const mx = Math.round(lx + Math.cos(a) * (12 + m * 9));
    const my = Math.round(ly + Math.sin(a * 1.2) * (10 + m * 7));
    c.fillStyle = 'rgba(254, 249, 195, 0.30)';
    c.fillRect(mx, my, 2, 2);
  }
  c.restore();
}

function drawVulcanKeeper(c, cx, cy, timeSec, talking, strikeProg) {
  const bob = Math.round(Math.sin(timeSec * 2.7) * 1.3);
  const blink = Math.sin(timeSec * 0.85 + 0.7) > 0.96;
  const mouthOpen = talking && Math.sin(timeSec * 15) > 0.15;

  // Broad shoulders & dark charcoal smith tunic
  px(c, cx - 30, cy + 8 + bob, 60, 36, '#0f172a');
  px(c, cx - 27, cy + 10 + bob, 54, 34, '#334155');
  // Heavy ember-trimmed forge leather apron
  px(c, cx - 19, cy + 12 + bob, 38, 32, '#451a03');
  px(c, cx - 15, cy + 14 + bob, 30, 30, '#7c2d12');
  px(c, cx - 15, cy + 14 + bob, 4, 28, '#9a3412');
  px(c, cx + 11, cy + 14 + bob, 4, 28, '#9a3412');
  // Copper apron buckles & forge belt emblem
  px(c, cx - 16, cy + 18 + bob, 5, 4, '#f97316');
  px(c, cx - 15, cy + 19 + bob, 3, 2, '#fef08a');
  px(c, cx + 11, cy + 18 + bob, 5, 4, '#f97316');
  px(c, cx + 12, cy + 19 + bob, 3, 2, '#fef08a');
  px(c, cx - 6, cy + 28 + bob, 12, 6, '#1e293b');
  px(c, cx - 4, cy + 29 + bob, 8, 4, '#f59e0b');
  // Muscular forearms & leather bracers
  px(c, cx - 34, cy + 16 + bob, 10, 22, '#c88b55');
  px(c, cx - 34, cy + 28 + bob, 10, 8, '#3b2416');
  px(c, cx + 24, cy + 16 + bob, 10, 22, '#c88b55');
  px(c, cx + 24, cy + 28 + bob, 10, 8, '#3b2416');

  // Head & soot-streaked iron-grey braided beard
  px(c, cx - 15, cy - 22 + bob, 30, 32, '#1e293b');
  px(c, cx - 13, cy - 20 + bob, 26, 28, '#dfa26b');
  px(c, cx - 13, cy - 1 + bob, 26, 13, '#334155');
  px(c, cx - 11, cy + 3 + bob, 22, 10, '#475569');
  px(c, cx - 8, cy + 9 + bob, 16, 6, '#1e293b');
  px(c, cx - 3, cy + 10 + bob, 6, 4, '#f59e0b'); // Gold beard clasp

  // Dark leather forge headband + brass goggles pushed up on forehead
  px(c, cx - 15, cy - 24 + bob, 30, 8, '#451a03');
  px(c, cx - 14, cy - 23 + bob, 28, 6, '#7c2d12');
  px(c, cx - 11, cy - 25 + bob, 9, 8, '#b45309');
  px(c, cx - 10, cy - 24 + bob, 7, 6, '#facc15');
  px(c, cx - 9, cy - 23 + bob, 5, 4, '#0ea5e9');
  px(c, cx - 8, cy - 23 + bob, 2, 2, '#e0f2fe');
  px(c, cx + 2, cy - 25 + bob, 9, 8, '#b45309');
  px(c, cx + 3, cy - 24 + bob, 7, 6, '#facc15');
  px(c, cx + 4, cy - 23 + bob, 5, 4, '#0ea5e9');
  px(c, cx + 5, cy - 23 + bob, 2, 2, '#e0f2fe');
  px(c, cx - 2, cy - 22 + bob, 4, 2, '#1e293b');

  // Heavy brows, eyes & mouth
  px(c, cx - 10, cy - 12 + bob, 7, 2, '#334155');
  px(c, cx + 3, cy - 12 + bob, 7, 2, '#334155');
  if (!blink) {
    px(c, cx - 7, cy - 9 + bob, 4, 4, '#0f172a');
    px(c, cx + 3, cy - 9 + bob, 4, 4, '#0f172a');
    px(c, cx - 6, cy - 9 + bob, 1, 1, '#ffffff');
    px(c, cx + 4, cy - 9 + bob, 1, 1, '#ffffff');
  }
  px(c, cx - 3, cy + 1 + bob, 6, mouthOpen ? 4 : 2, mouthOpen ? '#7f1d1d' : '#dfa26b');

  // Smithing hammer held in Vulcan's right hand (swings on forge actions!)
  const swingAng = strikeProg > 0
    ? -0.85 + Math.sin(strikeProg * Math.PI) * 1.45
    : Math.sin(timeSec * 2.2) * 0.08 - 0.25;
  c.save();
  c.translate(cx + 30, cy + 24 + bob);
  c.rotate(swingAng);
  px(c, -2, -26, 4, 28, '#78350f');
  px(c, -1, -26, 2, 26, '#b45309');
  px(c, -9, -34, 18, 10, '#0f172a');
  px(c, -8, -33, 16, 8, '#475569');
  px(c, -7, -33, 14, 3, '#cbd5e1');
  c.restore();
}

function drawAnvilAndGear(c, ax, ay, item, timeSec, strikeTimer) {
  const hotGlow = strikeTimer > 0 ? Math.min(1, strikeTimer * 1.8) : 0;

  // Heavy oak anvil stump collar resting on counter top
  px(c, ax - 36, ay + 22, 72, 6, 'rgba(0, 0, 0, 0.42)');
  px(c, ax - 32, ay + 18, 64, 8, '#261409');
  px(c, ax - 30, ay + 19, 60, 5, '#5c3a1a');
  px(c, ax - 30, ay + 20, 60, 2, '#334155'); // Iron band

  // Flanged anvil foot & tapered waist
  px(c, ax - 26, ay + 11, 52, 9, '#0f172a');
  px(c, ax - 24, ay + 12, 48, 7, '#334155');
  px(c, ax - 22, ay + 12, 44, 2, '#64748b');
  px(c, ax - 16, ay + 3, 32, 10, '#0f172a');
  px(c, ax - 14, ay + 4, 28, 8, '#475569');
  px(c, ax - 12, ay + 4, 8, 8, '#64748b');

  // Heavy iron anvil top block + pointed left horn + square right heel
  px(c, ax - 44, ay - 6, 18, 4, '#0f172a');
  px(c, ax - 40, ay - 8, 16, 8, '#0f172a');
  px(c, ax - 42, ay - 5, 16, 3, '#64748b');
  px(c, ax - 38, ay - 7, 14, 5, '#94a3b8');
  px(c, ax - 36, ay - 7, 12, 2, '#e2e8f0');

  px(c, ax - 27, ay - 10, 58, 15, '#0f172a');
  px(c, ax - 25, ay - 9, 54, 13, '#475569');
  px(c, ax - 25, ay - 9, 54, 4, '#cbd5e1');
  px(c, ax - 24, ay - 9, 52, 2, '#f8fafc');
  px(c, ax + 19, ay - 8, 4, 3, '#0f172a'); // Hardy hole

  // Subtle heat bounce on anvil face when hammering
  if (hotGlow > 0.02) {
    drawScatteredLight(c, ax, ay - 10, 34, '#f97316', {
      intensity: 0.42 * hotGlow,
      coreColor: '#fffbeb',
      flicker: 0.12,
      timeSec,
      seed: 9.1,
    });
  }

  // Draw selected gear piece resting on top of the anvil face
  if (!item) return;
  const id = String(item.itemId || '').toLowerCase();
  const baseCol = getItemColor(item);
  const fxDef = SPECIAL_EFFECTS.find((f) => f.id === item.effect);
  const bob = Math.round(Math.sin(timeSec * 3.2) * 1.2);
  const ix = ax;
  const iy = ay - 18 + bob;

  if (fxDef || (item.upgradeLevel || 0) > 0) {
    drawScatteredLight(c, ix, iy, 22, fxDef ? fxDef.color : '#facc15', {
      intensity: 0.22,
      coreColor: '#fffbeb',
      flicker: 0.08,
      timeSec,
      seed: 3.7,
    });
  }

  c.save();
  c.translate(ix, iy);
  if (id.includes('dagger') || id.includes('fang') || id.includes('twin')) {
    px(c, -22, -3, 44, 6, '#0f172a');
    px(c, -18, -2, 8, 4, '#451a03');
    px(c, -10, -5, 3, 10, '#facc15');
    px(c, -7, -2, 26, 4, baseCol);
    px(c, -6, -1, 24, 2, '#f8fafc');
  } else if (id.includes('bow')) {
    px(c, -18, -6, 36, 4, '#0f172a');
    px(c, -16, -5, 32, 3, baseCol);
    px(c, -16, -2, 32, 1, '#e2e8f0');
    px(c, -10, -7, 22, 2, '#f8fafc');
  } else if (id.includes('staff')) {
    px(c, -24, -2, 38, 5, '#0f172a');
    px(c, -23, -1, 36, 3, '#78350f');
    px(c, 12, -6, 12, 12, '#0f172a');
    px(c, 13, -5, 10, 10, baseCol);
    px(c, 15, -3, 4, 4, '#ffffff');
  } else if (id.includes('hammer') || id.includes('mace')) {
    px(c, -22, -2, 34, 4, '#78350f');
    px(c, 8, -8, 12, 16, '#0f172a');
    px(c, 9, -7, 10, 14, baseCol);
    px(c, 11, -5, 4, 10, '#fef08a');
  } else if (id.includes('sword') || id.includes('blade')) {
    px(c, -26, -3, 52, 6, '#0f172a');
    px(c, -24, -2, 9, 4, '#451a03');
    px(c, -15, -7, 4, 14, '#facc15');
    px(c, -11, -2, 34, 4, hotGlow > 0.3 ? '#fb923c' : baseCol);
    px(c, -10, -1, 32, 2, hotGlow > 0.3 ? '#fef08a' : '#ffffff');
  } else {
    // Armor chestplate / cloak resting neatly on anvil
    px(c, -13, -10, 26, 20, '#0f172a');
    px(c, -11, -8, 22, 16, baseCol);
    px(c, -14, -10, 6, 6, '#cbd5e1');
    px(c, 8, -10, 6, 6, '#cbd5e1');
    px(c, -3, -8, 6, 16, '#facc15');
    px(c, -11, 2, 22, 3, '#1e293b');
  }
  c.restore();
}

export function createBlacksmithController({
  getState,
  sendWs,
  onOpenChange,
  onPopup,
  onStateChanged,
}) {
  let isOpen = false;
  let rootEl = null;
  let mode = 'greeting'; // 'greeting' | 'forge'
  let selectedUid = null;
  let selectedEffect = 'ember_edge';
  let msgTimer = null;
  let rafId = null;
  let lastNowMs = 0;
  let greetElapsed = 0;
  let strikeTimer = 0;
  let sparks = [];

  const offCanvas = document.createElement('canvas');
  offCanvas.width = SCENE_W;
  offCanvas.height = SCENE_H;
  const octx = offCanvas.getContext('2d');

  function readState() {
    const raw = typeof getState === 'function' ? getState() : {};
    const player = raw?.player || {};
    const inventory = Array.isArray(raw?.inventory)
      ? raw.inventory
      : Array.isArray(player?.inventory)
        ? player.inventory
        : [];
    const coins = Number.isFinite(Number(raw?.coins))
      ? Number(raw.coins)
      : Number(player?.coins || 0);
    return { raw, player, inventory, coins };
  }

  function setMessage(text, isError = false) {
    const msgEl = rootEl?.querySelector('#bs-scene-msg');
    if (!msgEl) return;
    msgEl.textContent = text;
    msgEl.classList.toggle('error', Boolean(isError));
    if (msgTimer) clearTimeout(msgTimer);
    if (text) {
      msgTimer = setTimeout(() => {
        msgEl.textContent = '';
        msgEl.classList.remove('error');
      }, 2800);
    }
  }

  function spawnAnvilSparks(colorHex = '#facc15') {
    strikeTimer = 0.65;
    for (let i = 0; i < 18; i += 1) {
      const ang = -Math.PI + Math.random() * Math.PI;
      const spd = 45 + Math.random() * 115;
      sparks.push({
        x: 228 + (Math.random() - 0.5) * 14,
        y: 126 + (Math.random() - 0.5) * 4,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 24,
        life: 0.35 + Math.random() * 0.45,
        maxLife: 0.8,
        col: i % 3 === 0 ? '#fffbeb' : i % 2 === 0 ? colorHex : '#fb923c',
      });
    }
  }

  function spendCoins(stateObj, amount) {
    const cost = Math.max(0, Math.floor(Number(amount) || 0));
    if (cost <= 0) return true;
    if (stateObj.coins < cost) {
      setMessage(`Need ${cost} Coins!`, true);
      return false;
    }
    const nextCoins = Math.max(0, stateObj.coins - cost);
    if (typeof stateObj.raw?.setCoins === 'function') {
      stateObj.raw.setCoins(nextCoins);
    } else if (stateObj.raw && 'coins' in stateObj.raw) {
      stateObj.raw.coins = nextCoins;
    }
    if (stateObj.player) stateObj.player.coins = nextCoins;
    return true;
  }

  function getGearAndCurrent() {
    const stateObj = readState();
    const gear = stateObj.inventory.filter(isGearItem);
    if (!selectedUid && gear[0]) selectedUid = gear[0].uid || gear[0].itemId;
    let idx = gear.findIndex((g) => (g.uid && g.uid === selectedUid) || g.itemId === selectedUid);
    if (idx < 0) idx = 0;
    const current = gear[idx] || null;
    if (current) selectedUid = current.uid || current.itemId;
    return { stateObj, gear, idx, current };
  }

  function stepGear(delta) {
    if (!isOpen || mode !== 'forge') return;
    const { gear, idx } = getGearAndCurrent();
    if (gear.length <= 1) return;
    const nextIdx = Math.max(0, Math.min(gear.length - 1, idx + delta));
    if (nextIdx === idx) return;
    selectedUid = gear[nextIdx].uid || gear[nextIdx].itemId;
    render();
  }

  function drawSceneFrame(nowMs) {
    if (!isOpen || !rootEl) return;
    const canvas = rootEl.querySelector('#bs-scene-canvas');
    const ctx = canvas ? canvas.getContext('2d') : null;
    if (!canvas || !ctx) return;

    const dt = lastNowMs ? Math.min(0.05, Math.max(0.001, (nowMs - lastNowMs) / 1000)) : 0.016;
    lastNowMs = nowMs;
    const timeSec = nowMs / 1000;
    greetElapsed += dt;
    if (strikeTimer > 0) strikeTimer = Math.max(0, strikeTimer - dt);

    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const s = sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 240 * dt;
      s.life -= dt;
      if (s.life <= 0) sparks.splice(i, 1);
    }

    const { current } = getGearAndCurrent();
    const shakeX = strikeTimer > 0.45 ? Math.round((Math.random() - 0.5) * 3) : 0;
    const shakeY = strikeTimer > 0.45 ? Math.round((Math.random() - 0.5) * 3) : 0;

    octx.imageSmoothingEnabled = false;
    octx.fillStyle = '#0f0a06';
    octx.fillRect(0, 0, SCENE_W, SCENE_H);

    octx.save();
    octx.translate(shakeX, shakeY);

    // Dark plank workshop wall
    px(octx, -10, -10, SCENE_W + 20, SCENE_H + 20, '#1c1008');
    for (let x = 0; x < SCENE_W + 22; x += 22) {
      px(octx, x, 0, 20, SCENE_H, '#311b0d');
      px(octx, x, 0, 2, SCENE_H, '#452613');
      px(octx, x + 19, 0, 2, SCENE_H, '#170c05');
    }
    px(octx, 0, 24, SCENE_W, 10, '#261409');
    px(octx, 0, 26, SCENE_W, 4, '#5c3a1a');

    // Back-left Stone Forge Hearth behind Vulcan
    const fx = 16;
    px(octx, fx, 40, 58, 86, '#1e293b');
    px(octx, fx + 3, 43, 52, 80, '#334155');
    px(octx, fx + 3, 52, 52, 2, '#1e293b');
    px(octx, fx + 20, 43, 2, 9, '#1e293b');
    px(octx, fx + 38, 43, 2, 9, '#1e293b');
    px(octx, fx + 8, 58, 42, 4, '#475569');
    px(octx, fx + 10, 62, 38, 54, '#090d16');
    px(octx, fx + 12, 64, 34, 50, '#130b0a');

    drawScatteredLight(octx, fx + 29, 98, 28, '#f97316', {
      intensity: 0.30,
      coreColor: '#fef08a',
      flicker: 0.14,
      timeSec,
      seed: 5.5,
    });

    px(octx, fx + 12, 108, 34, 6, '#1c1917');
    px(octx, fx + 14, 109, 30, 4, '#7f1d1d');
    for (let k = 0; k < 6; k += 1) {
      const pulse = Math.sin(timeSec * 8 + k * 1.9);
      px(octx, fx + 15 + k * 5, 109 + (k % 2), 3, 2, pulse > 0.2 ? '#facc15' : '#ea580c');
    }

    const baseHeights = [10, 17, 23, 27, 22, 16, 10];
    for (let i = 0; i < baseHeights.length; i += 1) {
      const wave = Math.sin(timeSec * 12 + i * 1.7) * 3 + Math.sin(timeSec * 21 - i * 2.4) * 1.8;
      const h = Math.max(6, Math.round(baseHeights[i] + wave));
      const drift = Math.round(Math.sin(timeSec * 9.5 + i * 2.1) * 1.4);
      const tx = fx + 14 + i * 4;
      const ty = 110 - h;
      px(octx, tx + drift, ty, 2, 3, '#dc2626');
      px(octx, tx + Math.round(drift * 0.6), ty + 2, 4, Math.max(3, h - 2), '#ea580c');
      const midH = Math.max(2, Math.round(h * 0.68));
      px(octx, tx + 1 + Math.round(drift * 0.3), 110 - midH, 3, midH, '#f97316');
      const yelH = Math.max(2, Math.round(h * 0.45));
      px(octx, tx + 1, 110 - yelH, 2, yelH, '#facc15');
    }
    const coreH = 6 + Math.round(Math.sin(timeSec * 16) * 2);
    px(octx, fx + 23, 110 - coreH, 12, coreH, '#fef08a');
    px(octx, fx + 26, 110 - Math.max(3, coreH - 2), 6, Math.max(3, coreH - 2), '#fffbeb');

    for (let e = 0; e < 5; e += 1) {
      const p = (timeSec * (0.9 + e * 0.14) + e * 0.23) % 1;
      const ex = Math.round(fx + 16 + ((e * 7) % 24) + Math.sin(timeSec * 6 + e * 2.3) * 3);
      const ey = Math.round(104 - p * 34);
      px(octx, ex, ey, p < 0.5 ? 2 : 1, p < 0.5 ? 2 : 1, p < 0.35 ? '#fef08a' : p < 0.7 ? '#fb923c' : '#ef4444');
    }

    // Back-right Wall Tool Rack behind the Anvil (tongs, spare hammer, horseshoe)
    const rx = 194;
    px(octx, rx, 56, 92, 6, '#1e293b');
    px(octx, rx + 2, 57, 88, 3, '#475569');
    // Hanging tongs
    px(octx, rx + 12, 62, 3, 22, '#64748b');
    px(octx, rx + 17, 62, 3, 22, '#64748b');
    px(octx, rx + 11, 66, 10, 3, '#cbd5e1');
    // Hanging spare sledge
    px(octx, rx + 42, 62, 3, 24, '#78350f');
    px(octx, rx + 37, 82, 13, 7, '#475569');
    px(octx, rx + 38, 82, 11, 2, '#94a3b8');
    // Golden horseshoe
    px(octx, rx + 68, 63, 12, 3, '#d97706');
    px(octx, rx + 67, 65, 3, 11, '#f59e0b');
    px(octx, rx + 78, 65, 3, 11, '#f59e0b');
    px(octx, rx + 68, 74, 3, 3, '#fde047');
    px(octx, rx + 77, 74, 3, 3, '#fde047');

    // Blacksmith Orange & Charcoal Striped Awning
    const sw = 24;
    for (let i = -1; i < 16; i += 1) {
      const sx = i * sw;
      const col = Math.abs(i) % 2 === 0 ? '#c2410c' : '#334155';
      px(octx, sx, 0, sw, 20, col);
      px(octx, sx + 2, 20, sw - 4, 5, col);
      px(octx, sx + 4, 25, sw - 8, 2, '#0f172a');
    }

    // Two Soft Hanging Lanterns
    for (const lx of [60, SCENE_W - 60]) {
      const sway = Math.round(Math.sin(timeSec * 2.5 + lx) * 2);
      px(octx, lx + sway, 22, 2, 12, '#1e293b');
      px(octx, lx - 5 + sway, 33, 12, 2, '#1e293b');
      px(octx, lx - 4 + sway, 35, 10, 11, '#334155');
      px(octx, lx - 2 + sway, 37, 6, 7, '#f59e0b');
      px(octx, lx - 1 + sway, 38, 4, 4, '#fffbeb');
      drawSoftLanternRays(octx, lx + sway + 1, 40, 54, timeSec, lx * 0.13 + 3.1);
    }

    // Vulcan the Master Smith on the LEFT side
    const talking = mode === 'greeting' && greetElapsed < 2.2;
    const strikeProg = strikeTimer > 0 ? Math.min(1, (0.65 - strikeTimer) / 0.35) : 0;
    drawVulcanKeeper(octx, 102, 112, timeSec, talking, strikeProg < 1 ? strikeProg : 0);

    // Front Wooden Counter
    px(octx, -10, 144, SCENE_W + 20, 40, '#3b2416');
    px(octx, -10, 144, SCENE_W + 20, 6, '#a16207');
    px(octx, -10, 144, SCENE_W + 20, 2, '#eab308');
    for (let cx = 8; cx < SCENE_W; cx += 28) {
      px(octx, cx, 150, 2, 30, '#261409');
    }

    // Heavy Iron Anvil on the RIGHT side of the screen (with selected item resting on it)
    drawAnvilAndGear(octx, 228, 134, mode === 'forge' ? current : null, timeSec, strikeTimer);

    // Forge sparks bursting off the anvil
    for (const s of sparks) {
      const sz = s.life > 0.25 ? 2 : 1;
      px(octx, s.x, s.y, sz, sz, s.col);
    }

    octx.restore();

    const cw = Math.max(160, Math.round(canvas.clientWidth || 640));
    const ch = Math.max(90, Math.round(canvas.clientHeight || 360));
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(offCanvas, 0, 0, SCENE_W, SCENE_H, 0, 0, cw, ch);

    rafId = requestAnimationFrame(drawSceneFrame);
  }

  function ensureDom() {
    if (rootEl && document.body.contains(rootEl)) return rootEl;
    const existing = document.getElementById('blacksmith-fpv-modal');
    if (existing) existing.remove();

    const el = document.createElement('div');
    el.id = 'blacksmith-fpv-modal';
    el.className = 'modal-backdrop inv-backdrop hidden';

    el.innerHTML = `
      <div class="modal-card shop-scene-modal bs-shop-modal">
        <div class="shop-scene-topbar">
          <h2 id="bs-scene-title">${BLACKSMITH_CONFIG.name || "Vulcan's Anvil"}</h2>
          <div class="shop-scene-top-right">
            <span id="bs-scene-coins" class="inv-count-pill coin-pill">Coins: 0</span>
            <button type="button" id="bs-close-btn" class="hud-btn shop-x-btn" aria-label="Close Blacksmith">✕</button>
          </div>
        </div>
        <div class="shop-scene-body">
          <div class="shop-stage">
            <canvas id="bs-scene-canvas" class="bs-scene-canvas" width="640" height="360"></canvas>
            <div id="bs-browse-panel" class="shop-browse-overlay hidden">
              <button type="button" id="bs-prev-btn" class="shop-arrow-btn left" aria-label="Previous Gear">&#9664;</button>
              <button type="button" id="bs-next-btn" class="shop-arrow-btn right" aria-label="Next Gear">&#9654;</button>
              <span id="bs-item-counter" class="shop-counter-pill">1 / 1</span>
            </div>
          </div>
          <div class="shop-info-pane">
            <div id="bs-greeting-panel" class="shop-greeting-box">
              <div id="bs-keeper-name" class="shop-keeper-tag">${BLACKSMITH_CONFIG.keeperName || 'Vulcan the Master Smith'}</div>
              <p id="bs-keeper-text" class="shop-keeper-dialogue"></p>
              <div class="shop-greeting-actions">
                <button type="button" id="bs-yes-btn" class="hud-btn primary">Use the Anvil</button>
                <button type="button" id="bs-no-btn" class="hud-btn">No thanks</button>
              </div>
            </div>
            <div id="bs-item-card" class="shop-item-card hidden">
              <div class="shop-item-card-head">
                <span id="bs-item-name" class="shop-item-title">Gear</span>
                <span id="bs-item-tier" class="shop-item-price-tag">+0 Tier</span>
              </div>
              <p id="bs-item-desc" class="shop-item-desc-text"></p>
              <div class="bs-actions-grid">
                <button type="button" id="bs-act-upgrade" class="store-buy-btn bs-btn-upgrade">Upgrade</button>
                <button type="button" id="bs-act-repair" class="store-buy-btn bs-btn-repair">Repair</button>
                <button type="button" id="bs-act-stat" class="store-buy-btn bs-btn-stat">Temper</button>
              </div>
              <div class="bs-fx-row">
                <select id="bs-fx-select" class="bs-fx-select"></select>
                <button type="button" id="bs-act-effect" class="store-buy-btn bs-btn-effect">Imbue</button>
                <button type="button" id="bs-back-btn" class="hud-btn">Step Back</button>
              </div>
            </div>
          </div>
        </div>
        <p id="bs-scene-msg" class="inv-msg" style="margin:6px 0 0;"></p>
      </div>
    `;

    el.addEventListener('click', (e) => {
      if (e.target === el) close();
    });
    el.querySelector('#bs-close-btn').addEventListener('click', () => close());
    el.querySelector('#bs-no-btn').addEventListener('click', () => close());
    el.querySelector('#bs-yes-btn').addEventListener('click', () => {
      const { gear } = getGearAndCurrent();
      if (gear.length === 0) return;
      mode = 'forge';
      render();
    });
    el.querySelector('#bs-back-btn').addEventListener('click', () => {
      mode = 'greeting';
      greetElapsed = 0;
      render();
    });
    el.querySelector('#bs-prev-btn').addEventListener('click', () => stepGear(-1));
    el.querySelector('#bs-next-btn').addEventListener('click', () => stepGear(1));

    const fxSelect = el.querySelector('#bs-fx-select');
    fxSelect.innerHTML = SPECIAL_EFFECTS.map(
      (f) => `<option value="${f.id}">${f.label} (${f.cost}c)</option>`
    ).join('');
    fxSelect.value = selectedEffect;
    fxSelect.addEventListener('change', (e) => {
      selectedEffect = e.target.value;
      e.target.blur();
      render();
    });

    const emit = (payload) => {
      try {
        if (typeof sendWs === 'function') sendWs(payload);
      } catch {}
      onStateChanged?.(payload);
      render();
    };

    el.querySelector('#bs-act-upgrade').addEventListener('click', () => {
      const { stateObj, current } = getGearAndCurrent();
      if (!current) return;
      const tier = Number(current.upgradeLevel || 0);
      const statBonus = Number(current.statBonus || 0);
      const upgradeCost = 45 + tier * 35;
      if (!spendCoins(stateObj, upgradeCost)) return render();
      current.upgradeLevel = tier + 1;
      current.statBonus = statBonus + 2;
      spawnAnvilSparks('#f97316');
      setMessage(`Upgraded ${getItemLabel(current)} to +${current.upgradeLevel}!`);
      emit({ type: 'blacksmith_action', action: 'upgrade', uid: current.uid, itemId: current.itemId, cost: upgradeCost });
    });

    el.querySelector('#bs-act-repair').addEventListener('click', () => {
      const { stateObj, current } = getGearAndCurrent();
      if (!current) return;
      const dur = Number(current.durability ?? 100);
      if (dur >= 100) {
        setMessage('Already at 100% durability!', true);
        return render();
      }
      const repairCost = Math.max(10, Math.round(((100 - dur) / 100) * 30));
      if (!spendCoins(stateObj, repairCost)) return render();
      current.durability = 100;
      spawnAnvilSparks('#38bdf8');
      setMessage(`Repaired ${getItemLabel(current)} to 100%!`);
      emit({ type: 'blacksmith_action', action: 'repair', uid: current.uid, itemId: current.itemId, cost: repairCost });
    });

    el.querySelector('#bs-act-stat').addEventListener('click', () => {
      const { stateObj, current } = getGearAndCurrent();
      if (!current) return;
      const statBonus = Number(current.statBonus || 0);
      const statCost = 60 + statBonus * 40;
      if (!spendCoins(stateObj, statCost)) return render();
      current.statBonus = statBonus + 3;
      spawnAnvilSparks('#4ade80');
      setMessage(`Tempered ${getItemLabel(current)} (+${current.statBonus} Stats)!`);
      emit({ type: 'blacksmith_action', action: 'boost_stats', uid: current.uid, itemId: current.itemId, cost: statCost });
    });

    el.querySelector('#bs-act-effect').addEventListener('click', () => {
      const { stateObj, current } = getGearAndCurrent();
      if (!current) return;
      const fxObj = SPECIAL_EFFECTS.find((f) => f.id === selectedEffect) || SPECIAL_EFFECTS[0];
      if (!spendCoins(stateObj, fxObj.cost)) return render();
      current.effect = fxObj.id;
      spawnAnvilSparks(fxObj.color);
      setMessage(`Imbued ${getItemLabel(current)} with ${fxObj.label}!`);
      emit({ type: 'blacksmith_action', action: 'imbue_effect', uid: current.uid, itemId: current.itemId, effect: fxObj.id, cost: fxObj.cost });
    });

    document.body.appendChild(el);
    rootEl = el;
    return el;
  }

  function render() {
    const el = ensureDom();
    const { stateObj, gear, idx, current } = getGearAndCurrent();
    const coins = stateObj.coins;

    el.querySelector('#bs-scene-coins').textContent = `Coins: ${coins}`;

    const isGreeting = mode === 'greeting' || !current;
    el.querySelector('#bs-greeting-panel').classList.toggle('hidden', !isGreeting);
    el.querySelector('#bs-browse-panel').classList.toggle('hidden', isGreeting);
    el.querySelector('#bs-item-card').classList.toggle('hidden', isGreeting);

    if (isGreeting) {
      el.querySelector('#bs-keeper-text').textContent =
        gear.length > 0
          ? "Heat's up! I'm Vulcan. Set your weapons or armor on my anvil to upgrade, repair, temper stats, or imbue effects."
          : "I'm Vulcan! Bring a weapon or piece of armor in your bag and I'll fire up the anvil for you.";
      el.querySelector('#bs-yes-btn').disabled = gear.length === 0;
      return;
    }

    const tier = Number(current.upgradeLevel || 0);
    const dur = Number(current.durability ?? 100);
    const statBonus = Number(current.statBonus || 0);
    const upgradeCost = 45 + tier * 35;
    const repairCost = dur >= 100 ? 0 : Math.max(10, Math.round(((100 - dur) / 100) * 30));
    const statCost = 60 + statBonus * 40;
    const fxObj = SPECIAL_EFFECTS.find((f) => f.id === selectedEffect) || SPECIAL_EFFECTS[0];
    const activeFxLabel = SPECIAL_EFFECTS.find((f) => f.id === current.effect)?.label || (current.effect || 'None');

    el.querySelector('#bs-item-counter').textContent = `${idx + 1} / ${gear.length}`;
    el.querySelector('#bs-prev-btn').disabled = idx <= 0;
    el.querySelector('#bs-next-btn').disabled = idx >= gear.length - 1;

    const nameEl = el.querySelector('#bs-item-name');
    nameEl.textContent = `${getItemLabel(current)}${tier > 0 ? ` +${tier}` : ''}`;
    nameEl.style.color = getItemColor(current);

    const tierEl = el.querySelector('#bs-item-tier');
    tierEl.textContent = `+${statBonus} Stats · Dur ${dur}%`;
    tierEl.style.color = dur < 40 ? '#f87171' : '#fbbf24';

    el.querySelector('#bs-item-desc').textContent = `Imbued Effect: ${activeFxLabel}`;

    const upBtn = el.querySelector('#bs-act-upgrade');
    upBtn.textContent = `Upgrade +1 · ${upgradeCost}c`;
    upBtn.disabled = coins < upgradeCost;

    const repBtn = el.querySelector('#bs-act-repair');
    repBtn.textContent = dur >= 100 ? 'Durability 100%' : `Repair · ${repairCost}c`;
    repBtn.disabled = dur >= 100 || coins < repairCost;

    const statBtn = el.querySelector('#bs-act-stat');
    statBtn.textContent = `Temper +3 · ${statCost}c`;
    statBtn.disabled = coins < statCost;

    const fxBtn = el.querySelector('#bs-act-effect');
    fxBtn.textContent = `Imbue · ${fxObj.cost}c`;
    fxBtn.disabled = coins < fxObj.cost;
    el.querySelector('#bs-fx-select').value = selectedEffect;
  }

  window.addEventListener('keydown', (e) => {
    if (!isOpen || mode !== 'forge') return;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      e.preventDefault();
      stepGear(1);
    } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      e.preventDefault();
      stepGear(-1);
    }
  });

  function open() {
    const stateObj = readState();
    const level = Number(stateObj.player?.level || 1);
    if (level < MIN_BLACKSMITH_LEVEL) {
      onPopup?.(
        (stateObj.player?.x || 0) + 16,
        (stateObj.player?.y || 0) - 12,
        `Blacksmith requires Level ${MIN_BLACKSMITH_LEVEL}`,
        '#fca5a5'
      );
      return false;
    }
    const el = ensureDom();
    mode = 'greeting';
    greetElapsed = 0;
    strikeTimer = 0;
    sparks = [];
    lastNowMs = 0;
    isOpen = true;
    setMessage('');
    el.classList.remove('hidden');
    render();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(drawSceneFrame);
    onOpenChange?.(true);
    return true;
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (rootEl) rootEl.classList.add('hidden');
    setMessage('');
    onOpenChange?.(false);
  }

  return {
    isOpen: () => isOpen,
    open,
    close,
    render,
    minLevel: MIN_BLACKSMITH_LEVEL,
  };
}
