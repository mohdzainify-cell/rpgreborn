import { drawScatteredLight } from '../../worldRender/lighting.js';
﻿import { ITEM_DEFS, MAX_BAG_ITEMS, getShopStockSorted, isGearUnlocked } from '../../gameData.js';
import { px } from '../../renderWorldObjects.js';

const SCENE_W = 320;
const SCENE_H = 180;
const SHELF_Y = 86;
const SLOT_SPACING = 96;

const offCanvas = document.createElement('canvas');
offCanvas.width = SCENE_W;
offCanvas.height = SCENE_H;
const octx = offCanvas.getContext('2d');
octx.imageSmoothingEnabled = false;

function drawFirstPersonKeeper(c, cx, cy, kind, timeSec, talking) {
  const bob = Math.round(Math.sin(timeSec * 2.8) * 1.4);
  const blink = Math.sin(timeSec * 0.9 + 0.4) > 0.96;
  const mouthOpen = talking && Math.sin(timeSec * 16) > 0.15;

  if (kind === 'smith') {
    px(c, cx - 28, cy + 8 + bob, 56, 36, '#1e293b');
    px(c, cx - 25, cy + 10 + bob, 50, 34, '#475569');
    px(c, cx - 18, cy + 12 + bob, 36, 32, '#5c3a1a');
    px(c, cx - 14, cy + 14 + bob, 28, 30, '#78350f');
    px(c, cx - 14, cy + 14 + bob, 4, 24, '#92400e');
    px(c, cx + 10, cy + 14 + bob, 4, 24, '#92400e');
    px(c, cx - 15, cy + 19 + bob, 5, 4, '#facc15');
    px(c, cx + 10, cy + 19 + bob, 5, 4, '#facc15');
    px(c, cx - 32, cy + 16 + bob, 10, 22, '#c88b55');
    px(c, cx + 22, cy + 16 + bob, 10, 22, '#c88b55');
    px(c, cx - 15, cy - 22 + bob, 30, 32, '#2b180e');
    px(c, cx - 13, cy - 20 + bob, 26, 28, '#e2a872');
    px(c, cx - 13, cy - 1 + bob, 26, 12, '#3b2416');
    px(c, cx - 10, cy + 7 + bob, 20, 6, '#2d1c12');
    px(c, cx - 15, cy - 24 + bob, 30, 9, '#991b1b');
    px(c, cx - 13, cy - 22 + bob, 26, 5, '#dc2626');
    px(c, cx + 15, cy - 20 + bob, 6, 9, '#b91c1c');
    px(c, cx + 17, cy - 16 + bob, 4, 8, '#dc2626');
    px(c, cx - 9, cy - 12 + bob, 7, 2, '#2d1c12');
    px(c, cx + 2, cy - 12 + bob, 7, 2, '#2d1c12');
    if (!blink) {
      px(c, cx - 7, cy - 9 + bob, 4, 4, '#0f172a');
      px(c, cx + 3, cy - 9 + bob, 4, 4, '#0f172a');
      px(c, cx - 6, cy - 9 + bob, 1, 1, '#ffffff');
      px(c, cx + 4, cy - 9 + bob, 1, 1, '#ffffff');
    }
    px(c, cx - 3, cy + 1 + bob, 6, mouthOpen ? 4 : 2, mouthOpen ? '#7f1d1d' : '#f1c27d');
  } else if (kind === 'armourer') {
    px(c, cx - 30, cy + 8 + bob, 60, 36, '#0f172a');
    px(c, cx - 27, cy + 10 + bob, 54, 34, '#475569');
    px(c, cx - 20, cy + 12 + bob, 40, 32, '#64748b');
    px(c, cx - 16, cy + 14 + bob, 32, 10, '#94a3b8');
    px(c, cx - 4, cy + 18 + bob, 8, 12, '#facc15');
    px(c, cx - 2, cy + 20 + bob, 4, 8, '#fef08a');
    px(c, cx - 34, cy + 10 + bob, 12, 16, '#94a3b8');
    px(c, cx + 22, cy + 10 + bob, 12, 16, '#94a3b8');
    px(c, cx - 32, cy + 12 + bob, 8, 4, '#cbd5e1');
    px(c, cx + 24, cy + 12 + bob, 8, 4, '#cbd5e1');
    px(c, cx - 15, cy - 22 + bob, 30, 32, '#1e293b');
    px(c, cx - 12, cy - 14 + bob, 24, 22, '#e2a872');
    px(c, cx - 16, cy - 26 + bob, 32, 14, '#334155');
    px(c, cx - 14, cy - 24 + bob, 28, 9, '#64748b');
    px(c, cx - 12, cy - 24 + bob, 24, 3, '#cbd5e1');
    px(c, cx - 4, cy - 35 + bob, 8, 10, '#0284c7');
    px(c, cx - 2, cy - 37 + bob, 6, 6, '#38bdf8');
    if (!blink) {
      px(c, cx - 7, cy - 8 + bob, 4, 4, '#0f172a');
      px(c, cx + 3, cy - 8 + bob, 4, 4, '#0f172a');
      px(c, cx - 6, cy - 8 + bob, 1, 1, '#ffffff');
      px(c, cx + 4, cy - 8 + bob, 1, 1, '#ffffff');
    }
    px(c, cx - 8, cy + 1 + bob, 16, 4, '#475569');
    px(c, cx - 3, cy + 2 + bob, 6, mouthOpen ? 4 : 2, mouthOpen ? '#7f1d1d' : '#1e293b');
  } else {
    px(c, cx - 26, cy + 8 + bob, 52, 36, '#2e1065');
    px(c, cx - 23, cy + 10 + bob, 46, 34, '#581c87');
    px(c, cx - 14, cy + 12 + bob, 28, 32, '#7e22ce');
    px(c, cx - 10, cy + 10 + bob, 20, 8, '#f8fafc');
    px(c, cx - 4, cy + 16 + bob, 8, 22, '#facc15');
    px(c, cx - 2, cy + 18 + bob, 4, 18, '#fef08a');
    px(c, cx - 16, cy - 18 + bob, 32, 30, '#1e1b4b');
    px(c, cx - 12, cy - 18 + bob, 24, 26, '#f1c27d');
    px(c, cx - 24, cy - 22 + bob, 48, 6, '#2e1065');
    px(c, cx - 22, cy - 21 + bob, 44, 3, '#4c1d95');
    px(c, cx - 13, cy - 32 + bob, 26, 11, '#581c87');
    px(c, cx - 8, cy - 40 + bob, 16, 8, '#6b21a8');
    px(c, cx - 3, cy - 45 + bob, 10, 5, '#7e22ce');
    px(c, cx - 13, cy - 24 + bob, 26, 3, '#facc15');
    px(c, cx - 10, cy - 10 + bob, 8, 7, '#fbbf24');
    px(c, cx + 2, cy - 10 + bob, 8, 7, '#fbbf24');
    px(c, cx - 2, cy - 7 + bob, 4, 2, '#fbbf24');
    px(c, cx - 9, cy - 9 + bob, 6, 5, '#e0f2fe');
    px(c, cx + 3, cy - 9 + bob, 6, 5, '#e0f2fe');
    if (!blink) {
      px(c, cx - 7, cy - 8 + bob, 3, 3, '#0f172a');
      px(c, cx + 4, cy - 8 + bob, 3, 3, '#0f172a');
    }
    px(c, cx - 3, cy + 1 + bob, 6, mouthOpen ? 4 : 2, mouthOpen ? '#be123c' : '#9f1239');
  }
}

function drawPixelPadlock(c, cx, cy) {
  px(c, cx - 5, cy - 11, 10, 2, '#0f172a');
  px(c, cx - 6, cy - 9, 3, 6, '#0f172a');
  px(c, cx + 3, cy - 9, 3, 6, '#0f172a');
  px(c, cx - 4, cy - 10, 8, 2, '#cbd5e1');
  px(c, cx - 5, cy - 8, 2, 5, '#94a3b8');
  px(c, cx + 3, cy - 8, 2, 5, '#94a3b8');

  px(c, cx - 8, cy - 4, 16, 13, '#0f172a');
  px(c, cx - 7, cy - 3, 14, 11, '#b91c1c');
  px(c, cx - 6, cy - 2, 12, 9, '#ef4444');
  px(c, cx - 6, cy - 2, 12, 2, '#fca5a5');

  px(c, cx - 2, cy, 4, 3, '#0f172a');
  px(c, cx - 1, cy + 3, 2, 3, '#0f172a');
}

function drawDetailedShopItem(c, itemId, cx, cy, spinAngle, isFocused, isLocked, isOwned, timeSec) {
  const def = ITEM_DEFS[itemId];
  if (!def) return;

  px(c, cx - 22, cy + 18, 44, 6, '#1c1008');
  px(c, cx - 20, cy + 16, 40, 5, isLocked ? '#334155' : isOwned ? '#14532d' : '#7f1d1d');
  px(c, cx - 18, cy + 16, 36, 2, isLocked ? '#64748b' : isOwned ? '#4ade80' : '#ef4444');
  px(c, cx - 16, cy + 21, 32, 2, isLocked ? '#94a3b8' : isOwned ? '#86efac' : '#facc15');

  const hoverY = isFocused && !isLocked ? Math.round(Math.sin(timeSec * 4.2) * 3) - 6 : isFocused ? -3 : 0;
  const spinCos = isFocused && !isLocked ? Math.cos(spinAngle) : 1;
  const scaleX = isFocused && !isLocked ? (Math.abs(spinCos) < 0.14 ? (spinCos >= 0 ? 0.14 : -0.14) : spinCos) : 1;
  const edgeShift = isFocused && !isLocked ? Math.round(Math.sin(spinAngle) * 2.5) : 0;

  if (isFocused) {
    const auraCol = isLocked ? '#ef4444' : isOwned ? '#4ade80' : def.color || '#facc15';
    drawScatteredLight(c, cx, cy - 4 + hoverY, 32, auraCol, {
      intensity: isLocked ? 0.22 : 0.34,
      coreColor: '#fffbeb',
      flicker: 0.08,
      timeSec,
      seed: cx * 0.11 + 1.7,
      motes: isLocked ? 0 : 4,
    });

    if (!isLocked) {
      for (let i = 0; i < 4; i += 1) {
        const a = timeSec * 2.4 + (i * Math.PI) / 2;
        const sx = cx + Math.cos(a) * 24;
        const sy = cy - 4 + hoverY + Math.sin(a) * 14;
        px(c, sx - 1, sy - 1, 2, 2, isOwned ? '#bbf7d0' : '#fef9c3');
      }
    }
  }

  c.save();
  if (isLocked) c.globalAlpha = 0.48;
  c.translate(Math.round(cx), Math.round(cy - 2 + hoverY));
  c.scale(scaleX, 1);

  if (itemId === 'health_potion' || itemId === 'speed_potion' || itemId === 'invisibility_potion') {
    const isSpd = itemId === 'speed_potion';
    const isInv = itemId === 'invisibility_potion';
    if (isInv) {
      const pulse = 0.65 + Math.sin(timeSec * 5) * 0.2;
      c.globalAlpha = (isLocked ? 0.42 : 1) * pulse;
      px(c, -10 + edgeShift, -4, 20, 20, '#1e1b4b');
      px(c, -4, -18, 8, 5, '#6d28d9');
      px(c, -5, -13, 10, 4, '#ede9fe');
      px(c, -11, -5, 22, 19, '#312e81');
      px(c, -9, -3, 18, 15, '#4c1d95');
      px(c, -8, 1, 16, 10, '#a78bfa');
      px(c, -6, 2, 5, 5, '#f5f3ff');
      px(c, 2, 4, 3, 3, '#a5f3fc');
      px(c, -2, -1, 3, 3, '#e9d5ff');
    } else {
      const glassOut = isSpd ? '#075985' : '#7f1d1d';
      const liqMain = isSpd ? '#38bdf8' : '#ef4444';
      const liqHi = isSpd ? '#bae6fd' : '#fecaca';
      px(c, -10 + edgeShift, -4, 20, 20, '#0f172a');
      px(c, -4, -18, 8, 5, '#a16207');
      px(c, -5, -13, 10, 4, '#cbd5e1');
      px(c, -11, -5, 22, 19, '#0f172a');
      px(c, -9, -3, 18, 15, glassOut);
      px(c, -8, 1, 16, 10, liqMain);
      px(c, -6, 2, 5, 5, liqHi);
      if (isSpd) {
        px(c, -1, -2, 3, 5, '#fef08a');
        px(c, -3, 2, 6, 3, '#fef08a');
        px(c, 0, 5, 3, 5, '#fef08a');
      }
    }
  } else if (
    itemId === 'iron_daggers' ||
    itemId === 'venom_fangs' ||
    itemId === 'nightblade_daggers' ||
    itemId === 'eclipse_twins'
  ) {
    const bladeMain =
      itemId === 'eclipse_twins' ? '#e11d48'
        : itemId === 'nightblade_daggers' ? '#9333ea'
          : itemId === 'venom_fangs' ? '#22c55e'
            : '#94a3b8';
    const bladeEdge =
      itemId === 'eclipse_twins' ? '#fecdd3'
        : itemId === 'nightblade_daggers' ? '#e9d5ff'
          : itemId === 'venom_fangs' ? '#bbf7d0'
            : '#f8fafc';
    const guardCol = itemId === 'eclipse_twins' ? '#facc15' : '#334155';

    // Pair of sleek twin daggers side-by-side
    for (const dx of [-8, 8]) {
      px(c, dx - 3 + edgeShift, -20, 6, 22, '#0f172a');
      px(c, dx - 1, -22, 2, 4, bladeEdge);
      px(c, dx - 2, -18, 4, 18, bladeMain);
      px(c, dx - 1, -17, 2, 16, bladeEdge);
      px(c, dx - 5, 0, 10, 4, '#0f172a');
      px(c, dx - 4, 1, 8, 2, guardCol);
      px(c, dx - 2, 4, 4, 9, '#1e293b');
      px(c, dx - 2, 12, 4, 3, bladeMain);
    }
  } else if (itemId === 'radiant_hammer' || itemId === 'initiate_mace') {
    const isHammer = itemId === 'radiant_hammer';
    px(c, -3 + edgeShift, -10, 6, 30, '#0f172a');
    px(c, -2, -8, 4, 26, '#78350f');
    px(c, -1, -8, 2, 26, '#b45309');
    if (isHammer) {
      px(c, -14 + edgeShift, -24, 28, 14, '#0f172a');
      px(c, -13, -23, 26, 12, '#d97706');
      px(c, -11, -21, 22, 8, '#facc15');
      px(c, -4, -22, 8, 10, '#fef9c3');
    } else {
      px(c, -9 + edgeShift, -24, 18, 16, '#0f172a');
      px(c, -8, -23, 16, 14, '#ca8a04');
      px(c, -6, -21, 12, 10, '#fde047');
      px(c, -3, -19, 6, 6, '#ffffff');
    }
    px(c, -4, 16, 8, 4, '#facc15');
  } else if (itemId === 'consecrated_blade' || itemId === 'seraphim_greatsword') {
    const isSeraph = itemId === 'seraphim_greatsword';
    const wBlade = isSeraph ? 10 : 8;
    px(c, -wBlade / 2 + edgeShift, -26, wBlade, 31, '#0f172a');
    px(c, -2, -28, 4, 4, '#ffffff');
    px(c, -wBlade / 2 + 1, -24, wBlade - 2, 27, '#eab308');
    px(c, -wBlade / 2 + 2, -24, wBlade - 4, 26, '#fef08a');
    px(c, -1, -23, 2, 24, '#ffffff');
    px(c, isSeraph ? -14 : -11, 2, isSeraph ? 28 : 22, 6, '#0f172a');
    px(c, isSeraph ? -13 : -10, 3, isSeraph ? 26 : 20, 4, '#facc15');
    px(c, -2, 3, 4, 4, '#38bdf8');
    px(c, -3, 8, 6, 9, '#f8fafc');
    px(c, -4, 16, 8, 4, '#facc15');
  } else if (itemId.includes('sword') || itemId === 'obsidian_blade') {
    const isObs = itemId === 'obsidian_blade';
    const isIron = itemId === 'iron_sword';
    const isStone = itemId === 'stone_sword';
    const bladeDark = isObs ? '#2e1065' : isIron ? '#64748b' : isStone ? '#475569' : '#78350f';
    const bladeMain = isObs ? '#581c87' : isIron ? '#e2e8f0' : isStone ? '#94a3b8' : '#b8844c';
    const bladeEdge = isObs ? '#d8b4fe' : isIron ? '#ffffff' : isStone ? '#e2e8f0' : '#f3d5a5';
    const guardCol = isObs || isIron ? '#facc15' : '#334155';

    px(c, -4 + edgeShift, -24, 8, 30, '#0f172a');
    px(c, -2, -26, 4, 4, bladeEdge);
    px(c, -4, -22, 8, 26, bladeDark);
    px(c, -3, -22, 6, 25, bladeMain);
    px(c, -1, -21, 2, 23, bladeEdge);
    px(c, -11, 3, 22, 5, '#0f172a');
    px(c, -10, 4, 20, 3, guardCol);
    px(c, -2, 4, 4, 3, isObs ? '#f43f5e' : '#38bdf8');
    px(c, -3, 8, 6, 9, '#451a03');
    px(c, -4, 16, 8, 4, guardCol);
  } else if (itemId.includes('bow')) {
    const isViper = itemId === 'viper_longbow';
    const isShred = itemId === 'shredder_bow';
    const isReinf = itemId === 'reinforced_bow';
    const limbOut = isViper ? '#083344' : isShred ? '#78350f' : isReinf ? '#334155' : '#713f12';
    const limbIn = isViper ? '#22d3ee' : isShred ? '#facc15' : isReinf ? '#86efac' : '#d97706';

    px(c, -6 + edgeShift, -22, 6, 44, '#0f172a');
    px(c, -8, -22, 8, 6, limbOut);
    px(c, -2, -16, 8, 8, limbOut);
    px(c, 2, -8, 6, 16, limbOut);
    px(c, -2, 8, 8, 8, limbOut);
    px(c, -8, 16, 8, 6, limbOut);

    px(c, -6, -20, 4, 5, limbIn);
    px(c, 0, -14, 4, 7, limbIn);
    px(c, 4, -7, 3, 14, limbIn);
    px(c, 0, 7, 4, 7, limbIn);
    px(c, -6, 15, 4, 5, limbIn);

    px(c, -8, -19, 2, 38, '#e2e8f0');
    px(c, -12, -1, 24, 3, limbIn);
    px(c, 10, -4, 6, 9, '#f8fafc');
  } else if (itemId.includes('staff')) {
    const orbCol = def.color || '#c084fc';
    const shaftCol =
      itemId === 'sovereign_staff' ? '#4c0519'
        : itemId === 'storm_staff' ? '#1e293b'
          : itemId === 'tide_staff' ? '#1e3a8a'
            : '#5c3a1a';
    const shaftHi =
      itemId === 'sovereign_staff' ? '#9f1239'
        : itemId === 'storm_staff' ? '#475569'
          : itemId === 'tide_staff' ? '#3b82f6'
            : '#92400e';

    px(c, -3 + edgeShift, -12, 6, 32, '#0f172a');
    px(c, -2, -10, 5, 29, shaftCol);
    px(c, -1, -10, 2, 29, shaftHi);
    px(c, -8, -14, 16, 4, '#facc15');
    px(c, -9, -22, 3, 9, '#facc15');
    px(c, 6, -22, 3, 9, '#facc15');
    px(c, -7, -25, 14, 13, '#0f172a');
    px(c, -6, -24, 12, 11, orbCol);
    px(c, -3, -22, 5, 4, '#ffffff');
  } else {
    const trim = def.color || '#e2e8f0';
    const bodyCol =
      itemId === 'void_cloak' ? '#090d16'
        : itemId === 'phantom_shroud' ? '#0f172a'
          : itemId === 'nightstalker_wrap' ? '#1e1b4b'
            : itemId === 'shadow_garb' ? '#18181b'
              : itemId === 'seraph_plate' ? '#e2e8f0'
                : itemId === 'crusader_aegis' ? '#cbd5e1'
                  : itemId === 'templar_cuirass' ? '#94a3b8'
                    : itemId === 'dragonscale_plate' ? '#991b1b'
                      : itemId === 'shadowleaf_mantle' ? '#065f46'
                        : itemId === 'celestial_robe' ? '#0369a1'
                          : itemId === 'overlord_regalia' ? '#881337'
                            : itemId === 'knight_plate' ? '#94a3b8'
                              : itemId === 'archmage_vestment' ? '#6b21a8'
                                : itemId === 'alpha_harness' ? '#b45309'
                                  : itemId === 'stalker_hide' ? '#064e3b'
                                    : itemId === 'windstrider_cloak' ? '#0f766e'
                                      : '#334155';

    px(c, -15 + edgeShift, -16, 30, 32, '#0f172a');
    px(c, -18, -16, 9, 10, '#0f172a');
    px(c, -17, -15, 7, 8, trim);
    px(c, 9, -16, 9, 10, '#0f172a');
    px(c, 10, -15, 7, 8, trim);
    px(c, -12, -15, 24, 30, bodyCol);
    px(c, -10, -13, 20, 8, 'rgba(255,255,255,0.14)');
    px(c, -3, -14, 6, 28, trim);
    px(c, -12, 6, 24, 4, '#1e293b');
    px(c, -4, 5, 8, 6, '#facc15');
  }

  c.restore();

  if (isLocked) {
    drawPixelPadlock(c, Math.round(cx), Math.round(cy + 2 + hoverY));
  }
}

function drawShopLanternRays(c, lx, ly, radius, timeSec, seed) {
  const flicker = 0.96 + Math.sin(timeSec * 6.2 + seed) * 0.03 + Math.sin(timeSec * 13.4 + seed * 1.7) * 0.02;
  const r = radius * flicker;
  c.save();
  c.globalCompositeOperation = 'lighter';

  // Soft diffused warm ambient wash (no hard circle edge or harsh hotspot)
  const halo = c.createRadialGradient(lx, ly, 2, lx, ly, r);
  halo.addColorStop(0, `rgba(255, 248, 220, ${(0.15 * flicker).toFixed(3)})`);
  halo.addColorStop(0.32, `rgba(245, 158, 11, ${(0.085 * flicker).toFixed(3)})`);
  halo.addColorStop(0.68, `rgba(245, 158, 11, ${(0.028 * flicker).toFixed(3)})`);
  halo.addColorStop(1, "rgba(245, 158, 11, 0)");
  c.fillStyle = halo;
  c.beginPath();
  c.arc(lx, ly, r, 0, Math.PI * 2);
  c.fill();

  // 10 wide, soft, overlapping radial rays for gentle scattered texture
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
    g.addColorStop(1, "rgba(245, 158, 11, 0)");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(lx, ly);
    c.lineTo(x1, y1);
    c.lineTo(x2, y2);
    c.closePath();
    c.fill();
  }

  // Subtle floating dust motes inside the warm haze
  for (let m = 0; m < 2; m += 1) {
    const a = timeSec * (0.9 + m * 0.45) + seed + m * 2.7;
    const mx = Math.round(lx + Math.cos(a) * (12 + m * 9));
    const my = Math.round(ly + Math.sin(a * 1.2) * (10 + m * 7));
    c.fillStyle = "rgba(254, 249, 195, 0.30)";
    c.fillRect(mx, my, 2, 2);
  }
  c.restore();
}

function drawCounterBrewingStand(c, bx, by, timeSec) {
  // Soft alchemical aura behind flasks
  drawScatteredLight(c, bx + 15, by - 16, 22, '#c084fc', {
    intensity: 0.16,
    coreColor: '#e0f2fe',
    flicker: 0.08,
    timeSec,
    seed: 4.2,
  });
  // Contact shadow on counter surface + stone & iron base
  px(c, bx, by - 2, 30, 4, 'rgba(0, 0, 0, 0.38)');
  px(c, bx + 2, by - 4, 26, 5, '#0f172a');
  px(c, bx + 3, by - 3, 24, 3, '#475569');
  px(c, bx + 4, by - 3, 22, 1, '#94a3b8');
  // Small mystic burner flame
  const bFlick = Math.sin(timeSec * 14) > 0;
  px(c, bx + 12, by - 7, 6, 4, bFlick ? '#a855f7' : '#38bdf8');
  px(c, bx + 14, by - 6, 2, 2, '#fef9c3');
  // Central brass/blaze stand rod & support arms
  px(c, bx + 13, by - 33, 4, 29, '#78350f');
  px(c, bx + 14, by - 32, 2, 27, '#f59e0b');
  px(c, bx + 14, by - 32, 1, 27, '#fef08a');
  px(c, bx + 11, by - 35, 8, 3, '#b45309');
  px(c, bx + 12, by - 35, 6, 1, '#fde047');
  px(c, bx + 6, by - 25, 18, 2, '#d97706');
  px(c, bx + 6, by - 25, 2, 6, '#92400e');
  px(c, bx + 22, by - 25, 2, 6, '#92400e');

  // 3 Brewing Flasks (Ruby Red, Violet Arcane, Cyan Speed) with bubbling liquid
  const flasks = [
    { x: bx + 3, y: by - 16, main: '#ef4444', hi: '#fda4af', ph: 0.0 },
    { x: bx + 11, y: by - 21, main: '#a855f7', hi: '#e9d5ff', ph: 2.1 },
    { x: bx + 19, y: by - 16, main: '#06b6d4', hi: '#a5f3fc', ph: 4.2 },
  ];
  for (const fl of flasks) {
    const lvl = Math.round(Math.sin(timeSec * 4.5 + fl.ph) * 1);
    px(c, fl.x + 2, fl.y - 3, 4, 3, '#cbd5e1');
    px(c, fl.x, fl.y, 8, 9, '#0f172a');
    px(c, fl.x + 1, fl.y + 1, 6, 7, '#1e293b');
    px(c, fl.x + 1, fl.y + 3 + lvl, 6, 5 - lvl, fl.main);
    px(c, fl.x + 2, fl.y + 3 + lvl, 2, 2, fl.hi);
  }

  // Rising potion bubbles & mystical steam particles
  const pCols = ['#fb7185', '#c084fc', '#38bdf8', '#fde047', '#f472b6', '#a5f3fc', '#d8b4fe'];
  for (let i = 0; i < 7; i += 1) {
    const prog = (timeSec * (0.65 + (i % 3) * 0.18) + i * 0.19) % 1;
    const srcFlask = flasks[i % 3];
    const ptx = Math.round(srcFlask.x + 3 + Math.sin(timeSec * 4.2 + i * 1.9) * (2.5 + prog * 3));
    const pty = Math.round(srcFlask.y - 4 - prog * 28);
    const sz = prog < 0.65 ? 2 : 1;
    px(c, ptx, pty, sz, sz, pCols[i]);
  }
}

function drawShopInteriorBackground(c, shop, panOffsetX, timeSec) {
  const isWeapons = shop.id === 'weapon_shop';
  const isArmoury = shop.id === 'armoury';

  const par = Math.round(panOffsetX * 0.25);
  px(c, -120, -40, SCENE_W + 240, SCENE_H + 80, '#1f1209');

  for (let x = -120 + (par % 22); x < SCENE_W + 120; x += 22) {
    px(c, x, -20, 20, SCENE_H + 40, '#361f10');
    px(c, x, -20, 2, SCENE_H + 40, '#4a2b16');
    px(c, x + 19, -20, 2, SCENE_H + 40, '#1a0e06');
  }

  px(c, -120, 24, SCENE_W + 240, 10, '#261409');
  px(c, -120, 26, SCENE_W + 240, 4, '#5c3a1a');

  if (isWeapons) {
    // Detailed Stone Forge Hearth + Layered Flickering Flames & Rising Embers
    const fx = 28 - par;
    px(c, fx, 40, 56, 76, '#1e293b');
    px(c, fx + 3, 43, 50, 70, '#334155');
    // Stone masonry brick lines & highlights
    px(c, fx + 3, 52, 50, 2, '#1e293b');
    px(c, fx + 20, 43, 2, 9, '#1e293b');
    px(c, fx + 38, 43, 2, 9, '#1e293b');
    px(c, fx + 5, 45, 13, 2, '#475569');
    px(c, fx + 23, 45, 13, 2, '#475569');
    px(c, fx + 8, 58, 40, 4, '#475569');
    px(c, fx + 10, 62, 36, 46, '#090d16');
    px(c, fx + 12, 64, 32, 42, '#130b0a');

    // Warm firelight wash inside hearth cavity
    drawScatteredLight(c, fx + 28, 95, 24, '#f97316', {
      intensity: 0.28,
      coreColor: '#fef08a',
      flicker: 0.14,
      timeSec,
      seed: 7.3,
    });

    // Glowing bed of hot coals
    px(c, fx + 12, 102, 32, 6, '#1c1917');
    px(c, fx + 14, 103, 28, 4, '#7f1d1d');
    for (let k = 0; k < 6; k += 1) {
      const pulse = Math.sin(timeSec * 8 + k * 1.9);
      px(c, fx + 14 + k * 5, 103 + (k % 2), 3, 2, pulse > 0.2 ? '#facc15' : '#ea580c');
    }

    // 7 animated layered flame tongues (tapered dancing tips)
    const baseHeights = [10, 16, 22, 26, 21, 15, 9];
    for (let i = 0; i < baseHeights.length; i += 1) {
      const wave = Math.sin(timeSec * 12 + i * 1.7) * 3 + Math.sin(timeSec * 21 - i * 2.4) * 1.8;
      const h = Math.max(6, Math.round(baseHeights[i] + wave));
      const drift = Math.round(Math.sin(timeSec * 9.5 + i * 2.1) * 1.4);
      const tx = fx + 13 + i * 4;
      const ty = 104 - h;
      // Outer deep red-orange lick & flickering tip
      px(c, tx + drift, ty, 2, 3, '#dc2626');
      px(c, tx + Math.round(drift * 0.6), ty + 2, 4, Math.max(3, h - 2), '#ea580c');
      // Mid bright orange-gold tongue
      const midH = Math.max(2, Math.round(h * 0.68));
      px(c, tx + 1 + Math.round(drift * 0.3), 104 - midH, 3, midH, '#f97316');
      const yelH = Math.max(2, Math.round(h * 0.45));
      px(c, tx + 1, 104 - yelH, 2, yelH, '#facc15');
    }
    // White-hot dancing inner core
    const coreH = 6 + Math.round(Math.sin(timeSec * 16) * 2);
    px(c, fx + 22, 104 - coreH, 12, coreH, '#fef08a');
    px(c, fx + 25, 104 - Math.max(3, coreH - 2), 6, Math.max(3, coreH - 2), '#fffbeb');

    // Rising glowing forge embers/sparks
    for (let e = 0; e < 5; e += 1) {
      const p = (timeSec * (0.9 + e * 0.14) + e * 0.23) % 1;
      const ex = Math.round(fx + 16 + ((e * 7) % 24) + Math.sin(timeSec * 6 + e * 2.3) * 3);
      const ey = Math.round(98 - p * 32);
      const ecol = p < 0.35 ? "#fef08a" : p < 0.7 ? "#fb923c" : "#ef4444";
      px(c, ex, ey, p < 0.5 ? 2 : 1, p < 0.5 ? 2 : 1, ecol);
    }
  } else if (isArmoury) {
    // Hanging Swaying Royal Banners with Iron Crossbars, Gold Finials & Swallowtail Hems
    const bannerXs = [38 - par, SCENE_W - 68 - par];
    bannerXs.forEach((sx, bIdx) => {
      // Mounting iron crossbar + golden end finials
      px(c, sx - 4, 42, 36, 3, '#1e293b');
      px(c, sx - 3, 42, 34, 1, '#64748b');
      px(c, sx - 6, 41, 3, 5, '#facc15');
      px(c, sx + 31, 41, 3, 5, '#facc15');
      px(c, sx + 3, 41, 3, 4, '#334155');
      px(c, sx + 22, 41, 3, 4, '#334155');

      // 14 horizontal cloth slices so banner gently sways from top rod to hem
      const rows = 14;
      for (let r = 0; r < rows; r += 1) {
        const ry = 45 + r * 3;
        const wave = Math.sin(timeSec * 2.3 + bIdx * 1.7 - r * 0.38);
        const sway = Math.round(wave * (r * 0.20));
        const bx = sx + sway;
        const shade = wave > 0.25 ? "#2563eb" : wave < -0.25 ? "#1e40af" : "#1d4ed8";

        if (r < 11) {
          // Full banner body with dark edge, gold trim & heraldic cross
          px(c, bx, ry, 28, 3, '#0f172a');
          px(c, bx + 2, ry, 24, 3, '#ca8a04');
          px(c, bx + 4, ry, 20, 3, shade);
          // Vertical gold cross arm
          if (r >= 1 && r <= 9) {
            px(c, bx + 12, ry, 4, 3, '#facc15');
            px(c, bx + 13, ry, 2, 3, '#fef08a');
          }
          // Horizontal gold cross arm
          if (r === 4 || r === 5) {
            px(c, bx + 6, ry, 16, 3, '#facc15');
            if (r === 4) px(c, bx + 7, ry, 14, 1, '#fef08a');
          }
        } else {
          // Swallowtail V-notch bottom hem with golden tassels
          const notch = (r - 10) * 4;
          const halfW = Math.max(4, 14 - notch);
          px(c, bx, ry, halfW, 3, '#0f172a');
          px(c, bx + 2, ry, Math.max(2, halfW - 3), 3, r === 13 ? "#facc15" : shade);
          px(c, bx + 28 - halfW, ry, halfW, 3, '#0f172a');
          px(c, bx + 28 - halfW + 1, ry, Math.max(2, halfW - 3), 3, r === 13 ? "#facc15" : shade);
        }
      }
    });
  } else {
    // Hanging dried herbs along upper beam
    for (let i = 0; i < 4; i += 1) {
      const hx = 36 + i * 76 - par;
      px(c, hx, 34, 4, 14, '#15803d');
      px(c, hx - 3, 42, 10, 8, '#16a34a');
      px(c, hx - 1, 34, 6, 3, '#facc15');
    }

  }

  const stripeA = isWeapons ? '#1d4ed8' : isArmoury ? '#334155' : '#be123c';
  const stripeB = isWeapons ? '#dbeafe' : isArmoury ? '#cbd5e1' : '#ffe4e6';
  const sw = 24;
  for (let i = -3; i < 18; i += 1) {
    const sx = i * sw - (par % (sw * 2));
    const col = Math.abs(i) % 2 === 0 ? stripeA : stripeB;
    px(c, sx, 0, sw, 20, col);
    px(c, sx + 2, 20, sw - 4, 5, col);
    px(c, sx + 4, 25, sw - 8, 2, '#0f172a');
  }

  for (const lx of [62 - par, SCENE_W - 62 - par]) {
    const sway = Math.round(Math.sin(timeSec * 2.5 + lx) * 2);
    px(c, lx + sway, 22, 2, 12, '#1e293b');
    px(c, lx - 5 + sway, 33, 12, 2, '#1e293b');
    px(c, lx - 4 + sway, 35, 10, 11, '#334155');
    px(c, lx - 2 + sway, 37, 6, 7, '#f59e0b');
    px(c, lx - 1 + sway, 38, 4, 4, '#fffbeb');
    drawShopLanternRays(c, lx + sway + 1, 40, 54, timeSec, lx * 0.13 + 3.1);
  }
}

export function createShopSceneController(opts) {
  const {
    modalEl,
    canvas,
    titleEl,
    coinsEl,
    greetingPanelEl,
    keeperNameEl,
    keeperTextEl,
    yesBtnEl,
    noBtnEl,
    browsePanelEl,
    prevBtnEl,
    nextBtnEl,
    counterEl,
    itemNameEl,
    itemPriceEl,
    itemDescEl,
    buyBtnEl,
    backBtnEl,
    msgEl,
    closeXEl,
    onBuy,
    onClose,
    getPlayerCoins,
    getInventory,
    getActiveClassId,
    getPlayerLevel = () => 1,
    getUnlockedGear,
    getUnlockedWeapons = () => [],
  } = opts;

  const getUnlocks = () => (getUnlockedGear ? getUnlockedGear() : getUnlockedWeapons());
  const itemCardEl = opts.itemCardEl || document.getElementById('shop-item-card');
  const ctx = canvas ? canvas.getContext('2d') : null;
  let open = false;
  let activeShop = null;
  let stock = [];
  let mode = 'greeting';
  let selectedIdx = 0;

  let camX = SCENE_W / 2;
  let camY = SCENE_H / 2;
  let camZoom = 1.0;
  let targetCamX = SCENE_W / 2;
  let targetCamY = SCENE_H / 2;
  let targetZoom = 1.0;
  let prevCamX = SCENE_W / 2;
  let spinAngle = 0;
  let greetElapsed = 0;
  let msgTimer = null;

  let touchStartX = null;

  function getShelfItemX(idx) {
    const totalW = Math.max(0, (stock.length - 1) * SLOT_SPACING);
    const startX = SCENE_W / 2 - totalW / 2;
    return startX + idx * SLOT_SPACING;
  }

  function updateCameraTargets() {
    if (mode === 'greeting' || stock.length === 0) {
      targetCamX = SCENE_W / 2;
      targetCamY = SCENE_H / 2;
      targetZoom = 1.0;
    } else {
      targetCamX = getShelfItemX(selectedIdx);
      targetCamY = SHELF_Y - 2;
      targetZoom = 2.05;
    }
  }

  function setMessage(text, isError = false) {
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

  function isItemLocked(def) {
    if (!def || !def.unlockLevel) return false;
    return !isGearUnlocked(def.id, getPlayerLevel(), getUnlocks());
  }

  function isItemOwned(def, inv) {
    if (!def || (def.type !== 'weapon' && def.type !== 'armor')) return false;
    return inv.some((it) => it.itemId === def.id);
  }

  function syncUI() {
    if (!open || !activeShop) return;
    const coins = getPlayerCoins();
    const inv = getInventory();
    const lvl = getPlayerLevel();

    if (titleEl) titleEl.textContent = activeShop.name;
    if (coinsEl) coinsEl.textContent = `Coins: ${coins}`;

    const isGreeting = mode === 'greeting';
    greetingPanelEl?.classList.toggle('hidden', !isGreeting);
    browsePanelEl?.classList.toggle('hidden', isGreeting);
    itemCardEl?.classList.toggle('hidden', isGreeting);

    if (isGreeting) {
      if (keeperNameEl) keeperNameEl.textContent = activeShop.keeperName;
      if (keeperTextEl) {
        keeperTextEl.textContent =
          stock.length > 0
            ? activeShop.greeting
            : `Sorry, travelerâ€”I don't carry gear for your current class right now.`;
      }
      if (yesBtnEl) yesBtnEl.disabled = stock.length === 0;
    } else if (stock.length > 0) {
      selectedIdx = Math.max(0, Math.min(stock.length - 1, selectedIdx));
      const def = stock[selectedIdx];
      const locked = isItemLocked(def);
      const owned = isItemOwned(def, inv);
      const canAfford = coins >= def.price;
      const hasStackSpace =
        def.maxStack > 1 && inv.some((it) => it.itemId === def.id && (it.qty || 1) < def.maxStack);
      const bagFull = !hasStackSpace && inv.length >= MAX_BAG_ITEMS;

      if (counterEl) counterEl.textContent = `${selectedIdx + 1} / ${stock.length}`;
      if (itemNameEl) {
        itemNameEl.textContent = locked ? `ðŸ”’ ${def.name}` : owned ? `âœ“ ${def.name}` : def.name;
        itemNameEl.style.color = locked ? '#94a3b8' : owned ? '#4ade80' : def.color || '#f8fafc';
      }
      if (itemPriceEl) {
        itemPriceEl.textContent = locked
          ? `LOCKED Â· LVL ${def.unlockLevel} Â· ${def.price}c`
          : owned
            ? 'OWNED'
            : `${def.price} Coins`;
        itemPriceEl.style.color = locked ? '#f87171' : owned ? '#4ade80' : '#fbbf24';
      }
      if (itemDescEl) {
        itemDescEl.textContent = locked
          ? `Reach LVL ${def.unlockLevel} (You are LVL ${lvl}) to permanently unlock. ${def.desc}`
          : owned
            ? `Already in your inventory! ${def.desc}`
            : def.desc;
      }

      if (prevBtnEl) prevBtnEl.disabled = selectedIdx <= 0;
      if (nextBtnEl) nextBtnEl.disabled = selectedIdx >= stock.length - 1;
      if (buyBtnEl) {
        buyBtnEl.disabled = locked || owned || !canAfford || bagFull;
        buyBtnEl.textContent = locked
          ? `Locked (LVL ${def.unlockLevel})`
          : owned
            ? 'Owned'
            : bagFull
              ? 'Bag Full'
              : !canAfford
                ? `Need ${def.price} Coins`
                : `Buy Â· ${def.price} Coins`;
      }
    }
  }

  function stepItem(delta) {
    if (!open || mode !== 'browse' || stock.length === 0) return;
    const next = Math.max(0, Math.min(stock.length - 1, selectedIdx + delta));
    if (next === selectedIdx) return;
    selectedIdx = next;
    spinAngle = 0;
    updateCameraTargets();
    syncUI();
  }

  function enterBrowseMode() {
    if (stock.length === 0) return;
    mode = 'browse';
    selectedIdx = 0;
    spinAngle = 0;
    updateCameraTargets();
    syncUI();
  }

  function returnToGreeting() {
    mode = 'greeting';
    updateCameraTargets();
    syncUI();
  }

  function openShop(shopObj) {
    activeShop = shopObj;
    stock = getShopStockSorted(shopObj.id, getActiveClassId());
    mode = 'greeting';
    selectedIdx = 0;
    spinAngle = 0;
    greetElapsed = 0;
    camX = SCENE_W / 2;
    camY = SCENE_H / 2;
    camZoom = 1.0;
    prevCamX = camX;
    updateCameraTargets();
    open = true;
    setMessage('');
    modalEl?.classList.remove('hidden');
    syncUI();
  }

  function closeShop(silent = false) {
    if (!open) return;
    open = false;
    activeShop = null;
    modalEl?.classList.add('hidden');
    setMessage('');
    if (!silent && onClose) onClose();
  }

  function updateAndRender(dt, nowMs) {
    if (!open || !activeShop || !canvas || !ctx) return;
    const timeSec = nowMs / 1000;
    greetElapsed += dt;

    const lerpRate = Math.min(1, dt * 11.5);
    prevCamX = camX;
    camX += (targetCamX - camX) * lerpRate;
    camY += (targetCamY - camY) * lerpRate;
    camZoom += (targetZoom - camZoom) * lerpRate;

    if (mode === 'browse') {
      spinAngle += dt * 2.15;
    }

    const panVel = (camX - prevCamX) / Math.max(0.008, dt);
    const headTilt = Math.max(-0.045, Math.min(0.045, -panVel * 0.00014));

    octx.imageSmoothingEnabled = false;
    octx.fillStyle = '#0f0a06';
    octx.fillRect(0, 0, SCENE_W, SCENE_H);

    octx.save();
    octx.translate(SCENE_W / 2, SCENE_H / 2);
    octx.rotate(headTilt);
    octx.scale(camZoom, camZoom);
    octx.translate(-camX, -camY);

    drawShopInteriorBackground(octx, activeShop, camX - SCENE_W / 2, timeSec);

    const shelfLeft = Math.min(20, getShelfItemX(0) - 56);
    const shelfRight = Math.max(SCENE_W - 20, getShelfItemX(Math.max(0, stock.length - 1)) + 56);
    px(octx, shelfLeft, SHELF_Y + 18, shelfRight - shelfLeft, 10, '#3b2416');
    px(octx, shelfLeft, SHELF_Y + 18, shelfRight - shelfLeft, 4, '#854d0e');
    px(octx, shelfLeft, SHELF_Y + 18, shelfRight - shelfLeft, 1, '#ca8a04');
    for (let bx = shelfLeft + 24; bx < shelfRight - 16; bx += 72) {
      px(octx, bx, SHELF_Y + 28, 6, 14, '#27170e');
      px(octx, bx + 1, SHELF_Y + 28, 3, 12, '#5c3a1a');
    }

    const inv = getInventory();
    for (let i = 0; i < stock.length; i += 1) {
      const ix = getShelfItemX(i);
      const isFocused = mode === 'browse' && i === selectedIdx;
      const locked = isItemLocked(stock[i]);
      const owned = isItemOwned(stock[i], inv);
      drawDetailedShopItem(octx, stock[i].id, ix, SHELF_Y, spinAngle, isFocused, locked, owned, timeSec);
      px(octx, ix - 12, SHELF_Y + 21, 24, 6, locked ? '#991b1b' : owned ? '#15803d' : isFocused ? '#facc15' : '#261409');
      px(octx, ix - 10, SHELF_Y + 22, 20, 4, locked ? '#450a0a' : owned ? '#14532d' : isFocused ? '#78350f' : '#4a2e14');
    }

    const keeperAlpha = Math.max(0, Math.min(1, 1.55 - (camZoom - 1.0) * 1.45));
    if (keeperAlpha > 0.03) {
      octx.save();
      octx.globalAlpha = keeperAlpha;
      const talking = mode === 'greeting' && greetElapsed < 2.2;
      drawFirstPersonKeeper(octx, SCENE_W / 2, 112, activeShop.keeperKind, timeSec, talking);

      px(octx, -80, 144, SCENE_W + 160, 40, '#3b2416');
      px(octx, -80, 144, SCENE_W + 160, 6, '#a16207');
      px(octx, -80, 144, SCENE_W + 160, 2, '#eab308');
      for (let cx = -60; cx < SCENE_W + 60; cx += 28) {
        px(octx, cx, 150, 2, 30, '#261409');
      }
      if (activeShop.id === 'potion_shop') {
        drawCounterBrewingStand(octx, Math.round(SCENE_W / 2 + 58), 149, timeSec);
      }
      octx.restore();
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
  }

  yesBtnEl?.addEventListener('click', enterBrowseMode);
  noBtnEl?.addEventListener('click', () => closeShop(false));
  closeXEl?.addEventListener('click', () => closeShop(false));
  backBtnEl?.addEventListener('click', returnToGreeting);
  prevBtnEl?.addEventListener('click', () => stepItem(-1));
  nextBtnEl?.addEventListener('click', () => stepItem(1));
  buyBtnEl?.addEventListener('click', () => {
    if (!open || mode !== 'browse' || !stock[selectedIdx]) return;
    const def = stock[selectedIdx];
    if (isItemLocked(def)) {
      setMessage(`Locked! Reach LVL ${def.unlockLevel} to unlock permanently.`, true);
      return;
    }
    if (isItemOwned(def, getInventory())) {
      setMessage('You already own this item!', true);
      return;
    }
    onBuy(def.id);
  });

  canvas?.addEventListener(
    'touchstart',
    (e) => {
      if (!open || mode !== 'browse') return;
      touchStartX = e.changedTouches[0]?.clientX ?? null;
    },
    { passive: true }
  );
  canvas?.addEventListener(
    'touchend',
    (e) => {
      if (!open || mode !== 'browse' || touchStartX == null) return;
      const dx = (e.changedTouches[0]?.clientX ?? touchStartX) - touchStartX;
      touchStartX = null;
      if (Math.abs(dx) >= 34) stepItem(dx < 0 ? 1 : -1);
    },
    { passive: true }
  );

  window.addEventListener('keydown', (e) => {
    if (!open) return;
    if (mode === 'browse') {
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        stepItem(1);
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        stepItem(-1);
      }
    }
  });

  return {
    open: openShop,
    close: closeShop,
    isOpen: () => open,
    syncState: () => {
      if (!open || !activeShop) return;
      stock = getShopStockSorted(activeShop.id, getActiveClassId());
      syncUI();
    },
    setMessage,
    updateAndRender,
  };
}
