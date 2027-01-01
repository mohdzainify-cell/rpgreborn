import {
  MOB_VISUALS,
  SPIDER_WEB_MAX_HP,
  getBowRange,
  getSwordsmanAngle,
  isBowWeapon,
  isStaffWeapon,
} from './gameData.js';
import { px } from './renderWorldObjects.js';

export function drawMobPixel(c, m, timeSec, isPet = false) {
  if (!isPet && !m.alive && (m.deathFade || 0) <= 0) return;
  const cfg = MOB_VISUALS[m.typeKey] || MOB_VISUALS.slime_E;
  const x = Math.round(m.renderX ?? m.x);
  const y = Math.round(m.renderY ?? m.y);
  const moving = Math.hypot(m.vx || 0, m.vy || 0) > 4;
  const flash = (m.hurtTimer || 0) > 0;
  const alive = isPet ? true : m.alive;

  c.save();
  if (!alive) c.globalAlpha = Math.max(0, (m.deathFade || 0) / 0.55);

  // Subtle emerald aura underneath tamed pets so they are unmistakably friendly
  if (isPet) {
    px(c, x - 16, y + 6, 32, 8, 'rgba(52, 211, 153, 0.35)');
  }

  if (cfg.kind === 'witch') {
    const bob = Math.round(Math.sin(timeSec * 3.6 + x * 0.05) * 2);
    px(c, x - 15, y + 10, 30, 8, 'rgba(0,0,0,0.48)');

    // Tattered dark-purple witch cloak with green alchemical trim
    px(c, x - 12, y - 4 + bob, 24, 18, '#0f0720');
    px(c, x - 10, y - 2 + bob, 20, 16, flash ? '#fecaca' : '#3b0764');
    px(c, x - 8, y + bob, 16, 13, flash ? '#fca5a5' : '#581c87');
    px(c, x - 2, y - 2 + bob, 4, 15, '#84cc16');
    px(c, x - 1, y - 2 + bob, 2, 14, '#d9f99d');
    // Tattered hem notches
    px(c, x - 9, y + 12 + bob, 4, 3, '#3b0764');
    px(c, x + 5, y + 12 + bob, 4, 3, '#3b0764');

    // Pale shaded face + glowing sinister eyes
    px(c, x - 7, y - 15 + bob, 14, 11, '#1e1b4b');
    px(c, x - 6, y - 14 + bob, 12, 9, '#d9f99d');
    px(c, x - 6, y - 7 + bob, 12, 2, '#a3e635');
    px(c, x - 4, y - 11 + bob, 3, 2, '#0f172a');
    px(c, x + 1, y - 11 + bob, 3, 2, '#0f172a');
    px(c, x - 3, y - 11 + bob, 1, 1, '#f43f5e');
    px(c, x + 2, y - 11 + bob, 1, 1, '#f43f5e');

    // Crooked oversized pointed Witch hat with gold buckle
    px(c, x - 14, y - 17 + bob, 28, 4, '#0f0720');
    px(c, x - 13, y - 16 + bob, 26, 2, '#2e1065');
    px(c, x - 8, y - 24 + bob, 16, 7, '#3b0764');
    px(c, x - 5, y - 29 + bob, 10, 5, '#4c1d95');
    px(c, x - 1, y - 33 + bob, 7, 4, '#581c87');
    px(c, x - 8, y - 19 + bob, 16, 2, '#a3e635');
    px(c, x - 2, y - 20 + bob, 4, 3, '#facc15');

    // Left hand: gnarled wand with glowing hex spark
    px(c, x - 15, y - 3 + bob, 5, 2, '#5c3a1a');
    px(c, x - 18, y - 5 + bob, 4, 4, Math.sin(timeSec * 12) > 0 ? '#a3e635' : '#c084fc');

    // Right hand: bubbling toxic poison vial
    const flaskBob = Math.round(Math.sin(timeSec * 6) * 1.5);
    px(c, x + 10, y - 3 + bob + flaskBob, 7, 8, '#1a2e05');
    px(c, x + 11, y - 2 + bob + flaskBob, 5, 6, '#84cc16');
    px(c, x + 12, y - 5 + bob + flaskBob, 3, 3, '#e2e8f0');
    px(c, x + 12, y - 1 + bob + flaskBob, 2, 2, '#ecfccb');
  } else if (cfg.kind === 'golem') {
    const isD = cfg.tier === 'D';
    const sc = isD ? 1.18 : 1;
    const step = alive && moving ? Math.floor(Math.sin(timeSec * 6) * 3) : 0;
    const eyeCol = isD ? '#f97316' : '#38bdf8';
    const eyeCore = isD ? '#fef08a' : '#e0f2fe';
    const runeCol = isD ? '#fb7185' : '#facc15';

    px(c, x - 24 * sc, y + 10, 48 * sc, 10, 'rgba(0,0,0,0.52)');
    // Heavy stone pillar legs with beveled highlights
    px(c, x - 15 * sc, y + 3 + step, 11 * sc, 15, '#0f172a');
    px(c, x - 13 * sc, y + 4 + step, 7 * sc, 12, '#475569');
    px(c, x - 13 * sc, y + 4 + step, 5 * sc, 2, '#94a3b8');
    px(c, x + 4 * sc, y + 3 - step, 11 * sc, 15, '#0f172a');
    px(c, x + 6 * sc, y + 4 - step, 7 * sc, 12, '#475569');
    px(c, x + 6 * sc, y + 4 - step, 5 * sc, 2, '#94a3b8');

    // Hulking carved boulder torso
    px(c, x - 21 * sc, y - 23 * sc, 42 * sc, 29 * sc, '#0f172a');
    px(c, x - 19 * sc, y - 21 * sc, 38 * sc, 25 * sc, flash ? '#fecaca' : cfg.rimColor);
    px(c, x - 16 * sc, y - 18 * sc, 32 * sc, 20 * sc, flash ? '#fca5a5' : cfg.bodyColor);
    px(c, x - 15 * sc, y - 18 * sc, 30 * sc, 4, '#94a3b8');
    // Chiseled cracks & shoulder moss
    px(c, x - 6 * sc, y - 14 * sc, 2, 8, '#1e293b');
    px(c, x + 8 * sc, y - 8 * sc, 6, 2, '#1e293b');
    px(c, x - 19 * sc, y - 24 * sc, 15 * sc, 4, '#3f6212');
    px(c, x - 17 * sc, y - 22 * sc, 10 * sc, 2, '#84cc16');
    px(c, x + 6 * sc, y - 24 * sc, 13 * sc, 4, '#4d7c0f');

    // Massive swinging stone fists
    px(c, x - 29 * sc, y - 14 + step, 11 * sc, 24, '#0f172a');
    px(c, x - 27 * sc, y - 12 + step, 7 * sc, 20, '#64748b');
    px(c, x - 27 * sc, y + 4 + step, 7 * sc, 4, '#cbd5e1');
    px(c, x + 18 * sc, y - 14 - step, 11 * sc, 24, '#0f172a');
    px(c, x + 20 * sc, y - 12 - step, 7 * sc, 20, '#64748b');
    px(c, x + 20 * sc, y + 4 - step, 7 * sc, 4, '#cbd5e1');

    // Glowing eyes & pulsing rune core
    px(c, x - 9, y - 12 * sc, 6, 4, eyeCol);
    px(c, x + 3, y - 12 * sc, 6, 4, eyeCol);
    px(c, x - 8, y - 11 * sc, 2, 2, eyeCore);
    px(c, x + 4, y - 11 * sc, 2, 2, eyeCore);
    px(c, x - 4, y - 4, 8, 8, '#0f172a');
    px(c, x - 3, y - 3, 6, 6, Math.sin(timeSec * 5) > 0 ? runeCol : '#eab308');
    px(c, x - 1, y - 1, 2, 2, '#fef9c3');
  } else if (cfg.kind === 'spider') {
    const step = alive && moving ? Math.floor(Math.sin(timeSec * 15) * 3) : 0;
    px(c, x - 19, y + 6, 38, 8, 'rgba(0,0,0,0.46)');
    const legRim = flash ? '#fecaca' : cfg.tier === 'C' ? '#22d3ee' : cfg.tier === 'D' ? '#fef08a' : '#cbd5e1';
    const legCol = flash ? '#fca5a5' : '#0f172a';
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i += 1) {
        const yOff = -8 + i * 4;
        const w = (i % 2 === 0 ? 1 : -1) * step;
        px(c, x + side * 8, y + yOff - 1, side * 7, 4, legRim);
        px(c, x + side * 8, y + yOff, side * 7, 2, legCol);
        px(c, x + side * 15, y + yOff - 5 + w, side * 4, 9, legRim);
        px(c, x + side * 15, y + yOff - 4 + w, side * 4, 7, legCol);
      }
    }
    // Segmented abdomen with bright venom markings
    px(c, x - 14, y - 14, 28, 20, '#020617');
    px(c, x - 12, y - 12, 24, 16, flash ? '#fecaca' : cfg.accentColor || '#f43f5e');
    px(c, x - 10, y - 10, 20, 12, flash ? '#fca5a5' : cfg.bodyColor);
    px(c, x - 5, y - 8, 10, 2, cfg.tier === 'C' ? '#67e8f9' : '#fde047');
    px(c, x - 3, y - 6, 6, 2, cfg.accentColor || '#facc15');
    px(c, x - 5, y - 4, 10, 2, cfg.tier === 'C' ? '#67e8f9' : '#fde047');
    // Head + fangs + 4 eyes
    px(c, x - 8, y + 2, 16, 10, '#0f172a');
    px(c, x - 5, y + 11, 2, 4, '#f8fafc');
    px(c, x + 3, y + 11, 2, 4, '#f8fafc');
    if (alive) {
      px(c, x - 6, y + 4, 3, 3, '#ff4444');
      px(c, x + 3, y + 4, 3, 3, '#ff4444');
      px(c, x - 2, y + 5, 2, 2, '#facc15');
      px(c, x + 1, y + 5, 2, 2, '#facc15');
    }
  } else {
    const isB = cfg.tier === 'B';
    const isC = cfg.tier === 'C';
    const isD = cfg.tier === 'D';
    const hopSin = Math.abs(Math.sin(m.hopPhase || timeSec * 4));
    const hop = alive ? Math.round(hopSin * (moving ? 6 : 2)) : 0;
    const stretch = alive && hop > 2 ? 2 : 0;
    const bodyW = (isB ? 38 : isC ? 34 : isD ? 30 : 24) - stretch;
    const bodyH = (isB ? 28 : isC ? 25 : isD ? 22 : 18) + stretch;
    const bx = x - bodyW / 2;
    const by = y + 8 - bodyH - hop;

    px(c, x - bodyW / 2, y + 6, bodyW, 8, 'rgba(0,0,0,0.36)');
    // Crisp dark pixel outline + shaded slime gel dome
    px(c, bx - 2, by + 2, bodyW + 4, bodyH - 2, '#020617');
    px(c, bx, by, bodyW, bodyH, flash ? '#fca5a5' : cfg.rimColor);
    px(c, bx + 2, by + 2, bodyW - 4, bodyH - 4, flash ? '#fecaca' : cfg.bodyColor);
    px(c, bx + 4, by + 4, bodyW - 8, Math.max(4, bodyH - 10), flash ? '#ffffff' : cfg.bodyColor);

    // Tier crowns / crystal spikes
    if (isB && alive) {
      px(c, x - 10, by - 7, 20, 7, '#78350f');
      px(c, x - 9, by - 6, 4, 5, '#facc15');
      px(c, x - 2, by - 9, 4, 8, '#fef08a');
      px(c, x + 5, by - 6, 4, 5, '#facc15');
      px(c, x - 1, by - 5, 2, 2, '#ef4444');
    } else if (isC && alive) {
      px(c, x - 8, by - 5, 5, 5, '#d8b4fe');
      px(c, x - 2, by - 7, 4, 7, '#f3e8ff');
      px(c, x + 3, by - 5, 5, 5, '#d8b4fe');
    } else if (isD && alive) {
      px(c, x - 6, by - 4, 4, 4, '#bae6fd');
      px(c, x - 2, by - 6, 4, 6, '#e0f2fe');
      px(c, x + 2, by - 4, 4, 4, '#bae6fd');
    }

    // Specular gel shine
    px(c, bx + 4, by + 4, 6, 4, cfg.glossColor);
    px(c, bx + 4, by + 9, 3, 2, 'rgba(255,255,255,0.55)');

    if (alive) {
      const lx = Math.max(-2, Math.min(2, Math.round((m.vx || 0) * 0.04)));
      px(c, x - 6 + lx, by + bodyH - 8, 4, 4, m.aggro ? '#991b1b' : '#0f172a');
      px(c, x + 2 + lx, by + bodyH - 8, 4, 4, m.aggro ? '#991b1b' : '#0f172a');
      px(c, x - 5 + lx, by + bodyH - 8, 1, 1, '#ffffff');
      px(c, x + 3 + lx, by + bodyH - 8, 1, 1, '#ffffff');
    }
  }
  c.restore();
}

export function drawPlayerPixel(c, p, opts, timeSec) {
  const cls = opts.classObj;
  const weaponId = opts.weaponId ?? null;
  const armorId = opts.armorId ?? null;
  const fall = Math.max(0, Math.min(1, Number(opts.fallProgress) || 0));
  const flash = Boolean(opts.hurtFlash);
  const isBack = p.facing === 'up';
  const bob = fall > 0 ? 0 : Math.round(Math.abs(Math.sin(p.walkPhase)) * 2);
  const x = Math.round(p.x);
  const y = Math.round(p.y - bob);

  if (opts.speedBoosted && fall <= 0) {
    px(c, x + 2, p.y + p.h - 8, 28, 8, 'rgba(56, 189, 248, 0.45)');
  }
  if (opts.poisoned && fall <= 0) {
    px(c, x, p.y + p.h - 10, 32, 10, 'rgba(132, 204, 22, 0.48)');
  }
  px(c, x + 4 + Math.round(fall * 8), p.y + p.h - 6, 24 + Math.round(fall * 10), 6, 'rgba(0,0,0,0.44)');

  c.save();
  if (fall > 0) {
    const eased = 1 - Math.pow(1 - fall, 3);
    const pivotX = x + p.w / 2;
    const pivotY = p.y + p.h - 6;
    c.globalAlpha = Math.max(0.28, 1 - fall * 0.55);
    c.translate(pivotX, pivotY);
    c.rotate(eased * (Math.PI / 2));
    c.translate(-pivotX, -pivotY);
  }

  const hasCape =
    fall <= 0 &&
    (armorId === 'dragonscale_plate' ||
      armorId === 'shadowleaf_mantle' ||
      armorId === 'windstrider_cloak' ||
      armorId === 'celestial_robe' ||
      armorId === 'archmage_vestment' ||
      armorId === 'overlord_regalia');

  const drawCape = (overBack) => {
    if (!hasCape) return;
    const sway = Math.round(Math.sin(timeSec * 6 + p.walkPhase) * 2);
    const capeCol =
      armorId === 'dragonscale_plate' ? '#7f1d1d'
        : armorId === 'shadowleaf_mantle' ? '#064e3b'
          : armorId === 'windstrider_cloak' ? '#115e59'
            : armorId === 'celestial_robe' ? '#0c4a6e'
              : armorId === 'archmage_vestment' ? '#3b0764'
                : '#881337';
    if (overBack) {
      px(c, x + 4 + sway, y + 14, 24, 19, '#0f172a');
      px(c, x + 6 + sway, y + 15, 20, 17, capeCol);
      px(c, x + 10 + sway, y + 16, 4, 14, 'rgba(255,255,255,0.08)');
    } else {
      px(c, x + 3 + sway, y + 15, 26, 17, '#0f172a');
      px(c, x + 5 + sway, y + 16, 22, 15, capeCol);
    }
  };

  const isBowOrStaff = Boolean(
    weaponId &&
    (weaponId === 'wooden_bow' ||
      weaponId === 'reinforced_bow' ||
      weaponId === 'shredder_bow' ||
      weaponId === 'viper_longbow' ||
      weaponId.includes('staff'))
  );
  const aimAng = Number.isFinite(p.aimAngle) ? p.aimAngle : -Math.PI / 2;
  const swordAng = getSwordsmanAngle(p);
  const weaponBehind = isBack && (isBowOrStaff ? Math.sin(aimAng) < 0.25 : Math.sin(swordAng) < 0.25);

  const drawEquippedWeapon = () => {
    c.save();
    if (!weaponId) {
      c.translate(x + p.w / 2 + (weaponBehind ? 6 : 0), y + 20);
      if ((p.swingTimer || 0) > 0) {
        c.rotate(swordAng);
        px(c, 12, -4, 8, 8, '#f1c27d');
      }
    } else if (
      weaponId === 'wooden_sword' ||
      weaponId === 'stone_sword' ||
      weaponId === 'iron_sword' ||
      weaponId === 'obsidian_blade'
    ) {
      const isObs = weaponId === 'obsidian_blade';
      const isIron = weaponId === 'iron_sword';
      const isStone = weaponId === 'stone_sword';
      const ba = swordAng;
      const sw = p.swingTimer || 0;
      c.translate(x + p.w / 2 + (weaponBehind ? 9 : 0), y + 20 - (weaponBehind ? 2 : 0));
      if (sw > 0) {
        c.strokeStyle = isObs
          ? 'rgba(192, 132, 252, 0.9)'
          : isIron
            ? 'rgba(248, 250, 252, 0.85)'
            : isStone
              ? 'rgba(186, 230, 253, 0.8)'
              : 'rgba(254, 240, 138, 0.75)';
        c.lineWidth = isObs ? 6 : isIron ? 5 : 4;
        c.beginPath();
        c.arc(0, 0, isObs ? 36 : isIron ? 33 : isStone ? 30 : 27, ba - 0.85, ba + 0.85);
        c.stroke();
      }
      c.rotate(ba + (sw > 0 ? Math.sin((1 - sw / 0.2) * Math.PI) * 1.45 : 0) + (weaponBehind ? 0.22 : -0.35));
      px(c, 8, -5, 4, 10, isObs || isIron ? '#facc15' : isStone ? '#334155' : '#4a2e14');
      px(c, 12, isObs ? -3 : -2, isObs ? 24 : isIron ? 22 : isStone ? 20 : 18, isObs ? 6 : 4, isObs ? '#3b0764' : isIron ? '#f8fafc' : isStone ? '#94a3b8' : '#b8844c');
      px(c, 14, -2, isObs ? 20 : isIron ? 18 : isStone ? 16 : 14, 2, isObs ? '#c084fc' : isIron ? '#ffffff' : isStone ? '#e2e8f0' : '#f3d5a5');
    } else if (
      weaponId === 'wooden_bow' ||
      weaponId === 'reinforced_bow' ||
      weaponId === 'shredder_bow' ||
      weaponId === 'viper_longbow'
    ) {
      const isViper = weaponId === 'viper_longbow';
      const isShredder = weaponId === 'shredder_bow';
      const isReinf = weaponId === 'reinforced_bow';
      c.translate(x + p.w / 2, y + 20);
      c.rotate(aimAng);
      if (weaponBehind) c.translate(7, 0);
      px(c, 8, isViper ? -14 : -12, 4, isViper ? 28 : 24, isViper ? '#083344' : isShredder ? '#78350f' : isReinf ? '#475569' : '#92400e');
      if (isViper) px(c, 10, -12, 2, 24, '#22d3ee');
      else if (isShredder) px(c, 10, -11, 2, 22, '#facc15');
      else if (isReinf) px(c, 10, -10, 2, 20, '#86efac');
      const pull = Math.round((Math.min(2.5, p.chargeSec || 0) / 2.5) * 6);
      c.strokeStyle = isViper ? '#e0f2fe' : isShredder ? '#fef08a' : '#e2e8f0';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(10, isViper ? -13 : -12);
      c.lineTo(10 - pull, 0);
      c.lineTo(10, isViper ? 13 : 12);
      c.stroke();
      if ((p.chargeSec || 0) > 0) {
        px(c, 10 - pull, -2, 16, 4, isViper ? '#22d3ee' : isShredder ? '#facc15' : '#b8844c');
        px(c, 26 - pull, -2, 4, 4, '#ffffff');
      }
    } else if (weaponId && weaponId.includes('staff')) {
      const orbCol =
        weaponId === 'sovereign_staff' ? '#fb7185'
          : weaponId === 'storm_staff' ? '#facc15'
            : weaponId === 'mythic_tamer_staff' ? '#facc15'
              : weaponId === 'beastmaster_staff' ? '#10b981'
                : weaponId === 'basic_tamer_staff' ? '#34d399'
                  : weaponId === 'ember_staff' ? '#f97316'
                    : weaponId === 'tide_staff' ? '#0ea5e9'
                      : '#c084fc';
      const shaftCol =
        weaponId === 'sovereign_staff' ? '#4c0519'
          : weaponId === 'storm_staff' ? '#1e293b'
            : weaponId === 'tide_staff' ? '#1e3a8a'
              : '#713f12';
      c.translate(x + p.w / 2 + (weaponBehind ? 9 : 0), y + 20 - (weaponBehind ? 2 : 0));
      c.rotate(aimAng + (weaponBehind ? 0.14 : 0));
      px(c, 4, -2, 20, 4, shaftCol);
      const rdy = (p.cooldownTimer || 0) <= 0;
      px(c, 21, -5, 10, 10, '#0f172a');
      px(c, 22, -4, 8, 8, rdy ? orbCol : '#475569');
      if (rdy) px(c, 24, -2, 4, 4, '#ffffff');
    }
    c.restore();
  };

  // Draw held weapon behind the body when facing/aiming upward
  if (fall <= 0 && weaponBehind) {
    drawEquippedWeapon();
  }

  // Cape behind torso when facing front/sides
  if (!isBack) drawCape(false);

  // Boots with top cuff highlight
  const stride = fall > 0 ? 0 : Math.round(Math.sin(p.walkPhase) * 4);
  px(c, x + 7, y + 29 + Math.round(stride * 0.5), 8, 9, '#1c110a');
  px(c, x + 8, y + 30 + Math.round(stride * 0.5), 6, 7, '#4a2e14');
  px(c, x + 8, y + 30 + Math.round(stride * 0.5), 6, 2, '#784c24');
  px(c, x + 17, y + 29 - Math.round(stride * 0.5), 8, 9, '#1c110a');
  px(c, x + 18, y + 30 - Math.round(stride * 0.5), 6, 7, '#4a2e14');
  px(c, x + 18, y + 30 - Math.round(stride * 0.5), 6, 2, '#784c24');

  // Archer quiver behind torso when facing front/sides
  if (!isBack && cls.id === 'archer' && fall <= 0) {
    px(c, x + 1, y + 11, 7, 15, '#451a03');
    px(c, x + 2, y + 12, 5, 13, '#78350f');
    px(c, x + 2, y + 7, 2, 4, '#f8fafc');
    px(c, x + 5, y + 9, 2, 4, '#bae6fd');
  }

  // Outlined detailed armor torso + pauldrons + belt
  px(c, x + 4, y + 13, 24, 20, '#0f172a');
  if (armorId === 'dragonscale_plate') {
    px(c, x + 5, y + 14, 22, 18, flash ? '#fecaca' : '#7f1d1d');
    px(c, x + 8, y + 16, 16, 14, flash ? '#fecaca' : '#dc2626');
    if (!isBack) px(c, x + 14, y + 15, 4, 15, '#facc15');
    px(c, x + 2, y + 13, 6, 8, '#f59e0b');
    px(c, x + 24, y + 13, 6, 8, '#f59e0b');
    px(c, x + 6, y + 26, 20, 4, '#450a0a');
    if (!isBack) px(c, x + 14, y + 26, 4, 4, '#fef08a');
  } else if (armorId === 'shadowleaf_mantle') {
    px(c, x + 5, y + 14, 22, 18, flash ? '#fecaca' : '#022c22');
    px(c, x + 8, y + 16, 16, 14, flash ? '#fecaca' : '#059669');
    if (!isBack) px(c, x + 13, y + 15, 6, 14, '#34d399');
    px(c, x + 3, y + 14, 5, 9, '#064e3b');
    px(c, x + 24, y + 14, 5, 9, '#064e3b');
  } else if (armorId === 'celestial_robe') {
    px(c, x + 5, y + 14, 22, 20, flash ? '#fecaca' : '#0c4a6e');
    px(c, x + 8, y + 16, 16, 16, flash ? '#fecaca' : '#0284c7');
    if (!isBack) px(c, x + 14, y + 14, 4, 20, '#fef08a');
    px(c, x + 3, y + 14, 5, 7, '#38bdf8');
    px(c, x + 24, y + 14, 5, 7, '#38bdf8');
  } else if (armorId === 'overlord_regalia') {
    px(c, x + 5, y + 14, 22, 20, flash ? '#fecaca' : '#4c0519');
    px(c, x + 8, y + 16, 16, 16, flash ? '#fecaca' : '#be123c');
    if (!isBack) px(c, x + 14, y + 14, 4, 20, '#facc15');
    px(c, x + 2, y + 13, 6, 8, '#fb7185');
    px(c, x + 24, y + 13, 6, 8, '#fb7185');
  } else if (armorId === 'beast_hide' || armorId === 'alpha_harness') {
    const outer = armorId === 'alpha_harness' ? '#92400e' : '#065f46';
    const inner = armorId === 'alpha_harness' ? '#d97706' : '#059669';
    const trim = armorId === 'alpha_harness' ? '#facc15' : '#6ee7b7';
    px(c, x + 6, y + 14, 20, 18, flash ? '#fda4af' : outer);
    px(c, x + 8, y + 16, 16, 14, flash ? '#fecaca' : inner);
    if (!isBack) px(c, x + 14, y + 14, 4, 18, trim);
    px(c, x + 4, y + 14, 4, 6, trim);
    px(c, x + 24, y + 14, 4, 6, trim);
  } else if (armorId === 'apprentice_robe' || armorId === 'scholar_mantle' || armorId === 'archmage_vestment') {
    const outer = armorId === 'archmage_vestment' ? '#4c1d95' : '#3b0764';
    const inner = armorId === 'archmage_vestment' ? '#7e22ce' : '#581c87';
    const trim = armorId === 'archmage_vestment' ? '#f472b6' : '#facc15';
    px(c, x + 6, y + 14, 20, 20, flash ? '#fda4af' : outer);
    px(c, x + 8, y + 16, 16, 16, flash ? '#fecaca' : inner);
    if (!isBack) px(c, x + 14, y + 14, 4, 20, trim);
  } else if (armorId === 'chainmail_vest' || armorId === 'knight_plate') {
    const outer = armorId === 'knight_plate' ? '#94a3b8' : '#475569';
    const inner = armorId === 'knight_plate' ? '#e2e8f0' : '#64748b';
    px(c, x + 6, y + 14, 20, 18, flash ? '#fda4af' : outer);
    px(c, x + 8, y + 16, 16, 14, flash ? '#fecaca' : inner);
    if (!isBack) px(c, x + 14, y + 15, 4, 14, armorId === 'knight_plate' ? '#facc15' : '#cbd5e1');
    px(c, x + 4, y + 14, 4, 6, inner);
    px(c, x + 24, y + 14, 4, 6, inner);
  } else if (armorId === 'scout_tunic' || armorId === 'windstrider_cloak') {
    px(c, x + 6, y + 14, 20, 18, flash ? '#fda4af' : armorId === 'windstrider_cloak' ? '#115e59' : '#14532d');
    px(c, x + 8, y + 16, 16, 12, flash ? '#fecaca' : armorId === 'windstrider_cloak' ? '#0f766e' : '#16a34a');
    px(c, x + 6, y + 26, 20, 4, '#3b2416');
    if (!isBack) px(c, x + 14, y + 26, 4, 4, '#5eead4');
  } else {
    px(c, x + 6, y + 14, 20, 18, flash ? '#fda4af' : armorId === 'archer_leather' ? '#14532d' : '#5c3a1a');
    px(c, x + 8, y + 16, 16, 12, flash ? '#fecaca' : armorId === 'archer_leather' ? '#16a34a' : '#8b5a2b');
    px(c, x + 6, y + 26, 20, 4, '#3b2416');
    if (!isBack) px(c, x + 14, y + 26, 4, 4, '#facc15');
  }

  // Cape & Archer quiver layered over back when facing up
  if (isBack) {
    drawCape(true);
    if (cls.id === 'archer' && fall <= 0) {
      px(c, x + 10, y + 14, 8, 15, '#451a03');
      px(c, x + 11, y + 15, 6, 13, '#78350f');
      px(c, x + 11, y + 10, 2, 4, '#f8fafc');
      px(c, x + 14, y + 11, 2, 4, '#bae6fd');
    }
  }

  // Shaded head + backside hair/hood/helmet
  px(c, x + 7, y + 1, 18, 15, '#0f172a');
  if (!isBack) {
    px(c, x + 8, y + 2, 16, 13, flash ? '#fecaca' : opts.poisoned ? '#d9f99d' : '#f1c27d');
    px(c, x + 8, y + 12, 16, 3, flash ? '#fca5a5' : opts.poisoned ? '#a3e635' : '#d99b66');
    const blink = Math.sin(timeSec * 0.8 + x * 0.01) > 0.96;
    const eyeOff = p.facing === 'left' ? -2 : p.facing === 'right' ? 2 : 0;
    if (!blink) {
      px(c, x + 12 + eyeOff, y + 7, 2, 4, '#0f172a');
      px(c, x + 18 + eyeOff, y + 7, 2, 4, '#0f172a');
      px(c, x + 12 + eyeOff, y + 7, 1, 1, '#ffffff');
      px(c, x + 18 + eyeOff, y + 7, 1, 1, '#ffffff');
    }
  } else {
    // Nape of neck at bottom of back of head
    px(c, x + 8, y + 2, 16, 11, '#3b2416');
    px(c, x + 10, y + 13, 12, 2, flash ? '#fca5a5' : opts.poisoned ? '#a3e635' : '#d99b66');
  }

  // Class & Tier Headwear
  if (cls.id === 'wizard') {
    const hatBase = armorId === 'celestial_robe' ? '#0c4a6e' : '#3b0764';
    const hatMid = armorId === 'celestial_robe' ? '#0284c7' : '#4c1d95';
    const hatTip = armorId === 'celestial_robe' ? '#38bdf8' : '#6b21a8';
    if (isBack) {
      px(c, x + 8, y + 4, 16, 9, '#3b2416');
      px(c, x + 10, y + 5, 12, 7, '#4a2d18');
    }
    px(c, x + 3, y + 1, 26, 4, '#0f172a');
    px(c, x + 4, y + 2, 24, 3, hatBase);
    px(c, x + 8, y - 6, 16, 8, hatMid);
    px(c, x + 11, y - 12, 10, 6, hatTip);
    px(c, x + 8, y, 16, 2, '#facc15');
    if (!isBack) px(c, x + 14, y - 4, 4, 4, '#fef08a');
  } else if (cls.id === 'tamer') {
    const hood = armorId === 'overlord_regalia' ? '#881337' : '#065f46';
    const trim = armorId === 'overlord_regalia' ? '#facc15' : '#34d399';
    px(c, x + 6, y - 1, 20, isBack ? 15 : 7, '#0f172a');
    px(c, x + 7, y, 18, isBack ? 13 : 5, hood);
    px(c, x + 9, y - 3, 14, 3, trim);
    px(c, x + 7, y - 5, 3, 4, '#fef3c7');
    px(c, x + 22, y - 5, 3, 4, '#fef3c7');
  } else if (cls.id === 'basic_swordsman' && (armorId === 'knight_plate' || armorId === 'dragonscale_plate')) {
    const helm = armorId === 'dragonscale_plate' ? '#991b1b' : '#94a3b8';
    const helmDark = armorId === 'dragonscale_plate' ? '#7f1d1d' : '#64748b';
    const crest = armorId === 'dragonscale_plate' ? '#facc15' : '#38bdf8';
    px(c, x + 6, y - 2, 20, isBack ? 16 : 8, '#0f172a');
    px(c, x + 7, y - 1, 18, isBack ? 14 : 6, helm);
    if (isBack) px(c, x + 7, y + 10, 18, 3, helmDark);
    px(c, x + 14, y - 6, 4, isBack ? 15 : 6, crest);
  } else if (isBack) {
    const hairMain = cls.id === 'archer' ? '#166534' : '#3b2416';
    const hairTop = cls.id === 'archer' ? '#15803d' : '#4a2d18';
    const hairShade = cls.id === 'archer' ? '#14532d' : '#2a180e';
    px(c, x + 6, y, 20, 12, hairMain);
    px(c, x + 8, y - 2, 16, 6, hairTop);
    px(c, x + 8, y + 10, 16, 3, hairShade);
    if (cls.id === 'archer') {
      px(c, x + 6, y - 5, 4, 5, '#fde047');
    }
  } else {
    px(c, x + 6, y, 20, 6, cls.id === 'archer' ? '#166534' : '#3b2416');
    px(c, x + 8, y - 2, 16, 4, cls.id === 'archer' ? '#15803d' : '#4a2d18');
    if (cls.id === 'archer') {
      px(c, x + 22, y - 5, 4, 5, '#fde047');
    }
  }

  // Rising toxic green poison bubbles when poisoned!
  if (opts.poisoned && fall <= 0) {
    for (let i = 0; i < 4; i += 1) {
      const prog = (timeSec * 1.4 + i * 0.25) % 1;
      const bx = x + 6 + i * 6 + Math.round(Math.sin(timeSec * 5 + i) * 2);
      const by = y + 22 - Math.round(prog * 30);
      px(c, bx, by, 4, 4, '#4d7c0f');
      px(c, bx + 1, by + 1, 2, 2, '#bef264');
    }
  }

  // Potion drinking animation overlay
  if (opts.drinkAnim && opts.drinkAnim.timer > 0) {
    const lift = Math.round(Math.sin(opts.drinkAnim.timer * 10) * 2);
    const potCol = opts.drinkAnim.kind === 'speed' ? '#38bdf8' : '#ef4444';
    const sparkCol = opts.drinkAnim.kind === 'speed' ? '#bae6fd' : '#bbf7d0';
    px(c, x + 21, y + 3 + lift, 8, 10, '#0f172a');
    px(c, x + 22, y + 4 + lift, 6, 8, potCol);
    px(c, x + 23, y + 1 + lift, 4, 3, '#e2e8f0');
    const rise = Math.round((0.8 - opts.drinkAnim.timer) * 28);
    px(c, x + 5, y - rise, 3, 3, sparkCol);
    px(c, x + 23, y - rise - 5, 3, 3, sparkCol);
  }

  if (fall <= 0) {
    if (opts.shielded) {
      c.strokeStyle = 'rgba(56, 189, 248, 0.9)';
      c.lineWidth = 2;
      c.strokeRect(x - 2, y - 4, 36, 44);
    }
    if (opts.blocking) {
      c.strokeStyle = cls.blockColor;
      c.lineWidth = 3;
      c.strokeRect(x - 4, y - 6, 40, 48);
    }
    if (!weaponBehind) {
      drawEquippedWeapon();
    }
  }
  c.restore();
}

export function drawProjectilePixel(c, pr, timeSec) {
  c.save();
  c.translate(Math.round(pr.x), Math.round(pr.y));
  if (pr.kind === 'witch_poison') {
    // Spinning green glass poison flask thrown by the Witch
    c.rotate(timeSec * 12);
    px(c, -6, -6, 12, 12, 'rgba(132, 204, 22, 0.35)');
    px(c, -4, -3, 8, 8, '#1a2e05');
    px(c, -3, -2, 6, 6, '#84cc16');
    px(c, -2, -5, 4, 2, '#e2e8f0');
    px(c, -1, -1, 2, 2, '#ecfccb');
  } else {
    c.rotate(pr.angle);
    if (pr.kind === 'arrow') {
      const pcol = (pr.pierceLeft || 0) > 1 ? '#22d3ee' : (pr.pierceLeft || 0) > 0 ? '#facc15' : '#b8844c';
      px(c, -13, -3, 4, 6, '#f8fafc');
      px(c, -10, -2, 17, 4, pcol);
      px(c, 7, -4, 6, 8, '#ffffff');
    } else if (pr.kind === 'storm_bolt') {
      px(c, -11, -8, 22, 16, 'rgba(250, 204, 21, 0.45)');
      px(c, -6, -6, 12, 12, '#eab308');
      px(c, -2, -2, 6, 4, '#fef9c3');
    } else if (pr.kind === 'tamer_bolt') {
      px(c, -8, -8, 16, 16, 'rgba(52, 211, 153, 0.42)');
      px(c, -5, -5, 10, 10, '#10b981');
      px(c, -2, -2, 4, 4, '#d1fae5');
    } else if (pr.kind === 'witch_bolt') {
      px(c, -9, -9, 18, 18, 'rgba(163, 230, 53, 0.45)');
      px(c, -6, -6, 12, 12, '#65a30d');
      px(c, -3, -3, 6, 6, '#581c87');
      px(c, -1, -1, 3, 3, '#ecfccb');
    } else if (pr.kind === 'fire_bolt') {
      px(c, -10, -8, 20, 16, 'rgba(249, 115, 22, 0.48)');
      px(c, -6, -6, 12, 12, '#ea580c');
      px(c, -2, -2, 6, 4, '#fef08a');
    } else if (pr.kind === 'water_bolt') {
      px(c, -10, -8, 20, 16, 'rgba(56, 189, 248, 0.48)');
      px(c, -6, -6, 12, 12, '#0284c7');
      px(c, -2, -2, 6, 4, '#e0f2fe');
    } else {
      px(c, -8, -8, 16, 16, 'rgba(192, 132, 252, 0.48)');
      px(c, -6, -6, 12, 12, '#a855f7');
      px(c, -2, -2, 4, 4, '#e0f2fe');
    }
  }
  c.restore();
}

export function drawAimLine(c, state) {
  const { player, activeWeapon, isDead, isDying, isBlockingNow, isSpawnProtected, inSafeZone, touchMode, aimStickPulled, shotAngle } = state;
  if (isDead || isDying || isBlockingNow || inSafeZone) return;
  const startX = player.x + player.w / 2;
  const startY = player.y + 20;
  if (isBowWeapon(activeWeapon) && player.chargeSec > 0) {
    const ratio = Math.min(1, player.chargeSec / (activeWeapon.maxChargeSec || 2.5));
    const stroke = ratio >= 0.99 ? 'rgba(239, 68, 68, 0.92)' : ratio >= 0.42 ? 'rgba(250, 204, 21, 0.88)' : 'rgba(74, 222, 128, 0.85)';
    for (let d = 14; d <= getBowRange(activeWeapon, player.chargeSec); d += 12) {
      px(c, startX + Math.cos(shotAngle) * d - 2, startY + Math.sin(shotAngle) * d - 2, 4, 4, stroke);
    }
  } else if (touchMode && isStaffWeapon(activeWeapon) && aimStickPulled && player.cooldownTimer <= 0 && !isSpawnProtected) {
    for (let d = 16; d <= activeWeapon.range; d += 14) {
      px(c, startX + Math.cos(shotAngle) * d - 2, startY + Math.sin(shotAngle) * d - 2, 4, 4, activeWeapon.color || '#34d399');
    }
  }
}

export function drawSpiderWebOverlay(c, cx, cy, webHp) {
  const maxHp = webHp > 20 ? 28 : webHp > 10 ? 20 : SPIDER_WEB_MAX_HP;
  const barW = 48;
  const ratio = Math.max(0, Math.min(1, webHp / maxHp));

  c.save();
  c.strokeStyle = 'rgba(241, 245, 249, 0.88)';
  c.lineWidth = 1.6;
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    c.beginPath();
    c.moveTo(cx, cy);
    c.lineTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24);
    c.stroke();
  }
  for (const r of [9, 16, 22]) c.strokeRect(cx - r, cy - r, r * 2, r * 2);
  c.restore();

  c.fillStyle = 'rgba(15, 23, 42, 0.92)';
  c.fillRect(cx - barW / 2 - 1, cy + 24, barW + 2, 7);
  c.fillStyle = '#e2e8f0';
  c.fillRect(cx - barW / 2, cy + 25, barW * ratio, 5);
  c.font = 'bold 9.5px "Courier New", monospace';
  c.textAlign = 'center';
  c.fillStyle = '#fef08a';
  c.fillText(`WEB ${Math.round(webHp * 10) / 10}/${maxHp}`, cx, cy + 42);
}
