import { CANVAS, WAVES } from './config.js?v=10';

const WAVE_BOSS_ORDER = ['vanguard', 'prism', 'dreadnought'];

// Pure wave timeline data (Waves 1-3). Wave 4+ loops Waves 1-3 with faster spawn cadence.
const WAVE_TEMPLATES = [
  // Wave 1: Scouts & introductory Weavers
  [
    { time: 0.4, type: 'scout', y: 140 },
    { time: 0.9, type: 'scout', y: 270 },
    { time: 1.4, type: 'scout', y: 400 },
    { time: 2.3, type: 'scout', y: 190 },
    { time: 2.6, type: 'scout', y: 340 },
    { time: 3.6, type: 'weaver', y: 220, options: { phase: 0 } },
    { time: 4.1, type: 'weaver', y: 320, options: { phase: Math.PI } },
    { time: 5.2, type: 'scout', y: 120 },
    { time: 5.5, type: 'scout', y: 260 },
    { time: 5.8, type: 'scout', y: 410 },
    { time: 6.8, type: 'weaver', y: 270, options: { phase: 0.5 } },
  ],
  // Wave 2: Weaver formations + first Shooters
  [
    { time: 0.4, type: 'weaver', y: 160, options: { phase: 0 } },
    { time: 0.7, type: 'weaver', y: 360, options: { phase: Math.PI } },
    { time: 1.8, type: 'shooter', y: 160, options: { stopX: 740 } },
    { time: 2.5, type: 'scout', y: 270 },
    { time: 2.9, type: 'scout', y: 340 },
    { time: 3.8, type: 'weaver', y: 200, options: { phase: 0 } },
    { time: 4.1, type: 'weaver', y: 280, options: { phase: 1.2 } },
    { time: 4.4, type: 'weaver', y: 360, options: { phase: 2.4 } },
    { time: 5.6, type: 'shooter', y: 370, options: { stopX: 710 } },
    { time: 6.4, type: 'scout', y: 130 },
    { time: 6.8, type: 'scout', y: 230 },
    { time: 7.2, type: 'scout', y: 430 },
  ],
  // Wave 3: Mixed assault with dual Shooters & flanking Scouts
  [
    { time: 0.4, type: 'shooter', y: 140, options: { stopX: 750 } },
    { time: 0.7, type: 'shooter', y: 390, options: { stopX: 750 } },
    { time: 1.6, type: 'scout', y: 210 },
    { time: 1.9, type: 'scout', y: 270 },
    { time: 2.2, type: 'scout', y: 330 },
    { time: 3.2, type: 'weaver', y: 170, options: { phase: 0 } },
    { time: 3.6, type: 'weaver', y: 270, options: { phase: Math.PI * 0.66 } },
    { time: 4.0, type: 'weaver', y: 370, options: { phase: Math.PI * 1.33 } },
    { time: 5.1, type: 'shooter', y: 265, options: { stopX: 690 } },
    { time: 5.8, type: 'scout', y: 110 },
    { time: 6.1, type: 'scout', y: 430 },
    { time: 6.6, type: 'weaver', y: 210, options: { phase: 0.4 } },
    { time: 7.0, type: 'weaver', y: 330, options: { phase: 2.1 } },
  ],
];

export function createWaveScheduler() {
  const state = {
    waveNumber: 1,
    waveElapsed: 0,
    spawnIndex: 0,
    betweenWaveTimer: 0,
    waitingForNextWave: false,
    bossSpawned: false,
    completed: false,
    bannerTimer: WAVES.BANNER_DURATION,
  };

  function getTemplateAndScale(waveNum) {
    const templateIndex = (waveNum - 1) % WAVE_TEMPLATES.length;
    const loopCount = Math.floor((waveNum - 1) / WAVE_TEMPLATES.length);
    const cadenceScale = Math.max(
      WAVES.MIN_CADENCE_FACTOR,
      Math.pow(WAVES.LOOP_CADENCE_FACTOR, loopCount)
    );
    return {
      events: WAVE_TEMPLATES[templateIndex],
      cadenceScale,
      loopCount,
    };
  }

  return {
    get waveNumber() {
      return state.waveNumber;
    },
    get maxWaves() {
      return WAVES.MAX_WAVES;
    },
    get isCompleted() {
      return state.completed;
    },
    get bannerTimer() {
      return state.bannerTimer;
    },

    reset() {
      state.waveNumber = 1;
      state.waveElapsed = 0;
      state.spawnIndex = 0;
      state.betweenWaveTimer = 0;
      state.waitingForNextWave = false;
      state.bossSpawned = false;
      state.completed = false;
      state.bannerTimer = WAVES.BANNER_DURATION;
    },

    update(dt, activeEnemyCount, hasActiveBoss = false) {
      if (state.completed) {
        return [];
      }

      if (state.bannerTimer > 0) {
        state.bannerTimer = Math.max(0, state.bannerTimer - dt);
      }

      if (state.waitingForNextWave) {
        state.betweenWaveTimer -= dt;
        if (state.betweenWaveTimer <= 0) {
          state.waveNumber += 1;
          state.waveElapsed = 0;
          state.spawnIndex = 0;
          state.waitingForNextWave = false;
          state.bossSpawned = false;
          state.bannerTimer = WAVES.BANNER_DURATION;
        }
        return [];
      }

      state.waveElapsed += dt;
      const { events, cadenceScale, loopCount } = getTemplateAndScale(
        state.waveNumber
      );

      const spawns = [];
      while (state.spawnIndex < events.length) {
        const evt = events[state.spawnIndex];
        if (state.waveElapsed >= evt.time * cadenceScale) {
          spawns.push({
            type: evt.type,
            x: CANVAS.WIDTH + 30,
            y: evt.y,
            options: {
              ...(evt.options || {}),
              speedMultiplier: 1 + Math.min(loopCount * 0.08, 0.35),
            },
          });
          state.spawnIndex += 1;
        } else {
          break;
        }
      }

      if (
        state.spawnIndex >= events.length &&
        spawns.length === 0 &&
        activeEnemyCount === 0
      ) {
        if (!state.bossSpawned) {
          state.bossSpawned = true;
          const bossType =
            WAVE_BOSS_ORDER[(state.waveNumber - 1) % WAVE_BOSS_ORDER.length];
          spawns.push({
            isBoss: true,
            type: bossType,
            waveNumber: state.waveNumber,
            loopCount,
          });
        } else if (!hasActiveBoss) {
          if (state.waveNumber >= (WAVES.MAX_WAVES || 10)) {
            state.completed = true;
          } else {
            state.waitingForNextWave = true;
            state.betweenWaveTimer = WAVES.BETWEEN_WAVE_DELAY;
          }
        }
      }

      return spawns;
    },
  };
}
