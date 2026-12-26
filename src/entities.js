import {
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
} from './config.js?v=6';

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
  player.thrusterPhase += dt * 24;
}

export function drawPlayer(ctx, player) {
  if (player.invulnTimer > 0) {
    const blinkOn =
      Math.floor(player.invulnTimer / PLAYER.BLINK_INTERVAL) % 2 === 0;
    if (!blinkOn) return;
  }

  const { x, y, width, height } = player;
  const cy = y + height / 2;

  ctx.save();

  // Thruster flame
  const flameLen = 10 + Math.sin(player.thrusterPhase) * 4;
  ctx.fillStyle = COLORS.PLAYER_THRUSTER;
  ctx.beginPath();
  ctx.moveTo(x + 2, cy - 5);
  ctx.lineTo(x - flameLen, cy);
  ctx.lineTo(x + 2, cy + 5);
  ctx.closePath();
  ctx.fill();

  // Main hull (sleek delta starfighter)
  ctx.fillStyle = COLORS.PLAYER_PRIMARY;
  ctx.beginPath();
  ctx.moveTo(x + width, cy);
  ctx.lineTo(x + 8, y);
  ctx.lineTo(x, y + 4);
  ctx.lineTo(x + 6, cy);
  ctx.lineTo(x, y + height - 4);
  ctx.lineTo(x + 8, y + height);
  ctx.closePath();
  ctx.fill();

  // Cockpit canopy
  ctx.fillStyle = COLORS.PLAYER_SECONDARY;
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
  }
  ctx.restore();
}

export function drawPowerUps(ctx, powerUps) {
  for (let i = 0; i < powerUps.length; i += 1) {
    const p = powerUps[i];
    const cx = p.x + p.width / 2;
    const cy = p.y + p.height / 2;
    const pulse = 1 + Math.sin(p.age * 7) * 0.08;
    const color = WEAPONS[p.type]?.color || COLORS.HUD_ACCENT;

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
