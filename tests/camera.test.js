import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createChase } from '../src/camera/index.js';
import { createRig, lens, wrap, RADIUS } from '../src/camera/math.js';
import { PLANES, newFlight, stepFlight } from '../src/flight/index.js';
import { ROOMS, DOORS, CEILING } from '../src/world/house.js';

const UP = 390 / 700, SIDE = 844 / 390, DEG = 180 / Math.PI;
const random = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

// ---- a house made of boxes [x0,y0,z0, x1,y1,z1]
const T = 0.5;   // half a wall
function houseBoxes() {
  const boxes = [];
  for (const r of Object.values(ROOMS)) {
    const [x0, x1, z0, z1] = [r.x - r.w / 2, r.x + r.w / 2, r.z - r.d / 2, r.z + r.d / 2];
    boxes.push([x0, -1, z0, x1, 0, z1]);
    if (r.open) { boxes.push([x0 - 1, 0, z0, x0, 60, z1], [x1, 0, z0, x1 + 1, 60, z1], [x0, 0, z1, x1, 60, z1 + 1], [85, 26, z0 - 1, x1, 60, z0]); continue; }   // invisible fence
    boxes.push([x0, CEILING, z0, x1, CEILING + 1, z1]);
    for (const [axis, at, a, b] of [['x', x0, z0, z1], ['x', x1, z0, z1], ['z', z0, x0, x1], ['z', z1, x0, x1]]) {
      const put = (c, d, y0, y1) => { if (d > c && y1 > y0) boxes.push(axis === 'x' ? [at - T, y0, c, at + T, y1, d] : [c, y0, at - T, d, y1, at + T]); };
      const door = Object.values(DOORS).find((o) => o.axis === axis && o[axis] === at && o[axis === 'x' ? 'z' : 'x'] >= a && o[axis === 'x' ? 'z' : 'x'] <= b);
      if (!door) { put(a, b, 0, CEILING); continue; }
      const m = axis === 'x' ? door.z : door.x;
      put(a, m - door.w / 2, 0, CEILING); put(m + door.w / 2, b, 0, CEILING);
      put(m - door.w / 2, m + door.w / 2, 0, door.y0); put(m - door.w / 2, m + door.w / 2, door.y1, CEILING);
    }
  }
  return boxes;
}
const furniture = [
  [-30, 0, -10, -18, 9, 12], [-8, 0, -26, 10, 7, -20], [12, 0, -8, 22, 5, 6], [26, 0, 18, 33, 20, 28],
  [47, 0, -14, 53, 10, -6], [84, 0, -14, 96, 9, 2], [62, 0, -29, 72, 22, -22], [30, 0, -78, 52, 6, -62],
  [84, 18, -29, 104, 25, -24], [10, 0, 60, 26, 8, 72], [60, 0, 80, 64, 24, 84],
];
function world(boxes) {
  return {
    boxes,
    sweep(a, b, r) {   // fat boxes: a little stricter than a true ball
      let best = null;
      const o = [a.x, a.y, a.z], d = [b.x - a.x, b.y - a.y, b.z - a.z];
      for (const q of boxes) {
        let t0 = -Infinity, t1 = Infinity, n = 0;
        for (let i = 0; i < 3; i++) {
          const lo = q[i] - r - o[i], hi = q[i + 3] + r - o[i];
          if (Math.abs(d[i]) < 1e-12) { if (lo >= 0 || hi <= 0) t1 = -Infinity; continue; }
          const u = Math.min(lo / d[i], hi / d[i]), v = Math.max(lo / d[i], hi / d[i]);
          if (u > t0) { t0 = u; n = i; }
          t1 = Math.min(t1, v);
        }
        if (t0 < t1 && t1 > 1e-9 && t0 <= 1 && (!best || t0 < best.t)) best = { t: Math.max(0, t0), axis: n };
      }
      if (!best) return null;
      const s = [0, 0, 0]; s[best.axis] = -Math.sign(d[best.axis]);
      return { t: best.t, nx: s[0], ny: s[1], nz: s[2], name: 'box' };
    },
    floor(x, y, z) {
      let top = -Infinity;
      for (const q of boxes) if (x > q[0] && x < q[3] && z > q[2] && z < q[5] && q[4] <= y + 0.01) top = Math.max(top, q[4]);
      return top;
    },
  };
}
const house = world([...houseBoxes(), ...furniture]);

// ---- the real flight code with a simple pilot
function plane(type = 'firefighter', o = {}) {
  const s = newFlight(type, { x: 0, y: 0, z: 10, heading: 0, length: 16 });
  return Object.assign(s, { mode: 'air', y: 12, speed: PLANES[type].cruise }, o);
}
/** One step towards a point. True when it is reached. */
function fly(s, goal, dt, w, boost = false) {
  const dx = goal[0] - s.x, dy = goal[1] - s.y, dz = goal[2] - s.z, flat = Math.hypot(dx, dz);
  const off = wrap(Math.atan2(-dx, -dz) - s.heading);
  if (s.mode !== 'air') Object.assign(s, { mode: 'air', y: s.y + 0.5, pitch: 0.3, speed: PLANES[s.type].cruise });
  const before = [s.x, s.y, s.z];
  stepFlight(s, { x: -off * 2.5, y: (Math.atan2(dy, flat) - s.pitch) * 3 + s.pitch * 1.6, boost: boost && Math.abs(off) < 0.5, brake: Math.abs(off) > 1 }, dt, w);
  s.moved = Math.hypot(s.x - before[0], s.y - before[1], s.z - before[2]);
  return flat < 3 && Math.abs(dy) < 3;
}

/** Screen position, -1..1, of a point. */
function project(p, aspect, [x, y, z]) {
  let a = x - p.x, b = y - p.y, c = z - p.z, t;
  t = a * Math.cos(p.yaw) - c * Math.sin(p.yaw); c = a * Math.sin(p.yaw) + c * Math.cos(p.yaw); a = t;
  t = b * Math.cos(p.pitch) + c * Math.sin(p.pitch); c = -b * Math.sin(p.pitch) + c * Math.cos(p.pitch); b = t;
  t = a * Math.cos(p.roll) + b * Math.sin(p.roll); b = -a * Math.sin(p.roll) + b * Math.cos(p.roll); a = t;
  const k = -c * Math.tan(p.fov / 2);
  return { x: a / k / aspect, y: b / k, ok: c < -0.2 };
}
/** Wing tips, nose and tail on the screen. */
function outline(p, s, aspect) {
  const f = [-Math.sin(s.heading), -Math.cos(s.heading)], c = Math.cos(s.roll), n = Math.sin(s.roll);
  const w = (k) => [s.x - f[1] * 0.65 * c * k, s.y - 0.65 * n * k, s.z + f[0] * 0.65 * c * k];
  const l = (k) => [s.x + f[0] * 0.6 * k, s.y + Math.sin(s.pitch) * 0.6 * k, s.z + f[1] * 0.6 * k];
  return [w(1), w(-1), l(1), l(-1)].map((q) => project(p, aspect, q));
}
const inside = (p, q, r = RADIUS - 0.02) => p.x > q[0] - r && p.x < q[3] + r && p.y > q[1] - r && p.y < q[4] + r && p.z > q[2] - r && p.z < q[5] + r;

const DOOR_TOUR = [
  [0, 12, 10], [30, 10, 0], [40, 10, 0], [45, 12, 6], [51, 12, 10], [60, 12, 10], [80, 15, 18], [80, 16, 34], [60, 10, 60],
  [0, 8, 50], [0, 10, 26], [0, 12, 5], [30, 6, 2], [42, 8, -4], [45, 10, -26], [45, 10, -36], [60, 14, -60], [45, 18, -36], [45, 18, -24], [39, 18, 0], [30, 18, 0],
];
const rooms = Object.entries(ROOMS);

function tour(seed, aspect, seconds, reduced = false) {
  const r = random(seed), types = Object.keys(PLANES), s = plane(types[seed % 3]), rig = createRig(), dt = 1 / 60;
  rig.setReduced(reduced);
  const m = { bad: 0, pops: 0, fast: 0, hidden: 0, blink: 0, longest: 0, edge: 0, near: 99, close: 0, jump: 0, spin: 0, accel: 0, frames: 0, bumps: 0, doors: 0 };
  let i = 0, goal = DOOR_TOUR[0], wild = 0, old = null, rate = [0, 0], inDoor = false, sinceHit = 9;
  for (let t = 0; t < seconds; t += dt) {
    const at = fly(s, goal, dt, house, seed % 2 === 0);
    if (s.events.splice(0).some((e) => e.type === 'bump')) { m.bumps++; sinceHit = 0; rig.shake(0.6); }
    sinceHit += dt; wild -= dt;
    if (at === true || wild < -9) {
      if (r() < 0.35) {   // anywhere in this room, walls and corners too
        const [, q] = rooms.find(([, q]) => Math.abs(s.x - q.x) <= q.w / 2 && Math.abs(s.z - q.z) <= q.d / 2) || rooms[0];
        goal = [q.x + (r() - 0.5) * q.w, 1 + r() * 24, q.z + (r() - 0.5) * q.d];
      } else goal = DOOR_TOUR[i = (i + 1) % DOOR_TOUR.length];
      wild = 0;
    }
    if (!rooms.some(([, q]) => Math.abs(s.x - q.x) < q.w / 2 && Math.abs(s.z - q.z) < q.d / 2) || s.y > 25.6) Object.assign(s, plane(s.type));
    const door = Object.values(DOORS).some((d) => Math.abs(s[d.axis] - d[d.axis]) < 0.5 && Math.abs(s[d.axis === 'x' ? 'z' : 'x'] - d[d.axis === 'x' ? 'z' : 'x']) < d.w / 2);
    if (door && !inDoor) m.doors++;
    inDoor = door;
    const p = { ...rig.update(dt, s, house, { aspect }) };
    m.frames++;
    m.blink = house.sweep(s, p, 0.05) ? (m.blink || 0) + 1 : 0;
    m.longest = Math.max(m.longest, m.blink);
    if (house.boxes.some((q) => inside(p, q))) m.bad++;
    if (!rooms.some(([, q]) => Math.abs(p.x - q.x) <= q.w / 2 && Math.abs(p.z - q.z) <= q.d / 2)) m.bad++;
    if (m.blink) m.hidden++;
    for (const q of outline(p, s, aspect)) m.edge = Math.max(m.edge, q.ok ? Math.max(Math.abs(q.x), Math.abs(q.y)) : 9);
    m.near = Math.min(m.near, p.dist);
    if (p.dist < 3) m.close++;
    if (old && Math.hypot(s.x - old.s.x, s.y - old.s.y, s.z - old.s.z) < 2) {
      const now = [wrap(p.yaw - old.p.yaw) / dt, (p.pitch - old.p.pitch) / dt];
      if (Math.abs(p.dist - old.p.dist) > 1) m.pops++;
      if (Math.hypot(...now) > 5) m.fast++;
      m.spin = Math.max(m.spin, Math.hypot(...now));
      if (sinceHit > 1) m.accel = Math.max(m.accel, Math.hypot(now[0] - rate[0], now[1] - rate[1]) / dt);
      rate = now;
      m.jump = Math.max(m.jump, Math.abs(p.dist - old.p.dist));
    } else rate = [0, 0];
    old = { p, s: { ...s } };
  }
  return m;
}

test('flights through the house: never in a wall, plane always in the picture', () => {
  for (const [name, aspect] of [['upright', UP], ['sideways', SIDE]]) {
    const sum = { bad: 0, pops: 0, fast: 0, hidden: 0, blink: 0, longest: 0, edge: 0, near: 99, close: 0, jump: 0, spin: 0, accel: 0, frames: 0, bumps: 0, doors: 0 };
    for (let seed = 1; seed <= 8; seed++) {
      const m = tour(seed * 77, aspect, 150);
      for (const k in sum) sum[k] = k === 'near' ? Math.min(sum[k], m[k]) : /edge|jump|spin|accel|longest/.test(k) ? Math.max(sum[k], m[k]) : sum[k] + m[k];
    }
    if (process.env.SHOW) console.log(name, JSON.stringify(sum, (k, v) => typeof v === 'number' ? +v.toFixed(2) : v));
    assert.ok(sum.doors > 60, `${name}: only ${sum.doors} doors flown`);
    assert.equal(sum.bad, 0, `${name}: camera in a wall or outside`);
    assert.ok(sum.edge < 0.95, `${name}: plane near the edge of the screen, ${sum.edge}`);
    assert.ok(sum.longest <= 17, `${name}: plane hidden for ${sum.longest} frames`);
    assert.ok(sum.hidden / sum.frames < 0.002, `${name}: plane hidden ${sum.hidden} frames`);
    assert.ok(sum.near > 1.8, `${name}: camera ${sum.near} from the plane`);
    assert.ok(sum.close / sum.frames < 0.02, `${name}: too close in ${sum.close} frames`);
    // Scraping a door frame can still force a quick move. It must stay rare.
    assert.ok(sum.pops <= sum.doors / 25, `${name}: ${sum.pops} jumps in ${sum.doors} doors`);
    assert.ok(sum.fast / sum.frames < 0.001, `${name}: ${sum.fast} frames turned faster than 5 rad/s`);
  }
});

test('lens: wide enough upright, normal sideways', () => {
  for (const aspect of [390 / 844, UP, 0.75, SIDE]) {
    const v = lens(aspect).fov, h = 2 * Math.atan(Math.tan(v / 2) * aspect);
    assert.ok(v * DEG <= 85.01);
    assert.ok(h * DEG >= 53.9 || v * DEG > 84.9, `${h * DEG}`);
  }
  assert.ok(lens(SIDE).fov * DEG < 60);
});

/** Free flight with nothing around: fn(t) gives what to change on the plane. */
function open(seconds, dt, aspect, change, rig = createRig()) {
  const s = { type: 'firefighter', mode: 'air', x: 0, y: 12, z: 0, heading: 0, pitch: 0, roll: 0, speed: 12, boost: 0 };
  const poses = [];
  for (let i = 1; i <= Math.round(seconds / dt); i++) {
    const t = i * dt, old = s.heading;
    Object.assign(s, change(t));
    const h = (s.heading + old) / 2;
    s.x -= Math.sin(h) * s.speed * dt; s.z -= Math.cos(h) * s.speed * dt; s.y += Math.sin(s.pitch) * s.speed * dt;
    poses.push({ ...rig.update(dt, s, null, { aspect }) });
  }
  return { poses, s, p: poses.at(-1), rig };
}
const width = ({ p, s }, aspect) => { const [a, b] = outline(p, s, aspect); return Math.abs(a.x - b.x) / 2; };

test('plane size and place on the screen', () => {
  const cruise = open(4, 1 / 60, UP, () => ({})), boost = open(4, 1 / 60, UP, () => ({ speed: 18, boost: 1 }));
  const a = width(cruise, UP), b = width(boost, UP), c = width(open(4, 1 / 60, SIDE, () => ({})), SIDE);
  const at = project(cruise.p, UP, [cruise.s.x, cruise.s.y, cruise.s.z]);
  if (process.env.SHOW) console.log('width', a, 'boost', b, 'sideways', c, 'place', at, 'dist', cruise.p.dist, boost.p.dist);
  assert.ok(a > 0.15 && a < 0.2, `cruise ${a}`);
  assert.ok(b < a && b > 0.13, `boost ${b}`);
  assert.ok(c > 0.08 && c < 0.2, `sideways ${c}`);
  assert.ok(at.y < -0.1 && at.y > -0.35 && Math.abs(at.x) < 0.01);
  assert.ok(boost.p.fov > cruise.p.fov);
});

test('looks into turns and rolls only a little', () => {
  const turn = open(4, 1 / 60, UP, (t) => ({ heading: t * 1.2, roll: -1 }));   // left
  const lead = wrap(turn.p.yaw - turn.s.heading), at = project(turn.p, UP, [turn.s.x, turn.s.y, turn.s.z]);
  if (process.env.SHOW) console.log('turn lead', lead * DEG, 'roll', turn.p.roll * DEG, 'x', at.x);
  assert.ok(lead > 0.05 && lead < 0.4);
  assert.ok(at.x > 0.05 && at.x < 0.5);
  assert.ok(turn.p.roll > 0.05 && turn.p.roll * DEG <= 12.01);   // left wing down, like the plane
});

test('same picture at 30, 60 and 120 frames a second', () => {
  const path = (t) => ({ heading: Math.sin(t * 1.3), roll: -Math.cos(t * 1.3), pitch: 0.4 * Math.sin(t), boost: t > 2 ? 1 : 0, speed: 12 });
  const [a, b, c] = [30, 60, 120].map((f) => open(5, 1 / f, UP, path));
  for (const q of [a, b]) {
    for (const k of ['yaw', 'pitch', 'roll', 'fov']) assert.ok(Math.abs(q.p[k] - c.p[k]) < 0.01, `${k} ${q.p[k]} ${c.p[k]}`);
    for (const k of 'xyz') assert.ok(Math.abs((q.p[k] - q.s[k]) - (c.p[k] - c.s[k])) < 0.15, k);
  }
});

test('calm: sudden turns are slowed, thumb jitter is not seen', () => {
  const flip = open(4, 1 / 60, UP, (t) => ({ heading: t > 1 ? 3 : 0 })).poses;
  let fast = 0;
  for (let i = 1; i < flip.length; i++) fast = Math.max(fast, Math.abs(flip[i].yaw - flip[i - 1].yaw) * 60);
  assert.ok(fast < 3, `${fast} rad/s`);
  const shaky = open(3, 1 / 60, UP, (t) => ({ heading: 0.01 * Math.sin(t * 60), pitch: 0.02 * Math.sin(t * 50) })).poses.slice(90);
  if (process.env.SHOW) console.log('flip', fast, 'jitter', Math.max(...shaky.map((p) => Math.abs(p.yaw))));
  assert.ok(Math.max(...shaky.map((p) => Math.abs(p.yaw))) < 0.0035);
});

test('low and slow: closer and higher than at cruise', () => {
  const w = world([[-500, -1, -500, 500, 0, 500]]);
  const look = (o) => {
    const rig = createRig(), s = plane('firefighter', { y: 2, ...o });
    let p; for (let i = 0; i < 240; i++) p = rig.update(1 / 60, s, w, { aspect: UP });
    return { dist: p.dist, up: (p.y - s.y) / p.dist };
  };
  const slow = look({ speed: 6.5 }), cruise = look({});
  assert.ok(slow.dist < cruise.dist && slow.up > cruise.up);
});

test('shake is small and short; reduced motion turns off shake, roll and zoom', () => {
  const run = (shake, reduced) => {
    const rig = createRig(); rig.setReduced(reduced);
    open(1, 1 / 60, UP, () => ({}), rig);
    if (shake) rig.shake(1);
    return open(0.5, 1 / 60, UP, () => ({ roll: 1, boost: 1 }), rig).poses;
  };
  const diff = (a, b) => a.map((p, i) => Math.abs(p.yaw - b[i].yaw));
  const d = diff(run(true, false), run(false, false));
  assert.ok(Math.max(...d) > 0.002 && Math.max(...d) < 0.02);
  assert.ok(Math.max(...d.slice(23)) < 1e-9);
  const q = run(true, true);
  assert.equal(Math.max(...diff(q, run(false, true))), 0);
  assert.ok(q.every((p) => p.roll === 0 && p.fov === q[0].fov));
});

test('shots blend smoothly, stay clear of furniture, and cut is immediate', () => {
  const rig = createRig(), s = plane('firefighter', { mode: 'parked', x: 0, y: 0.51, z: 10, speed: 0 }), dt = 1 / 60;
  let old = null, spin = 0, step = 0, edge = 0;
  const run = (seconds, move = () => {}) => {
    for (let t = 0; t < seconds; t += dt) {
      move(dt);
      const p = { ...rig.update(dt, s, house, { aspect: UP }) };
      assert.ok(!house.boxes.some((q) => inside(p, q)));
      for (const q of outline(p, s, UP)) edge = Math.max(edge, q.ok ? Math.max(Math.abs(q.x), Math.abs(q.y)) : 9);
      if (old) {
        spin = Math.max(spin, Math.abs(wrap(p.yaw - old.yaw)) / dt);
        step = Math.max(step, Math.hypot(p.x - old.x, p.y - old.y, p.z - old.z));
      }
      old = p;
    }
    return old;
  };
  rig.shot('title', s, null, true);
  const a = run(1).yaw, b = run(4).yaw;
  assert.ok(wrap(b - a) > 0.4 && wrap(b - a) < 1);
  rig.shot('takeoff', s);
  run(3);
  s.mode = 'roll';
  run(5, () => { s.speed = Math.min(12, s.speed + 8 * dt); s.z -= s.speed * dt; if (s.speed > 10) { s.mode = 'air'; s.y += 4 * dt; } if (s.z < -15) s.z += s.speed * dt; });
  assert.equal(rig.shotName, null);
  assert.ok(Math.abs(wrap(old.yaw - s.heading)) < 0.3);
  s.mode = 'stopped'; s.speed = 0;
  rig.shot('landing', s, { x: s.x, y: s.y, z: s.z - 4 });
  const low = run(2.5);
  assert.ok(Math.abs(wrap(low.yaw - s.heading)) > 0.8 && low.y - s.y < 2.5);
  rig.shot('result', s);
  run(4);
  if (process.env.SHOW) console.log('shots: spin', spin, 'step', step, 'edge', edge);
  assert.ok(spin < 2.5 && step < 0.6 && edge < 0.95, `${spin} ${step} ${edge}`);
  rig.cut(s);
  const p = rig.update(dt, s, house, { aspect: UP });
  assert.ok(Math.abs(wrap(p.yaw - s.heading)) < 0.01);
});

test('index.js: three.js shows the same picture', () => {
  const camera = new THREE.PerspectiveCamera(50, UP, 0.2, 300), chase = createChase(camera), s = plane('jet', { roll: 0.6, pitch: 0.2, heading: 0.7 });
  const rig = createRig();
  for (let i = 0; i < 30; i++) { s.heading += 0.02; chase.update(1 / 60, s, house, { boost: 1 }); rig.update(1 / 60, s, house, { boost: 1, aspect: UP }); }
  camera.updateMatrixWorld();
  const a = new THREE.Vector3(0.65, 0, 0).applyEuler(new THREE.Euler(s.pitch, s.heading, -s.roll, 'YXZ')).add(new THREE.Vector3(s.x, s.y, s.z)), q = project(rig.pose, UP, a.toArray());
  a.project(camera);
  assert.ok(Math.abs(a.x - q.x) < 1e-6 && Math.abs(a.y - q.y) < 1e-6);
});
