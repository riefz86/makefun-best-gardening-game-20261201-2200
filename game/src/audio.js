// Sunny Acres — tiny sounds, made with the Web Audio API, no audio files at all.
// One job only: bleeps. A short blip for planting, a splash for watering, a happy
// arpeggio for selling, a soft thud when something is denied.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, at, dur, type = 'sine', gain = 0.12) {
    const ac = ensure();
    if (!ac || muted) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, ac.currentTime + at);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + at + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(ac.currentTime + at);
    osc.stop(ac.currentTime + at + dur);
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    plant() {
      tone(320, 0, 0.12, 'triangle');
      tone(480, 0.07, 0.12, 'triangle');
    },
    water() {
      tone(900, 0, 0.08, 'sine', 0.06);
      tone(700, 0.06, 0.08, 'sine', 0.06);
      tone(500, 0.12, 0.1, 'sine', 0.06);
    },
    harvest() {
      tone(523, 0, 0.1, 'triangle');
      tone(659, 0.08, 0.1, 'triangle');
      tone(784, 0.16, 0.14, 'triangle');
    },
    sell() {
      tone(784, 0, 0.1, 'square', 0.05);
      tone(988, 0.09, 0.1, 'square', 0.05);
      tone(1319, 0.18, 0.16, 'square', 0.05);
    },
    denied() {
      tone(180, 0, 0.12, 'sawtooth', 0.05);
    },
    day() {
      tone(392, 0, 0.12, 'sine');
      tone(523, 0.1, 0.16, 'sine');
    },
  };
}
