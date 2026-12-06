import { getState } from "./store";

/** Sonidos generados con WebAudio (sin archivos: sin licencias ni descargas). */
let ctx: AudioContext | null = null;

function tone(freq: number, dur: number, type: OscillatorType = "sine", vol = 0.08, delay = 0) {
  if (!getState().settings.sound) return;
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  } catch {
    /* sin audio */
  }
}

export function vibrate(pattern: number | number[]) {
  if (getState().settings.vibrate && "vibrate" in navigator) navigator.vibrate(pattern);
}

export const fx = {
  move() {
    tone(220, 0.07, "triangle", 0.1);
  },
  capture() {
    tone(160, 0.12, "sawtooth", 0.07);
    vibrate(15);
  },
  check() {
    tone(520, 0.1, "square", 0.05);
    tone(660, 0.12, "square", 0.05, 0.1);
    vibrate([20, 30, 20]);
  },
  good() {
    tone(523, 0.1, "sine", 0.1);
    tone(784, 0.18, "sine", 0.1, 0.09);
    vibrate(20);
  },
  bad() {
    tone(180, 0.22, "sawtooth", 0.06);
    vibrate([40, 40, 40]);
  },
  win() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, "sine", 0.1, i * 0.1));
    vibrate([30, 40, 30, 40, 80]);
  },
};
