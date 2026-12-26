// Web Audio API procedural retro SFX with mute toggle (M).

let audioCtx = null;
let noiseBuffer = null;
let muted = false;

export function initAudio() {
  try {
    if (!audioCtx) {
      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      audioCtx = new AudioContextClass();
      noiseBuffer = createNoiseBuffer(audioCtx);
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  } catch {
    // Ignore Web Audio initialization errors
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function createNoiseBuffer(ctx) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.5));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function canPlay() {
  return !muted && audioCtx && audioCtx.state === 'running';
}

export function playShoot() {
  if (!canPlay()) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = 'square';
  osc.frequency.setValueAtTime(720, now);
  osc.frequency.exponentialRampToValueAtTime(240, now + 0.075);

  gain.gain.setValueAtTime(0.06, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(now);
  osc.stop(now + 0.08);
}

export function playEnemyHit() {
  if (!canPlay()) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(420, now);
  osc.frequency.exponentialRampToValueAtTime(160, now + 0.05);

  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(now);
  osc.stop(now + 0.055);
}

export function playExplosion() {
  if (!canPlay()) return;
  const now = audioCtx.currentTime;

  if (noiseBuffer) {
    const noise = audioCtx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, now);
    filter.frequency.exponentialRampToValueAtTime(120, now + 0.28);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);

    noise.start(now);
    noise.stop(now + 0.29);
  }

  const sub = audioCtx.createOscillator();
  const subGain = audioCtx.createGain();
  sub.type = 'sawtooth';
  sub.frequency.setValueAtTime(140, now);
  sub.frequency.exponentialRampToValueAtTime(42, now + 0.24);

  subGain.gain.setValueAtTime(0.1, now);
  subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

  sub.connect(subGain);
  subGain.connect(audioCtx.destination);

  sub.start(now);
  sub.stop(now + 0.25);
}

export function playPlayerHurt() {
  if (!canPlay()) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(220, now);
  osc.frequency.linearRampToValueAtTime(95, now + 0.22);

  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(now);
  osc.stop(now + 0.23);
}

export function playStart() {
  if (!canPlay()) return;
  const now = audioCtx.currentTime;
  const notes = [330, 440, 660];
  notes.forEach((freq, idx) => {
    const t = now + idx * 0.055;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.06, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + 0.085);
  });
}

export function playGameOver() {
  if (!canPlay()) return;
  const now = audioCtx.currentTime;
  const notes = [330, 262, 196, 131];
  notes.forEach((freq, idx) => {
    const t = now + idx * 0.11;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + 0.15);
  });
}

export function playVictory() {
  if (!canPlay()) return;
  const now = audioCtx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    const t = now + idx * 0.1;
    const dur = idx === notes.length - 1 ? 0.36 : 0.12;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.07, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  });
}

export function playPowerUp(level = 1) {
  if (!canPlay()) return;
  const now = audioCtx.currentTime;
  const base = 440 + (level - 1) * 110;
  const notes = [base, base * 1.25, base * 1.5];
  notes.forEach((freq, idx) => {
    const t = now + idx * 0.045;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + 0.095);
  });
}

export function playBomb() {
  if (!canPlay()) return;
  const now = audioCtx.currentTime;

  // Heavy shockwave noise blast
  if (noiseBuffer) {
    const noise = audioCtx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(90, now + 0.5);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);

    noise.start(now);
    noise.stop(now + 0.5);
  }

  // Deep sub-bass drop
  const sub = audioCtx.createOscillator();
  const subGain = audioCtx.createGain();
  sub.type = 'sawtooth';
  sub.frequency.setValueAtTime(180, now);
  sub.frequency.exponentialRampToValueAtTime(32, now + 0.55);

  subGain.gain.setValueAtTime(0.18, now);
  subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

  sub.connect(subGain);
  subGain.connect(audioCtx.destination);
  sub.start(now);
  sub.stop(now + 0.56);

  // Rising nova energy sweep
  const sweep = audioCtx.createOscillator();
  const sweepGain = audioCtx.createGain();
  sweep.type = 'triangle';
  sweep.frequency.setValueAtTime(280, now);
  sweep.frequency.exponentialRampToValueAtTime(1180, now + 0.28);

  sweepGain.gain.setValueAtTime(0.1, now);
  sweepGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

  sweep.connect(sweepGain);
  sweepGain.connect(audioCtx.destination);
  sweep.start(now);
  sweep.stop(now + 0.35);
}

export function playAlarm() {
  if (!canPlay()) return;
  const now = audioCtx.currentTime;
  [0, 0.24].forEach((offset) => {
    const t = now + offset;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(620, t);
    osc.frequency.linearRampToValueAtTime(440, t + 0.15);
    gain.gain.setValueAtTime(0.07, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + 0.17);
  });
}

export function playWarp() {
  if (!canPlay()) return;
  const now = audioCtx.currentTime;

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(240, now);
  osc.frequency.exponentialRampToValueAtTime(1320, now + 0.48);
  gain.gain.setValueAtTime(0.11, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.5);

  const harmonic = audioCtx.createOscillator();
  const hGain = audioCtx.createGain();
  harmonic.type = 'sine';
  harmonic.frequency.setValueAtTime(480, now);
  harmonic.frequency.exponentialRampToValueAtTime(1760, now + 0.48);
  hGain.gain.setValueAtTime(0.06, now);
  hGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
  harmonic.connect(hGain);
  hGain.connect(audioCtx.destination);
  harmonic.start(now);
  harmonic.stop(now + 0.5);
}

export function playGateRestore() {
  if (!canPlay()) return;
  const now = audioCtx.currentTime;
  const notes = [392, 493.88, 587.33, 783.99];
  notes.forEach((freq, idx) => {
    const t = now + idx * 0.07;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.07, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + 0.47);
  });
}

export function playBossWarning() {
  if (!canPlay()) return;
  const now = audioCtx.currentTime;
  [0, 0.32, 0.64].forEach((offset) => {
    const t = now + offset;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.linearRampToValueAtTime(360, t + 0.19);
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + 0.21);
  });
}

export function playBossBeam() {
  if (!canPlay()) return;
  const now = audioCtx.currentTime;

  const bass = audioCtx.createOscillator();
  const bGain = audioCtx.createGain();
  bass.type = 'sawtooth';
  bass.frequency.setValueAtTime(150, now);
  bass.frequency.exponentialRampToValueAtTime(95, now + 0.62);
  bGain.gain.setValueAtTime(0.12, now);
  bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
  bass.connect(bGain);
  bGain.connect(audioCtx.destination);
  bass.start(now);
  bass.stop(now + 0.64);

  const mid = audioCtx.createOscillator();
  const mGain = audioCtx.createGain();
  mid.type = 'triangle';
  mid.frequency.setValueAtTime(440, now);
  mid.frequency.exponentialRampToValueAtTime(220, now + 0.62);
  mGain.gain.setValueAtTime(0.07, now);
  mGain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
  mid.connect(mGain);
  mGain.connect(audioCtx.destination);
  mid.start(now);
  mid.stop(now + 0.64);
}
