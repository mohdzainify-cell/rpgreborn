import {
  AFK_ZONE,
  ANCIENT_SEAL_ALTAR,
  ARENA_ZONE,
  CLASSES,
  DEATH_ANIM_SEC,
  DUEL_BOX,
  GUARDIAN_VISUALS,
  HOLLOW_THRONE,
  ITEM_DEFS,
  MOB_VISUALS,
  PLAZA_FOUNTAIN,
  QUEST_MASTER,
  RARITY_META,
  REGIONS,
  REMOTE_DEATH_ANIM_SEC,
  ROCKS,
  RUIN_PILLARS,
  SAFE_ZONE,
  SHOPS,
  TREES,
  WORLD_BORDER,
  getBowRange,
  getHitbox,
  getHurtbox,
  getSwordsmanAngle,
  isAssassinWeapon,
  isBowWeapon,
  isMeleeWeapon,
  isPaladinWeapon,
  isStaffWeapon,
} from './gameData.js';
import { drawPlayerPixel } from './renderEntities.js';
import { hash2D, px } from './renderWorldObjects.js';
import { drawRunicBloom, drawScatteredLight } from './worldRender/lighting.js';
import {
  drawSafeTownFountain,
  drawSafeTownGround,
  drawSafeTownProp,
  getSafeTownYProps,
} from './worldRender/safeTown.js';

const WORLD_W = 14000;
const WORLD_H = 10000;
const MAINLAND_RECT = { x: 3200, y: 2500, w: 7600, h: 5000 };

const BRIDGES = [
  { id: 'bridge_highlands', name: 'Highland Bridge', x: 2900, y: 4880, w: 340, h: 240, dir: 'horizontal', deck: '#7c5338', trim: '#fdba74', accent: '#f97316' },
  { id: 'bridge_venomwood', name: 'Venomwood Bridge', x: 8780, y: 2220, w: 240, h: 320, dir: 'vertical', deck: '#3f5a2b', trim: '#86efac', accent: '#22c55e' },
  { id: 'bridge_mire', name: 'Hollow Mire Bridge', x: 5000, y: 7460, w: 240, h: 320, dir: 'vertical', deck: '#4a325c', trim: '#d8b4fe', accent: '#a855f7' },
  { id: 'bridge_frozen', name: 'Glacial Bridge', x: 5000, y: 2220, w: 240, h: 320, dir: 'vertical', deck: '#648da8', trim: '#bae6fd', accent: '#38bdf8' },
  { id: 'bridge_ashen', name: 'Obsidian Bridge', x: 10760, y: 4880, w: 340, h: 240, dir: 'horizontal', deck: '#3f2222', trim: '#fca5a5', accent: '#ef4444' },
];

const REGION_PALETTES = {
  shattered_highlands: { ground: '#5c3c28', patch: '#754b31', crack: '#2c180f', accent: '#f97316' },
  venomwood: { ground: '#1a3320', patch: '#23452a', crack: '#112214', accent: '#22c55e' },
  hollow_mire: { ground: '#241b35', patch: '#31234a', crack: '#160f24', accent: '#a855f7' },
  frozen_kingdom: { ground: '#94b8d1', patch: '#b4d2e8', crack: '#6489a6', accent: '#38bdf8' },
  ashen_wastes: { ground: '#261d21', patch: '#36262a', crack: '#ef4444', accent: '#ef4444' },
};

function drawCustomWeaponOverlay(c, ent, weaponId, timeSec, swingTimer) {
  const def = weaponId ? ITEM_DEFS[weaponId] : null;
  if (!def || def.type !== 'weapon') return;
  const cx = Math.round(ent.x + 16);
  const cy = Math.round(ent.y + 22);
  const baseAngle = getSwordsmanAngle(ent);
  const swingArc = swingTimer > 0 ? Math.sin((1 - swingTimer / 0.2) * Math.PI) * 1.15 - 0.5 : 0;

  if (isAssassinWeapon(def)) {
    const bladeMain =
      weaponId === 'eclipse_twins' ? '#e11d48'
      : weaponId === 'nightblade_daggers' ? '#9333ea'
      : weaponId === 'venom_fangs' || weaponId === 'venomfang_daggers' ? '#22c55e'
      : '#94a3b8';
    const bladeEdge =
      weaponId === 'eclipse_twins' ? '#fecdd3'
      : weaponId === 'nightblade_daggers' ? '#e9d5ff'
      : weaponId === 'venom_fangs' || weaponId === 'venomfang_daggers' ? '#bbf7d0'
      : '#f8fafc';
    for (const [angOff, yShift] of [[-0.24, -4], [0.28, 4]]) {
      c.save();
      c.translate(cx, cy);
      c.rotate(baseAngle + angOff + swingArc);
      px(c, 5, yShift - 1, 4, 3, '#0f172a');
      px(c, 8, yShift - 3, 2, 7, weaponId === 'eclipse_twins' ? '#facc15' : '#334155');
      px(c, 10, yShift - 1, 11, 3, bladeMain);
      px(c, 10, yShift, 10, 1, bladeEdge);
      px(c, 21, yShift, 2, 1, bladeEdge);
      c.restore();
    }
  } else if (isPaladinWeapon(def)) {
    c.save();
    c.translate(cx, cy);
    c.rotate(baseAngle + swingArc);
    if (weaponId === 'kings_blade') {
      px(c, 4, -2, 6, 4, '#facc15');
      px(c, 9, -8, 3, 16, '#facc15');
      px(c, 12, -3, 22, 6, '#18181b');
      px(c, 13, -2, 20, 4, '#f43f5e');
      px(c, 14, -1, 18, 2, '#fef08a');
    } else if (weaponId === 'devourer_maul' || weaponId === 'radiant_hammer') {
      px(c, 4, -2, 16, 3, '#78350f');
      px(c, 17, -8, 9, 16, weaponId === 'devourer_maul' ? '#b91c1c' : '#d97706');
      px(c, 19, -6, 5, 12, weaponId === 'devourer_maul' ? '#fb923c' : '#fef08a');
    } else if (weaponId === 'initiate_mace') {
      px(c, 5, -2, 14, 3, '#78350f');
      px(c, 17, -5, 9, 9, '#ca8a04');
      px(c, 19, -3, 5, 5, '#fef08a');
    } else {
      const isSeraph = weaponId === 'seraphim_greatsword';
      px(c, 4, -2, 6, 4, '#f8fafc');
      px(c, 9, isSeraph ? -7 : -5, 3, isSeraph ? 14 : 10, '#facc15');
      px(c, 12, isSeraph ? -3 : -2, isSeraph ? 19 : 16, isSeraph ? 6 : 4, '#eab308');
      px(c, 12, -1, isSeraph ? 18 : 15, 2, '#fef9c3');
    }
    c.restore();
  } else if (weaponId === 'primordial_staff') {
    c.save();
    c.translate(cx, cy);
    c.rotate(baseAngle);
    px(c, 4, -1, 17, 3, '#18181b');
    px(c, 19, -4, 7, 8, '#facc15');
    px(c, 20, -3, 5, 6, '#f43f5e');
    if (Math.sin(timeSec * 8) > -0.2) px(c, 21, -2, 2, 2, '#ffffff');
    c.restore();
  }
}

/**
 * Renders a character in a seated bench posture (tucked posture, bench contact shadow, zero walk bob).
 */
function drawSeatedCharacter(c, ent, opts, timeSec, customWeaponId) {
  const seatedEnt = { ...ent, walkPhase: 0, renderWalk: 0 };
  const cx = Math.round(seatedEnt.x + 16);
  const footY = Math.round(seatedEnt.y + 40);

  c.save();
  c.fillStyle = 'rgba(0, 0, 0, 0.28)';
  c.beginPath();
  c.ellipse(cx, footY - 4, 11, 4, 0, 0, Math.PI * 2);
  c.fill();

  c.translate(cx, footY - 3);
  c.scale(1.02, 0.86);
  c.translate(-cx, -(footY - 6));

  drawPlayerPixel(c, seatedEnt, opts, timeSec);
  if (customWeaponId) drawCustomWeaponOverlay(c, seatedEnt, customWeaponId, timeSec, 0);
  c.restore();
}

function drawPlayerComplete(c, ent, opts, meta, timeSec) {
  const wDef = opts.rawWeaponId ? ITEM_DEFS[opts.rawWeaponId] : null;
  const isCustomWep = Boolean(
    wDef && (isPaladinWeapon(wDef) || isAssassinWeapon(wDef) || wDef.id === 'primordial_staff')
  );
  const baseOpts = { ...opts, weaponId: isCustomWep ? null : opts.rawWeaponId };

  c.save();
  if (meta.divineBuffed) {
    drawRunicBloom(c, ent.x + 16, ent.y + 24, 24, 18, '#facc15', 0.34, timeSec);
  }
  if (meta.shadowStepped || meta.invisible) {
    c.globalAlpha = meta.isLocal ? 0.45 : 0.08;
  }

  if (meta.sitting && !meta.dead) {
    drawSeatedCharacter(c, ent, baseOpts, timeSec, isCustomWep ? opts.rawWeaponId : null);
  } else {
    drawPlayerPixel(c, ent, baseOpts, timeSec);
    if (isCustomWep && !meta.dead) {
      drawCustomWeaponOverlay(c, ent, opts.rawWeaponId, timeSec, ent.swingTimer || 0);
    }
  }
  c.restore();

  if (meta.webHp > 0 && !meta.dead) {
    c.save();
    c.strokeStyle = 'rgba(241, 245, 249, 0.85)';
    c.lineWidth = 1.5;
    for (let i = 0; i < 4; i += 1) {
      c.beginPath();
      c.moveTo(ent.x + 4, ent.y + 10 + i * 7);
      c.lineTo(ent.x + 28, ent.y + 14 + i * 6);
      c.stroke();
    }
    c.restore();
  }

  if (meta.dead || (meta.invisible && !meta.isLocal)) return;

  // Nameplate + Guild Tag + HP Bar (for remote players or party members)
  const cx = Math.round(ent.x + 16);
  const topY = Math.round(ent.y - 10);
  if (meta.username) {
    c.save();
    c.font = 'bold 10px monospace';
    c.textAlign = 'center';
    const tag = meta.guildTag ? `[${meta.guildTag}] ` : '';
    const partyStar = meta.inParty ? '★ ' : '';
    const label = `${partyStar}${tag}${meta.username} · L${meta.level || 1}`;
    const tw = c.measureText(label).width + 8;
    c.fillStyle = 'rgba(9, 15, 29, 0.72)';
    c.fillRect(Math.round(cx - tw / 2), topY - 11, tw, 13);
    c.fillStyle = meta.isLocal ? '#7dd3fc' : meta.inParty ? '#4ade80' : '#f8fafc';
    c.fillText(label, cx, topY - 1);

    if (!meta.isLocal && meta.maxHp > 0) {
      const bw = 34;
      const pct = Math.max(0, Math.min(1, (meta.hp || 0) / meta.maxHp));
      px(c, cx - 17, topY + 3, bw, 4, '#0f172a');
      px(c, cx - 16, topY + 4, Math.round((bw - 2) * pct), 2, meta.inParty ? '#4ade80' : '#ef4444');
    }
    c.restore();
  }

  if (meta.emote) {
    c.save();
    c.font = 'bold 13px sans-serif';
    c.textAlign = 'center';
    c.fillStyle = 'rgba(15, 23, 42, 0.85)';
    c.fillRect(cx - 16, topY - 34, 32, 18);
    c.fillStyle = '#fef08a';
    c.fillText(meta.emote, cx, topY - 21);
    c.restore();
  }
}

function drawWorldTerrain(c, minX, minY, maxX, maxY, state, timeSec) {
  // 1. Deep Ocean Backdrop + Animated Wave Glints
  c.fillStyle = '#0c233a';
  c.fillRect(minX - 20, minY - 20, maxX - minX + 40, maxY - minY + 40);

  const wx0 = Math.floor(minX / 96) * 96;
  const wy0 = Math.floor(minY / 96) * 96;
  for (let wy = wy0; wy <= maxY; wy += 96) {
    for (let wx = wx0; wx <= maxX; wx += 96) {
      const shift = Math.round(Math.sin(timeSec * 1.6 + wx * 0.01 + wy * 0.01) * 8);
      px(c, wx + 18 + shift, wy + 28, 22, 3, 'rgba(56, 189, 248, 0.14)');
      px(c, wx + 54 - shift, wy + 68, 16, 2, 'rgba(186, 230, 253, 0.10)');
    }
  }

  // 2. Mainland Island Base + Shore Rim
  const ml = MAINLAND_RECT;
  if (ml.x + ml.w >= minX && ml.x <= maxX && ml.y + ml.h >= minY && ml.y <= maxY) {
    px(c, ml.x - 16, ml.y - 16, ml.w + 32, ml.h + 32, '#1e3a5f');
    px(c, ml.x - 8, ml.y - 8, ml.w + 16, ml.h + 16, '#c2a878');
    px(c, ml.x, ml.y, ml.w, ml.h, '#376b3f');

    const gx0 = Math.max(ml.x, Math.floor(minX / 96) * 96);
    const gy0 = Math.max(ml.y, Math.floor(minY / 96) * 96);
    const gx1 = Math.min(ml.x + ml.w, Math.ceil(maxX / 96) * 96);
    const gy1 = Math.min(ml.y + ml.h, Math.ceil(maxY / 96) * 96);
    for (let gy = gy0; gy < gy1; gy += 96) {
      for (let gx = gx0; gx < gx1; gx += 96) {
        const h = hash2D(gx * 0.07, gy * 0.09);
        if (h > 0.45) px(c, gx + 14, gy + 16, 40, 22, h > 0.75 ? '#3f7847' : '#2f5e36');
      }
    }

    // Mainland Stone Highways connecting Safe Town directly to ALL 5 Bridges!
    const roadCol = '#64748b';
    const roadEdge = '#334155';
    const drawRoad = (x, y, w, h) => {
      px(c, x - 4, y - 4, w + 8, h + 8, roadEdge);
      px(c, x, y, w, h, roadCol);
    };
    // West-East Cross-Mainland Highway (Highlands Bridge <-> Safe Town <-> Ashen Bridge)
    drawRoad(ml.x, PLAZA_FOUNTAIN.y - 34, ml.w, 68);
    // North-South Central Spine
    drawRoad(PLAZA_FOUNTAIN.x - 34, ml.y, 68, ml.h);
    // Spur North-West -> Frozen Kingdom Bridge (x=5120)
    drawRoad(5086, ml.y, 68, PLAZA_FOUNTAIN.y - ml.y);
    // Spur North-East -> Venomwood Bridge (x=8900)
    drawRoad(8866, ml.y, 68, PLAZA_FOUNTAIN.y - ml.y);
    // Spur South-West -> Hollow Mire Bridge (x=5120)
    drawRoad(5086, PLAZA_FOUNTAIN.y, 68, ml.y + ml.h - PLAZA_FOUNTAIN.y);
  }

  // 3. All 5 Lost Regions Terrain
  for (const reg of Object.values(REGIONS)) {
    const pal = REGION_PALETTES[reg.id] || REGION_PALETTES.shattered_highlands;
    for (const b of reg.bounds) {
      if (b.x + b.w < minX - 24 || b.x > maxX + 24 || b.y + b.h < minY - 24 || b.y > maxY + 24) continue;
      px(c, b.x - 12, b.y - 12, b.w + 24, b.h + 24, '#0f172a');
      px(c, b.x, b.y, b.w, b.h, pal.ground);

      const rx0 = Math.max(b.x, Math.floor(minX / 110) * 110);
      const ry0 = Math.max(b.y, Math.floor(minY / 110) * 110);
      const rx1 = Math.min(b.x + b.w, Math.ceil(maxX / 110) * 110);
      const ry1 = Math.min(b.y + b.h, Math.ceil(maxY / 110) * 110);
      for (let ry = ry0; ry < ry1; ry += 110) {
        for (let rx = rx0; rx < rx1; rx += 110) {
          const h = hash2D(rx * 0.11, ry * 0.13);
          if (h > 0.35) px(c, rx + 12, ry + 14, 48, 28, pal.patch);
          // Cracked ground veins for Shattered Highlands & Ashen Wastes
          if ((reg.id === 'shattered_highlands' || reg.id === 'ashen_wastes') && h > 0.55) {
            c.strokeStyle = pal.crack;
            c.lineWidth = reg.id === 'ashen_wastes' ? 2 : 2.5;
            c.beginPath();
            c.moveTo(rx + 20, ry + 26);
            c.lineTo(rx + 52, ry + 48);
            c.lineTo(rx + 84, ry + 36);
            c.stroke();
          }
        }
      }
    }

    // Boss Arena Floor Ring
    const ar = reg.arena;
    if (ar && ar.x + ar.w >= minX && ar.x <= maxX && ar.y + ar.h >= minY && ar.y <= maxY) {
      c.save();
      c.strokeStyle = pal.accent;
      c.lineWidth = 3;
      c.strokeRect(ar.x, ar.y, ar.w, ar.h);
      drawRunicBloom(c, ar.spawnX, ar.spawnY, 120, 95, pal.accent, 0.2, timeSec);
      c.restore();
    }
  }

  // 4. Hollow Throne Circular Dais
  const ht = HOLLOW_THRONE.arena;
  if (ht.x + ht.w >= minX && ht.x <= maxX && ht.y + ht.h >= minY && ht.y <= maxY) {
    c.save();
    c.fillStyle = '#18111c';
    c.beginPath();
    c.arc(ht.cx, ht.cy, ht.radius, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#f43f5e';
    c.lineWidth = 4;
    c.stroke();
    drawRunicBloom(c, ht.cx, ht.cy, 210, 170, '#f43f5e', 0.26, timeSec);
    c.restore();
  }

  // 5. All 5 Detailed Bridges
  for (const br of BRIDGES) {
    if (br.x + br.w < minX - 20 || br.x > maxX + 20 || br.y + br.h < minY - 20 || br.y > maxY + 20) continue;
    px(c, br.x - 6, br.y - 6, br.w + 12, br.h + 12, '#0f172a');
    px(c, br.x, br.y, br.w, br.h, br.deck);
    if (br.dir === 'horizontal') {
      px(c, br.x, br.y, br.w, 12, br.trim);
      px(c, br.x, br.y + br.h - 12, br.w, 12, br.trim);
      for (let bx = br.x + 16; bx < br.x + br.w - 8; bx += 24) {
        px(c, bx, br.y + 12, 3, br.h - 24, 'rgba(15, 23, 42, 0.35)');
      }
    } else {
      px(c, br.x, br.y, 12, br.h, br.trim);
      px(c, br.x + br.w - 12, br.y, 12, br.h, br.trim);
      for (let by = br.y + 16; by < br.y + br.h - 8; by += 24) {
        px(c, br.x + 12, by, br.w - 24, 3, 'rgba(15, 23, 42, 0.35)');
      }
    }
  }

  // 6. Safe Town Ground & Mosaic Fountain Plaza
  drawSafeTownGround(c, minX, minY, maxX, maxY, state, timeSec);

  // 7. Ancient Seal Altar
  const alt = ANCIENT_SEAL_ALTAR;
  if (alt.x + 120 >= minX && alt.x - 120 <= maxX && alt.y + 120 >= minY && alt.y - 120 <= maxY) {
    const sock = state.worldBosses?.altar?.socketedGems || [];
    drawRunicBloom(c, alt.x, alt.y, 76, 62, '#facc15', 0.3, timeSec);
    c.save();
    c.fillStyle = '#1e293b';
    c.beginPath();
    c.arc(alt.x, alt.y, 44, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#facc15';
    c.lineWidth = 3;
    c.stroke();
    const gemCols = ['#f97316', '#22c55e', '#a855f7', '#38bdf8', '#ef4444'];
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const gx = Math.round(alt.x + Math.cos(a) * 28);
      const gy = Math.round(alt.y + Math.sin(a) * 28);
      const filled = i < sock.length;
      px(c, gx - 5, gy - 5, 10, 10, '#0f172a');
      px(c, gx - 4, gy - 4, 8, 8, filled ? gemCols[i] : '#334155');
    }
    c.restore();
  }

  // 8. Regional Objectives, Objective Gates, Boss Arena Lockdown Walls, Hazards & Telegraphs
  const wb = state.worldBosses || {};
  for (const reg of Object.values(REGIONS)) {
    const rs = wb.regions?.[reg.id];
    const objs = rs?.objectives || reg.objectives || [];
    for (const o of objs) {
      if (o.x + 60 < minX || o.x - 60 > maxX || o.y + 60 < minY || o.y - 60 > maxY) continue;
      const col = o.completed ? '#4ade80' : (REGION_PALETTES[reg.id]?.accent || '#facc15');
      drawRunicBloom(c, o.x, o.y, 38, 28, col, 0.28, timeSec);
      px(c, o.x - 16, o.y - 24, 32, 36, '#1e293b');
      px(c, o.x - 13, o.y - 21, 26, 30, col);
      px(c, o.x - 9, o.y - 16, 18, 18, o.completed ? '#dcfce7' : '#0f172a');
    }

    if (!rs?.gateOpen && reg.gate) {
      const g = reg.gate;
      if (g.x + g.w >= minX && g.x <= maxX && g.y + g.h >= minY && g.y <= maxY) {
        c.fillStyle = 'rgba(239, 68, 68, 0.45)';
        c.fillRect(g.x, g.y, g.w, g.h);
        c.strokeStyle = '#fca5a5';
        c.lineWidth = 2;
        c.strokeRect(g.x, g.y, g.w, g.h);
      }
    }
  }

  if (!wb.altar?.throneOpen && HOLLOW_THRONE.gate) {
    const tg = HOLLOW_THRONE.gate;
    if (tg.x + tg.w >= minX && tg.x <= maxX && tg.y + tg.h >= minY && tg.y <= maxY) {
      c.fillStyle = 'rgba(244, 63, 94, 0.48)';
      c.fillRect(tg.x, tg.y, tg.w, tg.h);
    }
  }

  // Boss Arena Lockdown Walls (pulsing crimson seal when g.arenaLocked === true)
  for (const g of wb.guardians || []) {
    if (!g.alive || (!g.arenaLocked && g.state !== 'entering')) continue;
    const ar = g.id === 'primordial_king' ? HOLLOW_THRONE.arena : REGIONS[g.regionId]?.arena;
    if (!ar || ar.x + ar.w < minX || ar.x > maxX || ar.y + ar.h < minY || ar.y > maxY) continue;
    c.save();
    c.strokeStyle = g.arenaLocked
      ? `rgba(239, 68, 68, ${(0.72 + Math.sin(timeSec * 8) * 0.25).toFixed(3)})`
      : `rgba(250, 204, 21, ${(0.55 + Math.sin(timeSec * 6) * 0.25).toFixed(3)})`;
    c.lineWidth = g.arenaLocked ? 8 : 4;
    if (!g.arenaLocked) c.setLineDash([14, 10]);
    c.strokeRect(ar.x, ar.y, ar.w, ar.h);
    c.restore();
  }

  // Boss Attack Telegraphs
  for (const t of wb.telegraphs || []) {
    const p = Math.max(0, Math.min(1, t.progress || 0));
    c.save();
    c.strokeStyle = t.color || '#ef4444';
    c.fillStyle = t.color || '#ef4444';
    if (t.shape === 'circle') {
      c.globalAlpha = 0.16 + p * 0.28;
      c.beginPath();
      c.arc(t.x, t.y, t.radius * p, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha = 0.85;
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
      c.stroke();
    } else if (t.shape === 'ring') {
      c.globalAlpha = 0.16 + p * 0.26;
      c.beginPath();
      c.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
      c.arc(t.x, t.y, t.innerRadius || 0, 0, Math.PI * 2, true);
      c.fill();
      c.globalAlpha = 0.85;
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
      c.stroke();
    } else if (t.shape === 'line') {
      c.translate(t.x, t.y);
      c.rotate(t.angle || 0);
      const w = t.width || 54;
      c.globalAlpha = 0.16 + p * 0.28;
      c.fillRect(0, -w / 2, (t.length || 200) * p, w);
      c.globalAlpha = 0.85;
      c.lineWidth = 2;
      c.strokeRect(0, -w / 2, t.length || 200, w);
    } else if (t.shape === 'cone') {
      const half = (t.spread || 1.2) / 2;
      c.globalAlpha = 0.16 + p * 0.28;
      c.beginPath();
      c.moveTo(t.x, t.y);
      c.arc(t.x, t.y, (t.radius || 140) * p, (t.angle || 0) - half, (t.angle || 0) + half);
      c.closePath();
      c.fill();
      c.globalAlpha = 0.85;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(t.x, t.y);
      c.arc(t.x, t.y, t.radius || 140, (t.angle || 0) - half, (t.angle || 0) + half);
      c.closePath();
      c.stroke();
    }
    c.restore();
  }

  // Regional Hazards
  for (const h of wb.hazards || []) {
    c.save();
    c.strokeStyle = h.color || '#f97316';
    c.fillStyle = h.color || '#f97316';
    c.globalAlpha = h.active ? 0.35 : 0.14;
    c.beginPath();
    c.arc(h.x, h.y, h.radius || 44, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 0.75;
    c.lineWidth = 2;
    c.stroke();
    c.restore();
  }
}

function drawShopBuilding(c, s, nearShop) {
  const isNear = nearShop?.id === s.id;
  px(c, s.x - 4, s.y + s.h - 4, s.w + 8, 12, 'rgba(0,0,0,0.35)');
  px(c, s.x, s.y, s.w, s.h, '#1e293b');
  px(c, s.x + 4, s.y + 24, s.w - 8, s.h - 28, '#475569');
  // Pitched timber roof
  const roofCol = s.id === 'potion_shop' ? '#6b21a8' : s.id === 'armor_shop' ? '#1d4ed8' : '#b45309';
  const roofTrim = s.id === 'potion_shop' ? '#c084fc' : s.id === 'armor_shop' ? '#60a5fa' : '#f59e0b';
  px(c, s.x - 6, s.y - 8, s.w + 12, 34, '#0f172a');
  px(c, s.x - 4, s.y - 6, s.w + 8, 30, roofCol);
  px(c, s.x - 4, s.y + 20, s.w + 8, 4, roofTrim);
  // Warm door & windows
  const dx = Math.round(s.x + s.w / 2 - 14);
  px(c, dx, s.y + s.h - 32, 28, 32, '#29170a');
  px(c, dx + 3, s.y + s.h - 29, 22, 29, '#78350f');
  px(c, s.x + 12, s.y + 36, 18, 16, '#fef08a');
  px(c, s.x + s.w - 30, s.y + 36, 18, 16, '#fef08a');

  c.save();
  c.font = 'bold 11px monospace';
  c.textAlign = 'center';
  c.fillStyle = isNear ? '#fef08a' : '#e2e8f0';
  c.fillText(s.name || 'Shop', s.x + s.w / 2, s.y - 14);
  c.restore();
}

function drawQuestMasterNPC(c, state, timeSec) {
  const qm = QUEST_MASTER;
  const cx = Math.round(qm.x + qm.w / 2);
  const cy = Math.round(qm.y + qm.h / 2);
  px(c, cx - 14, qm.y + qm.h - 6, 28, 8, 'rgba(0,0,0,0.35)');
  px(c, cx - 12, cy - 8, 24, 26, '#312e81');
  px(c, cx - 10, cy - 6, 20, 22, '#4338ca');
  px(c, cx - 8, cy - 20, 16, 14, '#fde68a');
  px(c, cx - 11, cy - 26, 22, 7, '#6366f1');
  px(c, cx - 4, cy - 10, 8, 6, '#e2e8f0');

  const bob = Math.round(Math.sin(timeSec * 4.5) * 3);
  c.save();
  c.font = 'bold 16px monospace';
  c.textAlign = 'center';
  c.fillStyle = state.questReady ? '#4ade80' : '#facc15';
  c.fillText(state.questReady ? '?' : '!', cx, cy - 34 + bob);
  c.font = 'bold 10px monospace';
  c.fillStyle = '#fef08a';
  c.fillText(qm.name || 'Elder Aldric', cx, qm.y + qm.h + 13);
  c.restore();
}

function drawMobOrPet(c, m, isPet, timeSec) {
  const mx = Math.round(m.renderX ?? m.x);
  const my = Math.round(m.renderY ?? m.y);
  const vis = MOB_VISUALS[m.typeKey] || {};
  const r = vis.radius || 16;
  const hop = Math.abs(Math.sin(m.hopPhase || timeSec * 4)) * 4;
  const hurt = (m.hurtTimer || 0) > 0;

  const kindColor = {
    slime: '#4ade80', spider: '#334155', golem: '#78716c', witch: '#9333ea',
    beetle: '#ea580c', sentinel: '#57534e', shardling: '#f59e0b',
    stalker: '#15803d', sporepod: '#84cc16', widow: '#1e293b',
    wraith: '#c084fc', husk: '#4c1d95', acolyte: '#7e22ce',
    frostwolf: '#7dd3fc', halberdier: '#38bdf8', frostbinder: '#bae6fd',
    cinderimp: '#f97316', charredknight: '#991b1b', pyroclast: '#dc2626',
  }[m.kind] || vis.color || '#f43f5e';

  c.save();
  if (!m.alive && !isPet) c.globalAlpha = Math.max(0, (m.deathFade || 0) * 1.8);
  c.fillStyle = 'rgba(0,0,0,0.34)';
  c.beginPath();
  c.ellipse(mx, my + r * 0.65, r * 0.85, r * 0.4, 0, 0, Math.PI * 2);
  c.fill();

  const bodyCol = hurt ? '#ffffff' : kindColor;
  px(c, mx - r, my - r - Math.round(hop), r * 2, r * 1.8, '#0f172a');
  px(c, mx - r + 2, my - r + 2 - Math.round(hop), r * 2 - 4, r * 1.8 - 4, bodyCol);
  // Eyes
  px(c, mx - Math.round(r * 0.45), my - Math.round(r * 0.35) - Math.round(hop), 4, 4, isPet ? '#34d399' : '#fef08a');
  px(c, mx + Math.round(r * 0.15), my - Math.round(r * 0.35) - Math.round(hop), 4, 4, isPet ? '#34d399' : '#fef08a');

  if (m.alive || isPet) {
    const bw = Math.max(28, r * 2);
    const pct = Math.max(0, Math.min(1, (m.hp || 0) / Math.max(1, m.maxHp || 1)));
    px(c, Math.round(mx - bw / 2), my - r - 12 - Math.round(hop), bw, 5, '#0f172a');
    px(c, Math.round(mx - bw / 2 + 1), my - r - 11 - Math.round(hop), Math.round((bw - 2) * pct), 3, isPet ? '#34d399' : '#ef4444');
    c.font = 'bold 9.5px monospace';
    c.textAlign = 'center';
    c.fillStyle = isPet ? '#6ee7b7' : '#e2e8f0';
    c.fillText(m.label || m.kind || 'Mob', mx, my - r - 15 - Math.round(hop));
  }
  c.restore();
}

function drawGuardianBoss(c, g, timeSec) {
  if (!g.alive) return;
  const vis = GUARDIAN_VISUALS[g.id] || { radius: 42, color: '#ef4444' };
  const r = vis.radius || 42;
  const col = vis.color || '#ef4444';
  const gx = Math.round(g.x);
  const gy = Math.round(g.y);
  const entering = g.state === 'entering';
  const prog = entering ? Math.max(0.1, g.entranceProgress || 0) : 1;

  c.save();
  // Mirror Clones (Marsh Witch)
  for (const cl of g.clones || []) {
    c.save();
    c.globalAlpha = 0.52;
    px(c, cl.x - 18, cl.y - 28, 36, 52, '#a855f7');
    px(c, cl.x - 14, cl.y - 24, 28, 44, '#e879f9');
    c.restore();
  }

  // Entrance Summoning Beam + Rising Effect during 10-second join grace period
  if (entering) {
    drawScatteredLight(c, gx, gy, 140 * prog, col, { intensity: 0.65, timeSec, motes: 8 });
    c.fillStyle = 'rgba(255, 251, 235, 0.22)';
    c.fillRect(gx - 26 * prog, gy - 260, 52 * prog, 270);
  } else if (g.enraged) {
    drawRunicBloom(c, gx, gy, r + 32, r + 22, '#ef4444', 0.42, timeSec);
  }

  // Boss Body (scales up smoothly during entrance animation)
  const scale = entering ? 0.45 + 0.55 * prog : 1;
  c.translate(gx, gy);
  c.scale(scale, scale);

  c.fillStyle = 'rgba(0,0,0,0.45)';
  c.beginPath();
  c.ellipse(0, r * 0.72, r * 0.95, r * 0.42, 0, 0, Math.PI * 2);
  c.fill();

  const bodyCol = g.stoneSkin ? '#94a3b8' : g.coreExposed ? '#c084fc' : col;
  px(c, -r, -r, r * 2, r * 1.9, '#0f172a');
  px(c, -r + 4, -r + 4, r * 2 - 8, r * 1.9 - 8, bodyCol);
  // Crown / Horns
  px(c, -r * 0.6, -r - 12, 10, 14, '#facc15');
  px(c, r * 0.6 - 10, -r - 12, 10, 14, '#facc15');
  // Glowing Boss Eyes
  px(c, -16, -12, 10, 8, '#fef08a');
  px(c, 6, -12, 10, 8, '#fef08a');

  if (g.shieldUp) {
    c.strokeStyle = '#bae6fd';
    c.lineWidth = 4;
    c.strokeRect(-r - 6, -r - 6, r * 2 + 12, r * 1.9 + 12);
  }
  c.restore();

  // Boss Nameplate + Countdown / HP Bar
  c.save();
  const bw = 110;
  const pct = Math.max(0, Math.min(1, (g.hp || 0) / Math.max(1, g.maxHp || 1)));
  px(c, gx - bw / 2, gy - r - 24, bw, 9, '#0f172a');
  px(c, gx - bw / 2 + 1, gy - r - 23, Math.round((bw - 2) * pct), 7, entering ? '#facc15' : '#ef4444');
  c.font = 'bold 11px monospace';
  c.textAlign = 'center';
  c.fillStyle = entering ? '#fef08a' : '#fda4af';
  const title = entering
    ? `⚔ ${g.name} — LOCKS IN ${g.lockCountdown || 0}s`
    : `${g.name}${g.phase > 1 ? ` [P${g.phase}]` : ''} (${g.hp}/${g.maxHp})`;
  c.fillText(title, gx, gy - r - 29);
  c.restore();
}

export function renderWorld(c, canvas, state, nowMs) {
  const timeSec = nowMs / 1000;
  const vw = canvas.width || 1;
  const vh = canvas.height || 1;

  c.imageSmoothingEnabled = false;
  c.clearRect(0, 0, vw, vh);

  const scale = state.isSpectating
    ? Math.max(0.75, Math.min(vw / (ARENA_ZONE.w + 140), vh / (ARENA_ZONE.h + 140)))
    : Math.max(1.0, Math.min(1.38, Math.min(vw / 920, vh / 580)));

  const camX = state.isSpectating ? ARENA_ZONE.x + ARENA_ZONE.w / 2 : state.player.x + 16;
  const camY = state.isSpectating ? ARENA_ZONE.y + ARENA_ZONE.h / 2 : state.player.y + 20;
  const offsetX = Math.round(vw / 2 - camX * scale);
  const offsetY = Math.round(vh / 2 - camY * scale);

  const minX = -offsetX / scale - 80;
  const minY = -offsetY / scale - 80;
  const maxX = (vw - offsetX) / scale + 80;
  const maxY = (vh - offsetY) / scale + 80;

  c.save();
  c.translate(offsetX, offsetY);
  c.scale(scale, scale);

  // 1. Ground & Static Floor Layer
  drawWorldTerrain(c, minX, minY, maxX, maxY, state, timeSec);

  // 2. Build Y-Sorted Render Queue
  const queue = [];

  // Safe Town Props + Grand Illuminated Multi-Jet Fountain
  queue.push(...getSafeTownYProps(minX, minY, maxX, maxY));
  if (
    PLAZA_FOUNTAIN.x + 140 >= minX &&
    PLAZA_FOUNTAIN.x - 140 <= maxX &&
    PLAZA_FOUNTAIN.y + 140 >= minY &&
    PLAZA_FOUNTAIN.y - 140 <= maxY
  ) {
    queue.push({ kind: 'fountain', sortY: PLAZA_FOUNTAIN.y + 42 });
  }

  for (const s of SHOPS) {
    if (s.x + s.w < minX || s.x > maxX || s.y + s.h < minY || s.y > maxY) continue;
    queue.push({ kind: 'shop', sortY: s.y + s.h, data: s });
  }

  if (QUEST_MASTER.x + 80 >= minX && QUEST_MASTER.x - 80 <= maxX && QUEST_MASTER.y + 80 >= minY && QUEST_MASTER.y - 80 <= maxY) {
    queue.push({ kind: 'quest_master', sortY: QUEST_MASTER.y + QUEST_MASTER.h });
  }

  if (state.dummy && state.dummy.x + 60 >= minX && state.dummy.x - 60 <= maxX && state.dummy.y + 60 >= minY && state.dummy.y - 60 <= maxY) {
    queue.push({ kind: 'dummy', sortY: state.dummy.y + 38, data: state.dummy });
  }

  for (const t of TREES) {
    if (t.x + 70 < minX || t.x - 70 > maxX || t.y + 70 < minY || t.y - 70 > maxY) continue;
    queue.push({ kind: 'tree', sortY: t.y + (t.h || 40), data: t });
  }

  for (const r of ROCKS) {
    if (r.x + 50 < minX || r.x - 50 > maxX || r.y + 50 < minY || r.y - 50 > maxY) continue;
    queue.push({ kind: 'rock', sortY: r.y + (r.h || 24), data: r });
  }

  for (const p of RUIN_PILLARS) {
    if (p.x + p.w < minX || p.x > maxX || p.y + p.h < minY || p.y > maxY) continue;
    queue.push({ kind: 'pillar', sortY: p.y + p.h, data: p });
  }

  for (const st of state.stalls || []) {
    if (st.x + 60 < minX || st.x - 60 > maxX || st.y + 60 < minY || st.y - 60 > maxY) continue;
    queue.push({ kind: 'stall', sortY: st.y + 18, data: st });
  }

  for (const coin of state.droppedCoins.values()) {
    if (coin.x < minX || coin.x > maxX || coin.y < minY || coin.y > maxY) continue;
    queue.push({ kind: 'coin', sortY: coin.y, data: coin });
  }

  for (const drop of state.droppedItems.values()) {
    if (drop.x < minX || drop.x > maxX || drop.y < minY || drop.y > maxY) continue;
    queue.push({ kind: 'item', sortY: drop.y, data: drop });
  }

  for (const m of state.mobs.values()) {
    if (!m.alive && (m.deathFade || 0) <= 0) continue;
    const mx = m.renderX ?? m.x;
    const my = m.renderY ?? m.y;
    if (mx + 50 < minX || mx - 50 > maxX || my + 50 < minY || my - 50 > maxY) continue;
    queue.push({ kind: 'mob', sortY: my + 12, data: m });
  }

  for (const pet of state.pets || []) {
    if (pet.summoned === false) continue;
    queue.push({ kind: 'pet', sortY: (pet.renderY ?? pet.y) + 12, data: pet });
  }

  for (const g of state.worldBosses?.guardians || []) {
    if (!g.alive) continue;
    if (g.x + 140 < minX || g.x - 140 > maxX || g.y + 140 < minY || g.y - 140 > maxY) continue;
    queue.push({ kind: 'guardian', sortY: g.y + 38, data: g });
  }

  // Remote Players (with seated sortY bump so seated characters always sit on top of bench planks)
  for (const rp of state.remotePlayers.values()) {
    const rx = rp.renderX ?? rp.x;
    const ry = rp.renderY ?? rp.y;
    if (rx + 60 < minX || rx - 60 > maxX || ry + 60 < minY || ry - 60 > maxY) continue;
    queue.push({ kind: 'remote_player', sortY: ry + 40 + (rp.sitting ? 18 : 0), data: rp });
    if (rp.classId === 'tamer') {
      for (const rpet of rp.pets || []) {
        if (rpet.summoned === false) continue;
        queue.push({ kind: 'pet', sortY: (rpet.renderY ?? rpet.y) + 12, data: rpet });
      }
    }
  }

  // Local Player (with seated sortY bump)
  if (state.isLoggedIn && !state.isSpectating) {
    queue.push({ kind: 'local_player', sortY: state.player.y + state.player.h + (state.sitting ? 18 : 0) });
  }

  queue.sort((a, b) => a.sortY - b.sortY);

  const partyIds = new Set((state.party?.members || []).map((m) => m.accountId));

  // 3. Draw Y-Sorted Queue
  for (const item of queue) {
    if (item.kind === 'town_prop') {
      drawSafeTownProp(c, item.data, timeSec, state.nearBenchId || '');
    } else if (item.kind === 'fountain') {
      drawSafeTownFountain(c, timeSec, state);
    } else if (item.kind === 'shop') {
      drawShopBuilding(c, item.data, state.nearShop);
    } else if (item.kind === 'quest_master') {
      drawQuestMasterNPC(c, state, timeSec);
    } else if (item.kind === 'dummy') {
      const d = item.data;
      const shake = (d.hurtTimer || 0) > 0 ? Math.round(Math.sin(timeSec * 60) * 3) : 0;
      px(c, d.x + 12, d.y + 32, 8, 8, 'rgba(0,0,0,0.35)');
      px(c, d.x + 14 + shake, d.y + 18, 4, 20, '#78350f');
      px(c, d.x + 6 + shake, d.y + 12, 20, 6, '#92400e');
      px(c, d.x + 10 + shake, d.y + 4, 12, 16, d.hurtTimer > 0 ? '#ffffff' : '#d97706');
    } else if (item.kind === 'tree') {
      const t = item.data;
      const cx = Math.round(t.x + (t.w || 36) / 2);
      const by = Math.round(t.y + (t.h || 42));
      px(c, cx - 18, by - 6, 36, 10, 'rgba(0,0,0,0.3)');
      px(c, cx - 6, by - 22, 12, 22, '#5c3a21');
      px(c, cx - 22, by - 46, 44, 28, '#14532d');
      px(c, cx - 18, by - 54, 36, 24, '#166534');
      px(c, cx - 12, by - 52, 24, 12, '#22c55e');
    } else if (item.kind === 'rock') {
      const r = item.data;
      px(c, r.x, r.y + 4, r.w || 28, r.h || 20, '#334155');
      px(c, r.x + 3, r.y + 2, (r.w || 28) - 6, (r.h || 20) - 6, '#64748b');
      px(c, r.x + 5, r.y + 3, (r.w || 28) - 12, 4, '#94a3b8');
    } else if (item.kind === 'pillar') {
      const p = item.data;
      px(c, p.x, p.y - 16, p.w, p.h + 16, '#334155');
      px(c, p.x + 3, p.y - 14, p.w - 6, p.h + 10, '#64748b');
      px(c, p.x + 3, p.y - 14, p.w - 6, 4, '#cbd5e1');
    } else if (item.kind === 'stall') {
      const st = item.data;
      px(c, st.x - 24, st.y - 16, 48, 32, '#78350f');
      px(c, st.x - 26, st.y - 24, 52, 10, '#dc2626');
      px(c, st.x - 22, st.y - 24, 12, 10, '#fef08a');
      px(c, st.x + 10, st.y - 24, 12, 10, '#fef08a');
      c.font = 'bold 9.5px monospace';
      c.textAlign = 'center';
      c.fillStyle = '#fde68a';
      c.fillText(st.title || 'Stall', st.x, st.y - 28);
    } else if (item.kind === 'coin') {
      const cn = item.data;
      const bob = Math.round(Math.sin(timeSec * 5 + (cn.bobPhase || 0)) * 2);
      px(c, cn.x - 5, cn.y - 5 + bob, 10, 10, '#78350f');
      px(c, cn.x - 4, cn.y - 4 + bob, 8, 8, '#facc15');
      px(c, cn.x - 2, cn.y - 2 + bob, 3, 3, '#fef9c3');
    } else if (item.kind === 'item') {
      const d = item.data;
      const def = ITEM_DEFS[d.itemId];
      const rar = RARITY_META[def?.rarity || 'common'] || RARITY_META.common;
      const bob = Math.round(Math.sin(timeSec * 4.5 + (d.bobPhase || 0)) * 2.5);
      px(c, d.x - 7, d.y - 7 + bob, 14, 14, '#0f172a');
      px(c, d.x - 5, d.y - 5 + bob, 10, 10, rar.color);
    } else if (item.kind === 'mob') {
      drawMobOrPet(c, item.data, false, timeSec);
    } else if (item.kind === 'pet') {
      drawMobOrPet(c, item.data, true, timeSec);
    } else if (item.kind === 'guardian') {
      drawGuardianBoss(c, item.data, timeSec);
    } else if (item.kind === 'remote_player') {
      const rp = item.data;
      const rpEnt = {
        x: rp.renderX ?? rp.x,
        y: rp.renderY ?? rp.y,
        w: 32,
        h: 40,
        facing: rp.facing || 'right',
        aimAngle: rp.renderAim ?? rp.aimAngle ?? 0,
        useAimAngle: Boolean(rp.useAimAngle),
        walkPhase: rp.sitting ? 0 : (rp.renderWalk ?? 0),
        swingTimer: rp.swingTimer || 0,
        chargeSec: 0,
        cooldownTimer: 0,
      };
      const fallProg = rp.dead ? Math.min(1, (rp.deathAnim || 0) / REMOTE_DEATH_ANIM_SEC) : 0;
      drawPlayerComplete(
        c,
        rpEnt,
        {
          classObj: CLASSES[rp.classId] || CLASSES.basic_swordsman,
          rawWeaponId: rp.weaponId || null,
          armorId: rp.armorId || null,
          blocking: Boolean(rp.block),
          shielded: Boolean(rp.spawnProtected),
          speedBoosted: Boolean(rp.speedBoosted),
          poisoned: Boolean(rp.poisoned),
          drinkAnim: { timer: 0, kind: 'heal' },
          fallProgress: fallProg,
          hurtFlash: false,
        },
        {
          isLocal: false,
          sitting: Boolean(rp.sitting),
          dead: Boolean(rp.dead),
          divineBuffed: Boolean(rp.divineBuffed),
          shadowStepped: Boolean(rp.shadowStepped),
          invisible: Boolean(rp.invisible),
          webHp: rp.webHp || 0,
          username: rp.username || '',
          guildTag: rp.guildTag || '',
          level: rp.level || 1,
          hp: rp.hp || 0,
          maxHp: rp.maxHp || 100,
          inParty: partyIds.has(rp.accountId),
          emote: rp.emote || '',
        },
        timeSec
      );
    } else if (item.kind === 'local_player') {
      const fallProg = state.isDying
        ? Math.min(1, (state.deathAnimElapsed || 0) / DEATH_ANIM_SEC)
        : state.isDead
          ? 1
          : 0;
      drawPlayerComplete(
        c,
        { ...state.player, useAimAngle: Boolean(state.touchMode && state.hasTouchAimed) },
        {
          classObj: state.activeClass,
          rawWeaponId: state.equippedWeaponId || null,
          armorId: state.equippedArmorId || null,
          blocking: Boolean(state.isBlockingNow),
          shielded: Boolean(state.isSpawnProtected),
          speedBoosted: Boolean(state.speedBoosted),
          poisoned: Boolean(state.poisoned),
          drinkAnim: state.drinkAnim || { timer: 0, kind: 'heal' },
          fallProgress: fallProg,
          hurtFlash: (state.player.hurtFlashTimer || 0) > 0,
        },
        {
          isLocal: true,
          sitting: Boolean(state.sitting),
          dead: Boolean(state.isDead || state.isDying),
          divineBuffed: Boolean(state.divineBuffed),
          shadowStepped: Boolean(state.shadowStepped),
          invisible: Boolean(state.invisible),
          webHp: state.player.webHp || 0,
          username: state.username || '',
          guildTag: state.guildTag || '',
          level: state.player.level,
          hp: state.player.hp,
          maxHp: state.player.maxHp,
          inParty: false,
          emote: state.localEmote || '',
        },
        timeSec
      );
    }
  }

  // 4. Projectiles & Spell Bursts
  for (const pr of state.projectiles) {
    c.save();
    c.translate(pr.x, pr.y);
    c.rotate(pr.angle || 0);
    if (pr.kind === 'arrow') {
      px(c, -8, -1, 14, 2, '#d97706');
      px(c, 5, -2, 4, 4, '#e2e8f0');
    } else if (pr.kind === 'holy_wave') {
      c.strokeStyle = '#fef08a';
      c.lineWidth = 4;
      c.beginPath();
      c.arc(0, 0, 12, -1.1, 1.1);
      c.stroke();
    } else {
      const col =
        pr.kind === 'primordial_bolt' ? '#f43f5e'
        : pr.kind === 'fire_bolt' ? '#fb923c'
        : pr.kind === 'ice_bolt' || pr.kind === 'water_bolt' ? '#38bdf8'
        : pr.kind === 'storm_bolt' ? '#facc15'
        : pr.kind === 'witch_poison' ? '#a3e635'
        : pr.kind === 'tamer_bolt' ? '#34d399'
        : '#c084fc';
      px(c, -6, -4, 12, 8, col);
      px(c, -3, -2, 6, 4, '#ffffff');
    }
    c.restore();
  }

  for (const b of state.spellBursts) {
    const p = 1 - b.life / Math.max(0.01, b.maxLife);
    c.save();
    c.strokeStyle = b.color || '#facc15';
    c.globalAlpha = Math.max(0, 1 - p);
    c.lineWidth = 3;
    c.beginPath();
    c.arc(b.x, b.y, b.radius * (0.35 + 0.65 * p), 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }

  // 5. Duel Arena Shrinking Red Border
  if (state.arenaBorder?.active && state.arenaBorder.safeRect) {
    const sr = state.arenaBorder.safeRect;
    const ar = ARENA_ZONE;
    c.save();
    c.fillStyle = 'rgba(239, 68, 68, 0.25)';
    c.fillRect(ar.x, ar.y, ar.w, Math.max(0, sr.minY - ar.y));
    c.fillRect(ar.x, sr.maxY, ar.w, Math.max(0, ar.y + ar.h - sr.maxY));
    c.fillRect(ar.x, sr.minY, Math.max(0, sr.minX - ar.x), Math.max(0, sr.maxY - sr.minY));
    c.fillRect(sr.maxX, sr.minY, Math.max(0, ar.x + ar.w - sr.maxX), Math.max(0, sr.maxY - sr.minY));
    c.strokeStyle = '#ef4444';
    c.lineWidth = 3;
    c.strokeRect(sr.minX, sr.minY, sr.maxX - sr.minX, sr.maxY - sr.minY);
    c.restore();
  }

  // 6. Floating World Labels (Duel Box, AFK Box, Wishing Fountain Lifetime Counter)
  c.save();
  c.font = 'bold 10px monospace';
  c.textAlign = 'center';
  if (DUEL_BOX.x + DUEL_BOX.w >= minX && DUEL_BOX.x <= maxX) {
    c.fillStyle = state.arenaBusy ? '#7dd3fc' : '#fde047';
    c.fillText(
      state.arenaBusy ? 'ARENA LIVE (SPECTATE)' : `DUEL QUEUE (${state.arenaQueueCount || 0}/2)`,
      DUEL_BOX.x + DUEL_BOX.w / 2,
      DUEL_BOX.y - 6
    );
  }
  if (AFK_ZONE.x + AFK_ZONE.w >= minX && AFK_ZONE.x <= maxX) {
    c.fillStyle = '#fde68a';
    c.fillText('AFK COINS', AFK_ZONE.x + AFK_ZONE.w / 2, AFK_ZONE.y - 6);
  }
  if (state.inFountainCircle && !state.inActiveDuel) {
    const total = Number(state.fountain?.totalCoins || 0);
    const label = `⛲ WISHING FOUNTAIN · ${total.toLocaleString()}c LIFETIME`;
    c.font = 'bold 11px monospace';
    const w = c.measureText(label).width + 16;
    c.fillStyle = 'rgba(9, 15, 29, 0.84)';
    c.fillRect(Math.round(PLAZA_FOUNTAIN.x - w / 2), Math.round(PLAZA_FOUNTAIN.y - 118), w, 20);
    c.strokeStyle = '#f59e0b';
    c.lineWidth = 1.2;
    c.strokeRect(Math.round(PLAZA_FOUNTAIN.x - w / 2), Math.round(PLAZA_FOUNTAIN.y - 118), w, 20);
    c.fillStyle = '#fef08a';
    c.fillText(label, PLAZA_FOUNTAIN.x, Math.round(PLAZA_FOUNTAIN.y - 104));
  }
  c.restore();

  // 7. Ranged Aim Line / Reticle
  if (!state.anyMenuOpen && !state.isSpectating && !state.sitting && state.activeWeapon && !isMeleeWeapon(state.activeWeapon)) {
    const pxPos = state.player.x + 16;
    const pyPos = state.player.y + 20;
    const ang = state.shotAngle || 0;
    const maxR = isBowWeapon(state.activeWeapon)
      ? getBowRange(state.activeWeapon, state.player.chargeSec || 0)
      : isStaffWeapon(state.activeWeapon)
        ? state.activeWeapon.range || 240
        : 180;
    c.save();
    c.strokeStyle = 'rgba(250, 204, 21, 0.35)';
    c.lineWidth = 1.5;
    c.setLineDash([6, 6]);
    c.beginPath();
    c.moveTo(pxPos, pyPos);
    c.lineTo(pxPos + Math.cos(ang) * Math.min(180, maxR), pyPos + Math.sin(ang) * Math.min(180, maxR));
    c.stroke();
    c.restore();
  }

  // 8. Floating Damage / Status Popups
  c.save();
  c.font = 'bold 12px monospace';
  c.textAlign = 'center';
  for (const p of state.damagePopups) {
    c.globalAlpha = Math.max(0, Math.min(1, p.life / Math.max(0.01, p.maxLife)));
    c.fillStyle = '#020617';
    c.fillText(p.text, Math.round(p.x) + 1, Math.round(p.y) + 1);
    c.fillStyle = p.color || '#facc15';
    c.fillText(p.text, Math.round(p.x), Math.round(p.y));
  }
  c.restore();

  // 9. Optional Hitbox Debug Overlay (Press H)
  if (state.showHitboxes) {
    c.save();
    c.strokeStyle = 'rgba(248, 113, 113, 0.85)';
    c.lineWidth = 1.5;
    for (const s of state.solids || []) c.strokeRect(s.x, s.y, s.w, s.h);
    const pb = getHitbox(state.player);
    const ph = getHurtbox(state.player);
    c.strokeStyle = '#4ade80';
    c.strokeRect(pb.x, pb.y, pb.w, pb.h);
    c.strokeStyle = '#38bdf8';
    c.strokeRect(ph.x, ph.y, ph.w, ph.h);
    if (state.attackBox) {
      c.strokeStyle = '#facc15';
      c.strokeRect(state.attackBox.x, state.attackBox.y, state.attackBox.w, state.attackBox.h);
    }
    c.restore();
  }

  c.restore();
  return { scale, offsetX, offsetY };
}

function drawWorldMapContent(c, w, h, state, detailed) {
  c.clearRect(0, 0, w, h);
  c.fillStyle = '#0a1d31';
  c.fillRect(0, 0, w, h);

  const sx = w / WORLD_W;
  const sy = h / WORLD_H;

  // Mainland
  c.fillStyle = '#36683e';
  c.fillRect(MAINLAND_RECT.x * sx, MAINLAND_RECT.y * sy, MAINLAND_RECT.w * sx, MAINLAND_RECT.h * sy);

  // Lost Regions
  for (const reg of Object.values(REGIONS)) {
    const pal = REGION_PALETTES[reg.id] || REGION_PALETTES.shattered_highlands;
    c.fillStyle = pal.ground;
    for (const b of reg.bounds) {
      c.fillRect(b.x * sx, b.y * sy, b.w * sx, b.h * sy);
    }
    if (detailed && reg.bounds[0]) {
      const b0 = reg.bounds[0];
      c.font = 'bold 11px monospace';
      c.textAlign = 'center';
      c.fillStyle = pal.accent;
      c.fillText(reg.name, (b0.x + b0.w / 2) * sx, (b0.y + 260) * sy);
    }
  }

  // Bridges
  for (const br of BRIDGES) {
    c.fillStyle = br.trim;
    c.fillRect(br.x * sx, br.y * sy, Math.max(2, br.w * sx), Math.max(2, br.h * sy));
  }

  // Safe Town
  c.fillStyle = '#4ade80';
  c.fillRect(SAFE_ZONE.x * sx, SAFE_ZONE.y * sy, SAFE_ZONE.w * sx, SAFE_ZONE.h * sy);

  // Hollow Throne
  c.fillStyle = '#f43f5e';
  c.beginPath();
  c.arc(HOLLOW_THRONE.arena.cx * sx, HOLLOW_THRONE.arena.cy * sy, Math.max(4, HOLLOW_THRONE.arena.radius * sx), 0, Math.PI * 2);
  c.fill();

  // Boss Guardians
  for (const g of state.worldBosses?.guardians || []) {
    if (!g.alive) continue;
    c.fillStyle = g.arenaLocked ? '#ef4444' : '#facc15';
    c.beginPath();
    c.arc(g.x * sx, g.y * sy, detailed ? 5 : 2.5, 0, Math.PI * 2);
    c.fill();
  }

  // Remote Players
  const partyIds = new Set((state.party?.members || []).map((m) => m.accountId));
  for (const rp of state.remotePlayers.values()) {
    if (rp.dead || rp.invisible) continue;
    c.fillStyle = partyIds.has(rp.accountId) ? '#4ade80' : '#f8fafc';
    c.fillRect((rp.x ?? 0) * sx - 1.5, (rp.y ?? 0) * sy - 1.5, 3, 3);
  }

  // Local Player Marker
  if (state.isLoggedIn) {
    const pxPos = (state.player.x + 16) * sx;
    const pyPos = (state.player.y + 20) * sy;
    c.fillStyle = '#38bdf8';
    c.beginPath();
    c.arc(pxPos, pyPos, detailed ? 5 : 3.2, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1.5;
    c.stroke();
  }

  // World Border
  c.strokeStyle = '#334155';
  c.lineWidth = 1.5;
  c.strokeRect(WORLD_BORDER.x * sx, WORLD_BORDER.y * sy, WORLD_BORDER.w * sx, WORLD_BORDER.h * sy);
}

export function renderMinimap(c, canvas, state) {
  if (!c || !canvas) return;
  drawWorldMapContent(c, canvas.width, canvas.height, state, false);
}

export function renderFullscreenWorldMap(c, canvas, state) {
  if (!c || !canvas) return;
  drawWorldMapContent(c, canvas.width, canvas.height, state, true);
}
