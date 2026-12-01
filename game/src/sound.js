// WebAudio synthesized sound effects only. No audio files, no network.
// Every call is safe when audio is unavailable: it simply does nothing.
export function createSound() {
  return { ctx: null, muted: false, unlocked: false };
}

function ensureContext(sound) {
  if (sound.ctx) return sound.ctx;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    sound.ctx = new AudioContext();
  } catch (err) {
    sound.ctx = null;
  }
  return sound.ctx;
}

export function unlockSound(sound) {
  const ctx = ensureContext(sound);
  if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
  sound.unlocked = true;
}

function tone(sound, freq, start, dur, type, vol) {
  if (sound.muted) return;
  const ctx = ensureContext(sound);
  if (!ctx || !sound.unlocked) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime + start);
    gain.gain.exponentialRampToValueAtTime(vol || 0.12, ctx.currentTime + start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + start);
    osc.stop(ctx.currentTime + start + dur + 0.05);
  } catch (err) {
    // Sound never blocks play.
  }
}

function noiseBurst(sound, dur, vol) {
  if (sound.muted) return;
  const ctx = ensureContext(sound);
  if (!ctx || !sound.unlocked) return;
  try {
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 3200;
    const gain = ctx.createGain();
    gain.gain.value = vol || 0.08;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  } catch (err) {
    // Sound never blocks play.
  }
}

export function playPlant(sound) {
  tone(sound, 520, 0, 0.12, "sine", 0.14);
  tone(sound, 780, 0.05, 0.14, "sine", 0.1);
}

export function playWater(sound) {
  noiseBurst(sound, 0.35, 0.07);
  tone(sound, 880, 0, 0.2, "sine", 0.05);
  tone(sound, 1174, 0.12, 0.2, "sine", 0.05);
}

export function playHarvest(sound) {
  tone(sound, 659, 0, 0.12, "triangle", 0.14);
  tone(sound, 880, 0.08, 0.12, "triangle", 0.14);
  tone(sound, 1318, 0.16, 0.22, "triangle", 0.12);
}

export function playCoin(sound) {
  tone(sound, 1568, 0, 0.1, "square", 0.05);
  tone(sound, 2093, 0.07, 0.16, "square", 0.04);
}

export function playDay(sound) {
  tone(sound, 523, 0, 0.16, "triangle", 0.12);
  tone(sound, 659, 0.14, 0.16, "triangle", 0.12);
  tone(sound, 784, 0.28, 0.3, "triangle", 0.12);
}

export function playWeed(sound) {
  noiseBurst(sound, 0.12, 0.1);
  tone(sound, 300, 0, 0.1, "sawtooth", 0.05);
}

export function playDeny(sound) {
  tone(sound, 180, 0, 0.12, "square", 0.05);
}

export function toggleMute(sound) {
  sound.muted = !sound.muted;
  return sound.muted;
}
