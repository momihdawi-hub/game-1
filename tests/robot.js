// A robot that plays like a person: it only moves the stick, boost and brake, 20 times a second, and reacts late.
// No page, no three.js. Same seed, same flight. Units: 1 = 10 cm, seconds, radians.
import { PLANES, newFlight, stepFlight, takeOff } from '../src/flight/index.js';
import { createLanding } from '../src/landing/index.js';
import { createSolid } from '../src/world/collide.js';
import { createSession } from '../src/session.js';
import { ROOMS } from '../src/world/house.js';

// delay s before a decision reaches the thumb; noise = size of the thumb's error; gain of steering; see = s it looks ahead;
// lapse = chance a second to freeze, for up to `doze` s; boost = uses boost on straights; late = chance to forget the brake on an approach; miss = how far it misjudges the line and the height, units.
export const SKILLS = {
  good:     { delay: 0.15, noise: 0.04, gain: 2.4, see: 1.6, lapse: 0,    doze: 0,   boost: true,  late: 0,    miss: 0.15, wild: 0 },
  beginner: { delay: 0.30, noise: 0.28, gain: 2.0, see: 1.5, lapse: 0.12, doze: 0.6, boost: false, late: 0.15, miss: 0.9,  wild: 0 },
  clumsy:   { delay: 0.35, noise: 0.55, gain: 4.0, see: 0.9, lapse: 0.35, doze: 1.2, boost: false, late: 0.5,  miss: 1.6,  wild: 0.15 },
};

const TICK = 0.05, DEG = Math.PI / 180, SLOW_SINK = 9 * DEG, SLOW_NOSE = 3 * DEG;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const toward = (a, b) => Math.atan2(a.x - b.x, a.z - b.z);             // heading from a to b
const ahead = (p, h, d) => ({ x: p.x - Math.sin(h) * d, y: p.y, z: p.z - Math.cos(h) * d });
export function random(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const solids = new WeakMap();
export const solidOf = (content) => { if (!solids.has(content)) solids.set(content, createSolid(content)); return solids.get(content); };

// ---------- approach planning ----------

const glide = (d) => (d <= 0 ? 0 : d < 6 ? 0.2126 * d * d / 12 : 0.2126 * (d - 3));   // 12 degrees, flat at the end

/** Shortest turn - straight - turn from a to b, both {x,z,heading}, as points every `gap` units. */
function curve(a, b, R, every = 1.5) {
  const side = (p, t) => ({ x: p.x - Math.cos(p.heading) * R * t, z: p.z + Math.sin(p.heading) * R * t });   // t 1 = left turn
  const turn = (from, to, t) => { const q = ((to - from) * t) % (2 * Math.PI), v = q < 0 ? q + 2 * Math.PI : q; return v > 2 * Math.PI - 1e-3 ? 0 : v; };
  let best = null;
  for (const t of [1, -1]) for (const u of [1, -1]) {
    const c = side(a, t), e = side(b, u), D = flat(c, e); let h = toward(c, e), L = D;
    if (t !== u) { if (D < 2 * R) continue; L = Math.sqrt(D * D - 4 * R * R); h += t * Math.atan2(2 * R, L); }
    else if (D < 1e-6) h = a.heading;
    const one = turn(a.heading, h, t), two = turn(h, b.heading, u), length = (one + two) * R + L;
    if (!best || length < best.length) best = { length, t, u, one, two, L, h };
  }
  const out = []; let p = { x: a.x, z: a.z, heading: a.heading };
  for (const [len, bend] of [[best.one * R, best.t / R], [best.L, 0], [best.two * R, best.u / R]]) {
    const n = Math.max(1, Math.ceil(len / every)), d = len / n;
    for (let i = 0; i < n && len > 1e-6; i++) { const h = p.heading + bend * d / 2, q = ahead({ ...p, y: 0 }, h, d); p = { x: q.x, z: q.z, heading: p.heading + bend * d }; out.push(p); }
  }
  return { points: out, length: best.length };
}

/** The quickest clear way down onto a runway: which end, how long a final, how tight a turn. */
export function planApproach(world, now, runway, only = 0) {
  const s = { ...now, ...ahead(now, now.heading, (now.speed || 0) * 0.25) };      // it starts to turn a little later
  const p = PLANES[s.type], aim = runway.length * 0.25; let best = null;
  for (const dir of only ? [only] : [1, -1]) for (const D of [9, 13, 18, 25]) for (const fast of [true, false]) {
    const heading = wrap(runway.heading + (dir < 0 ? Math.PI : 0)), R = (fast ? p.cruise : p.min * 1.15) / p.turn * 1.2;
    const point = (d) => ({ ...ahead({ x: runway.x, y: 0, z: runway.z }, heading, -d), y: runway.y + p.radius + 0.15 + glide(d), heading });
    const half = runway.length / 2 - aim, way = curve(s, point(D + half), R), top = runway.y + p.radius + glide(D);
    const points = way.points.map((q, i) => ({ ...q, y: s.y + (top - s.y) * Math.min(1, (i + 1) / way.points.length * 1.15) }));
    for (let d = D - 1.5; d > 0; d -= 1.5) { const q = point(d + half); q.y = runway.y + p.radius + 0.15 + glide(d); points.push(q); }
    let blocked = 0, last = s;
    for (const q of points) { const hit = world.sweep(last, q, 0.95); if (hit && !(hit.ny > 0.7 && flat(q, runway) < runway.length)) blocked++; last = q; }
    const steep = Math.max(0, Math.abs(s.y - top) / Math.max(1, way.length) - 0.4);
    const cost = way.length / (fast ? p.cruise : p.min * 1.15) + D / p.min + blocked * 5 + steep * 25;
    if (!best || cost < best.cost) best = { cost, blocked, dir, heading, fast, D, points, final: way.points.length };
  }
  return best;
}

// ---------- the pilot ----------

export function createPilot(world, { skill = 'good', seed = 1, habits = {} } = {}) {
  const k = { ...SKILLS[skill], ...habits }, rnd = random(seed * 7919 + 13), queue = [];
  let clock = 0, next = 0, hand = { x: 0, y: 0, boost: false, brake: false }, shake = { x: 0, y: 0 }, doze = 0;
  let plan = null, away = 0, forget = false, side = 0, mad = 0, goal = null, since = 0, detour = null, wrong = { x: 0, y: 0 }, circle = null, rethink = 0;
  const stats = { goArounds: 0, replans: 0 };

  // The stick that flies towards heading h and path angle g.
  function steer(s, h, g, x = {}) {
    const p = PLANES[s.type], rate = -Math.sin(s.roll) / Math.sin(p.bank) * p.turn;
    const err = wrap(h - s.heading - rate * (k.delay + p.bankLag) * 0.8);
    const slow = clamp((p.cruise - s.speed) / (p.cruise - p.min) * 1.6 - 0.6, 0, 1), nose = g + slow * (SLOW_SINK + SLOW_NOSE);
    return { x: clamp(-err * k.gain, -1, 1), y: clamp(nose / (nose > 0 ? p.climb : p.dive), -1, 1), boost: false, brake: false, ...x };
  }

  // Where the plane would be if it turned towards (h, g) now. Returns the seconds until it hits something.
  function feel(s, h, g, time, brake) {
    const p = PLANES[s.type], n = 6, dt = time / n, v = brake ? Math.max(p.min, s.speed * 0.8) : s.speed; let a = { x: s.x, y: s.y, z: s.z }, at = s.heading, up = s.pitch;
    const late = k.delay + 0.08, go = { x: s.x + s.vx * late, y: s.y + s.vy * late, z: s.z + s.vz * late }, soon = world.sweep(a, go, 0.75);
    if (soon) return soon.t * late; a = go;
    for (let i = 0; i < n; i++) {
      at += clamp(wrap(h - at), -p.turn * dt * (i ? 1 : 0.5), p.turn * dt * (i ? 1 : 0.5)); up += (g - up) * (1 - Math.exp(-dt / 0.3));
      const b = { x: a.x - Math.sin(at) * Math.cos(up) * v * dt, y: a.y + Math.sin(up) * v * dt, z: a.z - Math.cos(at) * Math.cos(up) * v * dt };
      const hit = world.sweep(a, b, 0.85); if (hit) return (i + hit.t) * dt;
      a = b;
    }
    return time;
  }

  // Fly to a point, round whatever is in the way.
  function goTo(s, aim, { brake = false, end = false } = {}) {
    const p = PLANES[s.type], d = flat(s, aim), R = p.cruise / p.turn, slowR = p.min * 1.1 / p.turn;
    let h = toward(s, aim), g = clamp(Math.atan2(aim.y - s.y, Math.max(d, 1)), -p.dive * 0.8, p.climb * 0.9);
    const off = Math.abs(wrap(h - s.heading)), tight = d < 2 * R * Math.sin(Math.min(off, Math.PI / 2)) * 1.1 && off > 0.3;
    if (tight && d < 2 * slowR * Math.sin(Math.min(off, Math.PI / 2))) h = s.heading;       // inside the turning circle: fly on, then come back
    brake ||= tight;
    const time = end ? Math.min(k.see, d / Math.max(s.speed, 1)) : k.see;
    if (feel(s, h, g, time, brake) < time) {
      let best = -Infinity, way = null;
      for (const up of [0, 0.35, -0.35]) for (const i of [0, 1, -1, 2, -2, 3, -3, 4, -4, 6, -6]) {
        const turn = i * 20 * DEG, hh = h + turn, gg = clamp(g + up, -p.dive * 0.9, p.climb), t = feel(s, hh, gg, time, brake);
        const score = t / time * 3 - Math.abs(turn) * 0.5 - Math.abs(up) * 0.8 - Math.abs(wrap(hh - s.heading)) * 0.1 + (turn * side > 0 ? 0.25 : 0);
        if (score > best) { best = score; way = { h: hh, g: gg, t, turn }; }
      }
      ({ h, g } = way); side = Math.sign(way.turn); if (way.t < time * 0.7) brake = true;
    } else side = 0;
    const straight = k.boost && !brake && d > 18 && Math.abs(wrap(h - s.heading)) < 0.2 && feel(s, h, g, 2.2, false) >= 2.2;
    return steer(s, h, g, { brake, boost: straight });
  }

  // The furthest point of the way that can be seen.
  function look(s, way) {
    for (let i = way.length - 1; i > 0; i--) if (!world.sweep(s, way[i], i === way.length - 1 ? 0.7 : 1.5)) return [way[i], i === way.length - 1];
    return [way[0], way.length === 1];
  }
  const wayTo = (s, to) => { const a = world.room(s), b = world.room(to); return [...(a && b && a !== b ? world.path(a, b) : []), to]; };

  function visit(s, t, way) {
    // Not found after a while: the way in may be too tight. Go to the middle of the room and try again from there.
    if (detour) { if (gap(s, detour) < 6 || clock > detour.until) { detour = null; since = clock; } else return goTo(s, detour); }
    const fall = t.kind === 'water' || t.kind === 'fire' || t.kind === 'pad';       // these work from above too
    const low = world.floor(t.x, t.y + 0.5, t.z) + 1.4, aim = { x: t.x, y: fall ? t.y + 2.5 : Math.max(t.y, Math.min(low, t.y + (t.r || 2) * 0.6)), z: t.z };
    const [p, last] = look(s, way ? [...way.slice(0, -1), aim] : wayTo(s, aim));
    if (clock - since > 14 && world.room(s) === world.room(aim)) {
      const a = rnd() * 2 * Math.PI, far = ahead(aim, a, 22); far.y = clamp(aim.y + 4, 6, 18);
      if (world.room(far) === world.room(aim) && !world.sweep(far, aim, 0.7)) detour = { ...far, until: clock + 8 };
    }
    return goTo(s, p, { end: last });
  }

  // No clear way down from here: a place in the room with air around it, to come back from.
  function open(s, r) {
    const R = ROOMS[r.room]; let best = null;
    for (let i = 0; i < 12; i++) {
      const p = { x: R.x + (rnd() - 0.5) * (R.w - 16), y: r.y + 7 + rnd() * 5, z: R.z + (rnd() - 0.5) * (R.d - 16), until: clock + 5 }, d = flat(s, p);
      if (d < 10 || world.sweep(p, { ...p, y: p.y + 0.1 }, 3)) continue;
      const cost = Math.abs(wrap(toward(s, p) - s.heading)) * 4 - Math.min(d, 25) * 0.2 + (world.sweep(s, p, 1) ? 8 : 0) - Math.min(flat(p, r), 25) * 0.3;
      if (!best || cost < best.cost) best = { ...p, cost };
    }
    return best || { x: R.x, y: 14, z: R.z, until: clock + 3 };
  }

  function land(s, r, landing, way) {
    const p = PLANES[s.type];
    if (away > clock) return steer(s, plan ? plan.heading : s.heading, p.climb * 0.8, { boost: away - clock > 0.5 });
    if (!plan && world.room(s) !== r.room) { const over = { x: r.x, y: r.y + 6, z: r.z }, [a] = look(s, way ? [...way.slice(0, -1), over] : wayTo(s, over)); return goTo(s, a); }
    if (circle && (clock > circle.until || gap(s, circle) < 5)) circle = null;
    if (!plan && clock >= rethink) {
      const way = planApproach(world, s, r, k.side); rethink = clock + 0.4;
      if (way.blocked && clock - since < 30) { if (!circle) circle = open(s, r); } else { plan = { ...way, at: 0, since: clock }; circle = null; }
      if (!plan) return goTo(s, circle);
      forget = rnd() < k.late; wrong = { x: (rnd() * 2 - 1) * k.miss, y: (rnd() * 2 - 1) * k.miss }; stats.replans++;
    }
    if (!plan) return goTo(s, circle || r);
    const q = { x: s.x - r.x, z: s.z - r.z }, h = plan.heading, along = -q.x * Math.sin(h) - q.z * Math.cos(h), across = q.x * Math.cos(h) - q.z * Math.sin(h) + wrong.x;
    const left = -(r.length / 4) - along, high = s.y - p.radius - r.y + wrong.y * clamp(left / 8, 0, 1), off = wrap(s.heading - h);
    const final = left < plan.D + 1 && Math.abs(off) < 0.6 && Math.abs(across) < 4;
    if (final) {
      if ((left < 4 && (Math.abs(across) > r.width / 2 - 0.4 || Math.abs(off) > 0.4 || high > 3.2)) || left < -r.length * 0.35) {
        away = clock + 1.6; plan.at = 0; stats.goArounds++; const keep = plan; plan = null; plan = { heading: keep.heading, over: true }; return steer(s, h, p.climb * 0.8, { boost: true });
      }
      const g = left < 3 ? -(3 + 3 * clamp(high, 0, 2)) * DEG : Math.atan2(glide(left) - high, 5) - (left > 6 ? 12 : 12 * left / 6) * DEG;
      return steer(s, h + clamp(across * 0.16, -0.5, 0.5), clamp(g, -Math.min(0.5, (5 + 7 * Math.max(0, high)) * DEG), 0.3), { brake: !forget });      // across > 0 is right of the line: turn left
    }
    if (plan.over) { plan = null; return steer(s, h, 0.2); }
    // Follow the plan: the nearest point on it, then a little ahead.
    let near = Infinity;
    for (let i = plan.at; i < Math.min(plan.points.length, plan.at + 8); i++) { const d = gap(s, plan.points[i]); if (d < near) { near = d; plan.at = i; } }
    if (near > 5 || clock - plan.since > 25 || plan.at >= plan.points.length - 2) { plan = null; return steer(s, s.heading, 0.1); }
    const v = plan.fast ? 5 : 4, aim = plan.points[Math.min(plan.points.length - 1, plan.at + Math.ceil(v / 1.5))];
    const brake = !plan.fast || plan.at > plan.final - (plan.D < 14 ? 5 : 1) - (skill === 'good' ? 0 : 4);
    if (feel(s, toward(s, aim), clamp(Math.atan2(aim.y - s.y, 5), -0.6, 0.5), 0.6, brake) < 0.6) return goTo(s, aim, { brake });
    return steer(s, toward(s, aim), clamp(Math.atan2(aim.y - s.y, flat(s, aim) + 1), -0.6, 0.5), { brake });
  }

  function decide(s, target, landing, way) {
    const r = target.kind === 'runway' ? world.runways[target.id] : null;
    if (s.mode === 'parked' || s.mode === 'roll') return { x: 0, y: 0, boost: false, brake: false };
    if (s.mode !== 'air') {
      plan = null;
      if (!r || landing?.phase === 'fly') return { x: 0, y: 0.6, boost: Math.floor(clock * 2) % 2 === 0, brake: false };   // wrong place: away again
      const turned = Math.abs(wrap(s.heading - r.heading)) > Math.PI / 2, h = wrap(r.heading + (turned ? Math.PI : 0));
      const across = (s.x - r.x) * Math.cos(h) - (s.z - r.z) * Math.sin(h);
      return { x: clamp(wrap(s.heading - h) * 2 + -across * 0.3, -0.6, 0.6), y: 0, boost: false, brake: !forget };
    }
    return r ? land(s, r, landing, way) : visit(s, target, way);
  }

  /** The stick for this moment. `target` is {kind,id,x,y,z}. */
  function fly(s, target, landing, dt, way) {
    clock += dt;
    if (goal !== target.id) { goal = target.id; plan = null; detour = circle = null; since = clock; away = rethink = 0; }
    while (clock >= next) {
      next += TICK;
      for (const a of ['x', 'y']) shake[a] += -shake[a] * TICK / 0.35 + k.noise * (rnd() * 2 - 1) * Math.sqrt(TICK / 0.35) * 1.7;
      if (doze > 0) doze -= TICK; else if (rnd() < k.lapse * TICK) doze = k.doze * (0.4 + 0.6 * rnd());
      if (mad > 0) mad -= TICK; else if (rnd() < k.wild * TICK) { mad = 0.3 + rnd(); hand = { x: rnd() * 2 - 1, y: rnd() * 2 - 1, boost: rnd() < 0.5, brake: rnd() < 0.3 }; }
      if (doze <= 0 && mad <= 0) queue.push([clock + k.delay, decide(s, target, landing, way?.(s))]);
      while (queue.length && queue[0][0] <= clock + 1e-9) hand = queue.shift()[1];
    }
    const busy = s.mode === 'air' || s.mode === 'ground' ? 1 : 0;
    return { x: clamp(hand.x + shake.x * busy, -1, 1), y: clamp(hand.y + shake.y * busy, -1, 1), boost: hand.boost, brake: hand.brake };
  }
  const forgetAll = () => { plan = detour = circle = null; queue.length = 0; away = rethink = 0; since = clock; };
  return { fly, stats, forget: forgetAll, get plan() { return plan; } };
}

// ---------- flying a whole course ----------

/** Visits points and lands: {update, target} as a mission has. Steps are spots or {x,y,z,r}. */
export function createCourse(steps, end) {
  let i = 0;
  return {
    get step() { return i; }, get state() { return i > steps.length ? 'done' : 'fly'; },
    target: () => (i < steps.length ? { kind: 'ring', id: `step ${i}`, r: 3, ...steps[i] } : end ? { kind: 'runway', id: end.id, x: end.x, y: end.y, z: end.z } : null),
    update(dt, s) { if (i < steps.length && gap(s, steps[i]) < (steps[i].r || 3)) i++; return []; },
  };
}

export function nearest(world, s) {
  let best = { name: 'nothing', d: Infinity };
  for (const b of world.boxes) {
    const x = s.x - b.x, z = s.z - b.z, d = Math.hypot(Math.max(0, Math.abs(x * b.k - z * b.s) - b.hx), Math.max(0, Math.abs(s.y - b.y) - b.hy), Math.max(0, Math.abs(x * b.s + z * b.k) - b.hz));
    if (d < best.d) best = { name: b.name, d };
  }
  return best.name;
}

/** The same calls as createSession, for a course that is not a mission. */
function trial(world, course, type, start, random, forever) {
  const s = newFlight(type, typeof start === 'string' ? world.runways[start] : { x: 0, z: 0 });
  if (typeof start !== 'string') Object.assign(s, start, { mode: 'air', speed: PLANES[type].cruise });
  let landing = null, runway = null;
  return {
    s, mission: course, get landing() { return landing; }, go() { if (s.mode === 'parked') takeOff(s); },
    update(dt, input) {
      const target = course.target(), out = [];
      if (target?.kind === 'runway' && runway !== target.id) { runway = target.id; landing = createLanding(world.runways[runway], { random }); }
      stepFlight(s, input, dt, world); out.push(...s.events);
      for (const e of s.events) if (e.type === 'touch' && !landing?.touch(e, s).onRunway) out.push({ type: 'missed' });
      const result = landing?.update(s, dt); s.events.length = 0; course.update(dt, s);
      if (result && forever) { landing.reset(); takeOff(s); }
      if (result) out.push({ type: 'over', result: { finished: !result.crash, why: result.crash ? 'crash' : null, landing: result } });
      return out;
    },
  };
}

/** Plays until the landing that counts, until a course has no target left, or for `limit` s. After a crash it takes the
 *  "land again" button. `forever` goes on after each landing. stuck = longest time within 1.5 units, landings left out. */
function play(world, game, { skill = 'good', seed = 1, habits, limit = 240, hz = 60, forever = false, trace = null } = {}) {
  const pilot = createPilot(world, { skill, seed, habits }), dt = 1 / hz, log = [];
  const out = { finished: false, time: 0, landing: null, bumps: 0, stuck: 0, stuckAt: null, log, crashes: 0, missed: 0, landings: 0, pilot: pilot.stats };
  let s = game.s, anchor = { ...s, t: 0 }, last = -1;
  const note = (kind, more) => log.push({ t: +out.time.toFixed(2), kind, room: world.room(s), x: +s.x.toFixed(1), y: +s.y.toFixed(1), z: +s.z.toFixed(1), ...more });
  game.go();
  for (let n = 0; n < limit * hz; n++) {
    const course = game.mission, target = course.target(s), landing = game.landing;
    if (!target) { out.finished = true; break; }
    if (course.step !== last) { last = course.step; note('target', { id: target.id }); }
    const input = pilot.fly(s, target, target.kind === 'runway' ? landing : null, dt, course.route);
    trace?.(s, input, target, pilot.plan, landing);
    const events = game.update(dt, input); s = game.s; out.time += dt;
    if (![s.x, s.y, s.z, s.heading, s.speed, s.pitch, s.roll].every(Number.isFinite)) { note('not a number'); out.broken = 'NaN'; break; }
    if (!world.room(s) || s.y < 0.3 || s.y > 41) { note('left the house'); out.broken = 'left the house'; break; }
    if (gap(s, anchor) > 1.5 || (target.kind === 'runway' && landing && landing.phase !== 'fly')) anchor = { x: s.x, y: s.y, z: s.z, t: out.time };
    if (out.time - anchor.t > out.stuck) { out.stuck = out.time - anchor.t; out.stuckAt = { room: world.room(s), item: nearest(world, s), mode: s.mode, t: out.time, x: s.x, y: s.y, z: s.z }; }
    for (const e of events) {
      if (e.type === 'bump') { out.bumps++; note('bump', { name: e.name, force: +e.force.toFixed(2) }); }
      if (e.type === 'missed') { out.missed++; note('wrong touch', { name: nearest(world, s) }); }
      if (e.type !== 'over') continue;
      const r = e.result.landing; out.landing = r; out.result = e.result; out.landings++;
      note('landing', { total: r.total, outcome: r.outcome, sink: +r.sink.toFixed(2) });
      if (e.result.why === 'crash') out.crashes++;
      anchor = { ...s, t: out.time };
      if (forever) continue;
      if (e.result.finished) { out.finished = true; return out; }
      if (!game.canLandAgain?.()) return out;
      game.landAgain(); s = game.s; pilot.forget(); anchor = { ...s, t: out.time };
    }
  }
  return out;
}

/** Flies a course. start: runway id, or {x,y,z,heading} in the air. */
export const flyCourse = (world, course, { type = 'firefighter', start, ...options } = {}) =>
  play(world, trial(world, course, type, start, random(options.seed ?? 1), options.forever), options);

/** One whole mission through src/session.js, as the page plays it. `time` is the mission clock when it was finished. */
export function flyMission(def, content, options = {}) {
  const world = solidOf(content), game = createSession(def, world, { plane: options.plane || def.plane, random: random(options.seed ?? 1) });
  const out = play(world, game, options);
  return { ...out, time: out.finished ? out.result.time : out.time, stars: out.finished ? out.result.stars : 0, problems: game.mission.problems };
}
