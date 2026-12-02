// Sunny Acres — tiny Web Audio bleeps, no sound files.
// Everything is synthesized, so the game ships zero audio assets.

let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function audio() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type, vol, when = 0) {
  const ac = audio();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, ac.currentTime + when);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + when + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(ac.currentTime + when);
    osc.stop(ac.currentTime + when + dur + 0.02);
  } catch {
    // Sound is garnish; a blocked AudioContext must never break the game.
  }
}

export const sfx = {
  plant() { tone(420, 0.09, 'triangle', 0.12); tone(640, 0.1, 'triangle', 0.1, 0.06); },
  water() { tone(900, 0.16, 'sine', 0.08); tone(700, 0.18, 'sine', 0.06, 0.07); },
  harvest() { tone(520, 0.1, 'triangle', 0.12); tone(780, 0.12, 'triangle', 0.12, 0.07); tone(1040, 0.14, 'triangle', 0.1, 0.14); },
  coin() { tone(880, 0.08, 'square', 0.06); tone(1320, 0.16, 'square', 0.06, 0.07); },
  shovel() { tone(220, 0.08, 'sawtooth', 0.07); tone(160, 0.1, 'sawtooth', 0.06, 0.05); },
  error() { tone(180, 0.14, 'square', 0.07); },
  day() { tone(392, 0.1, 'triangle', 0.09); tone(523, 0.12, 'triangle', 0.09, 0.08); },
  over() {
    tone(523, 0.16, 'triangle', 0.1);
    tone(659, 0.16, 'triangle', 0.1, 0.14);
    tone(784, 0.28, 'triangle', 0.12, 0.28);
  },
};
