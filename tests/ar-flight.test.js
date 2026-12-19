import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoom } from '../src/ar/flight/room.js';
import { createArFlight, AR_PLANE } from '../src/ar/flight/index.js';
import { roomFromCorners, boxFromCorners, doorsFromPath, corners, wallsOf } from '../src/ar/flight/shape.js';
import { goTo, steer, flat, gap, wrap, clamp } from '../src/ar/flight/pilot.js';
import { SKILLS, random } from './robot.js';

const FPS = 1 / 60, near = (a, b, e = 0.02) => Math.abs(a - b) < e;

// ---------- homes, metres ----------

// A living room of 4.5 x 4 m and a bedroom of 3.4 x 4 m, two walls 10 cm apart, one 0.8 m doorway.
function twoRooms(options) {
  const room = createRoom(options);
  room.add('room', { name: 'living', x: 0, z: 0, w: 4.5, d: 4 }); room.add('room', { name: 'bedroom', x: 4.05, z: 0, w: 3.4, d: 4 });
  room.add('door', { x: 2.3, z: -0.3, w: 0.8 });
  room.add('box', { name: 'sofa', x: -0.6, z: -1.5, w: 2, d: 0.9 }); room.add('box', { name: 'table', x: -1.6, z: 0.9, w: 0.8, d: 1.4 });
  room.add('box', { name: 'bed', x: 4.7, z: 1.05, w: 2, d: 1.6 });
  return room;
}
const STRIP = { x: 0.95, z: 1, heading: -Math.PI / 2 };          // beside the wall, flown towards +x
const SOFA = { x: -0.6, y: 1.1, z: -1.2, f: { x: 0.2, y: -0.1, z: 1 } };   // the player sits here and never moves
function smallRoom() {                                           // 3 x 4 m with a sofa along one wall
  const room = createRoom(); room.add('room', { name: 'living', x: 0, z: 0, w: 3, d: 4 });
  room.add('box', { name: 'sofa', x: -1.05, z: 0, w: 2, d: 0.9, ry: Math.PI / 2 }); return room;
}
function inAir(room, at, heading = 0, more = {}) {
  const f = createArFlight({ room, runway: STRIP, ...more });
  Object.assign(f.s, room.toGame(at), { mode: 'air', speed: 7, heading }); return f;
}

// ---------- a robot that has only the stick and the two buttons, and reacts late ----------

const LOOK = { good: 1.3, beginner: 0.9, clumsy: 0.5 };
function player(flight, room, skill, seed) {
  const k = SKILLS[skill], rnd = random(seed * 7919 + 5), queue = [], shake = { x: 0, y: 0 };
  let clock = 0, next = 0, hand = { x: 0, y: 0 }, doze = 0, mad = 0;
  return (dt, plan) => {
    clock += dt;
    for (; clock >= next; next += 0.05) {
      for (const a of ['x', 'y']) shake[a] += -shake[a] / 7 + k.noise * (rnd() * 2 - 1) * 0.64;
      if (doze > 0) doze -= 0.05; else if (rnd() < k.lapse * 0.05) doze = k.doze * (0.4 + 0.6 * rnd());
      if (mad > 0) mad -= 0.05; else if (rnd() < k.wild * 0.05) { mad = 0.3 + rnd(); hand = { x: rnd() * 2 - 1, y: rnd() * 2 - 1, brake: rnd() < 0.3 }; }
      if (doze <= 0 && mad <= 0) queue.push([clock + k.delay, plan(flight.s, { see: LOOK[skill], late: k.delay })]);
      while (queue.length && queue[0][0] <= clock + 1e-9) hand = queue.shift()[1];
    }
    return { x: clamp(hand.x + shake.x, -1, 1), y: clamp(hand.y + shake.y, -1, 1), boost: !!hand.boost, brake: !!hand.brake };
  };
}
/** Flies through points (metres), in order. Returns {done, time, bumps}. */
function tour(room, flight, skill, seed, points, { limit = 60, reach = 0.45, dt = FPS } = {}) {
  const hand = player(flight, room, skill, seed), way = points.map(room.toGame); let i = 0, bumps = 0, t = 0;
  if (flight.s.mode === 'parked') flight.go();
  for (; t < limit && i < way.length; t += dt) {
    const input = hand(dt, (s, o) => (s.mode === 'air' ? goTo(s, AR_PLANE, room, way[i], o) : { x: 0, y: 0 }));
    for (const e of flight.update(dt, input)) if (e.type === 'bump') bumps++;
    if (gap(flight.s, way[i]) < reach * 10) i++;
  }
  return { done: i === way.length, time: t, bumps };
}
/** Lands on a place from `places()`: to the side of its line, a quarter turn onto the line, down; again if that fails. */
function land(room, flight, skill, seed, r, way = 1, limit = 90) {
  const hand = player(flight, room, skill, seed), h = wrap(r.heading + (way < 0 ? Math.PI : 0)), c = room.toGame(r), half = r.length * 5;
  const at = (back, right, y) => ({ x: c.x + Math.sin(h) * back + Math.cos(h) * right, y: c.y + y, z: c.z + Math.cos(h) * back - Math.sin(h) * right });
  const air = (p) => room.near(p, 12)?.d ?? 12, side = air(at(half + 7, 6, 6)) > air(at(half + 7, -6, 6)) ? 1 : -1, start = at(half + 7, side * 6, 6);
  let stage = 0, bumps = 0;
  for (let t = 0; t < limit; t += FPS) {
    const input = hand(FPS, (s, o) => {
      if (s.mode !== 'air') return { x: 0, y: 0, brake: s.mode === 'ground' };
      const x = s.x - c.x, z = s.z - c.z, back = x * Math.sin(h) + z * Math.cos(h), right = x * Math.cos(h) - z * Math.sin(h), off = Math.abs(wrap(s.heading - h));
      if (!stage && flat(s, start) < 3.5 && s.y < start.y + 3) stage = 1;
      if (stage && (back < -half * 0.5 || (back < half + 1 && (Math.abs(right) > r.width * 5 || off > 0.5)))) stage = 0;      // go round
      if (!stage) return { ...goTo(s, AR_PLANE, room, start, o), brake: flat(s, start) < 12 };
      const aim = at(back - 4, 0, 0), want = clamp((back - half * 0.5) * 0.35, -0.6, 4) + AR_PLANE.radius;
      return { ...steer(s, AR_PLANE, Math.atan2(s.x - aim.x, s.z - aim.z), clamp((c.y + want - s.y) / 3, -0.4, 0.35), o.late), brake: true };
    });
    for (const e of flight.update(FPS, input)) { if (e.type === 'bump') bumps++; if (e.type === 'landed') return { done: e.id === r.id && !e.result.crash, time: t, bumps, stars: e.result.stars, id: e.id, result: e.result }; }
  }
  return { done: false, time: limit, bumps };
}
const rate = (n, one) => { const all = Array.from({ length: n }, (_, i) => one(i + 1)), ok = all.filter((r) => r.done); return { ok: ok.length / n, time: ok.reduce((a, r) => a + r.time, 0) / (ok.length || 1), bumps: all.reduce((a, r) => a + r.bumps, 0) / n, stars: ok.reduce((a, r) => a + (r.stars || 0), 0) / (ok.length || 1) }; };
const tell = (t, name, r) => t.diagnostic(`${name}: ${Math.round(r.ok * 100)}% done, ${r.time.toFixed(1)} s, ${r.bumps.toFixed(2)} bumps${r.stars ? `, ${r.stars.toFixed(1)} stars` : ''}`);

// ---------- from taps to a home ----------

test('three corners make a room, two make furniture', () => {
  for (const turn of [0, 0.4, -2]) for (const deep of [4, -4]) {
    const at = (x, z) => ({ x: 1 + x * Math.cos(turn) + z * Math.sin(turn), z: 2 - x * Math.sin(turn) + z * Math.cos(turn) });
    const taps = [at(0, 0), at(3, 0), at(3.06, deep)], r = roomFromCorners(...taps);       // the last tap is 6 cm off
    assert.ok(near(r.w, 3) && near(r.d, 4));
    for (const want of [at(0, 0), at(3, 0), at(3, deep), at(0, deep)]) assert.ok(corners(r).some((c) => flat(c, want) < 0.01));
    const player = at(1.5, 3), sofa = boxFromCorners(at(0.5, 1), at(2.5, 1), 'sofa', player);
    assert.ok(flat(sofa, at(1.5, 1 - 0.45)) < 0.01 && near(sofa.w, 2) && sofa.soft && near(sofa.d, 0.9));
    assert.ok(flat(boxFromCorners(at(2.5, 1), at(0.5, 1), 'sofa', player), sofa) < 0.01, 'the order of the taps does not matter');
  }
  assert.equal(roomFromCorners({ x: 0, z: 0 }, { x: 3, z: 0 }, { x: 5, z: 0.1 }), null);
  assert.equal(boxFromCorners({ x: 0, z: 0 }, { x: 0.05, z: 0 }, 'table'), null);
  assert.equal(boxFromCorners({ x: 0, z: 0 }, { x: 1, z: 0 }, 'table', null, { h: 1 }).h, 1);
});

test('walking cuts doorways, holding the phone over a wall does not', () => {
  const room = createRoom(); room.add('room', { name: 'living', x: 0, z: 0, w: 4.5, d: 4 }); room.add('room', { name: 'bedroom', x: 4.05, z: 0, w: 3.4, d: 4 });
  const doors = () => room.things.filter((t) => t.kind === 'door');
  for (let x = 0; x < 2.45; x += 0.02) room.walk({ x, z: -0.3 }); for (let x = 2.45; x > 0; x -= 0.02) room.walk({ x, z: -0.3 });
  assert.equal(doors().length, 0);
  for (let x = 0; x < 4; x += 0.02) room.walk({ x, z: -0.3 }); for (let x = 4; x > 0; x -= 0.02) room.walk({ x, z: -0.2 });
  assert.equal(doors().length, 1);
  assert.equal(room.sweep(room.toGame({ x: 1, y: 1, z: -0.3 }), room.toGame({ x: 4, y: 1, z: -0.3 }), 0.9), null, 'both walls are open');
  assert.equal(room.sweep(room.toGame({ x: 1, y: 2.2, z: -0.3 }), room.toGame({ x: 4, y: 2.2, z: -0.3 }), 0.9).name, 'wall', 'not above the doorway');
  room.walk({ x: 0, z: 0 }); room.walk({ x: 0, z: -3 }); assert.equal(doors().length, 1, 'a jump of the tracking is no walk');
  assert.equal(room.undo().name, 'bedroom'); assert.equal(doors().length, 1);
  const wall = wallsOf({ x: 0, z: 0, w: 4, d: 4, ry: 0 }), corner = doorsFromPath([{ x: 1.9, z: 1.6 }, { x: 1.9, z: 2.4 }], wall);
  assert.ok(corner.length === 1 && corner[0].x <= 1.56, 'a doorway stays inside its wall');
});

// ---------- what is solid ----------

test('a ball meets triangles and points exactly as it meets a box', () => {
  const a = createRoom(), b = createRoom(), rnd = random(3);
  a.add('box', { name: 'thing', x: 0.2, y: 0.4, z: -0.1, w: 1, h: 0.6, d: 0.8, ry: 0.5 });
  const c = corners({ x: 0.2, z: -0.1, w: 1, d: 0.8, ry: 0.5 }), P = [0.4, 1].flatMap((y) => c.flatMap((q) => [q.x, y, q.z]));
  b.setMesh(P, [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7, ...[0, 1, 2, 3].flatMap((i) => { const j = (i + 1) % 4; return [i, j, j + 4, i, j + 4, i + 4]; })]);
  let hits = 0;
  for (let i = 0; i < 4000; i++) {
    const p = () => ({ x: rnd() * 40 - 20, y: 1.2 + rnd() * 18, z: rnd() * 40 - 20 }), from = p(), to = p(), far = a.near(from, 99, 'thing'); if (far.d < 1) continue;
    const h = a.sweep(from, to, 0.9), g = b.sweep(from, to, 0.9); assert.equal(!h, !g); if (!h) continue; hits++;
    assert.ok(Math.abs(h.t - g.t) < 1e-3 && h.nx * g.nx + h.ny * g.ny + h.nz * g.nz > 0.99, JSON.stringify([h, g]));
  }
  assert.ok(hits > 300);
  const d = createRoom(); d.addPoints([{ x: 0, y: 1, z: 0 }, { x: 0, y: 1, z: 0 }]);
  const go = () => d.sweep({ x: -9, y: 10, z: 0 }, { x: 9, y: 10, z: 0 }, 0.9);
  assert.equal(go(), null, 'two sightings are noise'); d.addPoints([{ x: 0, y: 1, z: 0 }]); assert.ok(near(go().x, -1.5));
});

test('saves and loads, and survives nonsense', () => {
  const a = twoRooms(); for (let x = 0; x < 4; x += 0.3) a.walk({ x, z: -0.3 });
  const text = a.save(), b = createRoom(); assert.ok(b.load(text)); assert.equal(b.save(), text); assert.ok(text.length < 2500, `${text.length} characters`);
  const rnd = random(8); for (let i = 0; i < 500; i++) { const p = { x: rnd() * 80 - 25, y: rnd() * 24, z: rnd() * 40 - 20 }, q = { x: rnd() * 80 - 25, y: rnd() * 24, z: rnd() * 40 - 20 }; assert.deepEqual(a.sweep(p, q, 0.9), b.sweep(p, q, 0.9)); }
  for (const bad of ['', '{', 'null', '{"v":2,"things":[]}', '{"v":1}', 7]) { assert.equal(b.load(bad), false); assert.equal(b.save(), text); }
  assert.ok(b.load('{"v":1,"things":[null,{"kind":"wall","x0":"a"},{"kind":"box","x":1e99,"z":0},{"kind":"x"}]}')); assert.equal(b.things.length, 1);
  assert.equal(b.add('box', { name: 'bed' }), null);
});

// ---------- flying ----------

test('speeds and turning circles are the chosen ones', (t) => {
  const room = createRoom(); room.add('room', { x: 0, z: 0, w: 60, d: 60 });
  for (const [name, input, v, r] of [['cruise', {}, 0.7, 0.39], ['boost', { boost: true }, 1.2, 0.6], ['brake', { brake: true }, 0.35, 0.2]]) {
    const f = inAir(room, { x: 0, y: 1.2, z: 0 }); let x0 = 1e9, x1 = -1e9;
    for (let i = 0; i < 1500; i++) { f.update(FPS, { x: 1, y: 0.12, ...input }); if (i > 500) { x0 = Math.min(x0, f.pose().x); x1 = Math.max(x1, f.pose().x); } }
    t.diagnostic(`${name}: ${f.pose().speed.toFixed(2)} m/s, radius ${((x1 - x0) / 2).toFixed(2)} m`);
    assert.ok(near(f.pose().speed, v, 0.06) && near((x1 - x0) / 2, r, 0.06));
  }
  const f = inAir(room, { x: 0, y: 0.3, z: 0 }); let s = 0; while (f.pose().y < 1.3 && s < 20) { f.update(FPS, { x: 0, y: 1 }); s += FPS; }
  t.diagnostic(`1 m up in ${s.toFixed(1)} s`); assert.ok(s < 4.5);
});

test('a bump: stands still, flies backwards, then faces clear air', () => {
  for (const [name, at, y] of [['sofa', { x: -0.6, z: -0.4 }, 0.5], ['wall', { x: 0.8, z: -1.2 }, 1.2], ['table', { x: -0.7, z: 0.9 }, 0.5]]) for (const off of [0, 0.5, -0.5]) {
    const room = twoRooms(), f = inAir(room, { ...at, y }, (name === 'table' ? Math.PI / 2 : 0) + off); let hit = null, t = 0, back = 0, stood = 0, faced = null;
    for (; t < 3 && (!hit || t < hit.t + 0.6); t += 1 / 120) {
      const old = f.pose().x + f.pose().z;
      for (const e of f.update(1 / 120, { x: 0, y: 0.1 })) if (e.type === 'bump') { assert.equal(hit, null, 'one bump, not two'); hit = { ...e, t }; }
      if (!hit) continue; const p = f.pose(), d = (p.x - hit.x) * hit.nx + (p.z - hit.z) * hit.nz - 0.09;
      if (f.pose().x + f.pose().z === old) stood++; back = Math.max(back, t < hit.t + 0.41 ? d : 0);
      if (t > hit.t + 0.41) faced ??= -Math.sin(p.heading) * hit.nx - Math.cos(p.heading) * hit.nz;
    }
    assert.equal(hit.name, name); assert.equal(hit.soft, name === 'sofa'); assert.equal(hit.room, 'living');
    assert.ok(stood >= 5 && back > 0.2 && back < 0.45 && faced > 0, `${name} ${off}: still ${stood}, back ${back}, faces ${faced}`);
  }
});

test('never sticks and never goes through, at 30 frames', () => {
  const room = twoRooms(), rnd = random(11); let bumps = 0, worst = 9, longest = 0;
  for (let k = 0; k < 40; k++) {
    const f = inAir(room, { x: rnd() * 2 - 1 + (k % 2 ? 4 : 0.6), y: 1 + rnd(), z: rnd() - 0.6 }, rnd() * 6.3); let input = {}, quiet = 0, from = { ...f.s };
    for (let i = 0; i < 1800; i++) {
      if (i % 15 === 0) input = { x: rnd() * 2 - 1, y: rnd() * 2 - 1, boost: rnd() < 0.6, brake: rnd() < 0.2 };
      for (const e of f.update(1 / 30, input)) if (e.type === 'bump') { bumps++; f.hit = { e, i }; }
      const s = f.s, n = room.near(s, 3); if (n) worst = Math.min(worst, n.d - 0.9);
      assert.ok(s.x > -22.5 && s.x < 57.5 && Math.abs(s.z) < 20 && s.y > 0.8 && s.y < 23.2, 'left the home');
      if (f.hit && i === f.hit.i + 6) { const { e } = f.hit, p = f.pose(), landed = s.mode !== 'air'; if (Math.abs(e.ny) < 0.5 && !landed) assert.ok((p.x - e.x) * e.nx + (p.z - e.z) * e.nz > 0.11, 'it goes away from what it hit'); }
      if (gap(s, from) > 1.5 || f.over) { from = { ...s }; quiet = 0; } else longest = Math.max(longest, quiet += 1 / 30);
    }
    f.dispose();
  }
  assert.ok(worst > -0.02, `inside something by ${-worst} units`); assert.ok(bumps > 400, `${bumps} bumps`); assert.ok(longest < 3.2, `${longest.toFixed(1)} s in one place`);
});

test('the same flight at 30, 60 and 120 frames', () => {
  const run = (fps) => {
    const f = createArFlight({ room: twoRooms(), runway: STRIP, random: () => 0 }), ev = []; f.go();
    for (let i = 0; i < 40 * fps; i++) { const k = Math.floor(i / fps * 2 + 1e-9), hands = k % 20 > 11; for (const e of f.update(1 / fps, hands ? {} : { x: Math.sin(k * 1.7), y: Math.sin(k * 0.9) * 0.6, boost: k % 7 === 0, brake: k % 5 === 0 })) ev.push(e.type); }
    return { ev, s: f.s };
  };
  const [a, b, c] = [30, 60, 120].map(run); assert.ok(a.ev.includes('bump'));
  for (const q of [b, c]) { assert.deepEqual(q.ev, a.ev); assert.ok(gap(q.s, a.s) < 0.01, `${gap(q.s, a.s)} units apart`); }
});

test('living room to bedroom and back, while the player sits on the sofa', (t) => {
  const trip = [{ x: 1.7, y: 1.2, z: -0.3 }, { x: 2.9, y: 1.2, z: -0.3 }, { x: 4.2, y: 1.3, z: -1 }];
  for (const [skill, ok] of [['good', 1], ['beginner', 0.9], ['clumsy', 0.6]]) {
    const there = rate(40, (i) => { const room = twoRooms(); return tour(room, createArFlight({ room, runway: STRIP }), skill, i, trip); });
    const both = rate(40, (i) => { const room = twoRooms(); return tour(room, createArFlight({ room, runway: STRIP }), skill, i, [...trip, trip[1], trip[0], { x: 0.5, y: 1.2, z: 0 }], { limit: 90 }); });
    tell(t, `${skill} there`, there); tell(t, `${skill} there and back`, both); assert.ok(there.ok >= ok && both.ok >= ok);
  }
  const room = twoRooms(), f = createArFlight({ room, runway: STRIP }), names = []; let saw = 0;
  const pilot = player(f, room, 'good', 1), way = [...trip, { x: 4.4, y: 1.3, z: 0.2 }].map(room.toGame); let i = 0; f.go();
  for (let k = 0; k < 60 * 60; k++) {
    if (gap(f.s, way[i]) < 4.5) i = Math.min(i + 1, 3);
    for (const e of f.update(FPS, k < 1500 ? pilot(FPS, (s, o) => (s.mode === 'air' ? goTo(s, AR_PLANE, room, way[i], o) : {})) : {})) if (e.type === 'room') names.push(e.name);
    if (f.sight(SOFA).hidden) saw++;
  }
  assert.deepEqual(names, ['bedroom'], 'it stays there when the thumb is off'); assert.equal(f.auto, 'hold');
  const v = f.sight(SOFA); assert.ok(v.hidden && v.by === 'wall' && v.distance > 3 && v.door && saw > 600);
});

test('a beginner flies circles in 3 x 4 m with a sofa, and through a 0.8 m doorway', (t) => {
  const lap = [{ x: 0.9, y: 1.2, z: -1.2 }, { x: -0.6, y: 1.3, z: -1.3 }, { x: -0.6, y: 1.3, z: 1.3 }, { x: 0.9, y: 1.2, z: 1.2 }], laps = [...lap, ...lap, ...lap];
  for (const [skill, ok] of [['good', 1], ['beginner', 0.9], ['clumsy', 0.5]]) {
    const r = rate(40, (i) => { const room = smallRoom(); return tour(room, createArFlight({ room, runway: { x: 0.7, z: 0.3, heading: 0 } }), skill, i, laps, { limit: 75, reach: 0.5 }); });
    tell(t, `${skill}, three laps`, r); assert.ok(r.ok >= ok);
    const d = rate(40, (i) => { const room = twoRooms(); return tour(room, inAir(room, { x: 0.8, y: 1.2, z: -0.8 + (i % 5) * 0.25 }, -1.57 + (i % 3 - 1) * 0.5), skill, i, [{ x: 2.9, y: 1.2, z: -0.3 }], { limit: 12 }); });
    tell(t, `${skill}, doorway in 12 s`, d); assert.ok(d.ok >= ok);
  }
});

test('lands on the runway and on the table', (t) => {
  for (const [skill, ok] of [['good', 0.95], ['beginner', 0.7]]) for (const id of ['runway', 'table']) {
    const r = rate(30, (i) => { const room = twoRooms(), f = inAir(room, { x: 0.5, y: 1.2, z: -0.4 }, i); const place = f.places().find((p) => p.name === id); return land(room, f, skill, i, place, id === 'table' ? -1 : 1); });
    tell(t, `${skill}, ${id}`, r); assert.ok(r.ok >= ok, `${skill} ${id} ${r.ok}`);
  }
  const room = twoRooms(), f = inAir(room, { x: 0.5, y: 1.2, z: -0.4 }, 1), r = land(room, f, 'good', 1, f.places().find((p) => p.name === 'table'), -1); assert.equal(r.id, 'table-1');
  for (let i = 0; i < 200; i++) f.update(FPS, {}); assert.equal(f.s.mode, 'stopped'); assert.ok(near(f.pose().y, 0.84)); f.go(); let up = 0; for (let i = 0; i < 400; i++) { f.update(FPS, {}); up = Math.max(up, f.pose().y); } assert.ok(f.s.mode === 'air' && up > 1);
});

// ---------- nobody steers ----------

test('a released thumb: level, away from walls, then circles', (t) => {
  const rnd = random(5); let bumps = 0, late = 0; const N = 60;
  for (let k = 0; k < N; k++) {
    const room = k % 2 ? twoRooms() : smallRoom(), f = inAir(room, { x: 0.4 + rnd() * 0.4, y: 1 + rnd() * 0.5, z: rnd() * 1.6 - 0.8 }, rnd() * 6.3);
    for (let i = 0; i < 60 * 60; i++) for (const e of f.update(FPS, { x: 0.02, y: 0 })) if (e.type === 'bump') { bumps++; if (i > 900) late++; }
    assert.ok(f.auto === 'hold' && f.pose().y > 0.8 && f.pose().y < 2);
  }
  t.diagnostic(`${(bumps / N).toFixed(2)} bumps in a minute without a thumb, ${(late / N).toFixed(2)} of them after 15 s`); assert.ok(bumps / N < 0.8 && late / N < 0.1);
});

test('bring it back flies home through the doorway it used', (t) => {
  const times = []; let bumps = 0;
  for (let i = 1; i <= 30; i++) {
    const room = twoRooms(), f = createArFlight({ room, runway: STRIP }), r = tour(room, f, i % 2 ? 'good' : 'beginner', i, [{ x: 1.7, y: 1.2, z: -0.3 }, { x: 2.9, y: 1.2, z: -0.3 }, { x: 4.6, y: 1.3, z: -1.2 }, { x: 4.6, y: 1.5, z: 0.8 }]); assert.ok(r.done);
    f.bringBack(); let home = null; const p = f.map().path; assert.ok(p.length < 25 && p.some((q) => Math.hypot(q.x - 2.3, q.z + 0.3) < 0.6));
    for (let k = 0; k < 60 * 60 && home === null; k++) for (const e of f.update(FPS, {})) { if (e.type === 'home') home = k * FPS; if (e.type === 'bump') bumps++; }
    assert.ok(home !== null, `flight ${i} did not come home`); times.push(home);
    for (let k = 0; k < 60 * 20; k++) f.update(FPS, {}); assert.ok(f.pose().room === 'living' && f.auto === 'home' && Math.hypot(f.pose().x - STRIP.x, f.pose().z - STRIP.z) < 2.2, 'and waits there');
  }
  t.diagnostic(`home in ${(times.reduce((a, b) => a + b) / 30).toFixed(1)} s, at most ${Math.max(...times).toFixed(1)} s, ${(bumps / 30).toFixed(2)} bumps`);
});

test('unknown space is a soft edge, not a wall', () => {
  for (const known of [false, true]) {
    const room = createRoom(), rnd = random(2); if (known) for (let x = 0; x < 3; x += 0.1) room.walk({ x, z: 0 });
    const f = createArFlight({ room, runway: { x: 0, z: 0, heading: 0 } }); if (!known) room.walk({ x: 0, z: 0 });
    let far = 0, edge = 0, input = {}; f.go();
    for (let i = 0; i < 60 * 90; i++) { if (i % 60 === 0) input = { x: rnd() * 0.6 - 0.3, y: 0.3 + rnd() * 0.5, boost: rnd() < 0.7 }; for (const e of f.update(FPS, input)) { assert.notEqual(e.name, 'wall'); if (e.type === 'edge') edge++; } const p = f.pose(); far = Math.max(far, Math.hypot(Math.max(0, p.x - (known ? 3 : 0), -p.x), p.z)); assert.ok(p.y < 2.32); }
    assert.ok(edge > 3 && far < 3, `${far.toFixed(2)} m out`);
  }
});

test('furniture can be added on top of a flying plane', () => {
  for (const name of ['sofa', 'wardrobe']) {
    const room = twoRooms(), f = inAir(room, { x: 0.8, y: 0.6, z: 0 }, 1); for (let i = 0; i < 30; i++) f.update(FPS, {});
    const p = f.pose(); room.add('box', { name, x: p.x, z: p.z, w: 0.9, d: 0.8 }); for (let i = 0; i < 240; i++) f.update(FPS, {});
    const n = room.near(f.s, 2, name); assert.ok(!n || n.d > 0.88, `${name} ${n?.d}`); assert.equal(f.pose().room, 'living');
  }
});

// ---------- steering seen by the player, sight and map ----------

test('viewer steering goes where the stick points', () => {
  const room = createRoom(); room.add('room', { x: 0, z: 0, w: 40, d: 40 });
  for (const look of [0, 2]) for (const [x, y, turn] of [[0, 1, 0], [1, 0, -Math.PI / 2], [-1, 0, Math.PI / 2], [0, -1, Math.PI]]) {
    const f = inAir(room, { x: 0, y: 1.2, z: 0 }, 0.7, { steering: 'viewer' }); for (let i = 0; i < 240; i++) f.update(FPS, { x, y }, { heading: look });
    assert.ok(Math.abs(wrap(f.s.heading - look - turn)) < 0.08); assert.ok(near(f.pose().y, 1.2, 0.12));
  }
});

test('sight and map', () => {
  const room = twoRooms({ floor: -1.4 }), me = { x: 0, y: 0, z: 0, f: { x: 0, y: 0, z: -1 } }, f = inAir(room, { x: 1, y: 0, z: 0 });
  let v = f.sight(me); assert.ok(!v.hidden && near(v.distance, 1) && near(v.turn, Math.PI / 2) && !v.inView);
  Object.assign(f.s, room.toGame({ x: 0, y: -0.2, z: -1 })); v = f.sight(me); assert.ok(v.inView && near(v.turn, 0));
  Object.assign(f.s, room.toGame({ x: 4, y: 0, z: 1.5 })); v = f.sight(me); assert.ok(v.hidden && near(v.door.x, 2.3) && v.way > v.distance);
  const m = f.map(me); assert.equal(m.plane.hidden, true); assert.equal(m.boxes.length, 3); assert.equal(m.walls.length, 10); assert.equal(m.runway.corners.length, 4);
  assert.ok(near(m.bounds.x0, -2.3, 0.1) && near(m.bounds.x1, 5.8, 0.1)); assert.ok(JSON.stringify(m).length < 4000);
});
