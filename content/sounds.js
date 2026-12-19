// ---------- the flying sound ----------
// An insect is one steady tone near 200 Hz with clean overtones. Nothing here is a steady tone:
// the propeller is a row of uneven soft puffs, and wind and jet are filtered noise.
const clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, Number(x) || 0));
const LOOP_RATE = 22050;      // samples/s of the loops: plenty for sounds this dark, half the work
const PUFFS = 320;            // puffs in the propeller loop
export const PUFF_HZ = 64;    // puffs a second at playback rate 1

/** The same "random" numbers every time, so the sound that was measured is the sound that plays. */
function dice(seed) {
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 31 - 1; };
}

/** Five unequal cylinders, uneven in time and strength. Each puff: a soft thump, then a breath of air. */
export function purrLoop() {
  const size = Math.round(PUFFS / PUFF_HZ * LOOP_RATE), loop = new Float32Array(size), random = dice(7);
  const cylinder = [1, 0.46, 0.78, 0.34, 0.6], step = size / PUFFS, long = Math.round(0.05 * LOOP_RATE);
  const body = [[78, 0.014, 0.5], [180, 0.007, 0.5], [350, 0.0042, 0.75], [610, 0.0028, 0.65]];   // Hz, s, level
  const rise = Float32Array.from({ length: long }, (_, i) => (1 - Math.exp(-i / LOOP_RATE / 0.0011)) * Math.min(1, (long - i) / 200));
  const air = Float32Array.from({ length: long }, (_, i) => 2.2 * Math.exp(-i / LOOP_RATE / 0.006));
  for (let k = 0; k < PUFFS; k++) {
    const drift = 0.5 * Math.sin(2 * Math.PI * 3 * k / PUFFS) + 0.35 * Math.sin(2 * Math.PI * 7 * k / PUFFS);
    const start = Math.round((k + drift + random() * 0.11) * step), force = cylinder[k % 5] * (1 + random() * 0.16);
    const tune = 1 + random() * 0.12; let breath = 0;
    // Each body tone is a ringing pair of numbers, not a sine per sample: ten times cheaper.
    const ring = body.map(([hz, last, level]) => { const w = 2 * Math.PI * hz * tune / LOOP_RATE, r = Math.exp(-1 / (last * LOOP_RATE)); return { a: 2 * r * Math.cos(w), b: r * r, now: 0, next: level * r * Math.sin(w) }; });
    for (let i = 0; i < long; i++) {
      let v = 0; for (const o of ring) { v += o.now; const then = o.a * o.next - o.b * o.now; o.now = o.next; o.next = then; }
      breath += (random() - breath) * 0.42;
      loop[(start + i + size) % size] += force * rise[i] * (v + breath * air[i]);
    }
  }
  return level(loop);
}

/** Pink noise with slow gusts, and the same wind in quick uneven beats, like paper fluttering. */
export function windLoops(seconds = 6, beats = 11) {
  const size = seconds * LOOP_RATE, seam = Math.round(LOOP_RATE / 4), random = dice(11), raw = new Float32Array(size + seam);
  let a = 0, b = 0, c = 0;
  for (let i = 0; i < raw.length; i++) {
    const white = random();
    a = 0.99765 * a + white * 0.099046; b = 0.963 * b + white * 0.2965164; c = 0.57 * c + white * 1.0526913;
    raw[i] = a + b + c + white * 0.1848;
  }
  const wind = raw.slice(0, size), flap = new Float32Array(size), turn = 2 * Math.PI / size;
  for (let i = 0; i < seam; i++) wind[i] = raw[i] * Math.sqrt(i / seam) + raw[size + i] * Math.sqrt(1 - i / seam);
  let gust = 1, beat = 0;
  for (let i = 0; i < size; i++) {
    if (i % 16 === 0) {       // slow shapes do not need every sample
      const w = turn * i; gust = 1 + 0.16 * Math.sin(2 * w) + 0.12 * Math.sin(5 * w + 1) + 0.08 * Math.sin(13 * w + 2);
      beat = (0.5 + 0.5 * Math.sin(beats * seconds * w + 2.2 * Math.sin(5 * w) + 1.1 * Math.sin(13 * w))) ** 2;
    }
    flap[i] = wind[i] * beat; wind[i] *= gust;
  }
  return [level(wind), level(flap)];
}
function level(loop) {
  let sum = 0; for (const v of loop) sum += v * v;
  const k = 0.2 / Math.sqrt(sum / loop.length); for (let i = 0; i < loop.length; i++) loop[i] *= k;
  return loop;
}

let made = null;
const loops = () => (made ??= [purrLoop(), ...windLoops()]);
if (globalThis.document) setTimeout(loops, 0);      // made while the page loads, not in the first tap

/**
 * What each plane sounds like, as plain numbers. Levels are 0..1, hz are filter positions.
 * power, speed 0..1; climb -1 (dive)..1; turn -1..1; surge > 0 just after power is added, < 0 after it is cut.
 */
export function engineMix(type, power, speed, { climb = 0, turn = 0, surge = 0 } = {}) {
  power = clamp(power); speed = clamp(speed); climb = clamp(climb, -1, 1); surge = clamp(surge, -1, 1);
  const on = power > 0 ? 1 : 0, up = Math.max(0, climb), dive = Math.max(0, -climb), push = Math.max(0, surge);
  const tight = clamp((Math.abs(clamp(turn, -1, 1)) - 0.4) / 0.6);
  const quiet = { purr: 0, puffHz: 50, purrTop: 900, low: 0, lowHz: 110, body: 0, bodyHz: 300, air: 0, airHz: 900, flap: 0 };
  if (!on) return quiet;
  if (type === 'glider') {
    const wind = Math.min(1.15, speed / 0.7 * (1 - 0.15 * up) + 0.35 * dive + 0.2 * push);
    return { ...quiet, body: 0.02 + 0.6 * wind ** 1.3, bodyHz: 240 + 330 * wind, air: 0.36 * wind ** 1.8, airHz: 750 + 1050 * wind, flap: 0.5 * tight * wind };
  }
  if (type === 'jet') {
    const flow = 0.55 * power + 0.45 * speed;
    return { ...quiet, low: 0.3 + 0.5 * power + 0.3 * push, lowHz: 82 + 46 * power, body: 0.14 + 0.5 * flow + 0.12 * up + 0.35 * push, bodyHz: 250 + 270 * flow + 120 * push,
      air: 0.03 + 0.3 * flow ** 2 + 0.06 * dive + 0.2 * push, airHz: 800 + 900 * flow, flap: 0.1 * tight * speed };
  }
  // The firefighter, and any plane without a type. Climbing is work: slower, louder, darker puffs.
  const puffHz = clamp(44 + 34 * power + 7 * speed + 5 * push - 6 * up + 5 * dive, 42, 92);
  return { ...quiet, purr: 0.26 + 0.72 * power ** 2 + 0.14 * up - 0.1 * dive + 0.3 * push, puffHz, purrTop: 800 + 1000 * power + 500 * push,
    body: 0.04 + 0.4 * speed ** 1.5 + 0.2 * dive, bodyHz: 260 + 260 * speed, air: 0.4 * speed ** 2 + 0.14 * dive + 0.16 * push, airHz: 800 + 800 * speed, flap: 0.2 * tight * speed };
}

/** Where the plane is, as plain numbers: pan -1..1, distance in metres, muffled 0..1 (behind a wall). */
export function placeMix({ pan = 0, distance = 1, muffled = 0 } = {}) {
  const wall = clamp(muffled), far = Math.max(0, clamp(distance, 0, 60) - 1);
  // A wall closes the top but leaves 300-700 Hz, or a phone speaker would have nothing to play.
  return { pan: 0.8 * clamp(pan, -1, 1), gain: (1 - 0.3 * wall) / (1 + 0.2 * far), hz: 12000 * (700 / 12000) ** wall / (1 + 0.04 * far) };
}

const LOUD = { glider: 0.125, jet: 0.1, firefighter: 0.072 };      // measured: all three sit under the music
export function createEngine(ac, out) {
  const seat = ac.createBiquadFilter(), master = ac.createGain(), side = ac.createStereoPanner?.();
  seat.type = 'lowpass'; seat.Q.value = 0.5; seat.frequency.value = 12000; master.gain.value = 1;
  seat.connect(master); if (side) master.connect(side).connect(out); else master.connect(out);

  function loop(data) {
    const buffer = ac.createBuffer(1, data.length, LOOP_RATE), source = ac.createBufferSource();
    buffer.getChannelData(0).set(data); source.buffer = buffer; source.loop = true; source.start();
    return source;
  }
  function voice(source, type, hz, q) {
    const filter = ac.createBiquadFilter(), gain = ac.createGain();
    filter.type = type; filter.frequency.value = hz; filter.Q.value = q; gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(seat);
    return { gain: gain.gain, hz: filter.frequency };
  }
  const [puffs, wind, flaps] = loops().map(loop);
  const purr = voice(puffs, 'lowpass', 900, 0.4), low = voice(wind, 'bandpass', 110, 2.2), body = voice(wind, 'bandpass', 300, 0.45);
  const air = voice(wind, 'bandpass', 900, 0.5), flap = voice(flaps, 'bandpass', 620, 0.7);

  const was = new Map();
  /** Glides, never jumps: quick to answer, slower to settle. */
  function glide(param, value, up, down = up) {
    const old = was.get(param) ?? param.value; if (Math.abs(value - old) < 1e-4 * Math.max(1, Math.abs(old))) return;
    was.set(param, value); param.setTargetAtTime(value, ac.currentTime, value > old ? up : down);
  }
  let last = -1, slow = 0, flying = false, kind = null;
  function engine(power, speed, { type = 'firefighter', climb = 0, turn = 0 } = {}) {
    const t = ac.currentTime, on = power > 0;
    if (!on && !flying && last >= 0) return;
    if (last >= 0 && t - last < 0.03 && on === flying && type === kind) return;   // 30 changes a second are enough
    const p = clamp(power); slow = flying && on ? slow + (p - slow) * (1 - Math.exp(-(t - last) / 0.8)) : p;
    last = t; flying = on; kind = type;
    const m = engineMix(type, p, speed, { climb, turn, surge: p - slow }), rise = 0.1, loud = LOUD[type] ?? LOUD.firefighter, fall = on ? 0.28 : 0.12;
    glide(puffs.playbackRate, m.puffHz / PUFF_HZ, 0.14, 0.3); glide(purr.hz, m.purrTop, 0.1, 0.25); glide(purr.gain, m.purr * loud, rise, fall);
    glide(low.gain, m.low * loud, rise, fall); glide(low.hz, m.lowHz, 0.2, 0.35);
    glide(body.gain, m.body * loud, rise, fall); glide(body.hz, m.bodyHz, 0.12, 0.3);
    glide(air.gain, m.air * loud, rise, fall); glide(air.hz, m.airHz, 0.12, 0.3); glide(flap.gain, m.flap * loud, 0.08, 0.15);
  }
  function place(where) {
    const m = placeMix(where);
    glide(master.gain, m.gain, 0.1); glide(seat.frequency, m.hz, 0.12); if (side) glide(side.pan, m.pan, 0.08);
  }
  return { engine, place };
}

// A pocket ensemble of plucked strings, glass notes and a felt bass.
export function create(ac, out) {
  function bus(level, target = out) {
    const gain = ac.createGain();
    gain.gain.value = level;
    gain.connect(target);
    return gain;
  }

  const effects = bus(0.68);
  const score = bus(0);
  const frequency = midi => 440 * 2 ** ((midi - 69) / 12);

  function note(target, time, hz, length, volume, wave = 'sine', end = hz) {
    const source = ac.createOscillator();
    source.type = wave;
    source.frequency.setValueAtTime(hz, time);
    source.frequency.exponentialRampToValueAtTime(end, time + length);
    const env = bus(0, target);
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(volume, time + 0.009);
    env.gain.exponentialRampToValueAtTime(0.0001, time + length);
    source.connect(env);
    source.onended = () => env.disconnect();
    source.start(time);
    source.stop(time + length + 0.01);
  }

  const chimes = {
    ring: [76, 83], pickup: [67, 74, 79], drop: [79, 74, 71],
    star: [81, 88], win: [67, 71, 74, 79, 81, 86],
    'land-soft': [55, 62, 71, 76],
  };
  function play(name) {
    const now = ac.currentTime;
    if (Object.hasOwn(chimes, name)) {
      chimes[name].forEach((key, i) => {
        const onset = now + i * (name === 'win' ? 0.13 : 0.075);
        note(effects, onset, frequency(key), 0.65, 0.19);
        note(effects, onset, frequency(key + 12), 0.17, 0.04);
      });
      return;
    }
    switch (name) {
      case 'tap': note(effects, now, 610, 0.085, 0.15, 'sine', 425); break;
      case 'takeoff':
        note(effects, now, 150, 0.85, 0.18, 'triangle', 670);
        note(effects, now + 0.18, 300, 0.55, 0.08, 'sine', 1120);
        break;
      case 'bump': note(effects, now, 235, 0.21, 0.28, 'triangle', 73); break;
      case 'land-hard':
        note(effects, now, 165, 0.37, 0.46, 'triangle', 46);
        note(effects, now + 0.115, 116, 0.28, 0.21, 'triangle', 55);
        break;
      case 'scoop':
      case 'splash':
        for (let i = 0; i < 13; i++) {
          const hz = 260 + ((i * 79) % 185) + 32 * (name === 'scoop' ? i : 12 - i);
          note(effects, now + i * 0.027, hz, 0.14, 0.115, 'sine', hz * 1.75);
        }
        break;
    }
  }

  const motor = createEngine(ac, out);

  const roots = [48, 45, 41, 43, 48, 40, 41, 43];
  const phrases = [[16, 19, 21, 19], [12, 16, 19, 23], [19, 16, 14, 12], [16, 14, 12, 7]];
  const beat = 60 / 104;
  let tick = 0, next = 0, timer = null;
  function schedule() {
    if (next < ac.currentTime) next = ac.currentTime;
    while (next < ac.currentTime + 0.22) {
      const bar = Math.floor(tick / 8);
      const step = tick % 8;
      const root = roots[bar % roots.length];
      if (step === 0 || step === 4) {
        note(score, next, frequency(root + (step ? 7 : 0)), 0.88, 0.21, 'triangle');
      }
      const phrase = phrases[(bar + Math.floor(bar / 8)) % phrases.length];
      if (step % 2 === 0 && (step !== 6 || bar % 3 === 1)) {
        const key = root + phrase[step / 2] - ([45, 40].includes(root) && phrase[step / 2] === 16 ? 1 : 0);
        note(score, next, frequency(key), 0.75, 0.14);
      }
      if (step === 3 || step === 7) note(score, next, frequency(root + 19), 0.21, 0.07, 'triangle');
      next += beat / 2;
      tick++;
    }
  }
  function music(on) {
    if (Boolean(on) === (timer !== null)) return;
    score.gain.setTargetAtTime(on ? 0.31 : 0, ac.currentTime, 0.07);
    if (on) {
      next = ac.currentTime;
      schedule();
      timer = setInterval(schedule, 80);
    } else {
      clearInterval(timer);
      timer = null;
    }
  }
  return { play, engine: motor.engine, place: motor.place, music };
}
