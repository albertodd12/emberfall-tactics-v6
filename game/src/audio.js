// audio.js — tiny WebAudio synth: bow, blade, bell, nova and UI blips. No files.
let ctx = null;
export let soundOn = true;
export function toggleSound() { soundOn = !soundOn; return soundOn; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  if (!soundOn) return;
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), a.currentTime + dur);
  g.gain.setValueAtTime(gain, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
}
export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.05),
  move: () => tone(330, 0.09, 'sine', 0.04, 120),
  bow: () => tone(900, 0.16, 'sawtooth', 0.03, -620),
  blade: () => tone(1400, 0.1, 'square', 0.025, -900),
  hit: () => tone(150, 0.14, 'triangle', 0.1, -70),
  miss: () => tone(520, 0.12, 'sine', 0.04, 260),
  nova: () => { tone(90, 0.4, 'sawtooth', 0.09, 240); tone(720, 0.3, 'triangle', 0.05, -400); },
  heal: () => { tone(523, 0.18, 'sine', 0.06); setTimeout(() => tone(784, 0.22, 'sine', 0.06), 90); },
  bell: () => { tone(392, 0.9, 'sine', 0.1); tone(587, 0.7, 'sine', 0.05); tone(1175, 0.4, 'sine', 0.03); },
  turn: () => tone(440, 0.1, 'triangle', 0.05, 110),
};
