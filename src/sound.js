// All sound is made here, in code. content/sounds.js may replace `make` with the same shape.
// create(ac, out) → { play(name), engine(power 0..1, speed 0..1, { type, climb, turn }), music(on) }

export function make(ac, out) {
  const now = () => ac.currentTime;
  function tone(f0, f1, long, { type = 'sine', level = 0.2, at = 0 } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(), t = now() + at;
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + long);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    o.connect(g).connect(out); o.start(t); o.stop(t + long + 0.02);
  }
  const hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = hiss.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  function noise(f0, f1, long, level = 0.25, q = 0.8, at = 0) {
    const n = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), t = now() + at;
    n.buffer = hiss; n.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + long);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    n.connect(b).connect(g).connect(out); n.start(t); n.stop(t + long + 0.02);
  }
  const notes = (list, step, o) => list.forEach((f, i) => tone(f, f, step * 2.4, { type: 'triangle', level: 0.16, at: i * step, ...o }));
  const sounds = {
    takeoff: () => { noise(300, 1400, 0.9, 0.16); notes([392, 523, 659], 0.09); },
    'land-soft': () => { noise(700, 240, 0.28, 0.22); tone(150, 80, 0.2, { level: 0.22 }); },
    'land-hard': () => { noise(500, 120, 0.4, 0.4); tone(120, 45, 0.35, { level: 0.4 }); },
    bump: () => { tone(190, 70, 0.16, { type: 'triangle', level: 0.35 }); noise(900, 300, 0.1, 0.14); },
    ring: () => notes([784, 1175], 0.07),
    scoop: () => { noise(500, 2200, 0.5, 0.3, 1.4); tone(300, 700, 0.35, { level: 0.12 }); },
    splash: () => { noise(2400, 420, 0.8, 0.42, 0.6); noise(5000, 2600, 0.9, 0.12, 0.6, 0.15); },
    pickup: () => notes([523, 784], 0.08), drop: () => notes([659, 440], 0.09),
    star: () => notes([1047, 1568], 0.06), tap: () => tone(620, 820, 0.06, { level: 0.1 }),
    win: () => notes([523, 659, 784, 1047, 1319], 0.11, { level: 0.2 }),
  };

  // The spare engine: soft air in quick puffs. No steady tone, or it sounds like an insect.
  // The three real engines are in content/sounds.js.
  const air = ac.createBufferSource(), low = ac.createBiquadFilter(), puffs = ac.createGain(), beat = ac.createOscillator(), deep = ac.createGain(), hum = ac.createGain();
  air.buffer = hiss; air.loop = true; low.type = 'lowpass'; low.frequency.value = 400; hum.gain.value = 0; puffs.gain.value = 0.6; deep.gain.value = 0.4; beat.frequency.value = 24;
  air.connect(low).connect(puffs).connect(hum).connect(out); beat.connect(deep).connect(puffs.gain); air.start(); beat.start();

  // Music: a slow, light pattern, scheduled one bar ahead.
  const CHORDS = [[262, 330, 392, 494], [220, 262, 330, 392], [175, 262, 349, 440], [196, 294, 349, 494]], TUNE = [0, 2, 1, 3, 2, 1, 3, 2];
  let timer = 0, bar = 0, at = 0;
  const musicOut = ac.createGain(); musicOut.gain.value = 0.5; musicOut.connect(out);
  function pluck(f, t, level, long) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + long); o.connect(g).connect(musicOut); o.start(t); o.stop(t + long + 0.05); }
  function schedule() {
    if (at < now()) at = now() + 0.1;
    while (at < now() + 1.5) { const c = CHORDS[bar % 4]; pluck(c[0] / 2, at, 0.11, 2.2); TUNE.forEach((n, i) => { if ((i + bar * 3) % 5 !== 4) pluck(c[n] * (i === 5 ? 2 : 1), at + i * 0.28, 0.05, 0.6); }); at += 8 * 0.28; bar++; }
  }
  return {
    play(name) { sounds[name]?.(); },
    engine(power, speed) { const t = now(); beat.frequency.setTargetAtTime(20 + power * 14, t, 0.15); low.frequency.setTargetAtTime(260 + power * 300 + speed * 300, t, 0.15); hum.gain.setTargetAtTime(power > 0 ? 0.035 + power * 0.045 : 0, t, 0.12); },
    music(on) { clearInterval(timer); timer = 0; if (on) { schedule(); timer = setInterval(schedule, 500); } },
  };
}

/** Safe around iPhone rules: nothing plays before the first tap, all stops when the page is hidden. */
export function createSound(create = make) {
  let ac = null, out = null, kit = null, on = true, music = true;
  const safe = (f) => { try { return f(); } catch (e) { console.warn('Sound:', e.message); } };
  function wake() {
    if (!ac) safe(() => { const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); const limit = ac.createDynamicsCompressor(); out.connect(limit).connect(ac.destination); out.gain.value = 0.9; kit = create(ac, out); if (music) kit.music(true); });
    if (ac && ac.state !== 'running') ac.resume?.().catch(() => {});
  }
  const hide = () => { if (ac) (document.hidden ? ac.suspend() : ac.resume()).catch(() => {}); };
  globalThis.document?.addEventListener('visibilitychange', hide);
  return {
    get awake() { return !!ac; },
    dispose() { document.removeEventListener('visibilitychange', hide); if (kit) safe(() => { kit.music(false); kit.engine(0, 0); }); ac?.close?.().catch(() => {}); ac = kit = null; },
    wake, play: (n) => { if (kit && on) safe(() => kit.play(n)); }, engine: (p, v, more) => { if (kit) safe(() => kit.engine(on ? p : 0, v, more)); },
    set(o) { if ('sound' in o) on = o.sound; if ('music' in o) { music = o.music; if (kit) safe(() => kit.music(music)); } },
  };
}
