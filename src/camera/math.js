// Chase camera maths. No three.js, so Node can test it. Units: 1 = 10 cm, seconds, radians.
//
// The camera hangs on an arm from the plane: `yaw` is the way it looks along the arm, `elev` how far
// it sits above the plane, `dist` the arm's length. Every shot is only a different target for the
// same springs, so shots and chase always blend. The plane is placed on the screen by aiming the
// view beside the arm, so it stays in the picture whatever the arm does.

import { PLANES } from '../flight/index.js';

const D = Math.PI / 180;
export const RADIUS = 0.45;            // camera ball; keep camera.near at 0.25 or less so corners stay inside it
const STEP = 1 / 120;
const SPAN = 0.75;                     // half the plane's size, with a little spare
const YAW_SPEED = 2.4, SWING_SPEED = 1.5, SHOT_SPEED = 1.5;
const SHAKE_TIME = 0.35;
const AHEAD = 0.35, BLINK = 0.25;      // seconds: look ahead for walls; the longest the plane may be hidden

// Ways round an obstacle: [swing, rise, cost]. The first is the plain chase position.
const WAYS = [
  [0, 0, 0], [0, -14, 0.12], [0, 18, 0.08], [0, 38, 0.22], [0, 62, 0.38],
  [32, 8, 0.2], [-32, 8, 0.2], [60, 25, 0.42], [-60, 25, 0.42],
].map(([a, b, cost]) => [a * D, b * D, cost]);
const WHISKERS = [[9, 0], [-9, 0], [0, 8], [0, -6]].map((w) => w.map((v) => v * D));

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
const mix = (a, b, k) => a + (b - a) * k;
const ease = (v, a, b) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const node = (x = 0) => ({ x, v: 0 });

/** Critically damped spring, exact for any step. `vmax` limits its speed (and so its acceleration). */
export function spring(o, target, w, h, vmax = Infinity) {
  const e = clamp(o.x - target, -2 * vmax / w, 2 * vmax / w);
  const k = (o.v + w * e) * h, f = Math.exp(-w * h);
  o.v = (o.v - w * k) * f;
  o.x = o.x - e + (e + k) * f;
}

/** Lens for a screen shape. Upright: 55 across if 85 up and down allows it. Sideways: normal. */
export function lens(aspect) {
  const v = clamp(2 * Math.atan(Math.tan(27.5 * D) / aspect), 54 * D, 85 * D);
  return { fov: v, reach: mix(5.9, 7.2, ease(v, 54 * D, 85 * D)) };
}

/** From the plane towards the camera. */
const arm = (yaw, elev) => ({
  x: Math.sin(yaw) * Math.cos(elev), y: Math.sin(elev), z: Math.cos(yaw) * Math.cos(elev),
});

const at = (p, d, k) => ({ x: p.x + d.x * k, y: p.y + d.y * k, z: p.z + d.z * k });

/** How far a camera ball can go from p along the arm, up to `max`. */
function free(world, p, yaw, elev, max) {
  if (!world) return max;
  const hit = world.sweep(p, at(p, arm(yaw, elev), max), RADIUS);
  return hit ? Math.max(0, hit.t * max - 0.02) : max;
}

/** The camera ball moves from a towards b and slides along what it meets, at `full` speed if asked. */
function slide(world, a, b, full) {
  let p = { x: a.x, y: a.y, z: a.z }, go = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
  for (let i = 0; i < 3; i++) {
    const hit = world.sweep(p, at(p, go, 1), RADIUS);
    if (!hit) return at(p, go, 1);
    const n = { x: hit.nx, y: hit.ny, z: hit.nz }, into = go.x * n.x + go.y * n.y + go.z * n.z;
    const t = Math.max(0, hit.t - 0.01);
    p = at(p, go, t);
    const left = Math.hypot(go.x, go.y, go.z) * (1 - t);
    go = at({ x: go.x * (1 - t), y: go.y * (1 - t), z: go.z * (1 - t) }, n, -into * (1 - t));
    if (full) { const k = Math.min(6, left / (Math.hypot(go.x, go.y, go.z) || 1)); go = { x: go.x * k, y: go.y * k, z: go.z * k }; }
    go = at(go, n, 0.002);
  }
  return p;
}

export function createRig() {
  const yaw = node(), climb = node(), elev = node(), dist = node(), turn = node();
  const swing = node(), rise = node(), roll = node(), wide = node(), low = node(), drop = node();
  const bend = node(), over = node();   // the detour as the view knows it
  const slip = [node(), node(), node()], aim = [node(), node(), node()];
  let last = null, way = 0, late = null, shot = null, snap = true, blind = 0, trauma = 0, clock = 0, reduced = false;
  const pose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, fov: 1, dist: 7 };

  /** Where the springs should go now: chase, or the current shot. */
  function goal(s, l, boost) {
    if (!shot) {
      return {
        yaw: s.heading + turn.x * 0.37, w: 5.5, vmax: YAW_SPEED, down: 0.2 + 0.3 * climb.x,
        elev: Math.max(3 * D, 16 * D - climb.x + low.x * 5 * D),
        dist: l.reach * (1 + 0.1 * clamp(s.pace - 1, -0.4, 0.6) + 0.05 * boost - 0.08 * low.x),
      };
    }
    const g = { w: 2.6, vmax: SHOT_SPEED, down: 0.1 };
    if (shot.name === 'takeoff') {
      const k = ease(shot.go, 0.15, 0.9);
      return { ...g, yaw: s.heading + shot.side * mix(75, 0, k) * D, elev: mix(7, 16, k) * D, dist: l.reach * mix(0.85, 1, k), down: mix(0.1, 0.2, k) };
    }
    if (shot.name === 'landing') return { ...g, w: 3.2, vmax: 1.9, yaw: s.heading + shot.side * 68 * D, elev: 8 * D, dist: l.reach * 0.85 };
    return { ...g, yaw: shot.yaw + shot.time * 0.16, elev: (shot.name === 'title' ? 15 : 20) * D, dist: l.reach * 0.95 };
  }

  function startShot(name, s, target, now) {
    if (!name || name === 'chase') { shot = null; if (now) snap = true; return; }
    const side = Math.sign(Math.sin(yaw.x - s.heading)) || 1;
    shot = { name, target, side, time: 0, go: 0, fresh: true, yaw: last && !now ? yaw.x : s.heading + 140 * D };
    if (now) snap = true;
  }

  function update(dt, s, world, { boost = s.boost, aspect = 0.557 } = {}) {
    dt = clamp(dt || 0, 0, 0.1);
    boost = clamp(Number(boost) || 0, 0, 1);
    const l = lens(aspect), here = [s.x, s.y, s.z];
    const floor = world?.floor?.(s.x, s.y, s.z);
    const pace = (s.speed || 0) / (PLANES[s.type]?.cruise ?? 12);   // 1 at cruise
    const height = Number.isFinite(floor) ? s.y - floor : 99;

    if (last && Math.hypot(...here.map((v, i) => v - last.at[i])) > 4 + 60 * dt) snap = true;   // the plane was moved
    if (snap || !last) last = { at: here, vel: null, heading: s.heading, pitch: s.pitch, roll: s.roll };
    // Wheels may sit lower than the camera ball's radius: start the arm a little higher then.
    const p0 = { x: s.x, y: s.y + clamp(0.5 - height, 0, 0.5), z: s.z };
    if (shot?.fresh) {
      shot.fresh = false;
      if (shot.name === 'takeoff' || shot.name === 'landing') {   // the side with more room, else the nearer one
        const room = (k) => free(world, p0, s.heading + k * 70 * D, 8 * D, 8) + (k === shot.side ? 1 : 0);
        shot.side = room(1) >= room(-1) ? 1 : -1;
      }
    }

    // A bump changes the plane's speed at once. The camera keeps its own for a moment, then catches up.
    if (dt > 0) {
      const vel = here.map((v, i) => (v - last.at[i]) / dt);
      if (last.vel) slip.forEach((o, i) => { o.v += last.vel[i] - vel[i]; });
      last.vel = vel;
    }

    const n = Math.max(1, Math.ceil(dt / STEP - 1e-6)), h = dt / n;
    const dh = wrap(s.heading - last.heading), rate = dt > 0 ? clamp(dh / dt, -2.5, 2.5) : 0;
    const slow = s.mode === 'parked' || s.mode === 'stopped' ? 1 : 1 - ease(pace, 0.62, 0.92);
    const lowNow = slow * (1 - ease(height, 4, 10));
    let g;
    const settle = () => {
      turn.x = turn.v = 0; climb.x = clamp(s.pitch * 0.6, -0.45, 0.4); low.x = lowNow; wide.x = boost;
      g = goal({ pace, heading: s.heading }, l, boost);
      yaw.x = g.yaw; elev.x = g.elev; dist.x = g.dist; drop.x = g.down; roll.x = clamp(s.roll * 0.22, -12 * D, 12 * D);
      [yaw, climb, elev, dist, drop, roll, low, wide, swing, rise, bend, over, ...slip, ...aim].forEach((o) => { o.v = 0; });
      [swing, rise, bend, over, ...slip, ...aim].forEach((o) => { o.x = 0; });
      way = 0;
    };
    if (snap) settle();
    const squeezed = 1 - ease(pose.dist, 1.8, 4);
    for (let i = 1; i <= n; i++) {
      const k = i / n;
      const now = { pace, heading: last.heading + dh * k, pitch: mix(last.pitch, s.pitch, k), roll: mix(last.roll, s.roll, k) };
      if (shot) { shot.time += h; shot.go = Math.max(shot.go, s.mode === 'parked' ? 0 : pace); }
      spring(turn, rate, 6, h);
      spring(climb, clamp(now.pitch * 0.6, -0.45, 0.4), 5, h, 1.2);
      spring(low, lowNow, 2, h);
      spring(wide, boost, 3.5, h);
      spring(roll, clamp(now.roll * 0.22, -12 * D, 12 * D), 5, h, 0.6);
      g = goal(now, l, wide.x);
      spring(yaw, yaw.x + wrap(g.yaw - yaw.x), g.w, h, g.vmax);
      spring(elev, g.elev, shot ? 2.6 : 5, h, 1.2);
      spring(drop, g.down, 4, h);
      spring(swing, WAYS[way][0], mix(3.5, 7, squeezed), h, SWING_SPEED);
      spring(rise, WAYS[way][1], mix(3.5, 7, squeezed), h, SWING_SPEED);
      spring(bend, swing.x, 12, h);
      spring(over, rise.x, 12, h);
      slip.forEach((o) => spring(o, 0, 10, h));
      const t = shot?.target;
      aim.forEach((o, j) => spring(o, t ? clamp([t.x, t.y, t.z][j] - here[j], -1, 1) : 0, 2.5, h));
      trauma = Math.max(0, trauma - h / SHAKE_TIME);
      clock += h;
    }
    if (shot?.name === 'takeoff' && shot.go >= 0.9) shot = null;

    // Centre of the arm: the plane, plus the catching up, never through a wall.
    const lim = 0.12 * pose.dist, off = slip.map((o, i) => clamp(o.x + aim[i].x, -lim, lim));
    let p = { x: p0.x + off[0], y: p0.y + off[1], z: p0.z + off[2] };
    const hit = world?.sweep(p0, p, RADIUS);
    if (hit) { const t = Math.max(0, hit.t - 0.05); p = { x: mix(p0.x, p.x, t), y: mix(p0.y, p.y, t), z: mix(p0.z, p.z, t) }; }

    // Choose the way with the most room for the least detour, both now and a moment ahead, so the
    // camera starts to swing before a door frame cuts the arm. The present choice gets a small bonus.
    const want = g.dist, v = last.vel || [0, 0, 0];
    let q = { x: p.x + v[0] * AHEAD, y: p.y + v[1] * AHEAD, z: p.z + v[2] * AHEAD };
    const stop = world?.sweep(p, q, RADIUS);
    if (stop) { const t = Math.max(0, stop.t - 0.05); q = { x: mix(p.x, q.x, t), y: mix(p.y, q.y, t), z: mix(p.z, q.z, t) }; }
    const tilt = (b) => clamp(elev.x + b, -10 * D, 80 * D);
    let best = -9, next = way;
    WAYS.forEach(([a, b, cost], i) => {
      const now = free(world, p, yaw.x + a, tilt(b), want), soon = free(world, q, yaw.x + a, tilt(b), want);
      const score = (0.5 * now + 0.5 * Math.min(now, soon)) / want - cost + (i === way ? 0.08 : 0);
      if (score > best) { best = score; next = i; }
    });
    way = next;
    if (snap) { swing.x = WAYS[way][0]; rise.x = WAYS[way][1]; bend.x = swing.x; over.x = rise.x; }

    // The arm ends at the first thing it meets. Whiskers beside it shorten it gently before that.
    let cy = yaw.x + swing.x, ce = tilt(rise.x);
    let hard = free(world, p, cy, ce, Math.max(want, dist.x));
    const gap = dist.x - hard;
    let hold = false;
    if (!snap && gap > Math.max(0.3, 25 * dt)) {
      // Something slid in between, such as a door frame. Jumping in would be a pop: keep flying on the
      // outside of it while the camera itself is clear and the plane is hidden for a blink at most.
      const c = at(p, arm(cy, ce), dist.x);
      blind = world.sweep(p, c, 0.05) ? blind + dt : 0;
      hold = blind < BLINK && !world.sweep(pose, c, RADIUS);
      if (!hold && hard < 2.4) {   // no room at the plane's tail: cut to the best way round
        swing.x = WAYS[way][0]; rise.x = WAYS[way][1]; swing.v = rise.v = 0;
        cy = yaw.x + swing.x; ce = tilt(rise.x);
        hard = free(world, p, cy, ce, want);
      }
    }
    if (!hold) {
      if (!late) blind = 0;
      let soft = Math.min(want, hard);
      for (const [a, b] of WHISKERS) soft = Math.min(soft, mix(free(world, p, cy + a, ce + b, want), want, 0.45));
      if (snap) dist.x = soft;
      else for (let i = 0; i < n; i++) spring(dist, soft, soft < dist.x || dist.v < 0 ? 13 : 2.4, h);
      if (dist.x > hard) { dist.x = hard; dist.v = Math.min(0, dist.v); }
    } else dist.v = 0;

    // What is left of a jump is spread over a few frames: glide there, sliding round
    // the edge that is in the way. The plane may be out of sight for a blink, not longer.
    let c = at(p, arm(cy, ce), dist.x);
    if (!snap && !hold && gap > Math.max(0.3, 25 * dt)) late = { x: pose.x - c.x, y: pose.y - c.y, z: pose.z - c.z };
    if (late && !snap) {
      const glide = at(c, late, Math.exp(-7 * dt));
      let to = slide(world, pose, glide);
      if (Math.hypot(to.x - glide.x, to.y - glide.y, to.z - glide.z) > 0.01) {   // caught beside the opening: go for the plane
        const gone = Math.hypot(p.x - pose.x, p.y - pose.y, p.z - pose.z), step = Math.min(gone / 2, 18 * dt) / gone;
        to = slide(world, pose, { x: mix(pose.x, p.x, step), y: mix(pose.y, p.y, step), z: mix(pose.z, p.z, step) }, true);
      }
      late = { x: to.x - c.x, y: to.y - c.y, z: to.z - c.z };
      blind = world.sweep(p, to, 0.05) ? blind + dt : 0;
      const rest = Math.hypot(late.x, late.y, late.z);
      if (rest < 0.02 || rest > 4 || blind >= BLINK) late = null; else c = to;
    } else late = null;
    const arrow = { x: c.x - p.x, y: c.y - p.y, z: c.z - p.z }, r = Math.max(0.3, Math.hypot(arrow.x, arrow.y, arrow.z));
    if (late) { cy += wrap(Math.atan2(arrow.x, arrow.z) - cy); ce = Math.asin(clamp(arrow.y / r, -1, 1)); }

    // Aim: plane below the middle, view turned into the turn, and back to the course after a detour.
    const up = clamp(over.x / (62 * D), 0, 1);
    const fov = l.fov + (reduced ? 0 : wide.x * (l.fov > 80 * D ? 2 : 5) * D);
    const tv = Math.tan(fov / 2), th = tv * aspect;
    const side = clamp(Math.tan(clamp((shot ? 0 : 0.1 * turn.x) - bend.x * 0.5, -1, 1)) / th, -0.4, 0.4);
    const down = mix(drop.x, 0.5, up);
    const nx = clamp(side, -1, 1) * clamp((0.92 - SPAN / r / th) / 0.4, 0, 1);
    const ny = Math.min(down, Math.max(0, 0.9 - SPAN / r / tv));
    const j = reduced ? 0 : 0.012 * trauma * trauma * shakeSize;
    pose.x = c.x; pose.y = c.y; pose.z = c.z;
    pose.yaw = cy + Math.atan(nx * th) + j * Math.sin(clock * 71);
    pose.pitch = -ce + Math.atan(ny * tv) + j * Math.sin(clock * 83 + 1);
    pose.roll = reduced ? 0 : -roll.x * (shot ? 0.3 : 1);
    pose.fov = fov; pose.dist = r;
    last.at = here; last.heading = s.heading; last.pitch = s.pitch; last.roll = s.roll;
    snap = false;
    return pose;
  }

  let shakeSize = 0;
  return {
    update, pose,
    shot: startShot,
    cut() { shot = null; snap = true; trauma = 0; },
    shake(k) { k = clamp(k || 0, 0, 1); shakeSize = Math.max(k, shakeSize * trauma * trauma); trauma = 1; },
    setReduced(on) { reduced = !!on; },
    get shotName() { return shot?.name ?? null; },
  };
}
