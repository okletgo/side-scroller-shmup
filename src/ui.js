import {
  BOMB,
  CANVAS,
  COLORS,
  CUTSCENE,
  ENEMIES,
  PLAYER,
  STORAGE_KEYS,
  WEAPONS,
} from './config.js?v=10';
import { drawPowerUpIcon } from './entities.js?v=10';

const FONT_FAMILY =
  'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
const FONT_ZH = '"Noto Sans TC", "Microsoft JhengHei", "PingFang TC", sans-serif';

export function loadHighScore() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.HIGH_SCORE);
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function saveHighScore(score) {
  try {
    window.localStorage.setItem(STORAGE_KEYS.HIGH_SCORE, String(score));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function drawHUD(
  ctx,
  {
    score,
    highScore,
    hp,
    maxHp,
    wave,
    maxWaves,
    muted,
    waveBannerTimer,
    weaponType = 'pulse',
    weaponLevel = 0,
    bombs = 0,
    maxBombs = BOMB.MAX_COUNT,
  }
) {
  ctx.save();

  // Top HUD bar backdrop
  ctx.fillStyle = 'rgba(6, 9, 19, 0.72)';
  ctx.fillRect(0, 0, CANVAS.WIDTH, 38);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 38.5);
  ctx.lineTo(CANVAS.WIDTH, 38.5);
  ctx.stroke();

  ctx.font = `bold 15px ${FONT_FAMILY}`;
  ctx.textBaseline = 'middle';

  // Score (left)
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.HUD_MUTED;
  ctx.fillText('SCORE', 16, 19);
  ctx.fillStyle = COLORS.HUD_TEXT;
  ctx.fillText(String(score).padStart(6, '0'), 72, 19);

  // High Score
  ctx.fillStyle = COLORS.HUD_MUTED;
  ctx.fillText('HI', 162, 19);
  ctx.fillStyle = COLORS.HUD_ACCENT;
  ctx.fillText(String(highScore).padStart(6, '0'), 188, 19);

  // Wave (center)
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.HUD_TEXT;
  ctx.fillText(`WAVE ${wave} / ${maxWaves}`, CANVAS.WIDTH / 2, 19);

  // HP pips (right-center)
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.HUD_MUTED;
  ctx.fillText('HP', CANVAS.WIDTH - 216, 19);

  for (let i = 0; i < maxHp; i += 1) {
    const pipX = CANVAS.WIDTH - 204 + i * 24;
    const pipY = 12;
    ctx.fillStyle = i < hp ? COLORS.HP_FULL : COLORS.HP_EMPTY;
    ctx.fillRect(pipX, pipY, 18, 14);
    if (i < hp) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fillRect(pipX + 2, pipY + 2, 14, 3);
    }
  }

  // Mute / Pause tappable buttons (far right)
  ctx.font = `bold 12px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';

  // Mute button (x: 822..900, y: 6..32)
  ctx.fillStyle = muted
    ? 'rgba(244, 63, 94, 0.18)'
    : 'rgba(148, 163, 184, 0.14)';
  ctx.strokeStyle = muted
    ? 'rgba(244, 63, 94, 0.55)'
    : 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 1;
  ctx.fillRect(822, 6, 78, 26);
  ctx.strokeRect(822, 6, 78, 26);
  ctx.fillStyle = muted ? COLORS.HUD_WARN : COLORS.HUD_TEXT;
  ctx.fillText(muted ? '[M] MUTE' : '[M] SFX', 861, 19);

  // Pause button (x: 908..950, y: 6..32)
  ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.fillRect(908, 6, 42, 26);
  ctx.strokeRect(908, 6, 42, 26);
  ctx.fillStyle = COLORS.HUD_TEXT;
  ctx.fillText('[P]', 929, 19);

  // Weapon & Power-up level panel (bottom-left)
  const panelX = 14;
  const panelY = CANVAS.HEIGHT - 48;
  const panelW = 216;
  const panelH = 34;
  const weaponCfg = WEAPONS[weaponType] || WEAPONS.pulse;

  ctx.fillStyle = 'rgba(6, 9, 19, 0.76)';
  ctx.strokeStyle =
    weaponLevel > 0 ? weaponCfg.color : 'rgba(148, 163, 184, 0.3)';
  ctx.lineWidth = 1;
  ctx.fillRect(panelX, panelY, panelW, panelH);
  ctx.strokeRect(panelX, panelY, panelW, panelH);

  if (weaponType === 'spread' || weaponType === 'laser') {
    drawPowerUpIcon(ctx, weaponType, panelX + 19, panelY + panelH / 2, 11);
  } else {
    ctx.fillStyle = COLORS.PLAYER_BULLET;
    ctx.fillRect(panelX + 11, panelY + panelH / 2 - 2, 16, 4);
  }

  ctx.textAlign = 'left';
  ctx.font = `bold 13px ${FONT_FAMILY}`;
  ctx.fillStyle = weaponCfg.color;
  ctx.fillText(weaponCfg.label, panelX + 38, panelY + panelH / 2);

  // Level pips (max 3)
  const pipStartX = panelX + 104;
  for (let i = 0; i < WEAPONS.MAX_LEVEL; i += 1) {
    const px = pipStartX + i * 16;
    const py = panelY + 11;
    ctx.fillStyle =
      i < weaponLevel ? weaponCfg.color : 'rgba(148, 163, 184, 0.24)';
    ctx.fillRect(px, py, 12, 12);
  }

  ctx.font = `bold 12px ${FONT_FAMILY}`;
  ctx.fillStyle =
    weaponLevel >= WEAPONS.MAX_LEVEL ? '#fbbf24' : COLORS.HUD_TEXT;
  ctx.fillText(
    weaponLevel > 0 ? `LV.${weaponLevel}/${WEAPONS.MAX_LEVEL}` : 'BASE',
    panelX + 156,
    panelY + panelH / 2
  );

  // Bomb status & tappable trigger button (bottom-right: x 794..946, y 486..526)
  const bombBtnX = CANVAS.WIDTH - 166;
  const bombBtnY = CANVAS.HEIGHT - 54;
  const bombBtnW = 152;
  const bombBtnH = 40;
  const hasBomb = bombs > 0;

  ctx.fillStyle = hasBomb
    ? 'rgba(250, 204, 21, 0.14)'
    : 'rgba(6, 9, 19, 0.72)';
  ctx.strokeStyle = hasBomb ? BOMB.COLOR : 'rgba(148, 163, 184, 0.3)';
  ctx.lineWidth = hasBomb ? 1.5 : 1;
  ctx.fillRect(bombBtnX, bombBtnY, bombBtnW, bombBtnH);
  ctx.strokeRect(bombBtnX, bombBtnY, bombBtnW, bombBtnH);

  drawPowerUpIcon(
    ctx,
    'bomb',
    bombBtnX + 21,
    bombBtnY + bombBtnH / 2,
    12
  );

  ctx.textAlign = 'left';
  ctx.font = `bold 12px ${FONT_FAMILY}`;
  ctx.fillStyle = hasBomb ? BOMB.COLOR : COLORS.HUD_MUTED;
  ctx.fillText('[X] BOMB', bombBtnX + 40, bombBtnY + 14);

  for (let i = 0; i < maxBombs; i += 1) {
    const bx = bombBtnX + 40 + i * 20;
    const by = bombBtnY + 23;
    ctx.fillStyle = i < bombs ? BOMB.COLOR : 'rgba(148, 163, 184, 0.22)';
    ctx.fillRect(bx, by, 14, 10);
    if (i < bombs) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx + 2, by + 2, 10, 2);
    }
  }

  ctx.textAlign = 'right';
  ctx.font = `bold 12px ${FONT_FAMILY}`;
  ctx.fillStyle = hasBomb ? COLORS.HUD_TEXT : COLORS.HUD_MUTED;
  ctx.fillText(`${bombs}/${maxBombs}`, bombBtnX + bombBtnW - 10, bombBtnY + 28);

  // Wave announcement banner
  if (waveBannerTimer > 0) {
    const alpha = Math.min(1, waveBannerTimer * 1.6);
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.font = `bold 28px ${FONT_FAMILY}`;
    ctx.fillStyle = COLORS.HUD_ACCENT;
    ctx.fillText(`WAVE ${wave}`, CANVAS.WIDTH / 2, CANVAS.HEIGHT * 0.36);
    ctx.font = `13px ${FONT_FAMILY}`;
    ctx.fillStyle = COLORS.HUD_TEXT;
    const subtitle =
      wave === maxWaves
        ? 'STAR GATE CORE // 突破星門核心防線'
        : wave > 3
          ? 'HOSTILE CADENCE INCREASED'
          : 'INCOMING HOSTILES';
    ctx.font = `13px ${FONT_FAMILY}, ${FONT_ZH}`;
    ctx.fillText(subtitle, CANVAS.WIDTH / 2, CANVAS.HEIGHT * 0.36 + 26);
  }

  ctx.restore();
}

export function drawBossHUD(ctx, boss) {
  if (!boss) return;

  const barW = 520;
  const barX = (CANVAS.WIDTH - barW) / 2;
  const barY = 44;
  const barH = 30;
  const innerX = barX + 12;
  const innerW = barW - 24;
  const meterY = barY + 18;
  const meterH = 8;

  ctx.save();
  ctx.fillStyle = 'rgba(6, 9, 19, 0.84)';
  ctx.strokeStyle = boss.phase === 2 ? '#f43f5e' : boss.color;
  ctx.lineWidth = 1.5;
  ctx.fillRect(barX, barY, barW, barH);
  ctx.strokeRect(barX, barY, barW, barH);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = `bold 11px ${FONT_FAMILY}, ${FONT_ZH}`;
  ctx.fillStyle = boss.color;
  ctx.fillText(`${boss.name} · ${boss.nameZh}`, innerX, barY + 10);

  if (boss.phase === 2) {
    const flash = Math.sin(boss.age * 14) > 0;
    ctx.textAlign = 'center';
    ctx.font = `bold 10px ${FONT_FAMILY}`;
    ctx.fillStyle = flash ? '#facc15' : '#f43f5e';
    ctx.fillText('PHASE 2', CANVAS.WIDTH / 2 + 86, barY + 10);
  }

  ctx.textAlign = 'right';
  ctx.font = `bold 11px ${FONT_FAMILY}`;
  ctx.fillStyle = COLORS.HUD_TEXT;
  ctx.fillText(
    `${Math.max(0, Math.ceil(boss.hp))} / ${boss.maxHp}`,
    barX + barW - 12,
    barY + 10
  );

  // Meter background
  ctx.fillStyle = 'rgba(148, 163, 184, 0.2)';
  ctx.fillRect(innerX, meterY, innerW, meterH);

  // Trailing damage bar
  const trailRatio = Math.max(0, Math.min(1, boss.displayHp / boss.maxHp));
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.fillRect(innerX, meterY, innerW * trailRatio, meterH);

  // Active HP bar
  const hpRatio = Math.max(0, Math.min(1, boss.hp / boss.maxHp));
  ctx.fillStyle = boss.phase === 2 ? '#f43f5e' : boss.color;
  ctx.fillRect(innerX, meterY, innerW * hpRatio, meterH);

  ctx.restore();
}

export function drawBossWarning(ctx, { timer, boss }) {
  if (timer <= 0 || !boss) return;

  const pulse = 0.5 + 0.5 * Math.sin(timer * 18);
  const bandY = 148;
  const bandH = 76;

  ctx.save();
  ctx.globalAlpha = Math.min(1, timer * 2.2);

  ctx.fillStyle = `rgba(127, 29, 29, ${0.42 + pulse * 0.22})`;
  ctx.fillRect(0, bandY, CANVAS.WIDTH, bandH);

  ctx.fillStyle = '#f43f5e';
  ctx.fillRect(0, bandY, CANVAS.WIDTH, 4);
  ctx.fillRect(0, bandY + bandH - 4, CANVAS.WIDTH, 4);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold 28px ${FONT_FAMILY}`;
  ctx.fillStyle = pulse > 0.5 ? '#fef08a' : '#ffffff';
  ctx.fillText('WARNING // BOSS APPROACHING', CANVAS.WIDTH / 2, bandY + 26);

  ctx.font = `bold 16px ${FONT_FAMILY}, ${FONT_ZH}`;
  ctx.fillStyle = boss.accent;
  ctx.fillText(`${boss.name} · ${boss.nameZh}`, CANVAS.WIDTH / 2, bandY + 54);

  ctx.restore();
}

export function drawTitleScreen(ctx, { highScore, time }) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 9, 19, 0.55)';
  ctx.fillRect(0, 0, CANVAS.WIDTH, CANVAS.HEIGHT);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Title
  ctx.font = `bold 52px ${FONT_FAMILY}`;
  ctx.fillStyle = COLORS.HUD_ACCENT;
  ctx.fillText('STARWARD', CANVAS.WIDTH / 2, 156);

  ctx.font = `bold 15px ${FONT_FAMILY}`;
  ctx.fillStyle = COLORS.HUD_MUTED;
  ctx.fillText('2D SIDE-SCROLLING SHOOTER', CANVAS.WIDTH / 2, 198);

  if (highScore > 0) {
    ctx.font = `bold 16px ${FONT_FAMILY}`;
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(
      `HIGH SCORE: ${String(highScore).padStart(6, '0')}`,
      CANVAS.WIDTH / 2,
      244
    );
  }

  // Controls box
  const boxW = 500;
  const boxH = 158;
  const boxX = (CANVAS.WIDTH - boxW) / 2;
  const boxY = 260;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 1;
  ctx.fillRect(boxX, boxY, boxW, boxH);
  ctx.strokeRect(boxX, boxY, boxW, boxH);

  ctx.font = `14px ${FONT_FAMILY}`;
  ctx.fillStyle = COLORS.HUD_TEXT;
  ctx.fillText('MOVE:  WASD / ARROWS / MOUSE', CANVAS.WIDTH / 2, boxY + 24);
  ctx.fillText('SHOOT: SPACE / Z / LEFT CLICK (HOLD)', CANVAS.WIDTH / 2, boxY + 50);
  ctx.fillText('BOMB:  X / B / SHIFT / RIGHT CLICK', CANVAS.WIDTH / 2, boxY + 76);
  ctx.fillText('TOUCH: DRAG TO MOVE & AUTO-FIRE', CANVAS.WIDTH / 2, boxY + 102);
  ctx.fillText('PAUSE: P / [P]     MUTE: M / [M]', CANVAS.WIDTH / 2, boxY + 128);

  // Blinking start prompt
  const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(time * 5));
  ctx.globalAlpha = pulse;
  ctx.font = `bold 20px ${FONT_FAMILY}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(
    'PRESS ENTER / SPACE OR TAP TO START',
    CANVAS.WIDTH / 2,
    458
  );

  ctx.restore();
}

export function drawPauseOverlay(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 9, 19, 0.65)';
  ctx.fillRect(0, 0, CANVAS.WIDTH, CANVAS.HEIGHT);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = `bold 40px ${FONT_FAMILY}`;
  ctx.fillStyle = COLORS.HUD_ACCENT;
  ctx.fillText('PAUSED', CANVAS.WIDTH / 2, CANVAS.HEIGHT / 2 - 18);

  ctx.font = `15px ${FONT_FAMILY}`;
  ctx.fillStyle = COLORS.HUD_TEXT;
  ctx.fillText(
    'PRESS P OR TAP TO RESUME',
    CANVAS.WIDTH / 2,
    CANVAS.HEIGHT / 2 + 24
  );

  ctx.restore();
}

export function drawGameOverScreen(
  ctx,
  { score, highScore, isNewHighScore, wave }
) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 9, 19, 0.78)';
  ctx.fillRect(0, 0, CANVAS.WIDTH, CANVAS.HEIGHT);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = `bold 48px ${FONT_FAMILY}`;
  ctx.fillStyle = COLORS.HUD_WARN;
  ctx.fillText('GAME OVER', CANVAS.WIDTH / 2, 168);

  ctx.font = `bold 20px ${FONT_FAMILY}`;
  ctx.fillStyle = COLORS.HUD_TEXT;
  ctx.fillText(
    `FINAL SCORE: ${String(score).padStart(6, '0')}`,
    CANVAS.WIDTH / 2,
    236
  );

  ctx.font = `16px ${FONT_FAMILY}`;
  ctx.fillStyle = COLORS.HUD_MUTED;
  ctx.fillText(`WAVE REACHED: ${wave}`, CANVAS.WIDTH / 2, 270);

  if (isNewHighScore) {
    ctx.font = `bold 18px ${FONT_FAMILY}`;
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('NEW HIGH SCORE!', CANVAS.WIDTH / 2, 312);
  } else {
    ctx.font = `16px ${FONT_FAMILY}`;
    ctx.fillStyle = COLORS.HUD_ACCENT;
    ctx.fillText(
      `HIGH SCORE: ${String(highScore).padStart(6, '0')}`,
      CANVAS.WIDTH / 2,
      312
    );
  }

  ctx.font = `bold 18px ${FONT_FAMILY}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(
    'PRESS ENTER / SPACE OR TAP TO RESTART',
    CANVAS.WIDTH / 2,
    396
  );

  ctx.restore();
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - clamp01(t), 3);
}

function easeInOutCubic(t) {
  const v = clamp01(t);
  return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
}

function drawPlanetHorizon(ctx, { x, y, radius, lit = false }) {
  ctx.save();
  // Atmospheric outer halo
  const haloGrad = ctx.createRadialGradient(
    x,
    y,
    radius * 0.88,
    x,
    y,
    radius * 1.18
  );
  haloGrad.addColorStop(
    0,
    lit ? 'rgba(56, 189, 248, 0.38)' : 'rgba(56, 189, 248, 0.2)'
  );
  haloGrad.addColorStop(1, 'rgba(6, 9, 19, 0)');
  ctx.fillStyle = haloGrad;
  ctx.beginPath();
  ctx.arc(x, y, radius * 1.18, 0, Math.PI * 2);
  ctx.fill();

  // Planet body
  const bodyGrad = ctx.createRadialGradient(
    x + radius * 0.55,
    y - radius * 0.25,
    radius * 0.15,
    x,
    y,
    radius
  );
  bodyGrad.addColorStop(0, lit ? '#1e3a5f' : '#111c33');
  bodyGrad.addColorStop(1, '#050812');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  // Subtle rim highlight
  ctx.strokeStyle = lit ? 'rgba(125, 211, 252, 0.65)' : 'rgba(56, 189, 248, 0.3)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, radius, -0.75, 0.75);
  ctx.stroke();

  // Warm colony city lights when restored
  if (lit) {
    ctx.fillStyle = 'rgba(250, 204, 21, 0.8)';
    const pts = [
      [0.82, -0.24],
      [0.86, -0.1],
      [0.78, 0.05],
      [0.88, 0.14],
      [0.8, 0.26],
      [0.74, -0.35],
    ];
    for (const [rx, ry] of pts) {
      ctx.beginPath();
      ctx.arc(x + radius * rx, y + radius * ry, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawStarGate(
  ctx,
  { x, y, radius, time, corruption = 0, restoreFlash = 0 }
) {
  const c = clamp01(corruption);
  const primary = c > 0.5 ? '#f43f5e' : '#38bdf8';
  const bright = c > 0.5 ? '#fda4af' : '#bae6fd';
  const deep = c > 0.5 ? 'rgba(153, 27, 27, 0.5)' : 'rgba(14, 165, 233, 0.35)';

  ctx.save();
  ctx.translate(x, y);

  // Outer energy glow
  const glow = ctx.createRadialGradient(0, 0, radius * 0.25, 0, 0, radius * 1.45);
  glow.addColorStop(0, deep);
  glow.addColorStop(1, 'rgba(6, 9, 19, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.45, 0, Math.PI * 2);
  ctx.fill();

  // Energy vortex core
  const vortexGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, radius * 0.72);
  vortexGrad.addColorStop(0, bright);
  vortexGrad.addColorStop(0.55, primary);
  vortexGrad.addColorStop(1, 'rgba(6, 9, 19, 0.05)');
  ctx.globalAlpha = 0.55 + Math.sin(time * 4) * 0.12;
  ctx.fillStyle = vortexGrad;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Outer rotating segmented ring
  ctx.save();
  ctx.rotate(time * (c > 0.5 ? -0.9 : 0.45));
  ctx.strokeStyle = primary;
  ctx.lineWidth = 5;
  for (let i = 0; i < 4; i += 1) {
    const start = (Math.PI / 2) * i + 0.18;
    const end = start + Math.PI / 2 - 0.36;
    ctx.beginPath();
    ctx.arc(0, 0, radius, start, end);
    ctx.stroke();
  }
  ctx.restore();

  // Inner counter-rotating ring
  ctx.save();
  ctx.rotate(-time * (c > 0.5 ? -1.4 : 0.8));
  ctx.strokeStyle = bright;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // 4 cardinal docking pylons
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = primary;
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    ctx.save();
    ctx.rotate((Math.PI / 2) * i);
    ctx.fillRect(radius - 10, -8, 22, 16);
    ctx.strokeRect(radius - 10, -8, 22, 16);
    ctx.fillStyle = bright;
    ctx.fillRect(radius + 2, -3, 6, 6);
    ctx.fillStyle = '#1e293b';
    ctx.restore();
  }

  // Glitch lightning arcs when corrupted
  if (c > 0.2) {
    ctx.strokeStyle = '#ffe4e6';
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = c * (0.45 + 0.45 * Math.abs(Math.sin(time * 18)));
    for (let i = 0; i < 4; i += 1) {
      const a = time * 2.5 + i * 1.57;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * radius * 0.25, Math.sin(a) * radius * 0.25);
      ctx.lineTo(
        Math.cos(a + 0.28) * radius * 0.62,
        Math.sin(a + 0.28) * radius * 0.62
      );
      ctx.lineTo(Math.cos(a - 0.1) * radius * 0.96, Math.sin(a - 0.1) * radius * 0.96);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Restoration shockwave & starburst
  if (restoreFlash > 0) {
    const p = clamp01(1 - restoreFlash);
    const ringR = radius * (0.6 + easeOutCubic(p) * 3.1);
    ctx.globalAlpha = (1 - p) * 0.9;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 8 * (1 - p * 0.65);
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4 * (1 - p * 0.5);
    ctx.beginPath();
    ctx.arc(0, 0, ringR * 0.78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

function drawCutsceneHeroShip(
  ctx,
  { x, y, thrusterPhase, superGlow = 0, scale = 1 }
) {
  const w = PLAYER.WIDTH;
  const h = PLAYER.HEIGHT;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (superGlow > 0) {
    ctx.save();
    ctx.globalAlpha = 0.6 * superGlow;
    ctx.strokeStyle = BOMB.COLOR;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 28 + Math.sin(thrusterPhase * 0.6) * 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const left = -w / 2;
  const top = -h / 2;
  const flameLen = (superGlow > 0 ? 28 : 14) + Math.sin(thrusterPhase) * 5;

  ctx.fillStyle = superGlow > 0 ? BOMB.COLOR : COLORS.PLAYER_THRUSTER;
  ctx.beginPath();
  ctx.moveTo(left + 2, -6);
  ctx.lineTo(left - flameLen, 0);
  ctx.lineTo(left + 2, 6);
  ctx.closePath();
  ctx.fill();

  if (superGlow > 0) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(left + 2, -3);
    ctx.lineTo(left - flameLen * 0.62, 0);
    ctx.lineTo(left + 2, 3);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = superGlow > 0.5 ? BOMB.ACCENT : COLORS.PLAYER_PRIMARY;
  ctx.beginPath();
  ctx.moveTo(left + w, 0);
  ctx.lineTo(left + 8, top);
  ctx.lineTo(left, top + 4);
  ctx.lineTo(left + 6, 0);
  ctx.lineTo(left, top + h - 4);
  ctx.lineTo(left + 8, top + h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = superGlow > 0.5 ? '#ffffff' : COLORS.PLAYER_SECONDARY;
  ctx.beginPath();
  ctx.moveTo(left + w - 8, 0);
  ctx.lineTo(left + 15, -4);
  ctx.lineTo(left + 15, 4);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawCutsceneEnemySilhouette(ctx, type, x, y, age) {
  const def = ENEMIES[type];
  if (!def) return;
  const w = def.width;
  const h = def.height;
  const bob = type === 'weaver' ? Math.sin(age * 4) * 14 : 0;

  ctx.save();
  ctx.translate(x - w / 2, y + bob - h / 2);
  const cy = h / 2;
  ctx.fillStyle = def.color;

  if (type === 'scout') {
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(w, 0);
    ctx.lineTo(w - 7, cy);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.fillRect(10, cy - 2, 8, 4);
  } else if (type === 'weaver') {
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(w * 0.48, 0);
    ctx.lineTo(w, cy);
    ctx.lineTo(w * 0.48, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(w * 0.48, cy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'shooter') {
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(w - 8, 0);
    ctx.lineTo(w, cy);
    ctx.lineTo(w - 8, h);
    ctx.lineTo(8, h);
    ctx.lineTo(0, cy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.fillRect(-6, cy - 3, 12, 6);
    ctx.beginPath();
    ctx.arc(w * 0.52, cy, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawLetterboxAndSubtitles(
  ctx,
  { barHeight, enText, zhText, accentColor, showSkip }
) {
  ctx.save();

  // Cinematic letterbox bars
  if (barHeight > 0) {
    ctx.fillStyle = '#03050c';
    ctx.fillRect(0, 0, CANVAS.WIDTH, barHeight);
    ctx.fillRect(0, CANVAS.HEIGHT - barHeight, CANVAS.WIDTH, barHeight);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, barHeight + 0.5);
    ctx.lineTo(CANVAS.WIDTH, barHeight + 0.5);
    ctx.moveTo(0, CANVAS.HEIGHT - barHeight - 0.5);
    ctx.lineTo(CANVAS.WIDTH, CANVAS.HEIGHT - barHeight - 0.5);
    ctx.stroke();
  }

  // Bilingual subtitle card
  if (enText || zhText) {
    const panelX = 110;
    const panelY = 406;
    const panelW = 740;
    const panelH = 68;

    ctx.fillStyle = 'rgba(6, 9, 19, 0.82)';
    ctx.strokeStyle = accentColor || COLORS.HUD_ACCENT;
    ctx.lineWidth = 1.5;
    ctx.fillRect(panelX, panelY, panelW, panelH);
    ctx.strokeRect(panelX, panelY, panelW, panelH);

    // Accent side bar
    ctx.fillStyle = accentColor || COLORS.HUD_ACCENT;
    ctx.fillRect(panelX, panelY, 5, panelH);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (enText) {
      ctx.font = `bold 14px ${FONT_FAMILY}`;
      ctx.fillStyle = accentColor || COLORS.HUD_ACCENT;
      ctx.fillText(enText, CANVAS.WIDTH / 2, panelY + 22);
    }
    if (zhText) {
      ctx.font = `bold 16px ${FONT_ZH}`;
      ctx.fillStyle = COLORS.HUD_TEXT;
      ctx.fillText(zhText, CANVAS.WIDTH / 2, panelY + 48);
    }
  }

  // Bottom-right [SKIP >>] button inside letterbox bar
  if (showSkip && barHeight >= 30) {
    const sx = 834;
    const sy = CANVAS.HEIGHT - 40;
    const sw = 112;
    const sh = 30;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 1;
    ctx.fillRect(sx, sy, sw, sh);
    ctx.strokeRect(sx, sy, sw, sh);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 12px ${FONT_FAMILY}`;
    ctx.fillStyle = COLORS.HUD_TEXT;
    ctx.fillText('[SKIP >>]', sx + sw / 2, sy + sh / 2);
  }

  ctx.restore();
}

export function drawIntroCutscene(ctx, { time, duration }) {
  ctx.save();

  // Letterbox eases in on start and retracts smoothly into Wave 1
  let barHeight = 48;
  if (time < 0.45) {
    barHeight = 48 * easeOutCubic(time / 0.45);
  } else if (time > 6.9) {
    barHeight = 48 * (1 - easeInOutCubic((time - 6.9) / (duration - 6.9)));
  }

  // Distant colony planet Nova Haven on the left edge
  const panOut = time > 6.8 ? easeInOutCubic((time - 6.8) / 1.4) * 180 : 0;
  drawPlanetHorizon(ctx, {
    x: -120 - panOut,
    y: 270,
    radius: 210,
    lit: time < 1.1,
  });

  // Star Gate hijacked beat
  const corruption = time < 1.1 ? 0 : clamp01((time - 1.1) / 0.25);
  const gateX = CUTSCENE.GATE_X + (time > 6.8 ? easeInOutCubic((time - 6.8) / 1.4) * 360 : 0);
  const gateY = CUTSCENE.GATE_Y;

  drawStarGate(ctx, {
    x: gateX,
    y: gateY,
    radius: CUTSCENE.GATE_RADIUS,
    time,
    corruption,
    restoreFlash: 0,
  });

  // Crimson hijack shockwave & red alert vignette
  if (time >= 1.1 && time <= 2.3) {
    const p = (time - 1.1) / 1.2;
    ctx.save();
    ctx.strokeStyle = COLORS.HUD_WARN;
    ctx.lineWidth = 6 * (1 - p);
    ctx.globalAlpha = (1 - p) * 0.85;
    ctx.beginPath();
    ctx.arc(gateX, gateY, 20 + easeOutCubic(p) * 320, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (time >= 1.1 && time < 3.6) {
    const pulse = 0.08 + 0.08 * Math.abs(Math.sin((time - 1.1) * 7));
    ctx.save();
    ctx.fillStyle = `rgba(244, 63, 94, ${pulse})`;
    ctx.fillRect(0, 0, CANVAS.WIDTH, 76);
    ctx.fillRect(0, CANVAS.HEIGHT - 76, CANVAS.WIDTH, 76);
    ctx.restore();
  }

  // Enemy fleet silhouettes emerging from the hijacked Star Gate
  const fleet = [
    { type: 'scout', delay: 1.35, dy: -66, speed: 290 },
    { type: 'scout', delay: 1.6, dy: 64, speed: 270 },
    { type: 'weaver', delay: 1.95, dy: -26, speed: 230 },
    { type: 'weaver', delay: 2.25, dy: 38, speed: 225 },
    { type: 'shooter', delay: 2.55, dy: 0, speed: 185 },
  ];
  for (const unit of fleet) {
    const age = time - unit.delay;
    if (age > 0 && age < 4.0) {
      const ex = gateX - age * unit.speed;
      if (ex > -80) {
        drawCutsceneEnemySilhouette(ctx, unit.type, ex, gateY + unit.dy, age);
      }
    }
  }

  // Warp speed lines in Beat 3
  if (time >= 6.8) {
    const p = clamp01((time - 6.8) / 1.4);
    ctx.save();
    ctx.strokeStyle = COLORS.HUD_ACCENT;
    ctx.globalAlpha = Math.sin(p * Math.PI) * 0.65;
    ctx.lineWidth = 2;
    for (let i = 0; i < 18; i += 1) {
      const ly = 64 + ((i * 73) % (CANVAS.HEIGHT - 128));
      const span = CANVAS.WIDTH + 300;
      const raw = span - ((time - 6.8) * (1400 + i * 85) + i * 190);
      const lx = (((raw % span) + span) % span) - 150;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + 90 + (i % 4) * 35, ly);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Hero ship STARWARD-09 enters in Beat 2 and glides to exact Wave 1 start in Beat 3
  if (time >= 3.55) {
    let sx = 220;
    let sy = gateY;
    let superGlow = 0;
    if (time < 5.0) {
      const t = easeOutCubic((time - 3.55) / 1.45);
      sx = -60 + (220 - -60) * t;
      superGlow = 0.35;
    } else if (time < 6.8) {
      sx = 220 + Math.sin((time - 5.0) * 3.5) * 6;
      sy = gateY + Math.sin((time - 5.0) * 2.8) * 6;
      superGlow = 0.65 + 0.3 * Math.sin((time - 5.0) * 8);
    } else {
      const t = easeInOutCubic((time - 6.8) / (duration - 6.8));
      const targetX = PLAYER.START_X + PLAYER.WIDTH / 2;
      const targetY = PLAYER.START_Y + PLAYER.HEIGHT / 2;
      sx = 220 + (targetX - 220) * t + Math.sin(t * Math.PI) * 70;
      sy = gateY + (targetY - gateY) * t;
      superGlow = 1 - t * 0.6;
    }
    drawCutsceneHeroShip(ctx, {
      x: sx,
      y: sy,
      thrusterPhase: time * 28,
      superGlow,
      scale: 1.05,
    });
  }

  // Subtitles
  let enText = '';
  let zhText = '';
  let accentColor = COLORS.HUD_ACCENT;
  if (time >= 0.2 && time < 3.55) {
    enText = '[ALERT] STAR GATE HIJACKED BY CRIMSON ECLIPSE!';
    zhText = '【警報】星門信標遭赤蝕艦隊劫持，航道全面中斷！';
    accentColor = time >= 1.1 ? COLORS.HUD_WARN : COLORS.HUD_ACCENT;
  } else if (time >= 3.6 && time < 6.75) {
    enText = '[HQ] STARWARD-09, YOU ARE OUR LAST HOPE — RECLAIM THE STAR GATE!';
    zhText = '【總部】STARWARD-09，你是最後希望——突破封鎖，奪回星門！';
    accentColor = COLORS.HUD_ACCENT;
  } else if (time >= 6.8 && time < 7.85) {
    enText = '[LAUNCHING] ENTERING BLOCKADE SECTOR...';
    zhText = '【出擊】全速突入封鎖空域——作戰開始！';
    accentColor = BOMB.COLOR;
  }

  drawLetterboxAndSubtitles(ctx, {
    barHeight,
    enText,
    zhText,
    accentColor,
    showSkip: true,
  });

  ctx.restore();
}

export function drawOutroCutscene(ctx, { time, duration, startX, startY }) {
  ctx.save();

  const barHeight = time < 0.5 ? 48 * easeOutCubic(time / 0.5) : 48;

  // Colony planet Nova Haven lights up as blockade is cleared
  drawPlanetHorizon(ctx, {
    x: -120,
    y: 270,
    radius: 210,
    lit: time >= 1.3,
  });

  // Star Gate enters from right and restores from crimson to cyan
  const slideIn = time < 0.8 ? easeOutCubic(time / 0.8) : 1;
  const gateX = CUTSCENE.GATE_X + (1 - slideIn) * 240;
  const gateY = CUTSCENE.GATE_Y;
  const corruption = time < 1.0 ? 1 : clamp01(1 - (time - 1.0) / 0.45);
  const restoreFlash =
    time >= 1.0 && time <= 2.3 ? clamp01(1 - (time - 1.0) / 1.3) : 0;

  // Glowing jump-lane light beam connecting hero ship to restored gate
  if (time >= 3.4 && time <= 6.5) {
    const beamAlpha =
      time < 4.0
        ? (time - 3.4) / 0.6
        : time > 5.8
          ? clamp01(1 - (time - 5.8) / 0.7)
          : 1;
    ctx.save();
    ctx.globalAlpha = beamAlpha * 0.28;
    const beamGrad = ctx.createLinearGradient(240, gateY, gateX, gateY);
    beamGrad.addColorStop(0, 'rgba(56, 189, 248, 0.05)');
    beamGrad.addColorStop(1, 'rgba(186, 230, 253, 0.9)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(240, gateY - 18, gateX - 240, 36);
    ctx.restore();
  }

  drawStarGate(ctx, {
    x: gateX,
    y: gateY,
    radius: CUTSCENE.GATE_RADIUS,
    time,
    corruption,
    restoreFlash,
  });

  // Drifting golden-cyan stardust after restoration
  if (time >= 1.1) {
    ctx.save();
    for (let i = 0; i < 20; i += 1) {
      const p = ((time - 1.1) * 0.35 + i * 0.13) % 1;
      const angle = (Math.PI * 2 * i) / 20 + time * 0.18;
      const dist = 42 + p * 210;
      const dx = gateX + Math.cos(angle) * dist;
      const dy = gateY + Math.sin(angle) * dist;
      ctx.globalAlpha = (1 - p) * 0.85;
      ctx.fillStyle = i % 2 === 0 ? BOMB.ACCENT : '#bae6fd';
      ctx.fillRect(dx - 2, dy - 2, 4, 4);
    }
    ctx.restore();
  }

  // Hero ship glides to center-left then warps into the restored Star Gate
  const shipOriginX = startX + PLAYER.WIDTH / 2;
  const shipOriginY = startY + PLAYER.HEIGHT / 2;
  if (time < 6.2) {
    let sx = 240;
    let sy = gateY;
    let superGlow = 0;
    let scale = 1.05;

    if (time < 2.2) {
      const t = easeInOutCubic(time / 2.2);
      sx = shipOriginX + (240 - shipOriginX) * t;
      sy = shipOriginY + (gateY - shipOriginY) * t;
      superGlow = time >= 1.2 ? 0.35 : 0;
    } else if (time < 4.6) {
      sx = 240;
      sy = gateY + Math.sin((time - 2.2) * 2.4) * 5;
      superGlow = time >= 3.4 ? 0.65 : 0.35;
    } else {
      const t = Math.pow(clamp01((time - 4.6) / 1.6), 2);
      sx = 240 + (gateX - 240) * t;
      sy = gateY;
      superGlow = 1;
      scale = 1.05 * (1 - t * 0.72);
    }

    drawCutsceneHeroShip(ctx, {
      x: sx,
      y: sy,
      thrusterPhase: time * 28,
      superGlow,
      scale,
    });
  }

  // Radiant warp flash as STARWARD-09 enters the gate
  if (time >= 6.0 && time <= 7.2) {
    const p = (time - 6.0) / 1.2;
    const flashAlpha = Math.sin(p * Math.PI);
    ctx.save();
    ctx.globalAlpha = flashAlpha * 0.75;
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(gateX, gateY, 20 + easeOutCubic(p) * 320, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Subtitles
  let enText = '';
  let zhText = '';
  let accentColor = COLORS.HUD_VICTORY;
  if (time >= 0.3 && time < 3.4) {
    enText = '[SYSTEM] BLOCKADE BROKEN — STAR GATE BEACON RESTORED!';
    zhText = '【系統】赤蝕封鎖已解除——星門信標重新啟動！';
    accentColor = COLORS.HUD_VICTORY;
  } else if (time >= 3.5 && time < 6.75) {
    enText = '[HQ] JUMP LANE ONLINE. WELCOME HOME, PILOT!';
    zhText = '【總部】星際航道已恢復，歡迎回家，駕駛員！';
    accentColor = BOMB.COLOR;
  } else if (time >= 6.8 && time < duration - 0.2) {
    enText = 'STARWARD // MISSION ACCOMPLISHED';
    zhText = '星途守護完成——新港迎來和平的星光';
    accentColor = COLORS.HUD_ACCENT;
  }

  drawLetterboxAndSubtitles(ctx, {
    barHeight,
    enText,
    zhText,
    accentColor,
    showSkip: true,
  });

  ctx.restore();
}

export function drawVictoryScreen(
  ctx,
  { score, highScore, isNewHighScore, maxWaves, time }
) {
  ctx.save();

  // Restored Star Gate & colony horizon visible behind the victory overlay
  drawPlanetHorizon(ctx, {
    x: -120,
    y: 270,
    radius: 210,
    lit: true,
  });
  drawStarGate(ctx, {
    x: CUTSCENE.GATE_X,
    y: CUTSCENE.GATE_Y,
    radius: CUTSCENE.GATE_RADIUS,
    time,
    corruption: 0,
    restoreFlash: 0,
  });

  ctx.fillStyle = 'rgba(6, 9, 19, 0.62)';
  ctx.fillRect(0, 0, CANVAS.WIDTH, CANVAS.HEIGHT);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = `bold 46px ${FONT_FAMILY}`;
  ctx.fillStyle = COLORS.HUD_VICTORY;
  ctx.fillText('MISSION COMPLETE', CANVAS.WIDTH / 2, 138);

  ctx.font = `bold 15px ${FONT_FAMILY}, ${FONT_ZH}`;
  ctx.fillStyle = '#bae6fd';
  ctx.fillText('STAR GATE RESTORED · 星門重啟成功', CANVAS.WIDTH / 2, 178);

  ctx.font = `bold 15px ${FONT_FAMILY}`;
  ctx.fillStyle = COLORS.HUD_ACCENT;
  ctx.fillText(`ALL ${maxWaves} WAVES CLEARED`, CANVAS.WIDTH / 2, 208);

  ctx.font = `bold 22px ${FONT_FAMILY}`;
  ctx.fillStyle = COLORS.HUD_TEXT;
  ctx.fillText(
    `FINAL SCORE: ${String(score).padStart(6, '0')}`,
    CANVAS.WIDTH / 2,
    264
  );

  if (isNewHighScore) {
    ctx.font = `bold 18px ${FONT_FAMILY}`;
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('NEW HIGH SCORE!', CANVAS.WIDTH / 2, 308);
  } else {
    ctx.font = `16px ${FONT_FAMILY}`;
    ctx.fillStyle = COLORS.HUD_ACCENT;
    ctx.fillText(
      `HIGH SCORE: ${String(highScore).padStart(6, '0')}`,
      CANVAS.WIDTH / 2,
      308
    );
  }

  const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(time * 5));
  ctx.globalAlpha = pulse;
  ctx.font = `bold 18px ${FONT_FAMILY}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(
    'PRESS ENTER / SPACE OR TAP TO PLAY AGAIN',
    CANVAS.WIDTH / 2,
    396
  );

  ctx.restore();
}
