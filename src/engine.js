import {
  initAudio,
  isMuted,
  playEnemyHit,
  playExplosion,
  playGameOver,
  playPlayerHurt,
  playPowerUp,
  playShoot,
  playStart,
  playVictory,
  toggleMute,
} from './audio.js?v=6';
import {
  CANVAS,
  COLORS,
  JUICE,
  LOOP,
  PLAYER,
  POWERUPS,
  STATES,
  WEAPONS,
} from './config.js?v=6';
import {
  clampPlayerToBounds,
  createEnemy,
  createEnemyBullet,
  createExplosionParticles,
  createFloatingText,
  createPlayer,
  createPlayerWeaponBullets,
  createPowerUp,
  createStarfield,
  drawBullets,
  drawEnemies,
  drawFloatingTexts,
  drawParticles,
  drawPlayer,
  drawPowerUps,
  drawStarfield,
  updateBullets,
  updateEnemies,
  updateFloatingTexts,
  updateParticles,
  updatePlayer,
  updatePowerUps,
  updateStarfield,
} from './entities.js?v=6';
import { createWaveScheduler } from './levels.js?v=6';
import {
  drawGameOverScreen,
  drawHUD,
  drawPauseOverlay,
  drawTitleScreen,
  drawVictoryScreen,
  loadHighScore,
  saveHighScore,
} from './ui.js?v=6';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const stars = createStarfield();
const scheduler = createWaveScheduler();

const input = {
  up: false,
  down: false,
  left: false,
  right: false,
  shoot: false,
};

let gameState = STATES.TITLE;
let player = createPlayer();
let bullets = [];
let enemies = [];
let particles = [];
let powerUps = [];
let floatingTexts = [];
let killsSinceDrop = 0;
let score = 0;
let highScore = loadHighScore();
let isNewHighScore = false;
let shakeTimer = 0;
let elapsedTitleTime = 0;
let endScreenLockTimer = 0;
let activeTouchId = null;
let touchLastPos = null;

function clearTouchControl() {
  activeTouchId = null;
  touchLastPos = null;
}

function getCanvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * CANVAS.WIDTH,
    y: ((e.clientY - rect.top) / rect.height) * CANVAS.HEIGHT,
  };
}

function aabbOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function startNewRun() {
  player = createPlayer();
  bullets = [];
  enemies = [];
  particles = [];
  powerUps = [];
  floatingTexts = [];
  killsSinceDrop = 0;
  score = 0;
  isNewHighScore = false;
  shakeTimer = 0;
  endScreenLockTimer = 0;
  clearTouchControl();
  scheduler.reset();
  gameState = STATES.PLAYING;
  playStart();
}

function maybeSpawnPowerUp(enemy) {
  killsSinceDrop += 1;
  const chance = POWERUPS.DROP_CHANCE[enemy.type] ?? 0.25;
  if (killsSinceDrop >= POWERUPS.PITY_KILLS || Math.random() < chance) {
    killsSinceDrop = 0;
    const type =
      POWERUPS.TYPES[Math.floor(Math.random() * POWERUPS.TYPES.length)];
    powerUps.push(
      createPowerUp(
        type,
        enemy.x + enemy.width / 2,
        enemy.y + enemy.height / 2
      )
    );
  }
}

function collectPowerUp(powerUp) {
  const cfg = WEAPONS[powerUp.type];
  let labelText = '';

  if (player.weaponType === powerUp.type) {
    if (player.weaponLevel < WEAPONS.MAX_LEVEL) {
      player.weaponLevel += 1;
      labelText = `${cfg.label} LV.${player.weaponLevel}`;
    } else {
      addScore(POWERUPS.MAX_LEVEL_BONUS_SCORE);
      labelText = `${cfg.label} MAX +${POWERUPS.MAX_LEVEL_BONUS_SCORE}`;
    }
  } else {
    player.weaponType = powerUp.type;
    player.weaponLevel = 1;
    labelText = `${cfg.label} LV.1`;
  }

  playPowerUp(player.weaponLevel);
  particles.push(
    ...createExplosionParticles(
      powerUp.x + powerUp.width / 2,
      powerUp.y + powerUp.height / 2,
      cfg.color,
      12
    )
  );
  floatingTexts.push(
    createFloatingText(
      player.x + player.width / 2,
      player.y - 10,
      labelText,
      cfg.color
    )
  );
}

function triggerVictory() {
  if (score > highScore) {
    highScore = score;
    isNewHighScore = true;
    saveHighScore(highScore);
  }
  bullets = [];
  clearTouchControl();
  endScreenLockTimer = 0.6;
  gameState = STATES.VICTORY;
  playVictory();
}

function damagePlayer() {
  if (player.invulnTimer > 0 || gameState !== STATES.PLAYING) return;

  player.hp -= 1;
  player.invulnTimer = PLAYER.INVULN_DURATION;
  shakeTimer = JUICE.PLAYER_HIT_SHAKE_DURATION;
  particles.push(
    ...createExplosionParticles(
      player.x + player.width / 2,
      player.y + player.height / 2,
      COLORS.PLAYER_PRIMARY,
      JUICE.PLAYER_HIT_PARTICLES
    )
  );

  if (player.hp <= 0) {
    player.hp = 0;
    if (score > highScore) {
      highScore = score;
      isNewHighScore = true;
      saveHighScore(highScore);
    }
    clearTouchControl();
    gameState = STATES.GAME_OVER;
    endScreenLockTimer = 0.6;
    playGameOver();
  } else {
    playPlayerHurt();
  }
}

function addScore(points) {
  score += points;
  if (score > highScore) {
    highScore = score;
    isNewHighScore = true;
    saveHighScore(highScore);
  }
}

function setMovementKey(code, pressed) {
  switch (code) {
    case 'KeyW':
    case 'ArrowUp':
      input.up = pressed;
      return true;
    case 'KeyS':
    case 'ArrowDown':
      input.down = pressed;
      return true;
    case 'KeyA':
    case 'ArrowLeft':
      input.left = pressed;
      return true;
    case 'KeyD':
    case 'ArrowRight':
      input.right = pressed;
      return true;
    case 'Space':
    case 'KeyZ':
      input.shoot = pressed;
      return true;
    default:
      return false;
  }
}

function isStartKey(e) {
  return (
    e.code === 'Enter' ||
    e.code === 'NumpadEnter' ||
    e.code === 'Space' ||
    e.key === 'Enter' ||
    e.key === ' '
  );
}

window.addEventListener('keydown', (e) => {
  initAudio();

  if (
    e.code === 'Space' ||
    e.code === 'Enter' ||
    e.code === 'NumpadEnter' ||
    e.code === 'ArrowUp' ||
    e.code === 'ArrowDown' ||
    e.code === 'ArrowLeft' ||
    e.code === 'ArrowRight' ||
    e.key === ' ' ||
    e.key === 'Enter'
  ) {
    e.preventDefault();
  }

  if (!e.repeat) {
    if (e.code === 'KeyM') {
      toggleMute();
      return;
    }

    if (e.code === 'KeyP') {
      if (gameState === STATES.PLAYING) {
        gameState = STATES.PAUSED;
      } else if (gameState === STATES.PAUSED) {
        gameState = STATES.PLAYING;
      }
      return;
    }

    if (
      isStartKey(e) &&
      (gameState === STATES.TITLE ||
        ((gameState === STATES.GAME_OVER || gameState === STATES.VICTORY) &&
          endScreenLockTimer <= 0))
    ) {
      startNewRun();
      return;
    }
  }

  setMovementKey(e.code, true);
});

canvas.addEventListener('pointerdown', (e) => {
  initAudio();
  window.focus();

  const pt = getCanvasPoint(e);

  // Tappable HUD buttons (Mute & Pause) during active play or pause
  if (
    (gameState === STATES.PLAYING || gameState === STATES.PAUSED) &&
    pt.y <= 40
  ) {
    if (pt.x >= 816 && pt.x < 904) {
      toggleMute();
      return;
    }
    if (pt.x >= 904 && pt.x <= CANVAS.WIDTH) {
      if (gameState === STATES.PLAYING) {
        clearTouchControl();
        gameState = STATES.PAUSED;
      } else {
        gameState = STATES.PLAYING;
      }
      return;
    }
  }

  if (gameState === STATES.PAUSED) {
    gameState = STATES.PLAYING;
    return;
  }

  if (
    gameState === STATES.TITLE ||
    ((gameState === STATES.GAME_OVER || gameState === STATES.VICTORY) &&
      endScreenLockTimer <= 0)
  ) {
    startNewRun();
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      activeTouchId = e.pointerId;
      touchLastPos = pt;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if capture is unsupported
      }
    }
    return;
  }

  if (
    gameState === STATES.PLAYING &&
    (e.pointerType === 'touch' || e.pointerType === 'pen') &&
    activeTouchId === null
  ) {
    activeTouchId = e.pointerId;
    touchLastPos = pt;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if capture is unsupported
    }
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (
    gameState !== STATES.PLAYING ||
    activeTouchId === null ||
    e.pointerId !== activeTouchId ||
    !touchLastPos
  ) {
    return;
  }

  const pt = getCanvasPoint(e);
  player.x += pt.x - touchLastPos.x;
  player.y += pt.y - touchLastPos.y;
  clampPlayerToBounds(player);
  touchLastPos = pt;
});

function handlePointerEnd(e) {
  if (activeTouchId !== null && e.pointerId === activeTouchId) {
    clearTouchControl();
  }
}

canvas.addEventListener('pointerup', handlePointerEnd);
canvas.addEventListener('pointercancel', handlePointerEnd);

window.addEventListener('keyup', (e) => {
  setMovementKey(e.code, false);
});

window.addEventListener('blur', () => {
  input.up = false;
  input.down = false;
  input.left = false;
  input.right = false;
  input.shoot = false;
  clearTouchControl();
});

function update(dt) {
  elapsedTitleTime += dt;

  if (gameState === STATES.TITLE) {
    updateStarfield(stars, dt);
    return;
  }

  if (gameState === STATES.PAUSED) {
    return;
  }

  if (gameState === STATES.GAME_OVER || gameState === STATES.VICTORY) {
    updateStarfield(stars, dt * 0.45);
    updateParticles(particles, dt);
    if (shakeTimer > 0) {
      shakeTimer = Math.max(0, shakeTimer - dt);
    }
    if (endScreenLockTimer > 0) {
      endScreenLockTimer = Math.max(0, endScreenLockTimer - dt);
    }
    return;
  }

  // STATES.PLAYING
  updateStarfield(stars, dt);
  updatePlayer(player, input, dt);

  if ((input.shoot || activeTouchId !== null) && player.fireTimer <= 0) {
    const weaponCfg = WEAPONS[player.weaponType] || WEAPONS.pulse;
    player.fireTimer = weaponCfg.cooldown ?? PLAYER.FIRE_COOLDOWN;
    bullets.push(...createPlayerWeaponBullets(player));
    playShoot();
  }

  const activeEnemiesBeforeSpawn = enemies.reduce(
    (count, e) => count + (e.active ? 1 : 0),
    0
  );
  const spawns = scheduler.update(dt, activeEnemiesBeforeSpawn);
  if (scheduler.isCompleted) {
    triggerVictory();
    return;
  }
  for (let i = 0; i < spawns.length; i += 1) {
    const s = spawns[i];
    enemies.push(createEnemy(s.type, s.x, s.y, s.options));
  }

  updateEnemies(enemies, player, dt, (ox, oy, vx, vy) => {
    bullets.push(createEnemyBullet(ox, oy, vx, vy));
  });

  updateBullets(bullets, dt);
  updatePowerUps(powerUps, dt);
  updateParticles(particles, dt);
  updateFloatingTexts(floatingTexts, dt);

  if (shakeTimer > 0) {
    shakeTimer = Math.max(0, shakeTimer - dt);
  }

  // Collisions: Player bullets vs Enemies
  for (let i = 0; i < bullets.length; i += 1) {
    const b = bullets[i];
    if (!b.active || !b.isPlayer) continue;

    for (let j = 0; j < enemies.length; j += 1) {
      const e = enemies[j];
      if (!e.active) continue;

      if (aabbOverlap(b, e)) {
        if (b.piercing) {
          if (b.hitEnemies.has(e)) continue;
          b.hitEnemies.add(e);
        } else {
          b.active = false;
        }
        e.hp -= b.damage;
        e.hitFlashTimer = e.hitFlashDuration;

        if (e.hp <= 0) {
          e.active = false;
          addScore(e.score);
          maybeSpawnPowerUp(e);
          particles.push(
            ...createExplosionParticles(
              e.x + e.width / 2,
              e.y + e.height / 2,
              e.color,
              JUICE.ENEMY_EXPLOSION_PARTICLES
            )
          );
          playExplosion();
        } else {
          particles.push(
            ...createExplosionParticles(
              b.x + b.width,
              b.y + b.height / 2,
              COLORS.HIT_FLASH,
              JUICE.HIT_SPARK_PARTICLES
            )
          );
          playEnemyHit();
        }
        if (!b.piercing) break;
      }
    }
  }

  // Collisions: Power-ups vs Player
  for (let i = 0; i < powerUps.length; i += 1) {
    const p = powerUps[i];
    if (!p.active) continue;
    if (aabbOverlap(p, player)) {
      p.active = false;
      collectPowerUp(p);
    }
  }

  // Collisions: Enemy bullets & Enemy hulls vs Player
  if (player.invulnTimer <= 0 && gameState === STATES.PLAYING) {
    for (let i = 0; i < bullets.length; i += 1) {
      const b = bullets[i];
      if (!b.active || b.isPlayer) continue;
      if (aabbOverlap(b, player)) {
        b.active = false;
        damagePlayer();
        break;
      }
    }
  }

  if (player.invulnTimer <= 0 && gameState === STATES.PLAYING) {
    for (let i = 0; i < enemies.length; i += 1) {
      const e = enemies[i];
      if (!e.active) continue;
      if (aabbOverlap(e, player)) {
        e.active = false;
        particles.push(
          ...createExplosionParticles(
            e.x + e.width / 2,
            e.y + e.height / 2,
            e.color,
            JUICE.ENEMY_EXPLOSION_PARTICLES
          )
        );
        damagePlayer();
        break;
      }
    }
  }
}

function drawBackgroundGrid(ctxRef) {
  ctxRef.strokeStyle = COLORS.BG_GRID;
  ctxRef.lineWidth = 1;
  ctxRef.beginPath();
  for (let x = 0; x <= CANVAS.WIDTH; x += 48) {
    ctxRef.moveTo(x, 0);
    ctxRef.lineTo(x, CANVAS.HEIGHT);
  }
  for (let y = 0; y <= CANVAS.HEIGHT; y += 48) {
    ctxRef.moveTo(0, y);
    ctxRef.lineTo(CANVAS.WIDTH, y);
  }
  ctxRef.stroke();
}

function render() {
  ctx.save();

  ctx.fillStyle = COLORS.BACKGROUND;
  ctx.fillRect(0, 0, CANVAS.WIDTH, CANVAS.HEIGHT);

  if (shakeTimer > 0) {
    const mag =
      JUICE.PLAYER_HIT_SHAKE_INTENSITY *
      (shakeTimer / JUICE.PLAYER_HIT_SHAKE_DURATION);
    const sx = (Math.random() * 2 - 1) * mag;
    const sy = (Math.random() * 2 - 1) * mag;
    ctx.translate(sx, sy);
  }

  drawBackgroundGrid(ctx);
  drawStarfield(ctx, stars);

  if (gameState !== STATES.TITLE) {
    drawParticles(ctx, particles);
    drawPowerUps(ctx, powerUps);
    drawBullets(ctx, bullets);
    drawEnemies(ctx, enemies);
    if (gameState !== STATES.GAME_OVER) {
      drawPlayer(ctx, player);
    }
    drawFloatingTexts(ctx, floatingTexts);
    drawHUD(ctx, {
      score,
      highScore,
      hp: player.hp,
      maxHp: player.maxHp,
      wave: scheduler.waveNumber,
      maxWaves: scheduler.maxWaves,
      muted: isMuted(),
      waveBannerTimer: scheduler.bannerTimer,
      weaponType: player.weaponType,
      weaponLevel: player.weaponLevel,
    });
  }

  if (gameState === STATES.TITLE) {
    drawTitleScreen(ctx, { highScore, time: elapsedTitleTime });
  } else if (gameState === STATES.PAUSED) {
    drawPauseOverlay(ctx);
  } else if (gameState === STATES.GAME_OVER) {
    drawGameOverScreen(ctx, {
      score,
      highScore,
      isNewHighScore,
      wave: scheduler.waveNumber,
    });
  } else if (gameState === STATES.VICTORY) {
    drawVictoryScreen(ctx, {
      score,
      highScore,
      isNewHighScore,
      maxWaves: scheduler.maxWaves,
      time: elapsedTitleTime,
    });
  }

  ctx.restore();
}

let lastTime = performance.now();
let lastError = null;

function frame(now) {
  window.requestAnimationFrame(frame);

  const rawDt = (now - lastTime) / 1000;
  lastTime = now;
  const dt = Math.min(Math.max(rawDt, 0), LOOP.MAX_DT);

  try {
    update(dt);
    render();
    lastError = null;
  } catch (err) {
    if (lastError !== err?.message) {
      lastError = err?.message || String(err);
      console.error('Game loop error:', err);
    }
    ctx.save();
    ctx.fillStyle = 'rgba(127, 29, 29, 0.9)';
    ctx.fillRect(16, 48, CANVAS.WIDTH - 32, 44);
    ctx.fillStyle = '#fecaca';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`ERROR: ${lastError}`, 28, 74);
    ctx.restore();
  }
}

window.requestAnimationFrame(frame);
