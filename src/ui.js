import { CANVAS, COLORS, STORAGE_KEYS, WEAPONS } from './config.js?v=6';
import { drawPowerUpIcon } from './entities.js?v=6';

const FONT_FAMILY =
  'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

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
        ? 'FINAL WAVE'
        : wave > 3
          ? 'HOSTILE CADENCE INCREASED'
          : 'INCOMING HOSTILES';
    ctx.fillText(subtitle, CANVAS.WIDTH / 2, CANVAS.HEIGHT * 0.36 + 26);
  }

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
  const boxW = 480;
  const boxH = 140;
  const boxX = (CANVAS.WIDTH - boxW) / 2;
  const boxY = 268;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 1;
  ctx.fillRect(boxX, boxY, boxW, boxH);
  ctx.strokeRect(boxX, boxY, boxW, boxH);

  ctx.font = `14px ${FONT_FAMILY}`;
  ctx.fillStyle = COLORS.HUD_TEXT;
  ctx.fillText('MOVE:  WASD / ARROW KEYS', CANVAS.WIDTH / 2, boxY + 26);
  ctx.fillText('SHOOT: SPACE / Z (HOLD FOR AUTO-FIRE)', CANVAS.WIDTH / 2, boxY + 54);
  ctx.fillText('TOUCH: DRAG TO MOVE & AUTO-FIRE', CANVAS.WIDTH / 2, boxY + 82);
  ctx.fillText('PAUSE: P / TAP [P]    MUTE: M / TAP [M]', CANVAS.WIDTH / 2, boxY + 110);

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

export function drawVictoryScreen(
  ctx,
  { score, highScore, isNewHighScore, maxWaves, time }
) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 9, 19, 0.78)';
  ctx.fillRect(0, 0, CANVAS.WIDTH, CANVAS.HEIGHT);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = `bold 46px ${FONT_FAMILY}`;
  ctx.fillStyle = COLORS.HUD_VICTORY;
  ctx.fillText('MISSION COMPLETE', CANVAS.WIDTH / 2, 154);

  ctx.font = `bold 16px ${FONT_FAMILY}`;
  ctx.fillStyle = COLORS.HUD_ACCENT;
  ctx.fillText(
    `ALL ${maxWaves} WAVES CLEARED`,
    CANVAS.WIDTH / 2,
    198
  );

  ctx.font = `bold 22px ${FONT_FAMILY}`;
  ctx.fillStyle = COLORS.HUD_TEXT;
  ctx.fillText(
    `FINAL SCORE: ${String(score).padStart(6, '0')}`,
    CANVAS.WIDTH / 2,
    256
  );

  if (isNewHighScore) {
    ctx.font = `bold 18px ${FONT_FAMILY}`;
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('NEW HIGH SCORE!', CANVAS.WIDTH / 2, 300);
  } else {
    ctx.font = `16px ${FONT_FAMILY}`;
    ctx.fillStyle = COLORS.HUD_ACCENT;
    ctx.fillText(
      `HIGH SCORE: ${String(highScore).padStart(6, '0')}`,
      CANVAS.WIDTH / 2,
      300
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
