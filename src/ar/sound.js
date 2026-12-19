// All sound is made here, so there are no files to license.
// The flying sound is the one of the house game; if that file is missing, the spare in src/sound.js.
const maker = import('../../content/sounds.js').then((m) => m.create).catch(() => import('../sound.js').then((m) => m.make)).catch(() => null);
let ac, kit = null, where = null;
// Louder than in the house game: there is no music here, and the plane can be in another room.
/** Call it inside the tap: iPhones allow sound only then. */
export function start() {
  if (ac) return ac.resume();
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A();
  maker.then((make) => { if (make) { const out = ac.createGain(); out.gain.value = 3; out.connect(ac.destination); kit = make(ac, out); if (where) kit.place?.(where); } }).catch((e) => console.warn('Sound:', e.message));
}
export function sleep(on) { if (on) ac?.suspend(); else ac?.resume(); }
/** power 0..1 (0 is silence), speed 0..1, { type, climb -1..1, turn -1..1 }. The old call engine(true, metres a second) still works. */
export function engine(power, speed, more) { if (typeof power === 'boolean') { power = power ? 0.6 : 0; speed /= 3.5; } kit?.engine(power, speed, more); }
/** Where the plane is: { pan -1..1, distance in metres, muffled 0..1 }. */
export function place(at) { where = at; kit?.place?.(at); }
export function beep(f, t = 0.12, v = 0.12, to = f, at = 0) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + at; o.type = 'triangle'; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(to, n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.001, n + t); o.connect(g).connect(ac.destination); o.start(n); o.stop(n + t); }
function noise(at, len, v, freq) { const n = ac.createBufferSource(), b = ac.createBuffer(1, Math.ceil(ac.sampleRate * len), ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; n.buffer = b; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; const g = ac.createGain(); g.gain.value = v; n.connect(f).connect(g).connect(ac.destination); n.start(ac.currentTime + at); }
export function landed(r) {
  if (!ac) return;
  if (r.crash) { noise(0, 0.5, 0.9, 260); beep(300, 0.5, 0.15, 70); return; }
  noise(0, 0.16, 0.35, 1900); [523, 659, 784].slice(0, r.stars).forEach((f, i) => beep(f, 0.2, 0.14, f, 0.25 + i * 0.16));
  if (r.stars === 3) for (let i = 0; i < 70; i++) noise(0.7 + Math.random() * 1.9, 0.03, 0.22, 900 + Math.random() * 1400); // the passengers clap
}
