import {
  BOMB,
  BOSSES,
  CANVAS,
  COLORS,
  ENEMIES,
  ENEMY_BULLET,
  JUICE,
  PLAYER,
  PLAYER_BULLET,
  POWERUPS,
  STARFIELD,
  WEAPONS,
} from './config.js?v=10';

// --- Starfield (3-layer parallax) ---

export function createStarfield() {
  const stars = [];
  for (const layer of STARFIELD.LAYERS) {
    for (let i = 0; i < layer.count; i += 1) {
      stars.push({
        x: Math.random() * CANVAS.WIDTH,
        y: Math.random() * CANVAS.HEIGHT,
        speed: layer.speed,
        size: layer.size,
        alpha: layer.alpha,
        color: layer.color,
      });
    }
  }
  return stars;
}

export function updateStarfield(stars, dt) {
  for (let i = 0; i < stars.length; i += 1) {
    const s = stars[i];
    s.x -= s.speed * dt;
    if (s.x < -s.size) {
      s.x = CANVAS.WIDTH + s.size;
      s.y = Math.random() * CANVAS.HEIGHT;
    }
  }
}

export function drawStarfield(ctx, stars) {
  for (let i = 0; i < stars.length; i += 1) {
    const s = stars[i];
    ctx.globalAlpha = s.alpha;
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

// --- Player ---

export function createPlayer() {
  return {
    x: PLAYER.START_X,
    y: PLAYER.START_Y,
    width: PLAYER.WIDTH,
    height: PLAYER.HEIGHT,
    hp: PLAYER.MAX_HP,
    maxHp: PLAYER.MAX_HP,
    fireTimer: 0,
    invulnTimer: 0,
    bombAnimTimer: 0,
    bombs: BOMB.START_COUNT,
    maxBombs: BOMB.MAX_COUNT,
    thrusterPhase: 0,
    weaponType: 'pulse',
    weaponLevel: 0,
  };
}

export function clampPlayerToBounds(player) {
  const minX = PLAYER.PADDING;
  const maxX = CANVAS.WIDTH - PLAYER.PADDING - player.width;
  const minY = PLAYER.TOP_MARGIN;
  const maxY = CANVAS.HEIGHT - PLAYER.PADDING - player.height;

  if (player.x < minX) player.x = minX;
  if (player.x > maxX) player.x = maxX;
  if (player.y < minY) player.y = minY;
  if (player.y > maxY) player.y = maxY;
}

export function updatePlayer(player, input, dt) {
  let dx = 0;
  let dy = 0;
  if (input.left) dx -= 1;
  if (input.right) dx += 1;
  if (input.up) dy -= 1;
  if (input.down) dy += 1;

  if (dx !== 0 && dy !== 0) {
    const invSqrt2 = Math.SQRT1_2;
    dx *= invSqrt2;
    dy *= invSqrt2;
  }

  player.x += dx * PLAYER.SPEED * dt;
  player.y += dy * PLAYER.SPEED * dt;

  clampPlayerToBounds(player);

  if (player.fireTimer > 0) {
    player.fireTimer = Math.max(0, player.fireTimer - dt);
  }
  if (player.invulnTimer > 0) {
    player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  }
  if (player.bombAnimTimer > 0) {
    player.bombAnimTimer = Math.max(0, player.bombAnimTimer - dt);
  }
  player.thrusterPhase += dt * 24;
}

export function drawPlayer(ctx, player) {
  const isBombing = player.bombAnimTimer > 0;
  if (!isBombing && player.invulnTimer > 0) {
    const blinkOn =
      Math.floor(player.invulnTimer / PLAYER.BLINK_INTERVAL) % 2 === 0;
    if (!blinkOn) return;
  }

  const { x, y, width, height } = player;
  const cx = x + width / 2;
  const cy = y + height / 2;

  ctx.save();

  if (isBombing) {
    // Special Nova Barrel-Roll + Forward Afterburner Surge + Energy Aura
    const progress = 1 - player.bombAnimTimer / BOMB.DURATION;
    const surgeX = Math.sin(progress * Math.PI) * 22;
    const rollCos = Math.cos(progress * Math.PI * 4);
    const scaleY = (rollCos >= 0 ? 1 : -1) * Math.max(0.24, Math.abs(rollCos));
    const drawCx = cx + surgeX;

    // Rotating golden-cyan nova energy aura around ship
    const auraR = 26 + Math.sin(progress * Math.PI) * 14;
    ctx.save();
    ctx.translate(drawCx, cy);
    ctx.rotate(progress * Math.PI * 5);

    ctx.strokeStyle = BOMB.COLOR;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.85 * (1 - progress * 0.5);
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 1.45);
    ctx.stroke();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, auraR * 0.72, Math.PI * 0.4, Math.PI * 1.85);
    ctx.stroke();
    ctx.restore();

    // Super afterburner plasma plume
    const superFlame = 28 + Math.sin(player.thrusterPhase * 2) * 10;
    ctx.fillStyle = BOMB.COLOR;
    ctx.beginPath();
    ctx.moveTo(x + surgeX + 4, cy - 8);
    ctx.lineTo(x + surgeX - superFlame, cy);
    ctx.lineTo(x + surgeX + 4, cy + 8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x + surgeX + 4, cy - 4);
    ctx.lineTo(x + surgeX - superFlame * 0.65, cy);
    ctx.lineTo(x + surgeX + 4, cy + 4);
    ctx.closePath();
    ctx.fill();

    // Transform for 3D barrel-roll spin
    ctx.translate(drawCx, cy);
    ctx.scale(1.12, scaleY);
    ctx.translate(-cx, -cy);
  } else {
    // Normal thruster flame
    const flameLen = 10 + Math.sin(player.thrusterPhase) * 4;
    ctx.fillStyle = COLORS.PLAYER_THRUSTER;
    ctx.beginPath();
    ctx.moveTo(x + 2, cy - 5);
    ctx.lineTo(x - flameLen, cy);
    ctx.lineTo(x + 2, cy + 5);
    ctx.closePath();
    ctx.fill();
  }

  // Main hull (sleek delta starfighter)
  ctx.fillStyle = isBombing ? BOMB.ACCENT : COLORS.PLAYER_PRIMARY;
  ctx.beginPath();
  ctx.moveTo(x + width, cy);
  ctx.lineTo(x + 8, y);
  ctx.lineTo(x, y + 4);
  ctx.lineTo(x + 6, cy);
  ctx.lineTo(x, y + height - 4);
  ctx.lineTo(x + 8, y + height);
  ctx.closePath();
  ctx.fill();

  if (isBombing) {
    ctx.strokeStyle = BOMB.COLOR;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Cockpit canopy
  ctx.fillStyle = isBombing ? '#ffffff' : COLORS.PLAYER_SECONDARY;
  ctx.beginPath();
  ctx.moveTo(x + width - 8, cy);
  ctx.lineTo(x + 15, cy - 4);
  ctx.lineTo(x + 15, cy + 4);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

// --- Bullets ---

export function createPlayerBullet(x, y) {
  return {
    isPlayer: true,
    kind: 'pulse',
    x,
    y: y - PLAYER_BULLET.HEIGHT / 2,
    width: PLAYER_BULLET.WIDTH,
    height: PLAYER_BULLET.HEIGHT,
    vx: PLAYER_BULLET.SPEED,
    vy: 0,
    damage: PLAYER_BULLET.DAMAGE,
    piercing: false,
    active: true,
  };
}

export function createPlayerWeaponBullets(player) {
  const originX = player.x + player.width - 2;
  const originY = player.y + player.height / 2;
  const levelIndex = Math.max(
    0,
    Math.min(WEAPONS.MAX_LEVEL - 1, player.weaponLevel - 1)
  );

  if (player.weaponType === 'spread' && player.weaponLevel > 0) {
    const cfg = WEAPONS.spread;
    const angles = cfg.levels[levelIndex].angles;
    return angles.map((deg) => {
      const rad = (deg * Math.PI) / 180;
      return {
        isPlayer: true,
        kind: 'spread',
        x: originX,
        y: originY - cfg.height / 2,
        width: cfg.width,
        height: cfg.height,
        vx: Math.cos(rad) * cfg.speed,
        vy: Math.sin(rad) * cfg.speed,
        damage: cfg.damage,
        piercing: false,
        color: cfg.color,
        accent: cfg.accent,
        active: true,
      };
    });
  }

  if (player.weaponType === 'laser' && player.weaponLevel > 0) {
    const cfg = WEAPONS.laser;
    const spec = cfg.levels[levelIndex];
    return [
      {
        isPlayer: true,
        kind: 'laser',
        x: originX,
        y: originY - spec.height / 2,
        width: spec.width,
        height: spec.height,
        vx: cfg.speed,
        vy: 0,
        damage: spec.damage,
        piercing: true,
        hitEnemies: new Set(),
        color: cfg.color,
        accent: cfg.accent,
        active: true,
      },
    ];
  }

  return [createPlayerBullet(originX, originY)];
}

export function createEnemyBullet(x, y, vx, vy) {
  return {
    isPlayer: false,
    x: x - ENEMY_BULLET.WIDTH / 2,
    y: y - ENEMY_BULLET.HEIGHT / 2,
    width: ENEMY_BULLET.WIDTH,
    height: ENEMY_BULLET.HEIGHT,
    vx,
    vy,
    damage: ENEMY_BULLET.DAMAGE,
    active: true,
  };
}

export function updateBullets(bullets, dt) {
  for (let i = bullets.length - 1; i >= 0; i -= 1) {
    const b = bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;

    if (
      !b.active ||
      b.x > CANVAS.WIDTH + 48 ||
      b.x + b.width < -48 ||
      b.y > CANVAS.HEIGHT + 48 ||
      b.y + b.height < -48
    ) {
      bullets.splice(i, 1);
    }
  }
}

export function drawBullets(ctx, bullets) {
  for (let i = 0; i < bullets.length; i += 1) {
    const b = bullets[i];
    if (b.isPlayer) {
      if (b.kind === 'laser') {
        ctx.save();
        ctx.fillStyle = b.color;
        ctx.globalAlpha = 0.35;
        ctx.fillRect(b.x - 4, b.y - 3, b.width + 8, b.height + 6);
        ctx.globalAlpha = 0.95;
        ctx.fillRect(b.x, b.y, b.width, b.height);
        ctx.fillStyle = b.accent;
        const coreH = Math.max(2, b.height * 0.42);
        ctx.fillRect(b.x + 2, b.y + (b.height - coreH) / 2, b.width - 4, coreH);
        ctx.restore();
      } else if (b.kind === 'spread') {
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y, b.width, b.height);
        ctx.fillStyle = b.accent;
        ctx.fillRect(b.x + 3, b.y + 1, b.width - 5, b.height - 2);
      } else {
        ctx.fillStyle = COLORS.PLAYER_BULLET;
        ctx.fillRect(b.x, b.y, b.width, b.height);
        ctx.fillStyle = COLORS.PLAYER_BULLET_CORE;
        ctx.fillRect(b.x + 4, b.y + 1, b.width - 6, b.height - 2);
      }
    } else {
      const cx = b.x + b.width / 2;
      const cy = b.y + b.height / 2;
      const r = b.width / 2;
      ctx.fillStyle = COLORS.ENEMY_BULLET;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = COLORS.ENEMY_BULLET_CORE;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// --- Enemies ---

export function createEnemy(type, x, y, options = {}) {
  const def = ENEMIES[type];
  if (!def) {
    throw new Error(`Unknown enemy type: ${type}`);
  }
  const speedMult = options.speedMultiplier || 1;
  const clampedY = Math.max(
    PLAYER.TOP_MARGIN + 8,
    Math.min(CANVAS.HEIGHT - PLAYER.PADDING - def.height - 8, y - def.height / 2)
  );

  return {
    type: def.type,
    x,
    y: clampedY,
    baseY: clampedY,
    width: def.width,
    height: def.height,
    hp: def.hp,
    maxHp: def.hp,
    speed: def.speed * speedMult,
    amplitude: def.amplitude || 0,
    frequency: def.frequency || 0,
    phase: options.phase || 0,
    stopX: options.stopX ?? def.stopX ?? 0,
    fireCooldown: def.fireCooldown || 0,
    fireTimer: def.initialFireDelay || 1.0,
    score: def.score,
    color: def.color,
    accent: def.accent,
    hitFlashDuration: def.hitFlashDuration,
    hitFlashTimer: 0,
    age: 0,
    active: true,
  };
}

export function updateEnemies(enemies, player, dt, onEnemyShoot) {
  const playerCx = player.x + player.width / 2;
  const playerCy = player.y + player.height / 2;

  for (let i = enemies.length - 1; i >= 0; i -= 1) {
    const e = enemies[i];
    e.age += dt;
    if (e.hitFlashTimer > 0) {
      e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
    }

    if (e.type === 'scout') {
      e.x -= e.speed * dt;
    } else if (e.type === 'weaver') {
      e.x -= e.speed * dt;
      const waveOffset =
        Math.sin(e.age * e.frequency + e.phase) * e.amplitude;
      e.y = Math.max(
        PLAYER.TOP_MARGIN,
        Math.min(CANVAS.HEIGHT - PLAYER.PADDING - e.height, e.baseY + waveOffset)
      );
    } else if (e.type === 'shooter') {
      if (e.x > e.stopX) {
        e.x = Math.max(e.stopX, e.x - e.speed * dt);
      } else {
        // Gentle hover bob once in firing position
        e.y = Math.max(
          PLAYER.TOP_MARGIN,
          Math.min(
            CANVAS.HEIGHT - PLAYER.PADDING - e.height,
            e.baseY + Math.sin(e.age * 1.8) * 14
          )
        );
      }

      e.fireTimer -= dt;
      if (e.fireTimer <= 0 && e.x <= CANVAS.WIDTH - 20) {
        e.fireTimer = e.fireCooldown;
        const originX = e.x;
        const originY = e.y + e.height / 2;
        const dx = playerCx - originX;
        const dy = playerCy - originY;
        const len = Math.hypot(dx, dy) || 1;
        const vx = (dx / len) * ENEMY_BULLET.SPEED;
        const vy = (dy / len) * ENEMY_BULLET.SPEED;
        onEnemyShoot(originX, originY, vx, vy);
      }
    }

    if (!e.active || e.x + e.width < -60) {
      enemies.splice(i, 1);
    }
  }
}

export function drawEnemies(ctx, enemies) {
  for (let i = 0; i < enemies.length; i += 1) {
    const e = enemies[i];
    const isFlashing = e.hitFlashTimer > 0;
    const fill = isFlashing ? COLORS.HIT_FLASH : e.color;
    const accent = isFlashing ? COLORS.HIT_FLASH : e.accent;
    const { x, y, width, height } = e;
    const cy = y + height / 2;

    ctx.save();
    ctx.fillStyle = fill;

    if (e.type === 'scout') {
      // Sharp dart pointing left
      ctx.beginPath();
      ctx.moveTo(x, cy);
      ctx.lineTo(x + width, y);
      ctx.lineTo(x + width - 7, cy);
      ctx.lineTo(x + width, y + height);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = accent;
      ctx.fillRect(x + 10, cy - 2, 8, 4);
    } else if (e.type === 'weaver') {
      // Diamond interceptor
      ctx.beginPath();
      ctx.moveTo(x, cy);
      ctx.lineTo(x + width * 0.48, y);
      ctx.lineTo(x + width, cy);
      ctx.lineTo(x + width * 0.48, y + height);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(x + width * 0.48, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.type === 'shooter') {
      // Heavy gunship hexagon + cannon barrel
      ctx.beginPath();
      ctx.moveTo(x + 8, y);
      ctx.lineTo(x + width - 8, y);
      ctx.lineTo(x + width, cy);
      ctx.lineTo(x + width - 8, y + height);
      ctx.lineTo(x + 8, y + height);
      ctx.lineTo(x, cy);
      ctx.closePath();
      ctx.fill();

      // Cannon barrel
      ctx.fillStyle = accent;
      ctx.fillRect(x - 6, cy - 3, 12, 6);

      // Core
      ctx.beginPath();
      ctx.arc(x + width * 0.52, cy, 6, 0, Math.PI * 2);
      ctx.fill();

      // Subtle HP bar above shooter when damaged
      if (e.hp < e.maxHp) {
        const barW = width;
        const barH = 3;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(x, y - 7, barW, barH);
        ctx.fillStyle = e.color;
        ctx.fillRect(x, y - 7, barW * (e.hp / e.maxHp), barH);
      }
    }

    ctx.restore();
  }
}

// --- Particles ---

export function createExplosionParticles(x, y, color, count) {
  const created = [];
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed =
      JUICE.PARTICLE_MIN_SPEED +
      Math.random() * (JUICE.PARTICLE_MAX_SPEED - JUICE.PARTICLE_MIN_SPEED);
    const maxLife =
      JUICE.PARTICLE_MIN_LIFE +
      Math.random() * (JUICE.PARTICLE_MAX_LIFE - JUICE.PARTICLE_MIN_LIFE);
    created.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 2 + Math.random() * 3.5,
      color,
      life: maxLife,
      maxLife,
    });
  }
  return created;
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }
}

export function drawParticles(ctx, particles) {
  for (let i = 0; i < particles.length; i += 1) {
    const p = particles[i];
    const ratio = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = ratio;
    ctx.fillStyle = p.color;
    const s = p.size * (0.4 + 0.6 * ratio);
    ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
  }
  ctx.globalAlpha = 1;
}

// --- Power-Ups ---

export function createPowerUp(type, x, y) {
  const size = POWERUPS.SIZE;
  const clampedY = Math.max(
    PLAYER.TOP_MARGIN + 12,
    Math.min(CANVAS.HEIGHT - PLAYER.PADDING - size - 12, y - size / 2)
  );
  return {
    type,
    x: x - size / 2,
    y: clampedY,
    baseY: clampedY,
    width: size,
    height: size,
    speed: POWERUPS.SPEED,
    age: 0,
    active: true,
  };
}

export function updatePowerUps(powerUps, dt) {
  for (let i = powerUps.length - 1; i >= 0; i -= 1) {
    const p = powerUps[i];
    p.age += dt;
    p.x -= p.speed * dt;
    p.y =
      p.baseY +
      Math.sin(p.age * POWERUPS.BOB_FREQUENCY) * POWERUPS.BOB_AMPLITUDE;

    if (!p.active || p.x + p.width < -40) {
      powerUps.splice(i, 1);
    }
  }
}

export function drawPowerUpIcon(ctx, type, cx, cy, radius) {
  ctx.save();
  if (type === 'spread') {
    const color = WEAPONS.spread.color;
    const accent = WEAPONS.spread.accent;
    // Outer circle badge
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 3-way fan rays icon
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    const ox = cx - radius * 0.45;
    const angles = [-0.52, 0, 0.52];
    for (const a of angles) {
      ctx.beginPath();
      ctx.moveTo(ox, cy);
      ctx.lineTo(
        ox + Math.cos(a) * radius * 0.95,
        cy + Math.sin(a) * radius * 0.95
      );
      ctx.stroke();
    }
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox, cy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'laser') {
    const color = WEAPONS.laser.color;
    const accent = WEAPONS.laser.accent;
    // Outer diamond badge
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - radius);
    ctx.lineTo(cx + radius, cy);
    ctx.lineTo(cx, cy + radius);
    ctx.lineTo(cx - radius, cy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Horizontal glowing laser bar icon
    ctx.fillStyle = color;
    ctx.fillRect(cx - radius * 0.62, cy - 3.5, radius * 1.24, 7);
    ctx.fillStyle = accent;
    ctx.fillRect(cx - radius * 0.55, cy - 1.5, radius * 1.1, 3);
  } else if (type === 'bomb') {
    const color = BOMB.COLOR;
    const accent = BOMB.ACCENT;
    // Outer hexagon badge
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const px = cx + Math.cos(a) * radius;
      const py = cy + Math.sin(a) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Nova starburst icon
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (Math.PI / 4) * i;
      const r = i % 2 === 0 ? radius * 0.66 : radius * 0.28;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawPowerUps(ctx, powerUps) {
  for (let i = 0; i < powerUps.length; i += 1) {
    const p = powerUps[i];
    const cx = p.x + p.width / 2;
    const cy = p.y + p.height / 2;
    const pulse = 1 + Math.sin(p.age * 7) * 0.08;
    const color =
      p.type === 'bomb'
        ? BOMB.COLOR
        : WEAPONS[p.type]?.color || COLORS.HUD_ACCENT;

    ctx.save();
    // Subtle pulsing halo
    ctx.globalAlpha = 0.25 + 0.15 * Math.sin(p.age * 7);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, (p.width / 2 + 5) * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    drawPowerUpIcon(ctx, p.type, cx, cy, (p.width / 2) * pulse);
    ctx.restore();
  }
}

// --- Floating Pickup Text ---

export function createFloatingText(x, y, text, color) {
  return {
    x,
    y,
    text,
    color,
    life: 0.95,
    maxLife: 0.95,
  };
}

export function updateFloatingTexts(texts, dt) {
  for (let i = texts.length - 1; i >= 0; i -= 1) {
    const t = texts[i];
    t.y -= 34 * dt;
    t.life -= dt;
    if (t.life <= 0) {
      texts.splice(i, 1);
    }
  }
}

export function drawFloatingTexts(ctx, texts) {
  ctx.save();
  ctx.font =
    'bold 13px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < texts.length; i += 1) {
    const t = texts[i];
    ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.restore();
}

// --- Bomb Shockwaves ---

export function createBombWave(x, y) {
  return {
    x,
    y,
    age: 0,
    duration: BOMB.DURATION,
  };
}

export function updateBombWaves(waves, dt) {
  for (let i = waves.length - 1; i >= 0; i -= 1) {
    waves[i].age += dt;
    if (waves[i].age >= waves[i].duration) {
      waves.splice(i, 1);
    }
  }
}

export function drawBombWaves(ctx, waves) {
  for (let i = 0; i < waves.length; i += 1) {
    const w = waves[i];
    const progress = Math.min(1, w.age / w.duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    const radius = 24 + eased * BOMB.SHOCKWAVE_MAX_RADIUS;

    ctx.save();

    // Brief golden-white screen flash at detonation
    if (progress < 0.35) {
      const flashAlpha = (1 - progress / 0.35) * 0.36;
      ctx.fillStyle = BOMB.ACCENT;
      ctx.globalAlpha = flashAlpha;
      ctx.fillRect(0, 0, CANVAS.WIDTH, CANVAS.HEIGHT);
    }

    // Radial energy rays near ship origin
    if (progress < 0.55) {
      const rayAlpha = (1 - progress / 0.55) * 0.7;
      ctx.strokeStyle = BOMB.COLOR;
      ctx.lineWidth = 3 * (1 - progress);
      ctx.globalAlpha = rayAlpha;
      const rayCount = 12;
      for (let r = 0; r < rayCount; r += 1) {
        const angle = (Math.PI * 2 * r) / rayCount + progress * 1.4;
        const innerR = 18 + eased * 120;
        const outerR = innerR + 90 + eased * 240;
        ctx.beginPath();
        ctx.moveTo(w.x + Math.cos(angle) * innerR, w.y + Math.sin(angle) * innerR);
        ctx.lineTo(w.x + Math.cos(angle) * outerR, w.y + Math.sin(angle) * outerR);
        ctx.stroke();
      }
    }

    // Outer solar shockwave ring
    ctx.globalAlpha = (1 - progress) * 0.9;
    ctx.strokeStyle = BOMB.COLOR;
    ctx.lineWidth = 10 * (1 - progress * 0.7);
    ctx.beginPath();
    ctx.arc(w.x, w.y, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Inner cyan-white plasma ring
    ctx.globalAlpha = (1 - progress) * 0.75;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4 * (1 - progress * 0.6);
    ctx.beginPath();
    ctx.arc(w.x, w.y, radius * 0.84, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }
}

// --- Bosses ---

const BOSS_ATTACK_CYCLES = {
  vanguard: ['fan', 'twinBurst'],
  prism: ['ring', 'beam'],
  dreadnought: ['heavyFan', 'overloadBeam', 'escortAndVolley'],
};

export function createBoss(type, waveNumber, loopCount = 0) {
  const def = BOSSES[type] || BOSSES.vanguard;
  const maxHp = Math.round(def.hp * (1 + loopCount * 0.25));
  const cadenceMult = Math.max(0.7, 1 - loopCount * 0.08);
  const startY = CANVAS.HEIGHT / 2 - def.height / 2;

  return {
    type: def.type,
    waveNumber,
    name: def.name,
    nameZh: def.nameZh,
    x: CANVAS.WIDTH + 90,
    y: startY,
    baseY: startY,
    targetX: def.targetX,
    width: def.width,
    height: def.height,
    hp: maxHp,
    maxHp,
    displayHp: maxHp,
    score: def.score,
    color: def.color,
    secondary: def.secondary,
    accent: def.accent,
    moveSpeed: def.moveSpeed,
    bulletSpeed: def.bulletSpeed,
    state: 'entering',
    enterTimer: def.enterDuration,
    enterDuration: def.enterDuration,
    deathTimer: 0,
    deathDuration: def.deathDuration,
    deathBurstTimer: 0,
    age: 0,
    phase: 1,
    hitFlashTimer: 0,
    attackTimer: 1.0,
    attackCooldown: def.attackCooldown * cadenceMult,
    attackIndex: 0,
    chargeTimer: 0,
    chargeDuration: def.chargeDuration,
    pendingAttack: null,
    beamTimer: 0,
    beamDuration: def.beamDuration,
    beamHeight: def.beamHeight,
    beamActive: false,
    beamY: CANVAS.HEIGHT / 2,
    recoilOffset: 0,
    wingSpread: 0,
    orbitAngle: 0,
    enrageFlash: 0,
    finished: false,
  };
}

export function updateBoss(boss, player, dt, callbacks) {
  if (!boss) return;

  boss.age += dt;
  boss.orbitAngle += dt * (boss.phase === 2 ? 3.4 : 1.8);
  boss.displayHp += (boss.hp - boss.displayHp) * Math.min(1, dt * 6);

  if (boss.hitFlashTimer > 0) {
    boss.hitFlashTimer = Math.max(0, boss.hitFlashTimer - dt);
  }
  if (boss.recoilOffset > 0) {
    boss.recoilOffset = Math.max(0, boss.recoilOffset - dt * 42);
  }
  if (boss.enrageFlash > 0) {
    boss.enrageFlash = Math.max(0, boss.enrageFlash - dt * 1.4);
  }

  if (boss.state === 'entering') {
    boss.enterTimer = Math.max(0, boss.enterTimer - dt);
    const progress = 1 - boss.enterTimer / boss.enterDuration;
    const eased = 1 - Math.pow(1 - progress, 3);
    const startX = CANVAS.WIDTH + 90;
    boss.x = startX + (boss.targetX - startX) * eased;
    boss.wingSpread = Math.min(1, Math.max(0, (progress - 0.35) / 0.65));
    if (boss.enterTimer <= 0) {
      boss.state = 'active';
      boss.wingSpread = 1;
    }
    return;
  }

  if (boss.state === 'dying') {
    boss.beamActive = false;
    boss.beamTimer = 0;
    boss.chargeTimer = 0;
    boss.deathTimer -= dt;
    boss.deathBurstTimer -= dt;
    if (boss.deathBurstTimer <= 0 && boss.deathTimer > 0) {
      boss.deathBurstTimer = 0.14;
      callbacks.onDeathExplosion(
        boss.x + Math.random() * boss.width,
        boss.y + Math.random() * boss.height,
        boss.color,
        false
      );
    }
    if (boss.deathTimer <= 0 && !boss.finished) {
      boss.finished = true;
      callbacks.onDeathExplosion(
        boss.x + boss.width / 2,
        boss.y + boss.height / 2,
        boss.color,
        true
      );
    }
    return;
  }

  // state === 'active'
  if (boss.phase === 1 && boss.hp <= boss.maxHp * 0.5) {
    boss.phase = 2;
    boss.enrageFlash = 1.0;
    if (callbacks.onPhaseTwo) callbacks.onPhaseTwo();
  }

  const minY = PLAYER.TOP_MARGIN + 44;
  const maxY = CANVAS.HEIGHT - PLAYER.PADDING - boss.height - 18;
  const centerY = (minY + maxY) / 2;
  const ampY = Math.max(20, (maxY - minY) / 2);

  if (!boss.beamActive) {
    const freq = boss.phase === 2 ? 1.85 : 1.25;
    boss.y = Math.max(
      minY,
      Math.min(maxY, centerY + Math.sin(boss.age * freq) * ampY * 0.85)
    );
    boss.x = boss.targetX + Math.sin(boss.age * 1.1) * 14;
  }

  const aimAngle = (ox, oy) =>
    Math.atan2(
      player.y + player.height / 2 - oy,
      player.x + player.width / 2 - ox
    );

  const fireShot = (ox, oy, angle, speed = boss.bulletSpeed) => {
    callbacks.onShoot(ox, oy, Math.cos(angle) * speed, Math.sin(angle) * speed);
  };

  if (boss.beamTimer > 0) {
    boss.beamTimer = Math.max(0, boss.beamTimer - dt);
    boss.beamY = boss.y + boss.height / 2;
    boss.beamActive = boss.beamTimer > 0;
    return;
  }

  if (boss.chargeTimer > 0) {
    boss.beamY = boss.y + boss.height / 2;
    boss.chargeTimer = Math.max(0, boss.chargeTimer - dt);
    if (boss.chargeTimer <= 0 && boss.pendingAttack) {
      const atk = boss.pendingAttack;
      boss.pendingAttack = null;
      const cx = boss.x + 10;
      const cy = boss.y + boss.height / 2;
      const isP2 = boss.phase === 2;

      if (atk === 'fan') {
        const count = isP2 ? 7 : 5;
        const base = aimAngle(cx, cy);
        const step = (12 * Math.PI) / 180;
        const half = (count - 1) / 2;
        for (let i = 0; i < count; i += 1) {
          fireShot(cx, cy, base + (i - half) * step);
        }
        boss.recoilOffset = 10;
      } else if (atk === 'twinBurst') {
        const topY = boss.y + 10;
        const botY = boss.y + boss.height - 10;
        const topA = aimAngle(cx, topY);
        const botA = aimAngle(cx, botY);
        const offsets = [-0.16, 0, 0.16];
        for (const off of offsets) {
          fireShot(cx, topY, topA + off);
          fireShot(cx, botY, botA + off);
        }
        boss.recoilOffset = 12;
      } else if (atk === 'ring') {
        const count = isP2 ? 12 : 8;
        const centerX = boss.x + boss.width / 2;
        for (let i = 0; i < count; i += 1) {
          const a = boss.orbitAngle + (Math.PI * 2 * i) / count;
          fireShot(centerX, cy, a);
        }
        boss.recoilOffset = 8;
      } else if (atk === 'beam') {
        boss.beamTimer = boss.beamDuration;
        boss.beamActive = true;
        boss.beamY = cy;
        boss.recoilOffset = 10;
        callbacks.onBeamFire();
        if (isP2) {
          const boltDeg = (24 * Math.PI) / 180;
          fireShot(cx, cy, Math.PI - boltDeg, boss.bulletSpeed * 1.05);
          fireShot(cx, cy, Math.PI + boltDeg, boss.bulletSpeed * 1.05);
        }
      } else if (atk === 'heavyFan') {
        const count = isP2 ? 7 : 5;
        const base = aimAngle(cx, cy);
        const step = (13 * Math.PI) / 180;
        const half = (count - 1) / 2;
        for (let i = 0; i < count; i += 1) {
          fireShot(cx, cy, base + (i - half) * step, boss.bulletSpeed * 1.05);
        }
        boss.recoilOffset = 14;
      } else if (atk === 'overloadBeam') {
        boss.beamTimer = boss.beamDuration;
        boss.beamActive = true;
        boss.beamY = cy;
        boss.recoilOffset = 14;
        callbacks.onBeamFire();
      } else if (atk === 'escortAndVolley') {
        if (callbacks.getEscortCount() < 2) {
          callbacks.onSpawnEscort(boss.x + 20, boss.y + 12);
          callbacks.onSpawnEscort(boss.x + 20, boss.y + boss.height - 12);
        }
        const base = aimAngle(cx, cy);
        [-18, -6, 6, 18].forEach((deg) => {
          fireShot(cx, cy, base + (deg * Math.PI) / 180);
        });
        boss.recoilOffset = 10;
      }
    }
    return;
  }

  boss.attackTimer -= dt;
  if (boss.attackTimer <= 0) {
    const cycle = BOSS_ATTACK_CYCLES[boss.type] || BOSS_ATTACK_CYCLES.vanguard;
    boss.pendingAttack = cycle[boss.attackIndex % cycle.length];
    boss.attackIndex += 1;
    boss.chargeTimer = boss.chargeDuration * (boss.phase === 2 ? 0.85 : 1.0);
    boss.attackTimer = boss.attackCooldown * (boss.phase === 2 ? 0.78 : 1.0);
    boss.beamY = boss.y + boss.height / 2;
  }
}

export function drawBoss(ctx, boss) {
  if (!boss) return;

  const isBeamTelegraph =
    boss.state === 'active' &&
    boss.chargeTimer > 0 &&
    (boss.pendingAttack === 'beam' || boss.pendingAttack === 'overloadBeam');

  // Telegraph laser sightline before beam fires
  if (isBeamTelegraph) {
    const pulse = 0.5 + 0.5 * Math.sin(boss.age * 36);
    const muzzleX = boss.x + 8;
    const by = boss.beamY;
    ctx.save();
    ctx.fillStyle = '#f43f5e';
    ctx.globalAlpha = 0.14 + pulse * 0.14;
    ctx.fillRect(0, by - boss.beamHeight / 2, muzzleX, boss.beamHeight);

    ctx.strokeStyle = pulse > 0.5 ? '#fef08a' : '#f43f5e';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.75 + pulse * 0.25;
    ctx.setLineDash([16, 10]);
    ctx.beginPath();
    ctx.moveTo(0, by);
    ctx.lineTo(muzzleX, by);
    ctx.stroke();
    ctx.setLineDash([]);

    const chargeR = 14 + (1 - boss.chargeTimer / boss.chargeDuration) * 18;
    ctx.strokeStyle = boss.accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(muzzleX, by, chargeR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Active mega-laser beam
  if (boss.beamActive && boss.beamTimer > 0) {
    const muzzleX = boss.x + 8;
    const by = boss.beamY;
    const bh = boss.beamHeight;
    const wobble = Math.sin(boss.age * 60) * 3;
    ctx.save();
    ctx.fillStyle = boss.color;
    ctx.globalAlpha = 0.36;
    ctx.fillRect(0, by - (bh + 14 + wobble) / 2, muzzleX, bh + 14 + wobble);

    ctx.globalAlpha = 0.92;
    ctx.fillRect(0, by - bh / 2, muzzleX, bh);

    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.95;
    ctx.fillRect(0, by - bh * 0.21, muzzleX, bh * 0.42);

    ctx.fillStyle = boss.accent;
    ctx.beginPath();
    ctx.arc(muzzleX, by, bh * 0.72 + wobble * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Boss body transform with recoil & dying jitter
  let dx = boss.x + boss.recoilOffset;
  let dy = boss.y;
  if (boss.state === 'dying') {
    dx += (Math.random() * 2 - 1) * 6;
    dy += (Math.random() * 2 - 1) * 6;
  }

  const w = boss.width;
  const h = boss.height;
  const cx = dx + w / 2;
  const cy = dy + h / 2;

  const isDyingFlicker =
    boss.state === 'dying' && Math.floor(boss.age * 24) % 2 === 0;
  const isFlashing = boss.hitFlashTimer > 0 || isDyingFlicker;
  const primary = isFlashing ? COLORS.HIT_FLASH : boss.color;
  const secondary = isFlashing ? COLORS.HIT_FLASH : boss.secondary;
  const accent = isFlashing ? COLORS.HIT_FLASH : boss.accent;
  const spread = boss.wingSpread;
  const chargeGlow = boss.chargeTimer > 0 && boss.state === 'active';

  ctx.save();

  // Phase 2 enrage shockwave ring
  if (boss.enrageFlash > 0) {
    const p = 1 - boss.enrageFlash;
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 6 * (1 - p);
    ctx.globalAlpha = boss.enrageFlash * 0.9;
    ctx.beginPath();
    ctx.arc(cx, cy, 40 + p * 160, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  if (boss.type === 'vanguard') {
    const wingOut = spread * 18;
    // Engine plumes
    const flame = 16 + Math.sin(boss.age * 28) * 6;
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(dx + w - 4, cy - 16, flame, 8);
    ctx.fillRect(dx + w - 4, cy + 8, flame, 8);

    // Unfolding upper & lower wing blades
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.moveTo(dx + 14, dy + 16);
    ctx.lineTo(dx + w - 12, dy - wingOut);
    ctx.lineTo(dx + w - 2, dy + 14);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(dx + 14, dy + h - 16);
    ctx.lineTo(dx + w - 12, dy + h + wingOut);
    ctx.lineTo(dx + w - 2, dy + h - 14);
    ctx.closePath();
    ctx.fill();

    // Main destroyer hull
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(dx, cy);
    ctx.lineTo(dx + 22, dy + 6);
    ctx.lineTo(dx + w, dy + 14);
    ctx.lineTo(dx + w - 10, cy);
    ctx.lineTo(dx + w, dy + h - 14);
    ctx.lineTo(dx + 22, dy + h - 6);
    ctx.closePath();
    ctx.fill();

    // Twin wing cannons
    ctx.fillStyle = chargeGlow ? '#fef08a' : accent;
    ctx.fillRect(dx + 2, dy + 6, 18, 8);
    ctx.fillRect(dx + 2, dy + h - 14, 18, 8);

    // Reactor core
    ctx.fillStyle = boss.phase === 2 ? '#fef08a' : accent;
    ctx.beginPath();
    ctx.arc(dx + w * 0.48, cy, 10 + (chargeGlow ? 3 : 0), 0, Math.PI * 2);
    ctx.fill();

    // Phase 2 glowing heat vents
    if (boss.phase === 2 && !isFlashing) {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(dx + 58, dy + 20, 18, 4);
      ctx.fillRect(dx + 58, dy + h - 24, 18, 4);
    }
  } else if (boss.type === 'prism') {
    // Rotating energy rings
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(boss.orbitAngle);
    ctx.strokeStyle = primary;
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 4 orbiting diamond crystal satellites
    const orbitR = 26 + spread * 24;
    for (let i = 0; i < 4; i += 1) {
      const a = boss.orbitAngle + (Math.PI / 2) * i;
      const sx = cx + Math.cos(a) * orbitR;
      const sy = cy + Math.sin(a) * orbitR;
      ctx.fillStyle = chargeGlow ? '#ffffff' : secondary;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 10);
      ctx.lineTo(sx + 10, sy);
      ctx.lineTo(sx, sy + 10);
      ctx.lineTo(sx - 10, sy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Central octagonal core
    ctx.fillStyle = primary;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (Math.PI / 4) * i + Math.PI / 8;
      const r = 28;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Inner prism crystal
    ctx.fillStyle = chargeGlow ? '#ffffff' : accent;
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy);
    ctx.lineTo(cx, cy - 16);
    ctx.lineTo(cx + 16, cy);
    ctx.lineTo(cx, cy + 16);
    ctx.closePath();
    ctx.fill();
  } else {
    // dreadnought: massive siege battleship
    const podOut = spread * 20;
    const flame = 20 + Math.sin(boss.age * 30) * 8;
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(dx + w - 6, cy - 22, flame, 10);
    ctx.fillRect(dx + w - 6, cy - 5, flame + 8, 10);
    ctx.fillRect(dx + w - 6, cy + 12, flame, 10);

    // Armored dorsal & ventral cannon pods
    ctx.fillStyle = secondary;
    ctx.fillRect(dx + 16, dy - podOut, w - 34, 24);
    ctx.fillRect(dx + 16, dy + h - 24 + podOut, w - 34, 24);

    // Heavy main hull
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(dx + 10, cy - 20);
    ctx.lineTo(dx + 32, dy + 4);
    ctx.lineTo(dx + w, dy + 10);
    ctx.lineTo(dx + w - 8, cy);
    ctx.lineTo(dx + w, dy + h - 10);
    ctx.lineTo(dx + 32, dy + h - 4);
    ctx.lineTo(dx + 10, cy + 20);
    ctx.lineTo(dx, cy);
    ctx.closePath();
    ctx.fill();

    // Triple cannon barrels
    ctx.fillStyle = chargeGlow ? '#fef08a' : accent;
    ctx.fillRect(dx + 4, dy - podOut + 8, 18, 8);
    ctx.fillRect(dx - 8, cy - 6, 22, 12);
    ctx.fillRect(dx + 4, dy + h - 16 + podOut, 18, 8);

    // Massive central reactor eye
    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath();
    ctx.arc(dx + w * 0.48, cy, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = boss.phase === 2 ? '#f43f5e' : accent;
    ctx.beginPath();
    ctx.arc(dx + w * 0.48, cy, 11 + (chargeGlow ? 4 : 0), 0, Math.PI * 2);
    ctx.fill();

    // Phase 2 crackling arcs
    if (boss.phase === 2 && !isFlashing) {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 3; i += 1) {
        const a = boss.age * 7 + i * 2.1;
        ctx.beginPath();
        ctx.moveTo(dx + w * 0.48, cy);
        ctx.lineTo(
          dx + w * 0.48 + Math.cos(a) * 32,
          cy + Math.sin(a) * 28
        );
        ctx.lineTo(
          dx + w * 0.48 + Math.cos(a + 0.35) * 48,
          cy + Math.sin(a + 0.35) * 40
        );
        ctx.stroke();
      }
    }
  }

  // Charge halo ring when telegraphing any attack
  if (chargeGlow) {
    const p = 1 - boss.chargeTimer / boss.chargeDuration;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.45 + p * 0.5;
    ctx.beginPath();
    ctx.arc(dx + 10, cy, 28 * (1 - p * 0.55), 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}
