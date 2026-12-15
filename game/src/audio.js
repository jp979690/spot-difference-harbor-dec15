// audio.js — tiny WebAudio chimes, no files, no network.
// A soft two-note find, a low buzz for a wrong click, and a
// little harbour-bell arpeggio when a level is complete.

let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = "sine", gain = 0.12) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t = ac.currentTime + start;
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(gain, t + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export function playFound(combo = 0) {
  const base = 660 + Math.min(combo, 6) * 60;
  tone(base, 0, 0.28);
  tone(base * 1.5, 0.09, 0.36);
}

export function playWrong() {
  tone(160, 0, 0.22, "triangle", 0.1);
  tone(120, 0.05, 0.26, "triangle", 0.08);
}

export function playHint() {
  tone(1180, 0, 0.3, "sine", 0.07);
  tone(1560, 0.12, 0.34, "sine", 0.06);
}

export function playWin() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.5, "sine", 0.11));
  tone(1318, 0.55, 0.8, "sine", 0.09);
}

export function playLose() {
  [392, 330, 262].forEach((f, i) => tone(f, i * 0.18, 0.45, "triangle", 0.09));
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}
