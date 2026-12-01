// audio.js — procedural WebAudio only: shoot chirps, hit ticks,
// explosions, pickup arpeggios, boss alarms and a looping synth arpeggio.
// The AudioContext is created lazily on the first user gesture; in
// headless/screenshot mode the game simply stays silent.

export function makeAudio() {
  return {
    ctx: null,
    master: null,
    muted: false,
    musicTimer: 0,
    musicStep: 0,
    ready: false,
  };
}

export function initAudioOnGesture(audio) {
  if (audio.ready) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audio.ctx = new AC();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = 0.32;
    audio.master.connect(audio.ctx.destination);
    audio.ready = true;
  } catch {
    audio.ready = false;
  }
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.master) audio.master.gain.value = audio.muted ? 0 : 0.32;
  return audio.muted;
}

function tone(audio, freq, dur, type = 'square', vol = 0.2, slideTo = null, delay = 0) {
  if (!audio.ready || audio.muted) return;
  try {
    const t0 = audio.ctx.currentTime + delay;
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {
    // Audio must never break the game.
  }
}

export function sfxShoot(audio) {
  tone(audio, 880, 0.07, 'square', 0.08, 340);
}

export function sfxHitTick(audio) {
  tone(audio, 1500, 0.03, 'triangle', 0.06, 900);
}

export function sfxEnemyShatter(audio) {
  tone(audio, 320, 0.16, 'sawtooth', 0.14, 60);
  tone(audio, 1900, 0.08, 'square', 0.05, 700);
}

export function sfxExplosion(audio) {
  tone(audio, 140, 0.4, 'sawtooth', 0.3, 30);
  tone(audio, 70, 0.5, 'triangle', 0.28, 24);
}

export function sfxPickupArpeggio(audio) {
  tone(audio, 660, 0.09, 'triangle', 0.16);
  tone(audio, 880, 0.09, 'triangle', 0.16, null, 0.06);
  tone(audio, 1320, 0.14, 'triangle', 0.16, null, 0.12);
}

export function sfxGemChime(audio, streak = 0) {
  tone(audio, 1046 + Math.min(streak, 10) * 60, 0.07, 'sine', 0.12);
}

export function sfxDashWhoosh(audio) {
  tone(audio, 300, 0.16, 'sawtooth', 0.1, 1400);
}

export function sfxPlayerHurt(audio) {
  tone(audio, 220, 0.2, 'square', 0.22, 90);
}

export function sfxBossAlarm(audio) {
  tone(audio, 196, 0.22, 'sawtooth', 0.22);
  tone(audio, 196, 0.22, 'sawtooth', 0.22, null, 0.26);
  tone(audio, 147, 0.34, 'sawtooth', 0.22, null, 0.52);
}

export function sfxExtraLifeJingle(audio) {
  const notes = [523, 659, 784, 1046, 784, 1046];
  notes.forEach((n, i) => tone(audio, n, 0.13, 'triangle', 0.18, null, i * 0.09));
}

export function sfxUpgradeFanfare(audio) {
  tone(audio, 440, 0.12, 'triangle', 0.16);
  tone(audio, 659, 0.12, 'triangle', 0.16, null, 0.08);
  tone(audio, 880, 0.2, 'triangle', 0.18, null, 0.16);
}

export function sfxGameOver(audio) {
  tone(audio, 392, 0.3, 'triangle', 0.2);
  tone(audio, 311, 0.3, 'triangle', 0.2, null, 0.28);
  tone(audio, 233, 0.6, 'triangle', 0.22, null, 0.56);
}

export function sfxGraze(audio) {
  tone(audio, 2100, 0.04, 'sine', 0.07, 2600);
}

const MUSIC_SCALE = [220, 261.6, 329.6, 392, 440, 523.3, 659.3, 784];
const MUSIC_PATTERN = [0, 2, 4, 7, 4, 2, 5, 4, 0, 2, 4, 7, 6, 4, 2, 1];

export function updateMusic(audio, dt, playing) {
  if (!audio.ready || audio.muted || !playing) return;
  audio.musicTimer -= dt;
  if (audio.musicTimer <= 0) {
    audio.musicTimer = 0.21;
    const note = MUSIC_SCALE[MUSIC_PATTERN[audio.musicStep % MUSIC_PATTERN.length]];
    tone(audio, note, 0.18, 'triangle', 0.07);
    if (audio.musicStep % 8 === 0) tone(audio, note / 2, 0.5, 'sine', 0.09);
    audio.musicStep++;
  }
}
