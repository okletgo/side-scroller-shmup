import {
  initAudio,
  isMuted,
  playAlarm,
  playBomb,
  playBossBeam,
  playBossWarning,
  playEnemyHit,
  playExplosion,
  playGameOver,
  playGateRestore,
  playPlayerHurt,
  playPowerUp,
  playShoot,
  playStart,
  playVictory,
  playWarp,
  toggleMute,
} from './audio.js?v=10';
import {
  BOMB,
  CANVAS,
  COLORS,
  CUTSCENE,
  JUICE,
  LOOP,
  PLAYER,
  POWERUPS,
  STATES,
  WEAPONS,
} from './config.js?v=10';
import {
  clampPlayerToBounds,
  createBombWave,
  createBoss,
  createEnemy,
  createEnemyBullet,
  createExplosionParticles,
  createFloatingText,
  createPlayer,
  createPlayerWeaponBullets,
  createPowerUp,
  createStarfield,
  drawBombWaves,
  drawBoss,
  drawBullets,
  drawEnemies,
  drawFloatingTexts,
  drawParticles,
  drawPlayer,
  drawPowerUps,
  drawStarfield,
  updateBombWaves,
  updateBoss,
  updateBullets,
  updateEnemies,
  updateFloatingTexts,
  updateParticles,
  updatePlayer,
  updatePowerUps,
  updateStarfield,
} from './entities.js?v=10';
import { createWaveScheduler } from './levels.js?v=10';
import {
  drawBossHUD,
  drawBossWarning,
  drawGameOverScreen,
  drawHUD,
  drawIntroCutscene,
  drawOutroCutscene,
  drawPauseOverlay,
  drawTitleScreen,
  drawVictoryScreen,
  loadHighScore,
  saveHighScore,
} from './ui.js?v=10';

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
let bombWaves = [];
let boss = null;
let bossWarningTimer = 0;
let killsSinceDrop = 0;
let score = 0;
let highScore = loadHighScore();
let isNewHighScore = false;
let shakeTimer = 0;
let shakeDuration = JUICE.PLAYER_HIT_SHAKE_DURATION;
let shakeIntensity = JUICE.PLAYER_HIT_SHAKE_INTENSITY;
let elapsedTitleTime = 0;
let endScreenLockTimer = 0;
let cutsceneTimer = 0;
let cutsceneSkipLock = 0;
let introAlarmPlayed = false;
let introWarpPlayed = false;
let outroRestorePlayed = false;
let outroWarpPlayed = false;
let outroShipStart = { x: PLAYER.START_X, y: PLAYER.START_Y };
let activeTouchId = null;
let touchLastPos = null;
let mouseShooting = false;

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

function resetRunEntities() {
  player = createPlayer();
  bullets = [];
  enemies = [];
  particles = [];
  powerUps = [];
  floatingTexts = [];
  bombWaves = [];
  boss = null;
  bossWarningTimer = 0;
  killsSinceDrop = 0;
  score = 0;
  isNewHighScore = false;
  shakeTimer = 0;
  shakeDuration = JUICE.PLAYER_HIT_SHAKE_DURATION;
  shakeIntensity = JUICE.PLAYER_HIT_SHAKE_INTENSITY;
  endScreenLockTimer = 0;
  clearTouchControl();
  mouseShooting = false;
  scheduler.reset();
}

function startIntro() {
  resetRunEntities();
  cutsceneTimer = 0;
  cutsceneSkipLock = CUTSCENE.SKIP_LOCK;
  introAlarmPlayed = false;
  introWarpPlayed = false;
  gameState = STATES.INTRO;
  playStart();
}

function beginGameplayFromIntro() {
  player.x = PLAYER.START_X;
  player.y = PLAYER.START_Y;
  clearTouchControl();
  mouseShooting = false;
  gameState = STATES.PLAYING;
}

function startNewRun() {
  resetRunEntities();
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
  if (powerUp.type === 'bomb') {
    let labelText = '';
    if (player.bombs < player.maxBombs) {
      player.bombs += 1;
      labelText = 'BOMB +1';
    } else {
      addScore(BOMB.MAX_BONUS_SCORE);
      labelText = `BOMB MAX +${BOMB.MAX_BONUS_SCORE}`;
    }
    playPowerUp(3);
    particles.push(
      ...createExplosionParticles(
        powerUp.x + powerUp.width / 2,
        powerUp.y + powerUp.height / 2,
        BOMB.COLOR,
        12
      )
    );
    floatingTexts.push(
      createFloatingText(
        player.x + player.width / 2,
        player.y - 10,
        labelText,
        BOMB.COLOR
      )
    );
    return;
  }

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

function startOutro() {
  if (score > highScore) {
    highScore = score;
    isNewHighScore = true;
    saveHighScore(highScore);
  }
  bullets = [];
  enemies = [];
  powerUps = [];
  boss = null;
  bossWarningTimer = 0;
  clearTouchControl();
  mouseShooting = false;
  outroShipStart = { x: player.x, y: player.y };
  cutsceneTimer = 0;
  cutsceneSkipLock = CUTSCENE.SKIP_LOCK;
  outroRestorePlayed = false;
  outroWarpPlayed = false;
  gameState = STATES.OUTRO;
}

function finishOutroToVictory() {
  endScreenLockTimer = 0.6;
  gameState = STATES.VICTORY;
  playVictory();
}

function damageBoss(amount) {
  if (!boss || boss.state !== 'active') return;
  boss.hp -= amount;
  boss.hitFlashTimer = 0.08;

  if (boss.hp <= 0) {
    boss.hp = 0;
    boss.state = 'dying';
    boss.deathTimer = boss.deathDuration;
    boss.deathBurstTimer = 0;
    boss.beamActive = false;
    boss.beamTimer = 0;
    boss.chargeTimer = 0;
    shakeTimer = 0.5;
    shakeDuration = 0.5;
    shakeIntensity = 10;
    playBomb();

    // Clear enemy bullets and escort enemies so death animation is clean & fair
    for (let i = 0; i < bullets.length; i += 1) {
      if (!bullets[i].isPlayer) bullets[i].active = false;
    }
    for (let i = 0; i < enemies.length; i += 1) {
      const e = enemies[i];
      if (!e.active) continue;
      e.active = false;
      particles.push(
        ...createExplosionParticles(
          e.x + e.width / 2,
          e.y + e.height / 2,
          e.color,
          10
        )
      );
    }
  }
}

function triggerBomb() {
  if (
    gameState !== STATES.PLAYING ||
    player.bombs <= 0 ||
    player.bombAnimTimer > 0
  ) {
    return;
  }

  player.bombs -= 1;
  player.bombAnimTimer = BOMB.DURATION;
  player.invulnTimer = Math.max(player.invulnTimer, BOMB.INVULN_DURATION);
  shakeTimer = BOMB.SHAKE_DURATION;
  shakeDuration = BOMB.SHAKE_DURATION;
  shakeIntensity = BOMB.SHAKE_INTENSITY;

  const px = player.x + player.width / 2;
  const py = player.y + player.height / 2;

  bombWaves.push(createBombWave(px, py));
  particles.push(...createExplosionParticles(px, py, BOMB.COLOR, 26));
  floatingTexts.push(
    createFloatingText(px, player.y - 14, 'NOVA BOMB!', BOMB.COLOR)
  );
  playBomb();

  // Destroy all active enemies (allow at most 1 power-up drop from the blast)
  let droppedByBomb = false;
  for (let i = 0; i < enemies.length; i += 1) {
    const e = enemies[i];
    if (!e.active) continue;
    e.active = false;
    addScore(e.score);
    particles.push(
      ...createExplosionParticles(
        e.x + e.width / 2,
        e.y + e.height / 2,
        e.color,
        JUICE.ENEMY_EXPLOSION_PARTICLES
      )
    );
    if (!droppedByBomb) {
      const beforeLen = powerUps.length;
      maybeSpawnPowerUp(e);
      if (powerUps.length > beforeLen) {
        droppedByBomb = true;
      }
    }
  }

  // Vaporize all active enemy bullets
  for (let i = 0; i < bullets.length; i += 1) {
    const b = bullets[i];
    if (!b.active || b.isPlayer) continue;
    b.active = false;
    particles.push(
      ...createExplosionParticles(
        b.x + b.width / 2,
        b.y + b.height / 2,
        BOMB.ACCENT,
        4
      )
    );
  }

  // Heavy bomb damage to active Boss
  if (boss && boss.state === 'active') {
    floatingTexts.push(
      createFloatingText(
        boss.x + boss.width / 2,
        boss.y - 14,
        `-${BOMB.BOSS_DAMAGE}`,
        BOMB.COLOR
      )
    );
    damageBoss(BOMB.BOSS_DAMAGE);
  }
}

function damagePlayer() {
  if (player.invulnTimer > 0 || gameState !== STATES.PLAYING) return;

  player.hp -= 1;
  player.invulnTimer = PLAYER.INVULN_DURATION;
  shakeTimer = JUICE.PLAYER_HIT_SHAKE_DURATION;
  shakeDuration = JUICE.PLAYER_HIT_SHAKE_DURATION;
  shakeIntensity = JUICE.PLAYER_HIT_SHAKE_INTENSITY;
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
    mouseShooting = false;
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
        clearTouchControl();
        mouseShooting = false;
        gameState = STATES.PAUSED;
      } else if (gameState === STATES.PAUSED) {
        gameState = STATES.PLAYING;
      }
      return;
    }

    if (
      e.code === 'KeyX' ||
      e.code === 'KeyB' ||
      e.code === 'ShiftLeft' ||
      e.code === 'ShiftRight'
    ) {
      if (gameState === STATES.PLAYING) {
        triggerBomb();
      }
      return;
    }

    if (gameState === STATES.INTRO) {
      if (
        (isStartKey(e) || e.code === 'Escape') &&
        cutsceneSkipLock <= 0
      ) {
        beginGameplayFromIntro();
      }
      return;
    }

    if (gameState === STATES.OUTRO) {
      if (
        (isStartKey(e) || e.code === 'Escape') &&
        cutsceneSkipLock <= 0
      ) {
        finishOutroToVictory();
      }
      return;
    }

    if (isStartKey(e) && gameState === STATES.TITLE) {
      startIntro();
      return;
    }

    if (
      isStartKey(e) &&
      (gameState === STATES.GAME_OVER || gameState === STATES.VICTORY) &&
      endScreenLockTimer <= 0
    ) {
      startNewRun();
      return;
    }
  }

  setMovementKey(e.code, true);
});

canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
});

canvas.addEventListener('pointerdown', (e) => {
  initAudio();
  window.focus();

  if (e.pointerType === 'mouse' && e.button === 2) {
    e.preventDefault();
    if (gameState === STATES.PLAYING) {
      triggerBomb();
    }
    return;
  }
  if (e.pointerType === 'mouse' && e.button !== 0) {
    return;
  }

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
        mouseShooting = false;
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

  // Tappable Bomb button (bottom-right) during active play — works with multi-touch
  if (
    gameState === STATES.PLAYING &&
    pt.x >= CANVAS.WIDTH - 172 &&
    pt.y >= CANVAS.HEIGHT - 60
  ) {
    triggerBomb();
    return;
  }

  if (gameState === STATES.INTRO) {
    if (cutsceneSkipLock <= 0) {
      beginGameplayFromIntro();
    }
    return;
  }

  if (gameState === STATES.OUTRO) {
    if (cutsceneSkipLock <= 0) {
      finishOutroToVictory();
    }
    return;
  }

  if (gameState === STATES.TITLE) {
    startIntro();
    return;
  }

  if (
    (gameState === STATES.GAME_OVER || gameState === STATES.VICTORY) &&
    endScreenLockTimer <= 0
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
    return;
  }

  if (
    gameState === STATES.PLAYING &&
    e.pointerType === 'mouse' &&
    e.button === 0
  ) {
    mouseShooting = true;
    player.x = pt.x - player.width / 2;
    player.y = pt.y - player.height / 2;
    clampPlayerToBounds(player);
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (gameState !== STATES.PLAYING) {
    return;
  }

  if (e.pointerType === 'mouse') {
    const pt = getCanvasPoint(e);
    player.x = pt.x - player.width / 2;
    player.y = pt.y - player.height / 2;
    clampPlayerToBounds(player);
    mouseShooting = (e.buttons & 1) !== 0;
    return;
  }

  if (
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
  if (e.pointerType === 'mouse' && (e.button === 0 || (e.buttons & 1) === 0)) {
    mouseShooting = false;
  }
  if (activeTouchId !== null && e.pointerId === activeTouchId) {
    clearTouchControl();
  }
}

window.addEventListener('pointerup', handlePointerEnd);
window.addEventListener('pointercancel', handlePointerEnd);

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
  mouseShooting = false;
});

function update(dt) {
  elapsedTitleTime += dt;

  if (gameState === STATES.TITLE) {
    updateStarfield(stars, dt);
    return;
  }

  if (gameState === STATES.INTRO) {
    cutsceneTimer += dt;
    if (cutsceneSkipLock > 0) {
      cutsceneSkipLock = Math.max(0, cutsceneSkipLock - dt);
    }
    const starSpeedFactor = cutsceneTimer >= 6.8 ? 4.2 : 1.0;
    updateStarfield(stars, dt * starSpeedFactor);

    if (!introAlarmPlayed && cutsceneTimer >= 1.1) {
      introAlarmPlayed = true;
      playAlarm();
    }
    if (!introWarpPlayed && cutsceneTimer >= 6.8) {
      introWarpPlayed = true;
      playWarp();
    }
    if (cutsceneTimer >= CUTSCENE.INTRO_DURATION) {
      beginGameplayFromIntro();
    }
    return;
  }

  if (gameState === STATES.OUTRO) {
    cutsceneTimer += dt;
    if (cutsceneSkipLock > 0) {
      cutsceneSkipLock = Math.max(0, cutsceneSkipLock - dt);
    }
    updateStarfield(stars, dt * 0.65);
    updateParticles(particles, dt);
    updateBombWaves(bombWaves, dt);
    if (shakeTimer > 0) {
      shakeTimer = Math.max(0, shakeTimer - dt);
    }

    if (!outroRestorePlayed && cutsceneTimer >= 1.0) {
      outroRestorePlayed = true;
      playGateRestore();
    }
    if (!outroWarpPlayed && cutsceneTimer >= 5.6) {
      outroWarpPlayed = true;
      playWarp();
    }
    if (cutsceneTimer >= CUTSCENE.OUTRO_DURATION) {
      finishOutroToVictory();
    }
    return;
  }

  if (gameState === STATES.PAUSED) {
    return;
  }

  if (gameState === STATES.GAME_OVER || gameState === STATES.VICTORY) {
    updateStarfield(stars, dt * 0.45);
    updateParticles(particles, dt);
    updateBombWaves(bombWaves, dt);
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

  if (
    (input.shoot || activeTouchId !== null || mouseShooting) &&
    player.fireTimer <= 0
  ) {
    const weaponCfg = WEAPONS[player.weaponType] || WEAPONS.pulse;
    player.fireTimer = weaponCfg.cooldown ?? PLAYER.FIRE_COOLDOWN;
    bullets.push(...createPlayerWeaponBullets(player));
    playShoot();
  }

  if (bossWarningTimer > 0) {
    bossWarningTimer = Math.max(0, bossWarningTimer - dt);
  }

  const activeEnemiesBeforeSpawn = enemies.reduce(
    (count, e) => count + (e.active ? 1 : 0),
    0
  );
  const spawns = scheduler.update(dt, activeEnemiesBeforeSpawn, boss !== null);
  if (scheduler.isCompleted) {
    startOutro();
    return;
  }
  for (let i = 0; i < spawns.length; i += 1) {
    const s = spawns[i];
    if (s.isBoss) {
      boss = createBoss(s.type, s.waveNumber, s.loopCount);
      bossWarningTimer = 1.9;
      playBossWarning();
    } else {
      enemies.push(createEnemy(s.type, s.x, s.y, s.options));
    }
  }

  updateEnemies(enemies, player, dt, (ox, oy, vx, vy) => {
    bullets.push(createEnemyBullet(ox, oy, vx, vy));
  });

  if (boss) {
    updateBoss(boss, player, dt, {
      onShoot: (ox, oy, vx, vy) => {
        bullets.push(createEnemyBullet(ox, oy, vx, vy));
      },
      onBeamFire: () => {
        playBossBeam();
        shakeTimer = 0.22;
        shakeDuration = 0.22;
        shakeIntensity = 5;
      },
      onSpawnEscort: (ex, ey) => {
        enemies.push(createEnemy('scout', ex, ey));
      },
      onPhaseTwo: () => {
        if (boss) {
          floatingTexts.push(
            createFloatingText(
              boss.x + boss.width / 2,
              boss.y - 14,
              'PHASE 2!',
              '#facc15'
            )
          );
        }
        playAlarm();
      },
      onDeathExplosion: (ex, ey, color, isFinal) => {
        playExplosion();
        if (isFinal && boss) {
          const bossScore = boss.score;
          addScore(bossScore);
          particles.push(...createExplosionParticles(ex, ey, color, 42));
          particles.push(...createExplosionParticles(ex, ey, '#ffffff', 18));
          bombWaves.push(createBombWave(ex, ey));
          floatingTexts.push(
            createFloatingText(ex, ey - 20, `BOSS +${bossScore}`, BOMB.COLOR)
          );
          if (scheduler.waveNumber < scheduler.maxWaves) {
            const pType =
              POWERUPS.TYPES[Math.floor(Math.random() * POWERUPS.TYPES.length)];
            powerUps.push(createPowerUp(pType, ex, ey));
          }
          boss = null;
        } else {
          particles.push(...createExplosionParticles(ex, ey, color, 16));
        }
      },
      getEscortCount: () =>
        enemies.reduce((count, e) => count + (e.active ? 1 : 0), 0),
    });
    if (boss && boss.finished) {
      boss = null;
    }
  }

  updateBullets(bullets, dt);
  updatePowerUps(powerUps, dt);
  updateParticles(particles, dt);
  updateBombWaves(bombWaves, dt);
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

    if (b.active && boss && boss.state === 'active') {
      if (aabbOverlap(b, boss)) {
        if (b.piercing) {
          if (!b.hitEnemies.has(boss)) {
            b.hitEnemies.add(boss);
            particles.push(
              ...createExplosionParticles(
                b.x + b.width,
                b.y + b.height / 2,
                COLORS.HIT_FLASH,
                JUICE.HIT_SPARK_PARTICLES
              )
            );
            playEnemyHit();
            damageBoss(b.damage);
          }
        } else if (b.active) {
          b.active = false;
          particles.push(
            ...createExplosionParticles(
              b.x + b.width,
              b.y + b.height / 2,
              COLORS.HIT_FLASH,
              JUICE.HIT_SPARK_PARTICLES
            )
          );
          playEnemyHit();
          damageBoss(b.damage);
        }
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

  // Collisions: Boss active beam & hull vs Player
  if (
    player.invulnTimer <= 0 &&
    gameState === STATES.PLAYING &&
    boss &&
    boss.state === 'active'
  ) {
    if (boss.beamActive && boss.beamTimer > 0) {
      const beamRect = {
        x: 0,
        y: boss.beamY - boss.beamHeight / 2,
        width: boss.x + 12,
        height: boss.beamHeight,
      };
      if (aabbOverlap(beamRect, player)) {
        damagePlayer();
      }
    }
    if (
      player.invulnTimer <= 0 &&
      gameState === STATES.PLAYING &&
      aabbOverlap(boss, player)
    ) {
      damagePlayer();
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
    const mag = shakeIntensity * (shakeTimer / shakeDuration);
    const sx = (Math.random() * 2 - 1) * mag;
    const sy = (Math.random() * 2 - 1) * mag;
    ctx.translate(sx, sy);
  }

  drawBackgroundGrid(ctx);
  drawStarfield(ctx, stars);

  if (gameState === STATES.INTRO) {
    drawIntroCutscene(ctx, {
      time: cutsceneTimer,
      duration: CUTSCENE.INTRO_DURATION,
    });
  } else if (gameState === STATES.OUTRO) {
    drawParticles(ctx, particles);
    drawBombWaves(ctx, bombWaves);
    drawOutroCutscene(ctx, {
      time: cutsceneTimer,
      duration: CUTSCENE.OUTRO_DURATION,
      startX: outroShipStart.x,
      startY: outroShipStart.y,
    });
  } else if (gameState === STATES.VICTORY) {
    drawVictoryScreen(ctx, {
      score,
      highScore,
      isNewHighScore,
      maxWaves: scheduler.maxWaves,
      time: elapsedTitleTime,
    });
  } else if (gameState !== STATES.TITLE) {
    drawParticles(ctx, particles);
    drawPowerUps(ctx, powerUps);
    drawBullets(ctx, bullets);
    drawEnemies(ctx, enemies);
    drawBoss(ctx, boss);
    drawBombWaves(ctx, bombWaves);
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
      bombs: player.bombs,
      maxBombs: player.maxBombs,
    });
    drawBossHUD(ctx, boss);
    drawBossWarning(ctx, { timer: bossWarningTimer, boss });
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
