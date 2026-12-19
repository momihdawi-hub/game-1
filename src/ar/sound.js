// All sound is made here, so there are no files to license.
let ac, hum, gain;
export function start() {
  if (ac) return ac.resume();
  ac = new (window.AudioContext || window.webkitAudioContext)(); gain = ac.createGain(); gain.gain.value = 0;
  hum = ac.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 70; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; hum.connect(f).connect(gain).connect(ac.destination); hum.start();
}
export function sleep(on) { if (on) ac?.suspend(); else ac?.resume(); }
export function engine(on, speed) { if (!ac) return; const t = ac.currentTime; gain.gain.setTargetAtTime(on ? 0.05 : 0, t, 0.15); hum.frequency.setTargetAtTime(68 + speed * 38, t, 0.12); }
export function beep(f, t = 0.12, v = 0.12, to = f, at = 0) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + at; o.type = 'triangle'; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(to, n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.001, n + t); o.connect(g).connect(ac.destination); o.start(n); o.stop(n + t); }
function noise(at, len, v, freq) { const n = ac.createBufferSource(), b = ac.createBuffer(1, Math.ceil(ac.sampleRate * len), ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; n.buffer = b; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; const g = ac.createGain(); g.gain.value = v; n.connect(f).connect(g).connect(ac.destination); n.start(ac.currentTime + at); }
export function landed(r) {
  if (!ac) return;
  if (r.crash) { noise(0, 0.5, 0.9, 260); beep(300, 0.5, 0.15, 70); return; }
  noise(0, 0.16, 0.35, 1900); [523, 659, 784].slice(0, r.stars).forEach((f, i) => beep(f, 0.2, 0.14, f, 0.25 + i * 0.16));
  if (r.stars === 3) for (let i = 0; i < 70; i++) noise(0.7 + Math.random() * 1.9, 0.03, 0.22, 900 + Math.random() * 1400); // the passengers clap
}
