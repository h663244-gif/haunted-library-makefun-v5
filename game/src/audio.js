// WebAudio oscillator sounds only — no audio files, no network.
// One job: the library's own small sounds: page, footstep, ghost, door.
export function createAudio() {
  let ctx = null;
  let enabled = true;

  function ensure() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freqFrom, freqTo, seconds, type, gainValue, delay) {
    if (!enabled) return;
    const ac = ensure();
    if (!ac) return;
    const start = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), start + seconds);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  return {
    unlock() {
      ensure();
    },
    toggle() {
      enabled = !enabled;
      return enabled;
    },
    click() {
      tone(660, 520, 0.07, 'triangle', 0.08);
    },
    step() {
      tone(210, 160, 0.06, 'sine', 0.05);
    },
    bump() {
      tone(120, 70, 0.12, 'sine', 0.12);
    },
    page() {
      tone(1400, 900, 0.14, 'triangle', 0.07);
      tone(1900, 1300, 0.12, 'sine', 0.05, 0.05);
    },
    bookmark() {
      tone(880, 1320, 0.12, 'triangle', 0.07);
    },
    ghost() {
      tone(520, 130, 0.55, 'sine', 0.14);
      tone(780, 190, 0.5, 'triangle', 0.06, 0.06);
    },
    sealed() {
      tone(180, 140, 0.2, 'square', 0.05);
    },
    hint() {
      tone(520, 780, 0.16, 'sine', 0.07);
    },
    win() {
      tone(523, 523, 0.16, 'triangle', 0.1);
      tone(659, 659, 0.16, 'triangle', 0.1, 0.14);
      tone(784, 784, 0.22, 'triangle', 0.1, 0.28);
      tone(1047, 1047, 0.3, 'triangle', 0.1, 0.42);
    },
  };
}
