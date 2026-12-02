// WebAudio synth SFX only. No audio files. Safe no-op when audio is unavailable.
let ac = null;
let muted = false;

function ensure() {
  if (ac) return ac;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
  } catch (e) {
    ac = null;
  }
  return ac;
}

function tone(freq, dur, type, gain, delay, slideTo) {
  const a = ensure();
  if (!a || muted) return;
  try {
    const t0 = a.currentTime + (delay || 0);
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(a.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  } catch (e) {
    // Sound must never block play.
  }
}

function noise(dur, gain, delay) {
  const a = ensure();
  if (!a || muted) return;
  try {
    const t0 = a.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(a.sampleRate * dur));
    const buf = a.createBuffer(1, len, a.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.createBufferSource();
    src.buffer = buf;
    const g = a.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(g);
    g.connect(a.destination);
    src.start(t0);
  } catch (e) {
    // Sound must never block play.
  }
}

export const sound = {
  get muted() {
    return muted;
  },
  toggleMute() {
    muted = !muted;
    return muted;
  },
  plant() {
    tone(520, 0.08, "sine", 0.1);
    tone(780, 0.08, "sine", 0.08, 0.05);
  },
  water() {
    noise(0.25, 0.05);
    tone(1200, 0.15, "sine", 0.04, 0, 900);
  },
  harvest() {
    tone(660, 0.1, "triangle", 0.12);
    tone(880, 0.12, "triangle", 0.12, 0.08);
  },
  coin() {
    tone(1320, 0.08, "sine", 0.08);
    tone(1760, 0.1, "sine", 0.07, 0.06);
  },
  day() {
    tone(523, 0.12, "triangle", 0.1);
    tone(659, 0.12, "triangle", 0.1, 0.1);
    tone(784, 0.18, "triangle", 0.1, 0.2);
  },
  weed() {
    noise(0.08, 0.08);
    tone(300, 0.06, "square", 0.05);
  },
  golden() {
    tone(1046, 0.12, "sine", 0.12, 0, 1568);
    tone(2093, 0.08, "sine", 0.07, 0.05);
  },
  thumb() {
    const notes = [523, 659, 784];
    for (let i = 0; i < notes.length; i++) {
      tone(notes[i], 0.12, "triangle", 0.12, i * 0.08);
    }
  },
  pest() {
    tone(140, 0.15, "sawtooth", 0.06);
    noise(0.1, 0.06);
  },
  deny() {
    tone(180, 0.1, "square", 0.05);
  },
};
