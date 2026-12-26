// Single source of truth for all game constants, tuning, and v2 extension hooks.

export const CANVAS = {
  WIDTH: 960,
  HEIGHT: 540,
};

export const LOOP = {
  MAX_DT: 0.05,
};

export const STATES = {
  TITLE: 'TITLE',
  INTRO: 'INTRO',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  OUTRO: 'OUTRO',
  GAME_OVER: 'GAME_OVER',
  VICTORY: 'VICTORY',
};

export const COLORS = {
  BACKGROUND: '#060913',
  BG_GRID: 'rgba(56, 189, 248, 0.04)',
  PLAYER_PRIMARY: '#38bdf8',
  PLAYER_SECONDARY: '#e0f2fe',
  PLAYER_THRUSTER: '#fb923c',
  PLAYER_BULLET: '#7dd3fc',
  PLAYER_BULLET_CORE: '#ffffff',
  ENEMY_BULLET: '#ff4d6d',
  ENEMY_BULLET_CORE: '#ffe5ec',
  HIT_FLASH: '#ffffff',
  HUD_TEXT: '#e2e8f0',
  HUD_ACCENT: '#38bdf8',
  HUD_WARN: '#f43f5e',
  HUD_VICTORY: '#34d399',
  HUD_MUTED: '#94a3b8',
  HP_FULL: '#22d3ee',
  HP_EMPTY: 'rgba(148, 163, 184, 0.25)',
};

export const STARFIELD = {
  LAYERS: [
    { count: 48, speed: 24, size: 1.2, alpha: 0.35, color: '#94a3b8' },
    { count: 32, speed: 58, size: 1.8, alpha: 0.6, color: '#cbd5e1' },
    { count: 18, speed: 120, size: 2.4, alpha: 0.9, color: '#e0f2fe' },
  ],
};

export const PLAYER = {
  WIDTH: 38,
  HEIGHT: 22,
  START_X: 96,
  START_Y: CANVAS.HEIGHT / 2 - 11,
  SPEED: 330,
  MAX_HP: 3,
  FIRE_COOLDOWN: 0.14,
  INVULN_DURATION: 1.2,
  BLINK_INTERVAL: 0.08,
  PADDING: 14,
  TOP_MARGIN: 44,
};

export const PLAYER_BULLET = {
  WIDTH: 16,
  HEIGHT: 4,
  SPEED: 780,
  DAMAGE: 1,
};

export const WEAPONS = {
  MAX_LEVEL: 3,
  pulse: {
    id: 'pulse',
    label: 'PULSE',
    color: '#7dd3fc',
    cooldown: 0.14,
  },
  spread: {
    id: 'spread',
    label: 'SPREAD',
    color: '#f97316',
    accent: '#ffedd5',
    cooldown: 0.17,
    speed: 740,
    width: 12,
    height: 5,
    damage: 1,
    levels: [
      { angles: [-10, 0, 10] },
      { angles: [-20, -10, 0, 10, 20] },
      { angles: [-30, -20, -10, 0, 10, 20, 30] },
    ],
  },
  laser: {
    id: 'laser',
    label: 'LASER',
    color: '#22d3ee',
    accent: '#ecfeff',
    cooldown: 0.2,
    speed: 1120,
    levels: [
      { width: 44, height: 6, damage: 1.5 },
      { width: 58, height: 12, damage: 2 },
      { width: 74, height: 20, damage: 3 },
    ],
  },
};

export const POWERUPS = {
  SIZE: 28,
  SPEED: 88,
  BOB_AMPLITUDE: 10,
  BOB_FREQUENCY: 3.4,
  MAX_LEVEL_BONUS_SCORE: 250,
  PITY_KILLS: 4,
  DROP_CHANCE: {
    scout: 0.25,
    weaver: 0.4,
    shooter: 0.75,
  },
  TYPES: ['spread', 'laser', 'spread', 'laser', 'bomb'],
};

export const BOMB = {
  START_COUNT: 2,
  MAX_COUNT: 3,
  DURATION: 0.75,
  INVULN_DURATION: 1.4,
  SHAKE_DURATION: 0.45,
  SHAKE_INTENSITY: 11,
  SHOCKWAVE_MAX_RADIUS: 1120,
  COLOR: '#facc15',
  ACCENT: '#fef08a',
  MAX_BONUS_SCORE: 300,
  BOSS_DAMAGE: 14,
};

export const ENEMY_BULLET = {
  WIDTH: 10,
  HEIGHT: 10,
  SPEED: 250,
  DAMAGE: 1,
};

export const ENEMIES = {
  scout: {
    type: 'scout',
    width: 30,
    height: 24,
    hp: 1,
    speed: 235,
    score: 100,
    color: '#fb7185',
    accent: '#ffe4e6',
    hitFlashDuration: 0.08,
  },
  weaver: {
    type: 'weaver',
    width: 34,
    height: 28,
    hp: 2,
    speed: 185,
    amplitude: 56,
    frequency: 3.2,
    score: 200,
    color: '#fbbf24',
    accent: '#fef3c7',
    hitFlashDuration: 0.08,
  },
  shooter: {
    type: 'shooter',
    width: 44,
    height: 34,
    hp: 4,
    speed: 120,
    stopX: 730,
    fireCooldown: 1.85,
    initialFireDelay: 0.85,
    score: 350,
    color: '#c084fc',
    accent: '#f3e8ff',
    hitFlashDuration: 0.08,
  },
};

export const BOSSES = {
  vanguard: {
    type: 'vanguard',
    name: 'CRIMSON VANGUARD',
    nameZh: '赤蝕先鋒艦',
    width: 92,
    height: 68,
    hp: 28,
    score: 1500,
    targetX: 748,
    enterDuration: 1.7,
    deathDuration: 1.4,
    attackCooldown: 2.0,
    chargeDuration: 0.65,
    beamDuration: 0,
    beamHeight: 0,
    moveSpeed: 105,
    bulletSpeed: 285,
    color: '#fb7185',
    secondary: '#be123c',
    accent: '#ffe4e6',
  },
  prism: {
    type: 'prism',
    name: 'AMBER PRISM',
    nameZh: '琥珀稜鏡核心',
    width: 88,
    height: 88,
    hp: 36,
    score: 2200,
    targetX: 752,
    enterDuration: 1.7,
    deathDuration: 1.4,
    attackCooldown: 2.2,
    chargeDuration: 0.72,
    beamDuration: 0.68,
    beamHeight: 34,
    moveSpeed: 92,
    bulletSpeed: 265,
    color: '#fbbf24',
    secondary: '#b45309',
    accent: '#fef3c7',
  },
  dreadnought: {
    type: 'dreadnought',
    name: 'ECLIPSE OVERLORD',
    nameZh: '赤蝕星門母艦',
    width: 112,
    height: 92,
    hp: 46,
    score: 3000,
    targetX: 734,
    enterDuration: 1.85,
    deathDuration: 1.6,
    attackCooldown: 2.1,
    chargeDuration: 0.75,
    beamDuration: 0.72,
    beamHeight: 42,
    moveSpeed: 78,
    bulletSpeed: 285,
    color: '#c084fc',
    secondary: '#6b21a8',
    accent: '#f3e8ff',
  },
};

export const JUICE = {
  PLAYER_HIT_SHAKE_DURATION: 0.25,
  PLAYER_HIT_SHAKE_INTENSITY: 7,
  ENEMY_EXPLOSION_PARTICLES: 16,
  PLAYER_HIT_PARTICLES: 18,
  HIT_SPARK_PARTICLES: 5,
  PARTICLE_MIN_SPEED: 60,
  PARTICLE_MAX_SPEED: 240,
  PARTICLE_MIN_LIFE: 0.22,
  PARTICLE_MAX_LIFE: 0.52,
};

export const WAVES = {
  MAX_WAVES: 3,
  BETWEEN_WAVE_DELAY: 1.6,
  BANNER_DURATION: 1.4,
  LOOP_CADENCE_FACTOR: 0.86,
  MIN_CADENCE_FACTOR: 0.45,
};

export const CUTSCENE = {
  INTRO_DURATION: 8.2,
  OUTRO_DURATION: 8.4,
  SKIP_LOCK: 0.45,
  GATE_X: 760,
  GATE_Y: 266,
  GATE_RADIUS: 84,
};

export const STORAGE_KEYS = {
  HIGH_SCORE: 'side_scroller_shmup_high_score_v1',
};

// v2 Extension Hooks (unused in v1)
export const V2_HOOKS = {
  WEAPONS: {
    DEFAULT: 'pulse',
    // spread, laser, missile
  },
  ENABLE_POWERUPS: false,
  ENABLE_BOSSES: false,
};
