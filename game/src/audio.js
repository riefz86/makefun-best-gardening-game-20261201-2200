// Sunny Acres — tiny sounds, made with the Web Audio API, no audio files at all.
// One job only: bleeps. A short blip for planting, a splash for watering, a happy
// arpeggio for selling, a soft thud when something is denied, and a little
// fanfare when a season goal lands or the game ends.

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

  function arpeggio(notes, step = 0.09, type = 'triangle', gain = 0.12) {
    notes.forEach((freq, i) => tone(freq, i * step, 0.16, type, gain));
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
      arpeggio([523, 659, 784], 0.08);
    },
    golden() {
      arpeggio([523, 659, 784, 1047], 0.07, 'triangle', 0.14);
    },
    sell() {
      arpeggio([784, 988, 1319], 0.09, 'square', 0.05);
    },
    goal() {
      arpeggio([523, 659, 784, 1047, 1319], 0.08, 'square', 0.06);
    },
    compost() {
      tone(220, 0, 0.1, 'triangle');
      tone(180, 0.08, 0.14, 'triangle');
    },
    pest() {
      tone(140, 0, 0.1, 'sawtooth', 0.04);
      tone(110, 0.08, 0.12, 'sawtooth', 0.04);
    },
    day() {
      tone(392, 0, 0.12, 'sine');
      tone(523, 0.1, 0.16, 'sine');
    },
    over() {
      arpeggio([392, 330, 262, 196], 0.16, 'sine', 0.1);
    },
    denied() {
      tone(180, 0, 0.12, 'sawtooth', 0.05);
    },
  };
}
