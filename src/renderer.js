import {
  CLASSES,
  DEATH_ANIM_SEC,
  ITEM_DEFS,
  MOB_VISUALS,
  REMOTE_DEATH_ANIM_SEC,
  ROCKS,
  SAFE_ZONE,
  SHOPS,
  SPIDER_WEB_MAX_HP,
  TILE,
  TOWN_CENTER,
  TREES,
  VIEW_H,
  VIEW_W,
  WORLD_BORDER,
  WORLD_H,
  WORLD_W,
  getBowRange,
  getHitbox,
  getHpBarColor,
  getHurtbox,
  getSwordsmanAngle,
  isBowWeapon,
  isMeleeWeapon,
} from './gameData.js';

function hash2D(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function drawVisibleGround(ctx, minX, minY, maxX, maxY, isInCombat) {
  const startX = Math.max(0, Math.floor(minX / TILE) * TILE);
  const startY = Math.max(0, Math.floor(minY / TILE) * TILE);
  const endX = Math.min(WORLD_W, Math.ceil(maxX / TILE) * TILE);
  const endY = Math.min(WORLD_H, Math.ceil(maxY / TILE) * TILE);

  const grassPalette = ['#1b4b2e', '#1f5434', '#24603c', '#2c6f46', '#163f26', '#31794c'];
  const deepPalette = ['#153226', '#193b2d', '#142c22', '#1c4030', '#12261e', '#204736'];

  for (let y = startY; y < endY; y += TILE) {
    for (let x = startX; x < endX; x += TILE) {
      const h = hash2D(x, y);
      const dist = Math.hypot(x - TOWN_CENTER.x, (y - TOWN_CENTER.y) * 1.45);
      const pal = dist > 980 ? deepPalette : grassPalette;
      ctx.fillStyle = pal[Math.floor(h * pal.length) % pal.length];
      ctx.fillRect(x, y, TILE, TILE);

      if (h > 0.74) {
        ctx.fillStyle = dist > 980 ? 'rgba(167, 139, 250, 0.1)' : 'rgba(134, 239, 172, 0.14)';
        ctx.fillRect(x + 8, y + 10, 4, 4);
        ctx.fillRect(x + 16, y + 18, 4, 4);
      }
    }
  }

  // East-West & North-South wilderness roads crossing through Town Center
  const roadW = 58;
  ctx.fillStyle = '#5c4632';
  ctx.fillRect(WORLD_BORDER.x, TOWN_CENTER.y - roadW / 2, WORLD_BORDER.w, roadW);
  ctx.fillRect(TOWN_CENTER.x - roadW / 2, WORLD_BORDER.y, roadW, WORLD_BORDER.h);

  ctx.fillStyle = '#8b6b4a';
  ctx.fillRect(WORLD_BORDER.x, TOWN_CENTER.y - roadW / 2 + 6, WORLD_BORDER.w, roadW - 12);
  ctx.fillRect(TOWN_CENTER.x - roadW / 2 + 6, WORLD_BORDER.y, roadW - 12, WORLD_BORDER.h);

  // Town cobblestone plaza inside Safe Zone
  ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.fillRect(SAFE_ZONE.x, SAFE_ZONE.y, SAFE_ZONE.w, SAFE_ZONE.h);

  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.roundRect(TOWN_CENTER.x - 120, TOWN_CENTER.y - 78, 240, 156, 18);
  ctx.fill();
  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.roundRect(TOWN_CENTER.x - 110, TOWN_CENTER.y - 68, 220, 136, 14);
  ctx.fill();

  // Healing fountain centerpiece in Town Center
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(TOWN_CENTER.x, TOWN_CENTER.y, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0ea5e9';
  ctx.beginPath();
  ctx.arc(TOWN_CENTER.x, TOWN_CENTER.y, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7dd3fc';
  ctx.beginPath();
  ctx.arc(TOWN_CENTER.x - 4, TOWN_CENTER.y - 4, 8, 0, Math.PI * 2);
  ctx.fill();

  // Safe Zone perimeter border (turns red while combat-tagged to show entry is blocked)
  ctx.save();
  ctx.strokeStyle = isInCombat ? 'rgba(248, 113, 113, 0.9)' : 'rgba(74, 222, 128, 0.85)';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([12, 8]);
  ctx.strokeRect(SAFE_ZONE.x, SAFE_ZONE.y, SAFE_ZONE.w, SAFE_ZONE.h);
  ctx.restore();

  // Safe Town sign text on top & bottom edges
  ctx.save();
  ctx.font = 'bold 12px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = isInCombat ? '#fca5a5' : '#86efac';
  const banner = isInCombat ? 'SAFE TOWN (COMBAT LOCKED)' : 'SAFE TOWN · +10% HP/s · NO PVP';
  ctx.fillText(banner, TOWN_CENTER.x, SAFE_ZONE.y + 18);
  ctx.restore();

  // Outer world border
  ctx.save();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 8]);
  ctx.strokeRect(WORLD_BORDER.x, WORLD_BORDER.y, WORLD_BORDER.w, WORLD_BORDER.h);
  ctx.restore();
}

function drawShop(ctx, shop, isNear) {
  const { x, y, w, h } = shop;

  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(x + 6, y + 10, w, h);

  // Walls
  ctx.fillStyle = '#475569';
  ctx.fillRect(x, y + 20, w, h - 20);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(x + 4, y + 24, w - 8, h - 28);

  // Door
  ctx.fillStyle = '#5c3a1a';
  ctx.fillRect(x + w / 2 - 11, y + h - 24, 22, 24);
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(x + w / 2 + 6, y + h - 12, 2, 0, Math.PI * 2);
  ctx.fill();

  // Windows
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(x + 12, y + 36, 16, 14);
  ctx.fillRect(x + w - 28, y + 36, 16, 14);

  // Slanted Roof
  ctx.fillStyle = shop.roofColor;
  ctx.beginPath();
  ctx.moveTo(x - 6, y + 24);
  ctx.lineTo(x + w / 2, y - 6);
  ctx.lineTo(x + w + 6, y + 24);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = shop.roofTrim;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Welcome mat & interact ring
  ctx.fillStyle = isNear ? 'rgba(74, 222, 128, 0.32)' : 'rgba(148, 163, 184, 0.2)';
  ctx.beginPath();
  ctx.ellipse(shop.doorX, shop.doorY + 4, 24, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shop sign
  ctx.save();
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(x + w / 2 - 36, y - 22, 72, 15);
  ctx.fillStyle = shop.roofTrim;
  ctx.fillText(shop.signText, x + w / 2, y - 11);
  ctx.restore();
}

function drawRock(ctx, rock) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(rock.x + rock.w / 2, rock.y + rock.h - 2, rock.w * 0.48, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const grad = ctx.createLinearGradient(rock.x, rock.y, rock.x, rock.y + rock.h);
  grad.addColorStop(0, '#94a3b8');
  grad.addColorStop(0.55, '#64748b');
  grad.addColorStop(1, '#334155');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(rock.x + 2, rock.y + 3, rock.w - 4, rock.h - 4, 7);
  ctx.fill();

  ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
  ctx.beginPath();
  ctx.roundRect(rock.x + 5, rock.y + 5, rock.w * 0.46, 6, 3);
  ctx.fill();
}

function drawTree(ctx, tree, timeSec, idx) {
  const sway = Math.sin(timeSec * 1.45 + idx * 1.3) * 1.6;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  ctx.ellipse(tree.x + tree.w / 2, tree.y + tree.h - 14, 25, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#4a2d18';
  ctx.fillRect(tree.x + 26, tree.y + 46, 24, 42);
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(tree.x + 29, tree.y + 46, 15, 42);
  ctx.fillStyle = '#3d2514';
  ctx.fillRect(tree.x + 33, tree.y + 62, 4, 12);

  const clusters = [
    { dx: -13, dy: 2, r: 21, c: '#173f2f' },
    { dx: 13, dy: 3, r: 20, c: '#1e4d39' },
    { dx: 0, dy: -12, r: 25, c: '#2d6a4f' },
    { dx: -8, dy: -17, r: 17, c: '#40916c' },
    { dx: 6, dy: -21, r: 13, c: '#52b788' },
    { dx: -4, dy: -24, r: 8, c: '#74c69d' },
  ];
  for (const cl of clusters) {
    ctx.fillStyle = cl.c;
    ctx.beginPath();
    ctx.arc(tree.x + tree.w / 2 + cl.dx + sway, tree.y + 34 + cl.dy, cl.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDummy(ctx, d) {
  const shake = d.hurtTimer > 0 ? (Math.random() - 0.5) * 4 : 0;
  const x = d.x + shake;
  const y = d.y;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(x + d.w / 2, y + d.h - 4, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#4a2e14';
  ctx.fillRect(x + 12, y + 12, 8, 29);
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(x + 13, y + 12, 6, 28);
  ctx.fillRect(x + 4, y + 18, 24, 5);

  ctx.fillStyle = d.hurtTimer > 0 ? '#fca5a5' : '#d6b27c';
  ctx.beginPath();
  ctx.roundRect(x + 9, y + 12, 14, 18, 4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 16, y + 8, 7, 0, Math.PI * 2);
  ctx.fill();
}

function drawCoin(ctx, coin, timeSec) {
  const bob = Math.sin(timeSec * 4.2 + (coin.bobPhase || 0)) * 2.5;
  const spinW = 0.45 + Math.abs(Math.cos(timeSec * 4.5 + (coin.bobPhase || 0))) * 0.55;
  const x = coin.x;
  const y = coin.y - 6 + bob;

  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.beginPath();
  ctx.ellipse(x, coin.y + 4, 7, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(spinW, 1);
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(-1.5, -1.8, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (coin.value > 1) {
    ctx.font = 'bold 9.5px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.fillText(`x${coin.value}`, x + 1, y - 10);
    ctx.fillStyle = '#fef08a';
    ctx.fillText(`x${coin.value}`, x, y - 11);
  }
  ctx.restore();
}

function drawDroppedItem(ctx, drop, timeSec) {
  const def = ITEM_DEFS[drop.itemId];
  if (!def) return;
  const bob = Math.sin(timeSec * 3.5 + (drop.bobPhase || 0)) * 2.2;
  const x = drop.x;
  const y = drop.y - 6 + bob;

  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(x, drop.y + 5, 9, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.strokeStyle = def.color || '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x - 9, y - 9, 18, 18, 5);
  ctx.fill();
  ctx.stroke();

  if (drop.itemId === 'health_potion') {
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(x, y + 1, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x - 2, y - 6, 4, 3);
  } else if (drop.itemId === 'wooden_sword' || drop.itemId === 'stone_sword') {
    ctx.strokeStyle = drop.itemId === 'stone_sword' ? '#cbd5e1' : '#d4a373';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x - 4, y + 4);
    ctx.lineTo(x + 4, y - 4);
    ctx.stroke();
  } else if (drop.itemId === 'wooden_bow' || drop.itemId === 'reinforced_bow') {
    ctx.strokeStyle = drop.itemId === 'reinforced_bow' ? '#86efac' : '#b45309';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(x - 1, y, 5, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  } else if (drop.itemId === 'oak_staff') {
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y + 6);
    ctx.lineTo(x, y - 2);
    ctx.stroke();
    ctx.fillStyle = '#c084fc';
    ctx.beginPath();
    ctx.arc(x, y - 4, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle =
      drop.itemId === 'apprentice_robe'
        ? '#7c3aed'
        : drop.itemId === 'archer_leather'
          ? '#16a34a'
          : '#b45309';
    ctx.beginPath();
    ctx.roundRect(x - 5, y - 5, 10, 10, 2);
    ctx.fill();
  }

  const label = (drop.qty || 1) > 1 ? `${def.shortName} x${drop.qty}` : def.shortName;
  ctx.font = 'bold 9px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.fillText(label, x + 1, y - 12);
  ctx.fillStyle = def.color || '#f8fafc';
  ctx.fillText(label, x, y - 13);
  ctx.restore();
}

function drawMob(ctx, m, timeSec) {
  if (!m.alive && (m.deathFade || 0) <= 0) return;
  const cfg = MOB_VISUALS[m.typeKey] || MOB_VISUALS.slime_E;
  const x = m.renderX ?? m.x;
  const y = m.renderY ?? m.y;
  const moving = Math.hypot(m.vx || 0, m.vy || 0) > 4;
  const flash = m.hurtTimer > 0;

  ctx.save();
  if (!m.alive) ctx.globalAlpha = Math.max(0, (m.deathFade || 0) / 0.55);

  if (cfg.kind === 'spider') {
    const legWiggle = m.alive && moving ? Math.sin(timeSec * 16) * 4 : Math.sin(timeSec * 4) * 1.5;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y + 8, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // 8 arachnid legs
    ctx.strokeStyle = flash ? '#fca5a5' : '#0f172a';
    ctx.lineWidth = 2.2;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i += 1) {
        const yOff = -6 + i * 4.5;
        const w = (i % 2 === 0 ? 1 : -1) * legWiggle;
        ctx.beginPath();
        ctx.moveTo(x + side * 6, y + yOff);
        ctx.lineTo(x + side * 14, y + yOff - 5 + w);
        ctx.lineTo(x + side * 20, y + yOff + 3 + w);
        ctx.stroke();
      }
    }

    // Abdomen + thorax
    ctx.fillStyle = flash ? '#fca5a5' : cfg.rimColor;
    ctx.beginPath();
    ctx.ellipse(x, y - 4, 11, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? '#fecaca' : cfg.bodyColor;
    ctx.beginPath();
    ctx.ellipse(x, y - 4, 8.5, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(x, y + 5, 6.5, 0, Math.PI * 2);
    ctx.fill();

    // Red spider eyes
    if (m.alive) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(x - 3, y + 7, 1.8, 0, Math.PI * 2);
      ctx.arc(x + 3, y + 7, 1.8, 0, Math.PI * 2);
      ctx.arc(x - 1, y + 8.5, 1.2, 0, Math.PI * 2);
      ctx.arc(x + 1, y + 8.5, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // E-tier & D-tier Slimes
    const scaleR = cfg.radius / 13;
    const hop = m.alive ? Math.abs(Math.sin(m.hopPhase || 0)) * (moving ? 5 : 2) : 0;
    const sx = (m.alive ? 1 + Math.sin((m.hopPhase || 0) * 2) * (moving ? 0.12 : 0.05) : 1.5) * scaleR;
    const sy = (m.alive ? 1 - Math.sin((m.hopPhase || 0) * 2) * (moving ? 0.12 : 0.05) : 0.3) * scaleR;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.ellipse(x, y + 10, 14 * sx, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(x, y + 9 - hop);
    ctx.scale(sx, sy);
    ctx.fillStyle = flash ? '#fca5a5' : cfg.rimColor;
    ctx.beginPath();
    ctx.ellipse(0, -10, 14, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? '#fecaca' : cfg.bodyColor;
    ctx.beginPath();
    ctx.ellipse(0, -10.5, 11.8, 9.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : cfg.glossColor;
    ctx.globalAlpha *= 0.72;
    ctx.beginPath();
    ctx.ellipse(-4.5, -14.5, 3.8, 2.2, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (m.alive) {
      const lx = Math.max(-2.5, Math.min(2.5, (m.vx || 0) * 0.06));
      const ly = Math.max(-1.5, Math.min(1.5, (m.vy || 0) * 0.04));
      ctx.fillStyle = m.aggro ? '#991b1b' : '#0f172a';
      ctx.beginPath();
      ctx.arc(x - 4 * scaleR + lx, y - 2 * scaleR - hop + ly, 2.2, 0, Math.PI * 2);
      ctx.arc(x + 4 * scaleR + lx, y - 2 * scaleR - hop + ly, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (m.alive) {
    if (m.aggro) {
      ctx.fillStyle = '#f87171';
      ctx.font = 'bold 11px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('!', x + cfg.radius + 3, y - 16 - Math.sin(timeSec * 8) * 1.5);
    }

    const maxHp = m.maxHp || cfg.maxHp;
    const hp = Math.max(0, Math.min(maxHp, m.hp ?? maxHp));
    const barW = 36;
    const bx = x - barW / 2;
    const by = y - cfg.radius - 13;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(bx - 1, by - 1, barW + 2, 6.5);
    ctx.fillStyle = getHpBarColor(hp / maxHp);
    ctx.fillRect(bx, by, barW * (hp / maxHp), 4.5);

    ctx.font = 'bold 9.5px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.fillText(cfg.label, x + 1, by - 3);
    ctx.fillStyle = cfg.kind === 'spider' ? '#fda4af' : cfg.tier === 'D' ? '#7dd3fc' : '#e2e8f0';
    ctx.fillText(cfg.label, x, by - 4);
  }

  ctx.restore();
}

function drawSpiderWebOverlay(ctx, cx, cy, webHp) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.88)';
  ctx.lineWidth = 1.6;

  // Radial spokes
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 24, Math.sin(a) * 24);
    ctx.stroke();
  }
  // Concentric web rings
  for (const r of [8, 15, 22]) {
    ctx.beginPath();
    for (let i = 0; i <= 8; i += 1) {
      const a = (i * Math.PI) / 4;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // Web HP bar underneath feet
  const barW = 46;
  const ratio = Math.max(0, Math.min(1, webHp / SPIDER_WEB_MAX_HP));
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(-barW / 2 - 1, 24, barW + 2, 7);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(-barW / 2, 25, barW * ratio, 5);
  ctx.font = 'bold 9.5px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fef08a';
  ctx.fillText(`WEB ${webHp}/${SPIDER_WEB_MAX_HP}`, 0, 42);
  ctx.restore();
}

function drawAimLine(ctx, state) {
  const { player, activeWeapon, isDead, isDying, isBlockingNow, isSpawnProtected, inSafeZone, touchMode, aimStickPulled, shotAngle } = state;
  if (isDead || isDying || isBlockingNow || inSafeZone) return;
  const startX = player.x + player.w / 2;
  const startY = player.y + 20;

  // Archer line preview: Green -> Yellow (middle) -> Red (full charge)
  if (isBowWeapon(activeWeapon) && player.chargeSec > 0) {
    const maxC = activeWeapon.maxChargeSec || 2.5;
    const ratio = Math.min(1, player.chargeSec / maxC);
    const length = getBowRange(activeWeapon, player.chargeSec);

    let stroke = 'rgba(74, 222, 128, 0.72)'; // Green (early)
    let width = 2.5;
    if (ratio >= 0.99) {
      stroke = 'rgba(239, 68, 68, 0.86)'; // Red (max charge)
      width = 3.6;
    } else if (ratio >= 0.42) {
      stroke = 'rgba(250, 204, 21, 0.8)'; // Yellow (middle)
      width = 3.0;
    }

    ctx.save();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(startX + Math.cos(shotAngle) * length, startY + Math.sin(shotAngle) * length);
    ctx.stroke();
    ctx.restore();
  } else if (
    touchMode &&
    activeWeapon.id === 'oak_staff' &&
    aimStickPulled &&
    player.cooldownTimer <= 0 &&
    !isSpawnProtected
  ) {
    ctx.save();
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.68)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(startX + Math.cos(shotAngle) * activeWeapon.range, startY + Math.sin(shotAngle) * activeWeapon.range);
    ctx.stroke();
    ctx.restore();
  }
}

function drawReticle(ctx, state) {
  const { touchMode, anyMenuOpen, activeWeapon, mouseWorldX, mouseWorldY } = state;
  if (touchMode || anyMenuOpen || isMeleeWeapon(activeWeapon)) return;
  ctx.save();
  ctx.strokeStyle = activeWeapon.id === 'oak_staff' ? 'rgba(192, 132, 252, 0.9)' : 'rgba(248, 250, 252, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(mouseWorldX, mouseWorldY, 6, 0, Math.PI * 2);
  ctx.moveTo(mouseWorldX - 10, mouseWorldY);
  ctx.lineTo(mouseWorldX - 4, mouseWorldY);
  ctx.moveTo(mouseWorldX + 4, mouseWorldY);
  ctx.lineTo(mouseWorldX + 10, mouseWorldY);
  ctx.moveTo(mouseWorldX, mouseWorldY - 10);
  ctx.lineTo(mouseWorldX, mouseWorldY - 4);
  ctx.moveTo(mouseWorldX, mouseWorldY + 4);
  ctx.lineTo(mouseWorldX, mouseWorldY + 10);
  ctx.stroke();
  ctx.restore();
}

function drawHealthBarAboveEntity(ctx, cx, topY, hp, maxHp) {
  const ratio = Math.max(0, Math.min(1, maxHp > 0 ? hp / maxHp : 0));
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(cx - 20, topY - 1, 40, 7);
  ctx.fillStyle = getHpBarColor(ratio);
  ctx.fillRect(cx - 19, topY, 38 * ratio, 5);
}

function drawPlayer(ctx, p, opts) {
  const cls = opts.classObj;
  const weaponId = opts.weaponId ?? null;
  const armorId = opts.armorId ?? null;
  const isBlocking = Boolean(opts.blocking);
  const labelName = opts.username || '';
  const shielded = Boolean(opts.shielded);
  const webHp = Number(opts.webHp) || 0;
  const fallProgress = Math.max(0, Math.min(1, Number(opts.fallProgress) || 0));
  const isHurtFlash = Boolean(opts.hurtFlash);
  const bob = fallProgress > 0 ? 0 : Math.abs(Math.sin(p.walkPhase)) * 2.2;
  const x = p.x;
  const y = p.y - bob;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.ellipse(x + p.w / 2 + fallProgress * 8, p.y + p.h - 5, 12 + fallProgress * 8, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  if (fallProgress > 0) {
    const eased = 1 - Math.pow(1 - fallProgress, 3);
    const pivotX = x + p.w / 2;
    const pivotY = p.y + p.h - 6;
    ctx.globalAlpha = Math.max(0.28, 1 - fallProgress * 0.55);
    ctx.translate(pivotX, pivotY);
    ctx.rotate(eased * (Math.PI / 2));
    ctx.translate(-pivotX, -pivotY);
  }

  const stride = fallProgress > 0 ? 0 : Math.sin(p.walkPhase) * 4;
  ctx.fillStyle = '#3f2a1d';
  ctx.fillRect(x + 9, y + 29 + stride * 0.5, 5, 9);
  ctx.fillRect(x + 18, y + 29 - stride * 0.5, 5, 9);

  if (!armorId) {
    ctx.fillStyle = isHurtFlash ? '#fda4af' : '#475569';
    ctx.beginPath();
    ctx.roundRect(x + 7, y + 14, 18, 17, 4);
    ctx.fill();
  } else if (armorId === 'apprentice_robe') {
    ctx.fillStyle = isHurtFlash ? '#fda4af' : '#4c1d95';
    ctx.beginPath();
    ctx.roundRect(x + 6, y + 14, 20, 19, 4);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(x + 14.5, y + 15, 3, 17);
  } else {
    ctx.fillStyle = isHurtFlash ? '#fda4af' : armorId === 'archer_leather' ? '#166534' : '#8b5a2b';
    ctx.beginPath();
    ctx.roundRect(x + 7, y + 14, 18, 17, 4);
    ctx.fill();
    ctx.fillStyle = '#5c3a1a';
    ctx.fillRect(x + 8, y + 25, 16, 3);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(x + 14, y + 25, 4, 3);
  }

  ctx.fillStyle = isHurtFlash ? '#fecaca' : '#f1c27d';
  ctx.beginPath();
  ctx.arc(x + 16, y + 10, 7.5, 0, Math.PI * 2);
  ctx.fill();

  if (cls.id === 'wizard') {
    ctx.fillStyle = '#3b0764';
    ctx.beginPath();
    ctx.ellipse(x + 16, y + 5, 12, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 5);
    ctx.lineTo(x + 16, y - 10);
    ctx.lineTo(x + 24, y + 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(x + 10, y + 2.5, 12, 2);
  } else {
    ctx.fillStyle = cls.id === 'archer' ? '#166534' : '#3b2416';
    ctx.beginPath();
    ctx.arc(x + 16, y + 7.5, 7.5, Math.PI, 0);
    ctx.fill();
  }

  if (fallProgress <= 0) {
    if (shielded) {
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.92)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x + p.w / 2, y + p.h / 2, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    if (isBlocking) {
      ctx.save();
      ctx.fillStyle = 'rgba(96, 165, 250, 0.16)';
      ctx.strokeStyle = cls.blockColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x + p.w / 2, y + p.h / 2, 27, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(x + p.w / 2, y + 20);
    if (!weaponId) {
      if ((p.swingTimer || 0) > 0) {
        ctx.rotate(getSwordsmanAngle(p));
        ctx.fillStyle = '#f1c27d';
        ctx.beginPath();
        ctx.arc(17, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (weaponId === 'wooden_sword' || weaponId === 'stone_sword') {
      const isStone = weaponId === 'stone_sword';
      const baseAngle = getSwordsmanAngle(p);
      const swing = p.swingTimer || 0;
      const swingOffset = swing > 0 ? Math.sin((1 - swing / 0.2) * Math.PI) * 1.45 : 0;
      if (swing > 0) {
        ctx.save();
        ctx.strokeStyle = isStone ? 'rgba(186, 230, 253, 0.75)' : 'rgba(254, 240, 138, 0.65)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, isStone ? 32 : 29, baseAngle - 0.85, baseAngle + 0.85);
        ctx.stroke();
        ctx.restore();
      }
      ctx.rotate(baseAngle + swingOffset - 0.35);
      ctx.fillStyle = isStone ? '#334155' : '#4a2e14';
      ctx.fillRect(10, -5, 3, 10);
      ctx.fillStyle = isStone ? '#94a3b8' : '#b8844c';
      ctx.fillRect(13, -2.1, isStone ? 19 : 17, isStone ? 4.2 : 3.6);
      ctx.fillStyle = isStone ? '#e2e8f0' : '#e6c294';
      ctx.fillRect(14, -1.3, isStone ? 16 : 14, 1.4);
    } else if (weaponId === 'wooden_bow' || weaponId === 'reinforced_bow') {
      const isReinf = weaponId === 'reinforced_bow';
      ctx.rotate(p.aimAngle || 0);
      ctx.strokeStyle = isReinf ? '#475569' : '#92400e';
      ctx.lineWidth = isReinf ? 4 : 3;
      ctx.beginPath();
      ctx.arc(10, 0, 12, -Math.PI / 2.3, Math.PI / 2.3);
      ctx.stroke();
      if (isReinf) {
        ctx.strokeStyle = '#86efac';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(10, 0, 12, -Math.PI / 2.5, Math.PI / 2.5);
        ctx.stroke();
      }
      const pull = (Math.min(2.5, p.chargeSec || 0) / 2.5) * 8;
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(12, -11);
      ctx.lineTo(12 - pull, 0);
      ctx.lineTo(12, 11);
      ctx.stroke();
      if ((p.chargeSec || 0) > 0) {
        ctx.strokeStyle = isReinf ? '#cbd5e1' : '#b8844c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(12 - pull, 0);
        ctx.lineTo(25 - pull * 0.4, 0);
        ctx.stroke();
      }
    } else if (weaponId === 'oak_staff') {
      ctx.rotate(p.aimAngle || 0);
      ctx.fillStyle = '#713f12';
      ctx.fillRect(4, -2, 20, 4);
      const orbReady = (p.cooldownTimer || 0) <= 0;
      if (orbReady) {
        ctx.fillStyle = 'rgba(192, 132, 252, 0.35)';
        ctx.beginPath();
        ctx.arc(25, 0, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = orbReady ? '#c084fc' : '#475569';
      ctx.beginPath();
      ctx.arc(25, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      if (orbReady) {
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(25, 0, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  ctx.restore();

  if (fallProgress <= 0 && webHp > 0) {
    drawSpiderWebOverlay(ctx, x + p.w / 2, y + p.h / 2, webHp);
  }

  if (fallProgress <= 0) {
    drawHealthBarAboveEntity(ctx, x + p.w / 2, y - 27, Number(opts.hp ?? p.hp ?? 100), Number(opts.maxHp ?? p.maxHp ?? 100));
    if (labelName) {
      const text = shielded ? `${labelName} [SHIELD]` : labelName;
      ctx.save();
      ctx.font = 'bold 11px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
      ctx.fillText(text, x + p.w / 2 + 1, y - 14);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(text, x + p.w / 2, y - 15);
      ctx.restore();
    }
  }
}

export function renderWorld(ctx, canvas, state, nowMs) {
  const timeSec = nowMs / 1000;
  ctx.fillStyle = '#070d16';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const isCompact = canvas.width < 760 || canvas.height < 520;
  const baseScale = Math.max(canvas.width / VIEW_W, canvas.height / VIEW_H) * 0.92;
  const scale = isCompact ? Math.max(0.85, baseScale * 1.12) : Math.max(0.95, Math.min(1.45, baseScale));

  const halfViewW = canvas.width / (2 * scale);
  const halfViewH = canvas.height / (2 * scale);
  const targetX = state.isLoggedIn ? state.player.x + state.player.w / 2 : TOWN_CENTER.x;
  const targetY = state.isLoggedIn ? state.player.y + state.player.h / 2 : TOWN_CENTER.y;

  const camX = Math.max(halfViewW, Math.min(WORLD_W - halfViewW, targetX));
  const camY = Math.max(halfViewH, Math.min(WORLD_H - halfViewH, targetY));
  const offsetX = canvas.width / 2 - camX * scale;
  const offsetY = canvas.height / 2 - camY * scale;

  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);

  const minX = camX - halfViewW - 80;
  const maxX = camX + halfViewW + 80;
  const minY = camY - halfViewH - 80;
  const maxY = camY + halfViewH + 80;

  drawVisibleGround(ctx, minX, minY, maxX, maxY, state.inCombat);

  if (state.isLoggedIn) {
    for (const c of state.droppedCoins.values()) {
      if (c.x >= minX && c.x <= maxX && c.y >= minY && c.y <= maxY) drawCoin(ctx, c, timeSec);
    }
    for (const d of state.droppedItems.values()) {
      if (d.x >= minX && d.x <= maxX && d.y >= minY && d.y <= maxY) drawDroppedItem(ctx, d, timeSec);
    }

    drawAimLine(ctx, state);

    const drawables = [];
    for (const shop of SHOPS) {
      drawables.push({ kind: 'shop', sortY: shop.y + shop.h, data: shop });
    }
    for (let i = 0; i < TREES.length; i += 1) {
      const t = TREES[i];
      if (t.x + t.w >= minX && t.x <= maxX && t.y + t.h >= minY && t.y <= maxY) {
        drawables.push({ kind: 'tree', sortY: t.hit.oy + t.hit.h + t.y, data: t, idx: i });
      }
    }
    for (const r of ROCKS) {
      if (r.x + r.w >= minX && r.x <= maxX && r.y + r.h >= minY && r.y <= maxY) {
        drawables.push({ kind: 'rock', sortY: r.hit.oy + r.hit.h + r.y, data: r });
      }
    }
    drawables.push({ kind: 'dummy', sortY: state.dummy.hit.oy + state.dummy.hit.h + state.dummy.y, data: state.dummy });

    for (const m of state.mobs.values()) {
      if (!m.alive && (m.deathFade || 0) <= 0) continue;
      const mx = m.renderX ?? m.x;
      const my = m.renderY ?? m.y;
      if (mx >= minX && mx <= maxX && my >= minY && my <= maxY) {
        drawables.push({ kind: 'mob', sortY: my + 12, data: m });
      }
    }
    for (const rp of state.remotePlayers.values()) {
      if (rp.dead && (rp.deathAnim ?? REMOTE_DEATH_ANIM_SEC) >= REMOTE_DEATH_ANIM_SEC) continue;
      drawables.push({ kind: 'remote', sortY: (rp.renderY ?? rp.y) + 37, data: rp });
    }
    drawables.push({ kind: 'player', sortY: state.player.hit.oy + state.player.hit.h + state.player.y, data: state.player });
    drawables.sort((a, b) => a.sortY - b.sortY);

    for (const item of drawables) {
      if (item.kind === 'shop') {
        drawShop(ctx, item.data, state.nearShop?.id === item.data.id);
      } else if (item.kind === 'tree') {
        drawTree(ctx, item.data, timeSec, item.idx);
      } else if (item.kind === 'rock') {
        drawRock(ctx, item.data);
      } else if (item.kind === 'dummy') {
        drawDummy(ctx, item.data);
      } else if (item.kind === 'mob') {
        drawMob(ctx, item.data, timeSec);
      } else if (item.kind === 'remote') {
        const rp = item.data;
        const cls = CLASSES[rp.classId] || CLASSES.basic_swordsman;
        drawPlayer(
          ctx,
          {
            x: rp.renderX ?? rp.x,
            y: rp.renderY ?? rp.y,
            w: state.player.w,
            h: state.player.h,
            facing: rp.facing,
            aimAngle: rp.renderAim ?? rp.aimAngle,
            useAimAngle: Boolean(rp.useAimAngle),
            walkPhase: rp.renderWalk ?? rp.walkPhase,
            swingTimer: rp.swingTimer,
            chargeSec: 0,
            cooldownTimer: 0,
          },
          {
            classObj: cls,
            weaponId: rp.weaponId !== undefined ? rp.weaponId : cls.starterWeapon,
            armorId: rp.armorId !== undefined ? rp.armorId : cls.starterArmor,
            blocking: Boolean(rp.block),
            username: rp.username || 'Player',
            shielded: Boolean(rp.spawnProtected),
            webHp: rp.webHp || 0,
            hp: rp.hp ?? rp.maxHp ?? 100,
            maxHp: rp.maxHp ?? 100,
            fallProgress: rp.dead ? Math.min(1, (rp.deathAnim || 0) / DEATH_ANIM_SEC) : 0,
          }
        );
      } else {
        drawPlayer(
          ctx,
          { ...item.data, useAimAngle: state.touchMode && state.hasTouchAimed },
          {
            classObj: state.activeClass,
            weaponId: state.equippedWeaponId,
            armorId: state.equippedArmorId,
            blocking: state.isBlockingNow,
            username: state.username,
            shielded: !state.isDying && !state.isDead && state.isSpawnProtected,
            webHp: state.player.webHp || 0,
            hp: state.player.hp,
            maxHp: state.player.maxHp,
            fallProgress: state.isDying ? Math.min(1, state.deathAnimElapsed / DEATH_ANIM_SEC) : state.isDead ? 1 : 0,
            hurtFlash: state.player.hurtFlashTimer > 0,
          }
        );
      }
    }

    // Projectiles
    for (const pr of state.projectiles) {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(pr.angle);
      if (pr.kind === 'arrow') {
        ctx.strokeStyle = '#b8844c';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-12, 0);
        ctx.lineTo(8, 0);
        ctx.stroke();
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(6, -3);
        ctx.lineTo(6, 3);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(192, 132, 252, 0.35)';
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#a855f7';
        ctx.beginPath();
        ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(1, 0, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Spell bursts
    for (const b of state.spellBursts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, b.life / b.maxLife);
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 8 + (1 - b.life / b.maxLife) * b.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Floating popups
    ctx.save();
    ctx.font = 'bold 14.5px "Courier New", monospace';
    ctx.textAlign = 'center';
    for (const pop of state.damagePopups) {
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.fillStyle = '#000000';
      ctx.fillText(pop.text, pop.x + 1.2, pop.y + 1.2);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.restore();

    // Optional debug hitboxes (H)
    if (state.showHitboxes) {
      ctx.save();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#fb7185';
      for (const s of state.solids) ctx.strokeRect(s.x, s.y, s.w, s.h);
      const dh = getHurtbox(state.dummy);
      ctx.strokeStyle = '#4ade80';
      ctx.strokeRect(dh.x, dh.y, dh.w, dh.h);
      const ph = getHitbox(state.player);
      ctx.strokeStyle = '#38bdf8';
      ctx.strokeRect(ph.x, ph.y, ph.w, ph.h);
      if (state.attackBox) {
        ctx.strokeStyle = '#facc15';
        ctx.strokeRect(state.attackBox.x, state.attackBox.y, state.attackBox.w, state.attackBox.h);
      }
      ctx.restore();
    }

    drawReticle(ctx, state);
  }

  ctx.restore();
  return { scale, offsetX, offsetY };
}

export function renderMinimap(mctx, mCanvas, state) {
  const mw = mCanvas.width;
  const mh = mCanvas.height;
  const sx = mw / WORLD_W;
  const sy = mh / WORLD_H;

  mctx.fillStyle = '#0d1f16';
  mctx.fillRect(0, 0, mw, mh);

  // Outer deep wilderness subtle shading
  mctx.strokeStyle = 'rgba(244, 63, 94, 0.25)';
  mctx.lineWidth = 6;
  mctx.strokeRect(3, 3, mw - 6, mh - 6);

  // Roads
  mctx.fillStyle = 'rgba(139, 107, 74, 0.45)';
  mctx.fillRect(0, TOWN_CENTER.y * sy - 1.5, mw, 3);
  mctx.fillRect(TOWN_CENTER.x * sx - 1.5, 0, 3, mh);

  // Safe Zone town box
  mctx.fillStyle = 'rgba(74, 222, 128, 0.22)';
  mctx.fillRect(SAFE_ZONE.x * sx, SAFE_ZONE.y * sy, SAFE_ZONE.w * sx, SAFE_ZONE.h * sy);
  mctx.strokeStyle = state.inCombat ? '#f87171' : '#4ade80';
  mctx.lineWidth = 1.2;
  mctx.strokeRect(SAFE_ZONE.x * sx, SAFE_ZONE.y * sy, SAFE_ZONE.w * sx, SAFE_ZONE.h * sy);

  // Shops inside town
  for (const shop of SHOPS) {
    mctx.fillStyle = shop.id === 'weapon_shop' ? '#60a5fa' : '#fb7185';
    mctx.fillRect(shop.x * sx, shop.y * sy, Math.max(4, shop.w * sx), Math.max(3, shop.h * sy));
  }

  // Dropped coins/items
  mctx.fillStyle = '#fbbf24';
  for (const c of state.droppedCoins.values()) {
    mctx.fillRect(c.x * sx - 1, c.y * sy - 1, 2, 2);
  }

  // Living mobs (green = E slime, cyan = D slime, rose = E spider)
  for (const m of state.mobs.values()) {
    if (!m.alive) continue;
    const cfg = MOB_VISUALS[m.typeKey] || MOB_VISUALS.slime_E;
    mctx.fillStyle = cfg.minimapColor;
    mctx.beginPath();
    mctx.arc((m.renderX ?? m.x) * sx, (m.renderY ?? m.y) * sy, 2, 0, Math.PI * 2);
    mctx.fill();
  }

  // Remote players
  mctx.fillStyle = '#f97316';
  for (const rp of state.remotePlayers.values()) {
    if (rp.dead) continue;
    mctx.beginPath();
    mctx.arc(((rp.renderX ?? rp.x) + 16) * sx, ((rp.renderY ?? rp.y) + 20) * sy, 2.3, 0, Math.PI * 2);
    mctx.fill();
  }

  // Local player dot
  if (state.isLoggedIn && !state.isDead) {
    const px = (state.player.x + state.player.w / 2) * sx;
    const py = (state.player.y + state.player.h / 2) * sy;
    mctx.fillStyle = '#ffffff';
    mctx.beginPath();
    mctx.arc(px, py, 3.2, 0, Math.PI * 2);
    mctx.fill();
    mctx.strokeStyle = '#0f172a';
    mctx.lineWidth = 1;
    mctx.stroke();
  }
}
