// The plane. Metres, seconds, radians, kilograms. No three.js, no page.
// Real forces, generous numbers: lift from angle of attack, drag that grows with it, weight that changes
// with the water. The state keeps the flight path `v` and the lift direction `u`; the nose sits `alpha` above the path.
import { ground, normal, onStrip } from './land.js';

const deg = Math.PI / 180, G = 9.81, STEP = 1 / 120;
export const PLANE = {
  mass: 12000, tank: 6000, wing: 100, span: 28,
  liftSlope: 5.4, lift0: 0.28, stall: 15.5 * deg, stallHard: 24 * deg,      // hard turn: more angle, terrible drag
  drag0: 0.06, induced: 0.068, brakeDrag: 0.13, stallDrag: 0.55,
  power: 2.75e6, boost: 1.55, minPull: 34,                                     // W, factor, m/s under which the propellers pull no harder
  roll: 118 * deg, rollLag: 0.16, pitchLag: 0.17, yawLag: 0.35,
  limit: 5, limitHard: 7.5,                                                 // g the pilot will pull
  hull: 2.1, gear: 2.7,                                                     // middle of the plane above the keel and above the wheels
  fill: 1500, drop: 4200,                                                   // kg/s
  scoop: { deep: 1.2, high: 4, slow: 30 },                                // m into the water, m above it, m/s
};
const P = PLANE, RHO = 1.2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (v, to, lag, h) => to + (v - to) * Math.exp(-h / lag);
export const V = {
  dot: (a, b) => a.x * b.x + a.y * b.y + a.z * b.z, len: (a) => Math.hypot(a.x, a.y, a.z),
  add: (a, b, k = 1) => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k }), mul: (a, k) => ({ x: a.x * k, y: a.y * k, z: a.z * k }),
  cross: (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x }),
  unit: (a) => { const l = Math.hypot(a.x, a.y, a.z) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; },
  /** Turn v about the unit axis k. */
  spin: (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), d = V.dot(v, k) * (1 - c), q = V.cross(k, v); return { x: v.x * c + q.x * s + k.x * d, y: v.y * c + q.y * s + k.y * d, z: v.z * c + q.z * s + k.z * d }; },
};
const UP = { x: 0, y: 1, z: 0 }, flat = (d, u) => V.unit(V.add(u, d, -V.dot(u, d)));

export function newPlane({ x, z, y, heading = 0, speed = 0, water = 0 }) {
  const d = { x: -Math.sin(heading), y: 0, z: -Math.cos(heading) }, parked = speed < 5;
  const s = { mode: parked ? 'ground' : 'air', x, y: y ?? ground(x, z) + P.gear, z, dir: d, u: { ...UP }, speed, alpha: 0, beta: 0, roll: 0, water, throttle: parked ? 0 : 0.8,
    g: 1, stalled: 0, boost: 0, brake: 0, dropping: false, scooping: 0, health: 1, wingL: 1, wingR: 1, stick: { x: 0, y: 0 }, time: 0, airTime: 0, shake: 0, agl: 0, events: [], over: null };
  return s;
}
export const mass = (s) => P.mass + s.water;
/** Slowest speed that still carries the plane. */
export const stallSpeed = (s, g = 1) => Math.sqrt(2 * mass(s) * G * g / (RHO * P.wing * (P.lift0 + P.liftSlope * P.stall)));
/** Axes of the drawn plane: nose, up and right. */
export function axes(s) { const r = V.unit(V.cross(s.dir, s.u)); let f = V.spin(s.dir, r, s.alpha - 0.03), u = V.spin(s.u, r, s.alpha - 0.03); f = V.spin(f, u, -s.beta); return { f, u, r: V.unit(V.cross(f, u)) }; }

function lift(alpha, hard) {                                               // coefficient, and how far past the stall
  const top = hard ? P.stallHard : P.stall, a = Math.abs(alpha), over = clamp((a - top) / (7 * deg), 0, 1);
  return { c: (P.lift0 + P.liftSlope * clamp(alpha, -11 * deg, top)) * (1 - 0.45 * over), over };
}

/**
 * The pilot. "aim": x and y say where the plane should go, he banks and pulls for it as hard as the plane allows.
 * "ace": x rolls, y pulls, nothing else happens.
 */
function pilot(s, inp, q, hard) {
  const { dir, u } = s, r = V.cross(dir, u), top = hard ? P.stallHard : P.stall, limit = (hard ? P.limitHard : P.limit) * G, k = q / mass(s);
  if (inp.mode === 'ace') { const pull = inp.y > 0 ? inp.y * Math.min(top + (inp.y > 0.85 ? 5 * deg : 0), (limit / k - P.lift0) / P.liftSlope) : inp.y * 9 * deg; return { roll: inp.x * P.roll, alpha: clamp(pull + (1 - Math.abs(inp.y)) * 0.02, -9 * deg, top + 5 * deg) }; }
  // Where to: turn rate sideways, path angle up and down.
  const climb = Math.asin(clamp(dir.y, -1, 1)), want = guide(s, inp, inp.y >= 0 ? inp.y * 38 * deg : inp.y * 48 * deg), side = V.unit({ x: -dir.z, y: 0, z: dir.x }), over = V.cross(side, dir);
  // How hard he may pull sideways.
  const sharp = Math.min((hard ? 6.8 : 4.3) * G, k * (P.lift0 + P.liftSlope * top) * 0.97), clear = clamp((s.agl + 1.5) / (P.span / 2), 0.16, 0.985);
  let across = clamp(inp.x * Math.abs(inp.x) ** 0.35 * sharp, -G * clear / Math.sqrt(1 - clear * clear), G * clear / Math.sqrt(1 - clear * clear)); // near the ground he keeps the wing tip out of it
  let rise = clamp((want - climb) * 1.9 * s.speed, -1.55 * G, 2.6 * G) + G * Math.cos(climb);
  rise = clamp(rise, -0.55 * G, sharp * 0.8); const room = Math.sqrt(sharp ** 2 - rise ** 2); across = clamp(across, -room, room);   // height first, then the turn
  const L = V.add(V.mul(side, across), over, rise), lean = V.add(V.mul(side, across), over, Math.max(rise, 0.55 * G));
  const e = Math.atan2(V.dot(lean, r), V.dot(lean, u)), need = V.dot(L, u) / k;
  return { roll: clamp(e * 4.6, -1, 1) * P.roll, alpha: clamp((need - P.lift0) / P.liftSlope, -9 * deg, top) };
}

/** What a good co-pilot does. Over the sea he sets the hull down softly and holds it there; near hills he pulls up in time. `help` 0..1. */
function guide(s, inp, want) {
  const help = inp.help ?? 0, sea = ground(s.x, s.z) < -1 && ground(s.x + s.dir.x * 130, s.z + s.dir.z * 130) < -1;
  if (sea) {
    const up = s.y - P.hull; if (up > 45) return want;
    if (s.water < P.tank && inp.y < 0.2) { const down = -clamp(up * 0.0105 + 0.004, 0, 0.5); return up < 18 ? clamp(Math.min(want, down), down, 0.05) : Math.max(want, down); }   // close to the water: settle, never dig in
    if (s.water >= P.tank && up < 25 && inp.y > -0.2) return Math.max(want, (6 + 8 * help) * deg);
    return Math.max(want, -clamp(up * 0.0105, 0, 0.5));
  }
  if (help <= 0) return want;
  let need = -1; for (const t of [0.7, 1.4, 2.4, 3.6]) { const d = s.speed * t, x = s.x + s.dir.x * d, z = s.z + s.dir.z * d, g = ground(x, z); if (g > -1) need = Math.max(need, (g + 24 - s.y) / d); }
  need = Math.min(need, 0.62); return want < need ? mix(want, need, Math.min(1, help * 1.6)) : want;
}

function step(s, inp, h, air) {
  s.help = inp.help ?? 0;
  const m = mass(s), hard = inp.boost && inp.brake, q = 0.5 * RHO * s.speed ** 2 * P.wing, bad = s.wingL - s.wingR;
  s.boost = ease(s.boost, inp.boost && !hard ? 1 : 0, 0.35, h); s.brake = ease(s.brake, inp.brake && !hard ? 1 : 0, 0.25, h);
  s.throttle = ease(s.throttle, inp.brake && !hard ? 0.25 : 1, 0.6, h);
  if (inp.drop && s.water > 0) { const w = Math.min(s.water, P.drop * h); s.water -= w; s.dropped = (s.dropped || 0) + w; s.dropping = true; } else s.dropping = false;
  if (s.mode === 'ground') return roll(s, inp, h, m);

  s.airTime += h; const grip = clamp(s.speed / 62, 0.12, 1.12), heavy = 1 - 0.3 * s.water / P.tank, o = pilot(s, inp, Math.max(q, 1), hard);
  const flown = lift(s.alpha, hard); s.stalled = ease(s.stalled, flown.over > 0.05 || (s.speed < stallSpeed(s) * 0.96 && !s.scooping) ? 1 : 0, 0.15, h);
  s.roll = ease(s.roll, (o.roll + bad * 1.4) * grip * heavy * (1 - 0.5 * s.stalled) + s.stalled * 0.55 * Math.sin(s.time * 3.1), P.rollLag / heavy, h);
  s.alpha = ease(s.alpha, o.alpha, P.pitchLag / Math.max(heavy * grip, 0.3), h);
  s.beta = ease(s.beta, clamp(-s.roll * 0.05 + bad * 0.1, -0.12, 0.12), P.yawLag, h);
  // Close to the surface the air cushions: less drag, a little more lift.
  const low = clamp(1 - s.agl / 22, 0, 1), c = lift(s.alpha, hard), wings = 0.5 * (s.wingL + s.wingR);
  const L = q * c.c * wings * (1 + 0.1 * low * low), D = q * (P.drag0 + P.induced * c.c ** 2 * (1 - 0.45 * low) + P.brakeDrag * s.brake + P.stallDrag * c.over + (hard ? 0.15 : 0) + 0.05 * (1 - s.health));
  const T = P.power * (0.35 + 0.65 * s.health) * s.throttle * (1 + (P.boost - 1) * s.boost) / Math.max(s.speed, P.minPull);
  const up = V.dot(UP, s.dir), a = V.add(V.mul(s.u, L / m), UP, -G);
  if (air) { a.x += air.x; a.y += air.y; a.z += air.z; }
  s.speed = Math.max(8, s.speed + ((T - D) / m + V.dot(a, s.dir)) * h);
  const side = V.add(a, s.dir, -V.dot(a, s.dir)), d = V.unit(V.add(s.dir, side, h / s.speed));
  s.dir = d; s.u = V.unit(V.spin(flat(d, s.u), d, s.roll * h)); s.g = ease(s.g, L / m / G, 0.08, h);
  s.x += d.x * s.speed * h; s.y += d.y * s.speed * h; s.z += d.z * s.speed * h; void up;
  touch(s, h);
}

function hit(s, type, force, more) { s.events.push({ type, force, x: s.x, y: s.y, z: s.z, ...more }); s.shake = Math.max(s.shake, clamp(force, 0, 1)); }
function harm(s, much, side = 0) {
  much *= 1 - 0.75 * (s.help || 0);
  s.health = Math.max(0, s.health - much); if (side < 0) s.wingL = Math.max(0.72, s.wingL - much * 0.5); if (side > 0) s.wingR = Math.max(0.72, s.wingR - much * 0.5);
  if (s.health <= 0) crash(s);
}
function crash(s, why = 'health') {
  if (!s.over && s.help > 0.4 && s.health > 0.15) {                       // the first fires forgive: a hard bounce instead of the end
    const n = normal(s.x, s.z), g = Math.max(0, ground(s.x, s.z)); s.health -= 0.12; s.dir = V.unit({ x: s.dir.x + n.x * 0.9, y: 0.42, z: s.dir.z + n.z * 0.9 }); s.u = flat(s.dir, UP); s.roll = 0; s.alpha = 0.05; s.speed = Math.max(s.speed, 62); s.y = Math.max(s.y, g + P.gear + 1.5); hit(s, 'ground', 1); return;
  }
  if (!s.over) { s.why = why; s.over = 'crash'; s.mode = 'wreck'; hit(s, 'crash', 1); } }

function touch(s, h) {
  const land = ground(s.x, s.z), r = V.cross(s.dir, s.u); s.agl = s.y - Math.max(land, 0) - P.hull;
  // Wing tips first.
  for (const k of [-1, 1]) { const t = V.add(s, r, k * P.span / 2), f = Math.max(ground(t.x, t.z), 0); if (t.y < f + 0.2 && land > -1) { harm(s, 0.9 * h + 0.03, k); s.roll -= k * 1.2; hit(s, 'scrape', 0.4, { side: k }); break; } }
  if (land < -0.4) {                                                        // the sea
    const deep = P.hull - s.y, sink = -s.dir.y * s.speed; s.scooping = 0;
    if (deep > -P.scoop.high && s.speed > P.scoop.slow && s.u.y > 0.8) {
      // Picking up still water costs speed. Close to the surface the hull steadies itself.
      if (sink > -3) s.dir = V.unit({ x: s.dir.x, y: s.dir.y * Math.exp(-h * 1.6), z: s.dir.z });
      if (s.water < P.tank) { const got = P.fill * h * clamp((deep + 4.5) / 4.5, 0.4, 1); s.speed -= got * s.speed / mass(s) * 0.22; s.water = Math.min(P.tank, s.water + got); s.scooping = 1; if (s.water >= P.tank) hit(s, 'full', 0.1); }
    }
    if (deep > 0) {
      if (!s.wet) { s.wet = true; hit(s, 'sea', sink / 10, { sink }); if (sink > 15 || (s.u.y < 0.55 && sink > 7)) return crash(s, 'sea'); if (s.u.y < 0.55) harm(s, 0.3, V.cross(s.dir, s.u).y < 0 ? 1 : -1); if (sink > 7.5) harm(s, (sink - 7.5) * 0.05); }
      // The hull planes: pushes up, slows down, never glues.
      const push = clamp(deep * 26, 0, 60) * clamp(s.speed / 45, 0.3, 1.2) - (sink < 0 ? 0 : -sink * 5.5), vy = s.dir.y * s.speed + push * h, slow = (1.2 + deep * 5) * h;
      const hx = Math.hypot(s.dir.x, s.dir.z) || 1, f = Math.sqrt(Math.max(1, (s.speed - slow) ** 2 - vy ** 2)); s.dir = V.unit({ x: s.dir.x / hx * f, y: vy, z: s.dir.z / hx * f }); s.speed = Math.max(9, s.speed - slow); s.u = flat(s.dir, V.add(s.u, UP, 2.5 * h));
      if (deep > 3.2) return crash(s, 'deep'); if (s.speed < 24 && s.airTime > 3) { s.speed = Math.max(s.speed, 24); }
    } else if (deep < -1.5) s.wet = false;
    return;
  }
  s.scooping = 0; s.wet = false;
  const gap = s.y - land - P.gear; if (gap > 0) return;
  const n = normal(s.x, s.z), into = -V.dot(s.dir, n) * s.speed;
  if (onStrip(s.x, s.z, 14) && into < 9 && s.u.y > 0.8) { s.mode = 'ground'; s.y = land + P.gear; hit(s, 'touch', into / 8, { sink: into }); if (into > 5) harm(s, (into - 5) * 0.08); s.dir = V.unit({ x: s.dir.x, y: 0, z: s.dir.z }); s.u = { ...UP }; s.alpha = 0.06; return; }
  if (into > 17 || s.u.y < 0.35) return crash(s, 'ground');
  // A graze: bounce off, pay for it.
  harm(s, 0.1 + into * 0.022); hit(s, 'ground', 0.4 + into / 25); s.dir = V.unit(V.add(s.dir, n, (into / s.speed) * 1.5 + 0.06)); s.speed *= 0.93; s.y = land + P.gear + 0.05;
}

function roll(s, inp, h, m) {
  const land = ground(s.x, s.z), go = inp.go || inp.boost || s.rolling; s.rolling = go && !inp.brake; s.agl = 0; s.airTime = 0; s.g = 1;
  s.throttle = ease(s.throttle, s.rolling ? 1 : 0, 0.8, h);
  const T = P.power * 0.62 * s.throttle * (1 + 0.5 * s.boost) / Math.max(s.speed, P.minPull) / m, D = 0.0032 * s.speed ** 2 * 0.25 + (s.rolling ? 0.25 : inp.brake ? 6.5 : 3);
  s.speed = Math.max(0, s.speed + (T - D) * h); s.dir = V.unit(V.spin(s.dir, UP, -inp.x * clamp(s.speed / 12, 0, 1) * 0.35 * h)); s.dir.y = 0; s.alpha = ease(s.alpha, 0.02 + 0.09 * clamp(s.speed / 45, 0, 1) * (inp.y > 0.1 || s.rolling ? 1 : 0), 0.4, h);
  s.x += s.dir.x * s.speed * h; s.z += s.dir.z * s.speed * h; s.y = ground(s.x, s.z) + P.gear;
  if ((s.rolling || inp.y > 0.35) && s.speed > stallSpeed(s) * 1.13 && (inp.y > 0.12 || s.speed > stallSpeed(s) * 1.3)) { s.mode = 'air'; s.airTime = 0; s.alpha = 9 * deg; s.dir = V.unit(V.add(s.dir, UP, 0.05)); s.u = flat(s.dir, UP); s.y += 0.1; hit(s, 'liftoff', 0.1); }
  else if (!onStrip(s.x, s.z, 22)) { if (land < 0 || s.speed > 30) crash(s); else s.speed *= Math.exp(-h * 1.5); }
  if (s.speed < 0.3 && !s.rolling && s.mode === 'ground' && s.time > 1 && !s.stopped) { s.stopped = true; hit(s, 'stopped', 0); } if (s.speed > 4) s.stopped = false;
}

/** input: { mode:'aim'|'ace', x -1..1 right, y -1..1 climb, boost, brake, drop, go }. air(s) gives wind bumps in m/s². */
export function fly(s, input, dt, air) {
  dt = Math.min(dt, 0.1); const n = Math.max(1, Math.ceil(dt / STEP - 1e-6)), h = dt / n;
  for (let i = 0; i < n; i++) {
    if (s.mode === 'wreck') { s.time += h; continue; }
    s.stick.x = ease(s.stick.x, clamp(input.x || 0, -1, 1), 0.05, h); s.stick.y = ease(s.stick.y, clamp(input.y || 0, -1, 1), 0.05, h);
    s.time += h; s.shake *= Math.exp(-h * 3); step(s, { ...input, x: s.stick.x, y: s.stick.y }, h, air?.(s));
  }
}
