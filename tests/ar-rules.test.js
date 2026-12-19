import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, Seen, planRings, bearing, outside, scoreLanding, wrap, dirOf, flat, headingOf, AHEAD, RING, MIN_GAP } from '../src/ar/rules.js';
import { SCORE } from '../src/landing/index.js';

const cam = (x, y, z, heading = 0, pitch = 0) => { const d = dirOf(heading); return { x, y, z, f: { x: d.x * Math.cos(pitch), y: Math.sin(pitch), z: d.z * Math.cos(pitch) } }; };
const EYE = 1.5, DOWN = -0.8, half = () => 0.5;
const at = (c, p) => { const h = headingOf({ x: p.x - c.x, z: p.z - c.z }); return cam(c.x, c.y, c.z, h, Math.atan2(p.y - c.y, flat(p, c))); };

// A hand that turns the phone at a human speed. `goal` is a camera; returns after `time` seconds or when the game leaves `state`.
function hand(g, hz, from) {
  const s = { x: from.x, z: from.z, h: headingOf(from.f), p: Math.asin(from.f.y) }, dt = 1 / hz;
  const view = () => cam(s.x, EYE, s.z, s.h, s.p);
  return { s, view, go(goal, time, { tilt = 1.2, turn = 1.4, walk = 0.6 } = {}) {
    const h = headingOf(goal.f), p = Math.asin(goal.f.y), end = g.state;
    for (let i = 0; i < time * hz && g.state === end; i++) {
      const d = flat(goal, s), m = Math.min(d, walk * dt); if (d > 1e-6) { s.x += (goal.x - s.x) / d * m; s.z += (goal.z - s.z) / d * m; }
      s.h += Math.max(-turn * dt, Math.min(turn * dt, wrap(h - s.h))); s.p += Math.max(-tilt * dt, Math.min(tilt * dt, p - s.p));
      g.update(dt, view());
    }
  } };
}

// One room: runway 1.45 m ahead, take off, all rings from one standing place or a step further.
function ready(hz = 60) {
  const g = new Game(half), c = cam(0, EYE, 0, 0, DOWN), me = hand(g, hz, c);
  me.go(cam(0, EYE, 0, 0.5, DOWN), 1); me.go(cam(0, EYE, 0, -0.5, DOWN), 1.5); me.go(c, 1);
  assert.ok(g.place(Game.floorPoint(me.view()), me.view())); g.drain();
  return { g, me };
}
function rings(hz = 60) {
  const { g, me } = ready(hz); assert.ok(g.takeOff(me.view())); me.go(cam(0, EYE, 0, 0, -0.3), 3);
  for (let i = 0; i < 60 && g.ring; i++) {
    const r = g.ring, far = flat(r, me.s), k = Math.max(0, far - AHEAD) / far;
    me.go(at(cam(me.s.x + (r.x - me.s.x) * k, EYE, me.s.z + (r.z - me.s.z) * k), r), 0.5);
  }
  return { g, me };
}
// Then stand 1.3 m before the runway, `side` metres beside its line, and tilt down at `tilt` radians a second.
function flight(hz, tilt, side = 0) {
  const { g, me } = rings(hz), a = g.dest, d = dirOf(a.heading);
  const stand = cam(a.x - d.x * 1.3 - d.z * side, EYE, a.z - d.z * 1.3 + d.x * side, a.heading, -0.3);
  const h = headingOf({ x: a.x - stand.x, z: a.z - stand.z }), look = (p) => cam(stand.x, EYE, stand.z, h, p);
  me.go(look(-0.3), 6); me.go(look(-1.3), 14, { tilt });
  return { g, me };
}

test('looking at the horizon gives no floor point', () => assert.equal(Game.floorPoint(cam(0, EYE, 0, 0, 0)), null));

test('one room is enough: one tap places, the next one takes off', () => {
  const { g, me } = ready();
  assert.equal(g.state, 'ready'); assert.ok(g.takeOff(me.view())); assert.ok(g.rings.length >= 3 && g.rings.length <= 5);
});

test('all rings can be flown, then the landing opens', () => {
  const { g } = rings(), t = g.drain().map((e) => e.type);
  assert.equal(g.ring, null); assert.equal(g.state, 'fly'); assert.ok(g.landing && t.filter((x) => x === 'ring').length >= 3);
});

test('a first flight takes less than 20 seconds to the first ring and never needs more than two steps', () => {
  const { g, me } = ready(); g.takeOff(me.view()); let time = 0;
  while (!g.rings[0].done && time < 20) { me.go(cam(0, EYE, 0, 0, at(me.view(), g.rings[0]).f.y), 0.5); if (time > 3) me.go(cam(0, EYE, -0.3, 0, -0.25), 0.5); time += 0.5; }
  assert.ok(g.rings[0].done, `${time} s`); for (const r of g.rings) assert.ok(flat(r, { x: 0, z: 0 }) < 2.8);
});

test('rings only go where the player has looked', () => {
  const seen = new Seen(); for (let h = -0.4; h < 0.5; h += 0.2) seen.look(cam(0, EYE, 0, h, DOWN));
  for (const seed of [0.1, 0.5, 0.9]) for (const r of planRings(seen, cam(0, EYE, 0), 0, 5, () => seed)) {
    assert.ok(Math.abs(wrap(headingOf(r))) < 1, 'in front'); assert.ok(r.y > 0.5 && r.y < EYE);
  }
});

test('little seen still gives three rings, apart from each other', () => {
  const r = planRings(new Seen(), cam(0, EYE, 0), 1, 5, half);
  assert.equal(r.length, 3); for (const a of r) for (const b of r) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > RING * 2);
});

test('a ring out of reach comes closer, so nobody gets stuck', () => {
  const { g, me } = ready(); g.takeOff(me.view()); g.rings[0].x = 9; g.rings[0].z = 9;
  for (let i = 0; i < 60 && g.ring; i++) me.go(at(me.view(), g.ring), 1);   // only turns, never walks
  assert.equal(g.ring, null);
});

test('landing can be chosen before the rings are done', () => { const { g, me } = ready(); g.takeOff(me.view()); me.go(me.view(), 2); g.skipRings(); assert.ok(g.landing); });

test('a slow, straight landing earns three stars', () => { const { g } = flight(60, 0.1); assert.equal(g.state, 'result'); assert.equal(g.last.stars, 3, JSON.stringify(g.last)); });

test('throwing the phone down crashes, and a retry is possible', () => {
  const { g, me } = flight(60, 5); assert.equal(g.last.crash, true, JSON.stringify(g.last));
  g.retry(me.view()); assert.equal(g.state, 'fly'); assert.equal(g.ring, null);
});

test('a faster landing never scores higher', () => {
  const s = [0.1, 0.3, 0.6, 1.2, 4].map((v) => flight(60, v).g.last.total);
  for (let i = 1; i < s.length; i++) assert.ok(s[i] <= s[i - 1], s.join());
  assert.ok(s[0] - s.at(-1) > 25, s.join());
});

test('the same flight scores alike at 30, 60 and 120 frames a second', () => {
  for (const tilt of [0.1, 0.4]) { const s = [30, 60, 120].map((hz) => flight(hz, tilt).g.last.total); assert.ok(Math.max(...s) - Math.min(...s) <= 6, s.join()); }
});

test('coming in from the side costs points', () => assert.ok(flight(60, 0.1, 0.7).g.last.angle < flight(60, 0.1).g.last.angle));

test('the points and stars are those of the main game', () => {
  const best = scoreLanding({ sink: 0, angle: 0, across: 0, pace: 0 });
  assert.deepEqual([best.soft, best.angle, best.centre, best.calm, best.stars], [SCORE.soft.points, SCORE.angle.points, SCORE.centre.points, SCORE.calm.points, 3]);
});

test('away from the runway the plane never touches the floor', () => {
  const { g, me } = rings();
  for (let i = 0; i < 400; i++) { g.update(1 / 60, cam(3, 0.4, -6, 0, -1.2)); assert.ok(g.plane.y > 0.04); }
  assert.equal(g.state, 'fly'); assert.ok(outside(g.dest, g.plane) > 0);
});

test('after a retry the plane must be lifted first', () => {
  const { g, me } = flight(60, 0.1), v = me.view(); g.retry(v);
  for (let i = 0; i < 200; i++) g.update(1 / 60, v);
  assert.equal(g.state, 'fly'); me.go(at(v, { ...g.dest, y: 1 }), 2); assert.ok(g.armed);
  me.go(cam(v.x, EYE, v.z, headingOf(v.f), -1.3), 14, { tilt: 0.1 }); assert.equal(g.state, 'result');
});

test('flying again gives more rings; the wind comes later', () => {
  const { g, me } = flight(60, 0.1), h = g.home.base, n = g.rings.length; g.random = () => 0.9;
  g.again(); assert.equal(g.state, 'ready'); assert.equal(g.home.heading, h);
  assert.ok(g.takeOff(me.view())); assert.ok(g.rings.length >= n);
  g.state = 'result'; g.again(); assert.ok(Math.abs(wrap(g.home.heading - h)) > 0.2);
});

// The longer flight: a second runway 4 m behind the first one.
function far(hz = 60) {
  const { g, me } = flight(hz, 0.1); assert.ok(g.goFar());
  const v = me.view(); assert.equal(g.place({ x: g.home.x, z: g.home.z - MIN_GAP / 2 }, v), false, 'too close');
  me.go(cam(0, EYE, -5, 0, DOWN), 14); assert.ok(g.place(Game.floorPoint(me.view()), me.view()));
  return { g, me };
}

test('the longer flight follows the walked way back to the first runway', () => {
  const { g } = far(), r = g.route, d = dirOf(g.dest.heading), a = r.at(-3), b = r.at(-1), h = dirOf(g.home.heading);
  assert.ok(g.long && r.length >= 5 && flat(r[0], g.home) < 0.01 && flat(b, g.dest) < 0.01);
  assert.ok((b.x - a.x) * d.x + (b.z - a.z) * d.z > 0, 'runway faces the arriving player');
  assert.ok((r[2].x - r[0].x) * h.x + (r[2].z - r[0].z) * h.z > 0, 'take-off leads to the way out');
});

test('the longer flight can be landed, and then flown back', () => {
  const { g, me } = far(), a = g.dest; assert.ok(g.takeOff(me.view())); assert.equal(g.rings.length, 0);
  me.go(cam(me.s.x, EYE, me.s.z, a.heading, -0.3), 3.2); const d = dirOf(a.heading), x = a.x - d.x * 1.3, z = a.z - d.z * 1.3;
  me.go(cam(x, EYE, z, a.heading, -0.3), 12); me.go(cam(x, EYE, z, a.heading, -1.3), 14, { tilt: 0.1 });
  assert.equal(g.state, 'result'); assert.ok(!g.last.crash); const here = g.here; g.again(); assert.equal(g.here, 1 - here); assert.equal(g.state, 'ready');
});

// Flying in the open, with the runway far away.
function open() { const { g } = rings(); g.dest.z = 40; return g; }

test('walking does not let the plane fall back towards the phone', () => {
  for (const pitch of [0, -0.4, -0.7]) for (const pace of [0.5, 1, 1.4]) {
    const g = open(); let z = 0; for (let i = 0; i < 400; i++) g.update(1 / 60, cam(0, EYE, (z -= pace / 60), 0, pitch));
    assert.ok(Math.abs(z - g.plane.z - AHEAD) < 0.1, `${pitch} ${pace}: ${(z - g.plane.z).toFixed(2)} m`);
  }
});

test('the plane stays where the middle of the screen points', () => {
  const g = open(), c = cam(0, EYE, 0, 0.8, -0.5); for (let i = 0; i < 300; i++) g.update(1 / 60, c);
  assert.ok(bearing(c, g.plane).off < 0.04); assert.ok(Math.abs(flat(g.plane, c) - AHEAD) < 0.05);
});

test('looking straight down does not spin the plane', () => {
  const g = open(); for (let i = 0; i < 200; i++) g.update(1 / 60, cam(0, EYE, 0, 0, -0.5));
  for (let i = 0; i < 60; i++) g.update(1 / 60, cam(0, EYE, 0, i, -1.5));
  assert.ok(Math.abs(wrap(g.plane.heading)) < 0.05);
});

test('lost tracking that comes back somewhere else is not a hard landing or a race', () => {
  const { g } = rings(); g.resume(); g.update(1 / 60, cam(2, EYE, 2, 2, -0.3)); g.update(1 / 60, cam(2, EYE, 2, 2, -0.3));
  assert.ok(g.pace < 0.1 && g.spin < 0.1); for (let i = 0; i < 200; i++) { g.update(1 / 60, cam(2, EYE, 2, 2, -0.3)); assert.ok(Number.isFinite(g.plane.y) && g.plane.y > 0.1); }
});

test('the arrow knows left from right and up from down, whichever way the phone points', () => {
  for (const h of [0, 1, 2.5, -2]) for (const p of [0, -0.6]) {
    const c = cam(0, EYE, 0, h, p), see = (turn, rise) => { const t = cam(0, EYE, 0, h + turn, p + rise).f; return bearing(c, { x: t.x, y: EYE + t.y, z: t.z }); };
    assert.ok(see(-0.8, 0).right > 0.3 && see(0.8, 0).right < -0.3); assert.ok(see(0, 0.5).up > 0.3 && see(0, -0.5).up < -0.3);
    assert.ok(see(0, 0).inside && !see(0.8, 0).inside && !see(3, 0).inside);
  }
});
