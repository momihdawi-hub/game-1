// Flight rules. No graphics, no DOM: everything here runs in Node tests.
// Units are metres, seconds and radians. y is up. Heading 0 looks along -z.
//
// place → ready → takeoff → fly (rings, then land) → result → ready …
// The longer flight adds a second runway: second → ready → takeoff → fly (arrows, then land) → result …
import { SCORE, CRASH } from '../landing/index.js';

export const RUNWAY = { length: 1.3, width: 0.44 };
export const MIN_GAP = 1.8;                   // between the two runways of the longer flight
export const AHEAD = 1.2;                     // the plane flies this far in front of the phone, measured along the floor
export const RING = 0.25;                     // radius of a ring
export const WINGSPAN = 0.28;
const SCALE = WINGSPAN / 1.3;                 // metres here for one unit of the main game
const NEAR = { start: 1.6, full: 0.9 };       // distance to the runway where landing fades in
const HOVER = 0.2;                            // away from the runway the plane stays this high
const LIFTED = 0.6;                           // the plane must have been this high before it may land
const REACH = 2.6;                            // the floor further away than this does not count as seen
const CELL = 0.3;
const PATIENCE = 12;                          // s without a ring, then the next one comes closer

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ease = (dt, rate) => 1 - Math.exp(-dt * rate);
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const headingOf = (f) => Math.atan2(-f.x, -f.z);
export const dirOf = (h) => ({ x: -Math.sin(h), z: -Math.cos(h) });
export const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const towards = (a, b) => headingOf({ x: b.x - a.x, z: b.z - a.z });

// Position of a point in runway coordinates: along the runway and across it.
export function onRunway(runway, p) {
  const d = dirOf(runway.heading), dx = p.x - runway.x, dz = p.z - runway.z;
  return { along: dx * d.x + dz * d.z, across: dx * -d.z + dz * d.x };
}
// Metres outside the painted runway, 0 on it.
export function outside(runway, p) {
  const q = onRunway(runway, p);
  return Math.hypot(Math.max(0, Math.abs(q.along) - RUNWAY.length / 2), Math.max(0, Math.abs(q.across) - RUNWAY.width / 2));
}

// Where a point lies from the phone, as it looks on the screen: right and up in metres, `off` the angle from the
// middle of the picture. `inside`: it can be seen in the picture (its half size as tangents).
export function bearing(cam, p, half = { w: 0.4, h: 0.52 }) {
  const f = cam.f, l = Math.hypot(f.x, f.z) || 1, rx = -f.z / l, rz = f.x / l;            // r is right, r x f is up
  const dx = p.x - cam.x, dy = p.y - cam.y, dz = p.z - cam.z;
  const right = dx * rx + dz * rz, up = dx * -rz * f.y + dy * (rz * f.x - rx * f.z) + dz * rx * f.y, ahead = dx * f.x + dy * f.y + dz * f.z;
  return { right, up, ahead, off: Math.atan2(Math.hypot(right, up), ahead), inside: ahead > 0 && Math.abs(right) < ahead * half.w && Math.abs(up) < ahead * half.h };
}

// The score of the main game: the same points and stars, its lengths and speeds made as big as this plane.
// Calm is about walking here, because there is no stick.
export function scoreLanding({ sink, angle, across, pace }) {
  const part = ({ points, full, zero }, v, k = 1) => Math.round(points * clamp((zero * k - v) / ((zero - full) * k), 0, 1));
  const s = {
    soft: part(SCORE.soft, sink, SCALE), angle: part(SCORE.angle, Math.abs(angle)), centre: part(SCORE.centre, Math.abs(across), SCALE),
    calm: part({ points: SCORE.calm.points, full: 0.9, zero: 1.8 }, pace),
  };
  s.total = s.soft + s.angle + s.centre + s.calm;
  s.crash = sink > CRASH.sink * SCALE;
  if (s.crash) s.total = Math.min(s.total, SCORE.crashMax);
  s.stars = s.crash ? 0 : s.total >= SCORE.three ? 3 : s.total >= SCORE.two ? 2 : 1;
  return s;
}

// The floor the camera has shown, in squares. Rings only go where the player has looked, so seldom into a wall.
export class Seen {
  constructor() { this.cells = new Map(); this.wait = 0; }
  key(x, z) { return `${Math.round(x / CELL)},${Math.round(z / CELL)}`; }
  has(x, z) { return this.cells.has(this.key(x, z)); }
  look(cam) {
    const h = headingOf(cam.f), pitch = Math.asin(clamp(cam.f.y, -1, 1));
    for (let p = -0.45; p <= 0.46; p += 0.09) for (let a = -0.36; a <= 0.37; a += 0.12) {
      const down = -(pitch + p); if (down < 0.2 || down > 1.5) continue;
      const far = cam.y / Math.tan(down); if (far > REACH) continue;
      const d = dirOf(h + a), x = cam.x + d.x * far, z = cam.z + d.z * far;
      if (this.cells.size < 4000) this.cells.set(this.key(x, z), { x: Math.round(x / CELL) * CELL, z: Math.round(z / CELL) * CELL });
    }
  }
  // Open enough for a ring: seen, and seen on all four sides.
  open() { return [...this.cells.values()].filter((c) => [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([i, j]) => this.has(c.x + i * CELL, c.z + j * CELL))); }
}

// Three to five rings: the first straight ahead, the others far from each other, in an order without long detours.
export function planRings(seen, cam, look, want, random = Math.random) {
  const eye = clamp(cam.y, 1, 1.8), at = (turn, far) => { const d = dirOf(look + turn); return { x: cam.x + d.x * far, z: cam.z + d.z * far }; };
  const first = at(0, AHEAD + 0.25), rings = [first];
  const spots = seen.open().filter((c) => { const d = flat(c, cam); return d > 1 && d < 2.8; });
  while (rings.length < want) {
    let best = null, most = 0.6;
    for (const c of spots) { const v = Math.min(...rings.map((r) => flat(r, c))) * (0.85 + random() * 0.3); if (v > most) { most = v; best = c; } }
    if (!best) break;
    rings.push({ ...best });
  }
  for (const turn of [0.5, -0.5]) if (rings.length < 3) rings.push(at(turn, AHEAD + 0.1));   // little seen yet: a small fan
  const way = [rings.shift()];
  while (rings.length) { const here = way.at(-1); rings.sort((a, b) => flat(a, here) - flat(b, here)); way.push(rings.shift()); }
  const high = [0.76, 0.58, 0.86, 0.5, 0.7];
  return way.map((r, i) => ({ ...r, y: eye * high[i % 5], heading: towards(cam, r), done: false }));
}

export class Game {
  constructor(random = Math.random) { this.random = random; this.reset(); }

  reset() {
    Object.assign(this, {
      state: 'place', runways: [], trail: [], rings: [], here: 0, plane: null, next: 0, flights: 0, seen: new Seen(), look: null, aimed: null, flow: null,
      last: null, armed: false, pace: 0, spin: 0, paceSum: 0, paceTime: 0, cam: null, events: [], ahead: AHEAD, idle: 0, eye: 1.5,
    });
  }

  get long() { return this.runways.length === 2; }
  get home() { return this.runways[this.here]; }
  get dest() { return this.runways[this.long ? 1 - this.here : this.here]; }
  get flying() { return this.state === 'fly' || this.state === 'takeoff'; }
  get ring() { return this.rings.find((r) => !r.done) || null; }
  get landing() { return this.state === 'fly' && !this.ring; }
  // Over or close to the runway, with the landing open.
  get near() { return this.landing && this.armed && flat(this.plane, this.dest) < NEAR.start; }
  // The way the player really walked, so arrows go through doors and not walls.
  get route() { const t = this.trail; return this.here === 0 ? t : [...t].reverse(); }
  emit(type, data) { this.events.push({ type, ...data }); }
  drain() { const e = this.events; this.events = []; return e; }

  // Where the phone points at the floor. Null when it looks at the horizon or too far away.
  static floorPoint(cam) {
    if (cam.f.y > -0.12) return null;
    const t = cam.y / -cam.f.y, p = { x: cam.x + cam.f.x * t, z: cam.z + cam.f.z * t };
    return flat(p, cam) > 3.5 ? null : p;
  }

  canPlace(p) { return !!p && (this.state === 'place' || (this.state === 'second' && flat(p, this.runways[0]) >= MIN_GAP)); }

  place(p, cam) {
    if (!this.canPlace(p)) return false;
    const heading = headingOf(cam.f), second = this.state === 'second';
    this.runways.push({ x: p.x, z: p.z, heading, base: heading });
    if (second) {
      // Drop the first steps, when the player was still moving around the first runway.
      const a = this.runways[0], leave = this.trail.findLastIndex((t) => flat(t, a) < 0.9);
      this.trail = [{ x: a.x, z: a.z }, ...this.trail.slice(leave + 1), { x: p.x, z: p.z }];
      this.here = 1; this.turnRunways(0);
    }
    this.park();
    this.emit('placed', { index: this.runways.length - 1 });
    return true;
  }

  // After a landing in one room: go and find a place for a second runway.
  goFar() {
    if (this.state !== 'result' || this.long) return false;
    this.state = 'second'; this.here = 0; this.rings = []; this.plane = null; this.trail = [{ x: this.home.x, z: this.home.z }];
    return true;
  }

  // Runways keep the line the player gave them, but point the useful way:
  // home faces the way out, the next runway faces the arriving player, turned by the wind.
  turnRunways(wind) {
    const r = this.route, end = r.length - 1;
    let i = 1, j = end - 1;
    while (i < end && flat(r[i], r[0]) < 1) i++;
    while (j > 0 && flat(r[j], r[end]) < 1) j--;
    const face = (a, from, to) => { const d = dirOf(a.base); return (to.x - from.x) * d.x + (to.z - from.z) * d.z < 0 ? wrap(a.base + Math.PI) : a.base; };
    this.home.heading = face(this.home, r[0], r[i]);
    this.dest.heading = wrap(face(this.dest, r[j], r[end]) + wind);
  }
  // In one room the player can come from either end.
  turnToPlayer(cam, slack = 0) {
    const a = this.dest; if (onRunway(a, cam).along > slack) a.heading = wrap(a.heading + Math.PI);
  }

  park() {
    const a = this.home, d = dirOf(a.heading), back = RUNWAY.length * 0.36;
    this.plane = { x: a.x - d.x * back, y: 0.05, z: a.z - d.z * back, vx: 0, vy: 0, vz: 0, heading: a.heading, bank: 0 };
    this.rings = []; this.state = 'ready';
  }

  canTakeOff(cam) { return this.state === 'ready' && flat(cam, this.home) < 2.5; }

  takeOff(cam) {
    if (!this.canTakeOff(cam)) return false;
    if (!this.long) {
      this.turnToPlayer(cam); this.park();
      this.rings = planRings(this.seen, cam, towards(cam, this.home), Math.min(5, 3 + this.flights), this.random);
    }
    Object.assign(this, { state: 'takeoff', clock: 0, next: 1, armed: false, paceSum: 0, paceTime: 0, eye: cam.y, aimed: null, idle: 0, ahead: AHEAD });
    this.emit('takeoff');
    return true;
  }

  // "Land now": leave the other rings.
  skipRings() { if (this.state === 'fly') this.rings = this.rings.filter((r) => r.done); }

  target(cam) {
    const w = this.landing && this.armed ? 1 - smooth(NEAR.full, NEAR.start, flat(this.plane, this.dest)) : 0;
    // The plane sits where the middle of the screen points, always the same distance away along the floor.
    const level = Math.hypot(cam.f.x, cam.f.z);
    if (level > 0.2 || this.look == null) this.look = headingOf(cam.f);   // straight down has no heading: keep the last one
    const d = dirOf(this.look), slope = clamp(cam.f.y / Math.max(level, 0.2), -2, 0.6), far = this.ahead;
    const floor = w > 0 ? lerp(HOVER, -0.9, w * (1 - smooth(0, 0.2, outside(this.dest, this.plane)))) : HOVER;
    return { x: cam.x + d.x * far, z: cam.z + d.z * far, y: Math.max(floor, cam.y + slope * far), w };
  }

  // Near the runway the plane flies as far out as the runway is, so pointing at the runway always brings it there.
  reach(dt, cam) {
    const a = this.dest, far = flat(cam, a), facing = Math.abs(wrap(towards(cam, a) - (this.look ?? headingOf(cam.f)))) < 0.6;
    const want = this.landing && this.armed && facing && far < 2.6 ? clamp(far, 0.8, 2.1) : AHEAD;
    this.ahead = lerp(this.ahead, want, ease(dt, 2));
  }

  // Tracking was lost and is back: the phone may seem to have jumped, so forget how it moved.
  resume() { this.cam = null; this.aimed = null; this.pace = this.spin = 0; }

  update(dt, cam) {
    dt = clamp(dt, 0, 0.1);
    if (this.cam && dt > 0) {
      const f = this.cam.f, turn = Math.acos(clamp(f.x * cam.f.x + f.y * cam.f.y + f.z * cam.f.z, -1, 1));
      this.pace = lerp(this.pace, flat(cam, this.cam) / dt, ease(dt, 5)); this.spin = lerp(this.spin, turn / dt, ease(dt, 5));
    }
    this.cam = { ...cam };
    this.seen.wait -= dt; if (this.seen.wait <= 0) { this.seen.wait = 0.25; this.seen.look(cam); }

    if (this.state === 'second') { if (flat(cam, this.trail.at(-1)) > 0.45) this.trail.push({ x: cam.x, z: cam.z }); }
    if (this.state === 'takeoff') {
      this.clock += dt;
      const p = this.plane, d = dirOf(p.heading), v = 1.3 * smooth(0, 0.8, this.clock);
      p.x += d.x * v * dt; p.z += d.z * v * dt; p.vx = d.x * v; p.vz = d.z * v;
      p.vy = 0.9 * smooth(0.4, 0.7, this.clock); p.y += p.vy * dt;
      if (this.clock > 1) { this.state = 'fly'; this.ahead = clamp(flat(p, cam), AHEAD, 2.1); this.emit('flying'); }   // go on from here, then ease to the usual distance
    }
    if (this.state === 'fly') this.fly(dt, cam);
  }

  fly(dt, cam) {
    const p = this.plane, steps = Math.max(1, Math.ceil(dt * 120)), h = dt / steps;
    this.paceSum += this.pace * dt; this.paceTime += dt;
    if (flat(p, this.dest) > 2) this.eye = lerp(this.eye, cam.y, ease(dt, 1.5));
    this.reach(dt, cam);
    // How fast the aim point itself moves. Without this the plane falls back towards the phone while walking.
    const aim = this.target(cam);
    if (!this.aimed) this.flow = { x: 0, y: 0, z: 0 };
    else if (dt > 0) for (const q of ['x', 'y', 'z']) this.flow[q] = lerp(this.flow[q], clamp((aim[q] - this.aimed[q]) / dt, -2.5, 2.5), ease(dt, 10));
    this.aimed = aim;
    const flow = this.flow;
    for (let i = 0; i < steps; i++) {
      const t = this.target(cam), quick = ease(h, 20);
      p.vx = lerp(p.vx, (t.x - p.x) * 5 + flow.x, quick);
      p.vz = lerp(p.vz, (t.z - p.z) * 5 + flow.z, quick);
      // Over the runway the plane sinks gently: aim a little into it for a soft touch, far into it for a hard one.
      p.vy = lerp(p.vy, (t.y - p.y) * lerp(5, 1.6, t.w) + flow.y * (1 - t.w), quick);
      const v = Math.hypot(p.vx, p.vy, p.vz), m = 3.5;
      if (v > m) { p.vx *= m / v; p.vy *= m / v; p.vz *= m / v; }
      p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h;
      const turn = wrap(this.look - p.heading);
      p.heading = wrap(p.heading + turn * ease(h, 6));
      p.bank = lerp(p.bank, clamp(turn * 1.6, -0.8, 0.8), ease(h, 5));
      this.passRings(p);
      if (p.y <= 0.03 && p.vy < 0 && t.w > 0.6 && outside(this.dest, p) === 0) return this.touch();
    }
    this.idle += dt;
    if (this.ring && this.idle > PATIENCE) this.bringRing(cam);
    if (this.landing) {
      if (!this.armed && p.y > LIFTED) { this.armed = true; this.emit('armed'); }
      if (!this.long && p.y > HOVER + 0.1) this.turnToPlayer(cam, 0.35);
    }
    const r = this.route;
    if (this.long) for (let i = this.next; i < Math.min(r.length, this.next + 5); i++) if (flat(p, r[i]) < 0.9) { this.next = i + 1; this.emit('waypoint'); }
  }

  // Any ring counts, in any order. A little kinder than it looks.
  passRings(p) {
    for (const r of this.rings) if (!r.done && Math.hypot(p.x - r.x, p.y - r.y, p.z - r.z) < RING + 0.04) {
      r.done = true; this.idle = 0; this.emit('ring', { ring: r, left: this.rings.filter((q) => !q.done).length });
    }
  }
  // A ring behind a sofa or a wall must not stop the game: it comes to where the plane can be without a step.
  bringRing(cam) {
    const r = this.ring, d = dirOf(towards(cam, r)); this.idle = 0;
    Object.assign(r, { x: cam.x + d.x * AHEAD, z: cam.z + d.z * AHEAD, y: clamp(cam.y * 0.72, 0.6, 1.4), heading: headingOf(d) });
    this.emit('closer', { ring: r });
  }

  touch() {
    const p = this.plane, a = this.dest, at = onRunway(a, p), off = wrap(p.heading - a.heading), sink = -p.vy;
    this.last = { sink, off, across: at.across, ...scoreLanding({ sink, angle: off, across: at.across, pace: this.paceSum / Math.max(0.1, this.paceTime) }) };
    Object.assign(p, { y: 0.05, vx: 0, vy: 0, vz: 0, bank: 0 });
    this.state = 'result';
    this.emit('landed', { result: this.last });
  }

  // The same landing again: the plane goes back to the phone, and lands after the player has lifted it.
  retry(cam) {
    if (this.state !== 'result') return;
    Object.assign(this, { state: 'fly', armed: false, aimed: null, eye: cam.y, paceSum: 0, paceTime: 0, ahead: clamp(flat(this.plane, cam), 0.8, 2.1) });
    this.emit('again');
  }

  // The next flight. From the third on the wind turns the runway, so the angle is new each time.
  again() {
    if (this.state !== 'result') return;
    this.flights++;
    const wind = this.flights < 2 ? 0 : (this.random() * 2 - 1) * 0.6;
    if (this.long) { if (!this.last.crash) this.here = 1 - this.here; this.turnRunways(wind); }
    else this.home.heading = wrap(this.home.base + wind);
    this.park();
  }
}
