// Flight rules. No graphics, no DOM: everything here runs in Node tests.
// Units are metres, seconds and radians. y is up. Heading 0 looks along -z.

export const RUNWAY = { length: 1.3, width: 0.44 };
export const MIN_AIRPORT_GAP = 1.8;
export const AHEAD = 1.2;                     // the plane flies this far in front of the phone, measured along the floor
const APPROACH = { start: 1.7, full: 1.0 };   // distance to the runway where landing fades in
const CRUISE_FLOOR = 0.25;                    // away from the runway the plane stays this high
const REARM = 1.5;                            // step back this far before another try

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const headingOf = (f) => Math.atan2(-f.x, -f.z);
export const dirOf = (h) => ({ x: -Math.sin(h), z: -Math.cos(h) });
export const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Position of a point in runway coordinates: along the runway and across it.
export function onRunway(airport, p) {
  const d = dirOf(airport.heading), dx = p.x - airport.x, dz = p.z - airport.z;
  return { along: dx * d.x + dz * d.z, across: dx * -d.z + dz * d.x };
}

export function scoreLanding({ sink, angle, across, pace }) {
  const part = (max, v, good, bad) => Math.round(max * (1 - clamp((v - good) / (bad - good), 0, 1)));
  const s = {
    soft: part(40, sink, 0.25, 1.1),
    angle: part(30, Math.abs(angle), 0.14, 0.87),
    centre: part(20, Math.abs(across), 0.03, RUNWAY.width / 2),
    calm: part(10, pace, 0.9, 1.8),
  };
  s.total = s.soft + s.angle + s.centre + s.calm;
  s.crash = sink > 1.4 || Math.abs(angle) > 1.22;
  if (s.crash) s.total = Math.min(s.total, 20);
  s.stars = s.crash ? 0 : s.total >= 85 ? 3 : s.total >= 60 ? 2 : 1;
  return s;
}

export class Game {
  constructor(random = Math.random) { this.random = random; this.reset(); }

  reset() {
    Object.assign(this, { state: 'placeA', airports: [], trail: [], here: 0, plane: null, next: 0, flights: 0, tries: 0, look: null, aimed: null, flow: null, last: null, armed: false, pace: 0, paceSum: 0, paceTime: 0, cam: null, events: [] });
  }

  get dest() { return this.airports[1 - this.here]; }
  get home() { return this.airports[this.here]; }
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

  canPlace(p) { return !!p && (this.state === 'placeA' || (this.state === 'placeB' && flat(p, this.airports[0]) >= MIN_AIRPORT_GAP)); }

  place(p, cam) {
    if (!this.canPlace(p)) return false;
    const heading = headingOf(cam.f);
    this.airports.push({ x: p.x, z: p.z, heading, base: heading });
    if (this.state === 'placeA') { this.trail = [{ x: p.x, z: p.z }]; this.state = 'placeB'; }
    else {
      // Drop the first steps, when the player was still moving around airport A.
      const a = this.airports[0], leave = this.trail.findLastIndex((t) => flat(t, a) < 0.9);
      this.trail = [{ x: a.x, z: a.z }, ...this.trail.slice(leave + 1), { x: p.x, z: p.z }];
      this.here = 1; this.turnRunways(0); this.park();
    }
    this.emit('placed', { index: this.airports.length - 1 });
    return true;
  }

  // Runways keep the line the player gave them, but point the useful way:
  // home faces the way out, the next airport faces the arriving player, turned by the wind.
  turnRunways(wind) {
    const r = this.route, end = r.length - 1;
    let i = 1, j = end - 1;
    while (i < end && flat(r[i], r[0]) < 1) i++;
    while (j > 0 && flat(r[j], r[end]) < 1) j--;
    const face = (a, from, to) => { const d = dirOf(a.base); return (to.x - from.x) * d.x + (to.z - from.z) * d.z < 0 ? wrap(a.base + Math.PI) : a.base; };
    this.home.heading = face(this.home, r[0], r[i]);
    this.dest.heading = wrap(face(this.dest, r[j], r[end]) + wind);
  }

  park() {
    const a = this.home, d = dirOf(a.heading), back = RUNWAY.length * 0.36;
    this.plane = { x: a.x - d.x * back, y: 0.05, z: a.z - d.z * back, vx: 0, vy: 0, vz: 0, heading: a.heading, bank: 0 };
    this.state = 'ready';
  }

  canTakeOff(cam) { return this.state === 'ready' && flat(cam, this.home) < 2; }

  takeOff(cam) {
    if (!this.canTakeOff(cam)) return false;
    Object.assign(this, { state: 'takeoff', clock: 0, next: 1, armed: false, paceSum: 0, paceTime: 0, eye: cam.y, aimed: null });
    this.emit('takeoff');
    return true;
  }

  target(cam) {
    const near = 1 - smooth(APPROACH.full, APPROACH.start, flat(this.plane, this.dest));
    const w = this.armed ? near : 0;
    // The plane sits where the middle of the screen points, always the same distance away along the floor.
    const level = Math.hypot(cam.f.x, cam.f.z);
    if (level > 0.2 || this.look == null) this.look = headingOf(cam.f);   // straight down has no heading: keep the last one
    const d = dirOf(this.look), slope = clamp(cam.f.y / Math.max(level, 0.2), -2, 0.6);
    return { x: cam.x + d.x * AHEAD, z: cam.z + d.z * AHEAD, y: Math.max(lerp(CRUISE_FLOOR, -0.9, w), cam.y + slope * AHEAD), w };
  }

  update(dt, cam) {
    dt = clamp(dt, 0, 0.1);
    if (this.cam && dt > 0) this.pace = lerp(this.pace, flat(cam, this.cam) / dt, 1 - Math.exp(-dt * 5));
    this.cam = { ...cam };

    if (this.state === 'placeB') {
      const t = this.trail[this.trail.length - 1];
      if (flat(cam, t) > 0.45) this.trail.push({ x: cam.x, z: cam.z });
    }
    if (this.state === 'takeoff') {
      this.clock += dt;
      const p = this.plane, d = dirOf(p.heading), v = 1.6 * smooth(0, 0.9, this.clock);
      p.x += d.x * v * dt; p.z += d.z * v * dt; p.vx = d.x * v; p.vz = d.z * v;
      p.vy = this.clock > 0.55 ? 0.9 : 0; p.y += p.vy * dt;
      if (this.clock > 1.1) this.state = 'fly';
    }
    if (this.state === 'fly') this.fly(dt, cam);
  }

  fly(dt, cam) {
    const p = this.plane, steps = Math.max(1, Math.ceil(dt * 120)), h = dt / steps;
    this.paceSum += this.pace * dt; this.paceTime += dt;
    if (flat(p, this.dest) > 2) this.eye = lerp(this.eye, cam.y, 1 - Math.exp(-dt * 1.5));
    if (!this.armed && flat(p, this.dest) > REARM) { this.armed = true; this.emit('armed'); }
    // How fast the aim point itself moves. Without this the plane falls back towards the phone while walking.
    const aim = this.target(cam);
    if (!this.aimed) this.flow = { x: 0, y: 0, z: 0 };
    else if (dt > 0) for (const q of ['x', 'y', 'z']) this.flow[q] = lerp(this.flow[q], clamp((aim[q] - this.aimed[q]) / dt, -2.5, 2.5), 1 - Math.exp(-dt * 10));
    this.aimed = aim;
    const flow = this.flow;
    for (let i = 0; i < steps; i++) {
      const t = this.target(cam), quick = 1 - Math.exp(-h * 20);
      p.vx = lerp(p.vx, (t.x - p.x) * 5 + flow.x, quick);
      p.vz = lerp(p.vz, (t.z - p.z) * 5 + flow.z, quick);
      // Over the runway the plane sinks gently: aim a little into it for a soft touch, far into it for a hard one.
      p.vy = lerp(p.vy, (t.y - p.y) * lerp(5, 1.6, t.w) + flow.y * (1 - t.w), quick);
      const v = Math.hypot(p.vx, p.vy, p.vz), m = 3.5;
      if (v > m) { p.vx *= m / v; p.vy *= m / v; p.vz *= m / v; }
      p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h;
      const turn = wrap(this.look - p.heading);
      p.heading = wrap(p.heading + turn * (1 - Math.exp(-h * 6)));
      p.bank = lerp(p.bank, clamp(turn * 1.6, -0.8, 0.8), 1 - Math.exp(-h * 5));
      if (p.y <= 0.03 && p.vy < 0 && t.w > 0.6) return this.touch();
    }
    const r = this.route;
    for (let i = this.next; i < Math.min(r.length, this.next + 5); i++) if (flat(p, r[i]) < 0.9) { this.next = i + 1; this.emit('waypoint'); }
  }

  touch() {
    const p = this.plane, a = this.dest, at = onRunway(a, p);
    this.tries++;
    const hit = Math.abs(at.along) <= RUNWAY.length / 2 && Math.abs(at.across) <= RUNWAY.width / 2;
    const s = hit ? scoreLanding({ sink: -p.vy, angle: wrap(p.heading - a.heading), across: at.across, pace: this.paceSum / Math.max(0.1, this.paceTime) }) : null;
    this.last = { hit, sink: -p.vy, off: wrap(p.heading - a.heading), ...(s || { total: 0, stars: 0, crash: true }) };
    Object.assign(p, { y: 0.05, vx: 0, vy: 0, vz: 0, bank: 0 });
    this.state = 'result';
    this.emit('landed', { result: this.last });
  }

  // Same landing again: the plane lifts back to the phone and the player steps back.
  retry(cam) { if (this.state !== 'result') return; this.state = 'fly'; this.armed = false; this.aimed = null; this.eye = cam.y; this.paceSum = this.paceTime = 0; this.emit('takeoff'); }

  // Fly back the other way. The wind turns the next runway, so the angle is new each time.
  flyBack() {
    if (this.state !== 'result' || this.last.crash) return;
    this.flights++;
    this.here = 1 - this.here;
    this.turnRunways(this.flights < 2 ? 0 : (this.random() * 2 - 1) * 0.7);
    this.park();
  }
}
