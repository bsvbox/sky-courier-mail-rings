// Procedural sound: engine hum, ring chime, landing thud. No audio files.
let ctx = null, engine = null, engineGain = null;
export function startAudio() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engine = ctx.createOscillator(); engine.type = 'sawtooth';
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(filter).connect(engineGain).connect(ctx.destination);
    engine.start();
  } catch { ctx = null; }
}
export function engineSound(throttle, speed) {
  if (!ctx || !engine) return;
  engine.frequency.value = 52 + throttle * 88 + speed * 0.35;
  engineGain.gain.value = 0.015 + throttle * 0.05;
}
function tone(freq, dur, type = 'sine', gain = 0.12, when = 0) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  const t = ctx.currentTime + when;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
}
export function ringChime(combo) { tone(660 + combo * 60, 0.25); tone(990 + combo * 60, 0.35, 'sine', 0.1, 0.08); }
export function thud() { tone(70, 0.4, 'triangle', 0.25); }
export function fanfare() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, 'triangle', 0.14, i * 0.13)); }
export function stallBeep() { tone(1180, 0.12, 'square', 0.05); }
