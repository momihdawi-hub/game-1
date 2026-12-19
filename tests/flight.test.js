import test from 'node:test';
import assert from 'node:assert/strict';
import { PLANES, newFlight, stepFlight, takeOff, lift } from '../src/flight/index.js';

// ---------- a world of boxes: [x0, x1, y0, y1, z0, z1, name] ----------
function boxWorld(boxes) {
  return {
    boxes,
    sweep(a, b, r) {                 // ball against boxes grown by r
      let best = null;
      for (const [x0, x1, y0, y1, z0, z1, name] of boxes) {
        const lo = [x0 - r, y0 - r, z0 - r], hi = [x1 + r, y1 + r, z1 + r];
        const o = [a.x, a.y, a.z], d = [b.x - a.x, b.y - a.y, b.z - a.z];
        if (o.every((v, i) => v > lo[i] && v < hi[i])) {          // started inside: nearest face
          let near = Infinity, n;
          for (let i = 0; i < 3; i++) for (const [gap, sg] of [[o[i] - lo[i], -1], [hi[i] - o[i], 1]]) if (gap < near) { near = gap; n = [0, 0, 0]; n[i] = sg; }
          if (d[0] * n[0] + d[1] * n[1] + d[2] * n[2] < 0) best = { t: 0, n, name };
          continue;
        }
        let t0 = -Infinity, t1 = Infinity, axis = 0, miss = false;
        for (let i = 0; i < 3; i++) {
          if (d[i] === 0) { if (o[i] <= lo[i] || o[i] >= hi[i]) miss = true; continue; }
          const p = (lo[i] - o[i]) / d[i], q = (hi[i] - o[i]) / d[i];
          if (Math.min(p, q) > t0) { t0 = Math.min(p, q); axis = i; }
          t1 = Math.min(t1, Math.max(p, q));
        }
        if (miss || t0 >= t1 || t0 < 0 || t0 > 1 || (best && best.t <= t0)) continue;
        const n = [0, 0, 0]; n[axis] = -Math.sign(d[axis]);
        best = { t: t0, n, name };
      }
      if (!best) return null;
      const { t, n, name } = best;
      return { t, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, nx: n[0], ny: n[1], nz: n[2], name };
    },
    floor(x, y, z) {
      let top = -Infinity;
      for (const [x0, x1, , y1, z0, z1] of boxes) if (x >= x0 && x <= x1 && z >= z0 && z <= z1 && y1 <= y && y1 > top) top = y1;
      return top;
    },
  };
}
const room = (w = 70, d = 60, h = 26) => [
  [-w, w, -5, 0, -d, d, 'floor'], [-w, w, h, h + 5, -d, d, 'ceiling'],
  [-w, -w / 2, -5, h + 5, -d, d, 'west'], [w / 2, w, -5, h + 5, -d, d, 'east'],
  [-w, w, -5, h + 5, -d, -d / 2, 'north'], [-w, w, -5, h + 5, d / 2, d, 'south'],
];
const open = () => boxWorld([[-1e4, 1e4, -5, 0, -1e4, 1e4, 'floor']]);
const furniture = [
  [-20, -8, 4, 5, -8, 4, 'table'], [-20, -19, 0, 4, -8, -7, 'leg'], [-9, -8, 0, 4, 3, 4, 'leg'],
  [10, 22, 0, 4, 8, 18, 'sofa'], [10, 22, 4, 9, 16, 18, 'sofa back'], [5, 15, 0, 0.15, -15, 0, 'rug'],
  [30, 33.5, 0, 18, -20, -10, 'bookcase'], [26, 35, 12, 12.6, -9, 9, 'shelf'],    // 1.5 gap behind the bookcase
  [-34, -32.8, 0, 14, 10, 30, 'curtain'], [-33.5, -28, 0, 9, -28, -26, 'cabinet side'], [-33.5, -28, 0, 9, -24, -22, 'cabinet side'],
];
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const types = Object.keys(PLANES);
const none = { x: 0, y: 0, boost: false, brake: false };
const air = (type, x = 0, y = 12, z = 0, heading = 0, speed = PLANES[type].cruise) => {
  const s = newFlight(type, { x, y: 0, z, heading, length: 2 });
  return Object.assign(s, { mode: 'air', x, y, z, speed });
};
const run = (s, input, time, world, dt = 1 / 60, each) => {
  for (let i = 0, n = Math.round(time / dt); i < n; i++) { stepFlight(s, typeof input === 'function' ? input(i * dt, s) : input, dt, world); each?.(s); }
  return s;
};
const clear = (w, s, r = 0.49) => !w.boxes.some(([x0, x1, y0, y1, z0, z1]) => s.x > x0 - r && s.x < x1 + r && s.y > y0 - r && s.y < y1 + r && s.z > z0 - r && s.z < z1 + r);
const deg = 180 / Math.PI;

test('turns inside a room, to the right for x > 0', (t) => {
  for (const type of types) {
    const s = run(air(type), { ...none, x: 1 }, 1.5, open());
    let x0 = Infinity, x1 = -Infinity;
    run(s, { ...none, x: 1 }, 8, open(), 1 / 60, () => { x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x); });
    const radius = (x1 - x0) / 2, first = air(type);
    run(first, { ...none, x: 1 }, 0.1, open());
    const back = air(type); let time = 0;
    while (Math.abs(back.heading) < 3 && time < 9) { stepFlight(back, { ...none, x: 1 }, 1 / 60, open()); time += 1 / 60; }
    t.diagnostic(`${type}: radius ${radius.toFixed(1)}, bank ${(s.roll * deg).toFixed(0)}, after 0.1 s bank ${(first.roll * deg).toFixed(0)} turned ${(-first.heading * deg).toFixed(1)} deg, turn round ${time.toFixed(1)} s in ${back.x.toFixed(1)} units`);
    assert.ok(radius > 8.5 && radius < 12.2, `${type} ${radius}`);
    assert.ok(s.roll > 0.8 && s.roll < 1.1 && first.x > 0 && first.roll * deg > 10);
    assert.ok(back.x < 30);
  }
});

test('levels wings and nose after letting go', (t) => {
  for (const type of types) {
    const s = run(air(type, 0, 40), { ...none, x: 1, y: 1 }, 1.5, open());
    assert.ok(s.pitch > 0.4 && s.vy > 0);
    let time = 0, over = 0;
    while (Math.abs(s.roll) > 5 / deg || Math.abs(s.pitch) > 5 / deg) { stepFlight(s, none, 1 / 60, open()); time += 1 / 60; assert.ok(time < 2); }
    run(s, none, 2, open(), 1 / 60, () => { over = Math.min(over, s.roll); });
    const y = s.y; run(s, none, 5, open());
    t.diagnostic(`${type}: level within 5 deg in ${time.toFixed(2)} s`);
    assert.ok(time < 0.8 && over > -0.01 && Math.abs(s.y - y) < 0.3);
  }
});

test('speed: cruise, boost, brake, hills', (t) => {
  for (const type of types) {
    const p = PLANES[type], w = open(), speed = (input, y = 60) => run(air(type, 0, y), input, 2.5, w).speed;
    assert.ok(Math.abs(speed(none) - p.cruise) < 0.1);
    const boost = speed({ ...none, boost: true }), brake = speed({ ...none, brake: true });
    const up = speed({ ...none, y: 1 }), down = speed({ ...none, y: -1 });
    t.diagnostic(`${type}: cruise ${p.cruise} boost ${boost.toFixed(1)} brake ${brake.toFixed(1)} climb ${up.toFixed(1)} dive ${down.toFixed(1)}`);
    assert.ok(boost > p.cruise * 1.4 && brake < p.cruise * 0.65 && up < p.cruise && down > p.cruise && down < p.cruise * 1.4);
    const slow = run(air(type, 0, 40), { ...none, brake: true }, 4, w);
    assert.ok(slow.vy < -0.2 && slow.vy > -2, 'slow sink');
    assert.ok(run(slow, { ...none, brake: true, y: 1 }, 1, w).vy > 0.5, 'can still climb when slow');
  }
});

test('take-off', (t) => {
  for (const type of types) for (const x of [0, 1, -1]) {
    const w = boxWorld([[-3, 3, 0, 8, -8, 8, 'table'], [-99, 99, -5, 0, -99, 99, 'floor']]);
    const s = newFlight(type, { x: 0, y: 8, z: 0, heading: 0, length: 16 });
    run(s, none, 1, w); assert.equal(s.mode, 'parked');
    const z = s.z; let time = 0; takeOff(s); assert.equal(s.mode, 'roll');
    while (s.mode === 'roll') { stepFlight(s, { ...none, x: x * 0.2 }, 1 / 60, w); time += 1 / 60; assert.ok(time < 2); }
    const ran = z - s.z;
    while (s.z > -8 && s.mode === 'air') stepFlight(s, { ...none, y: -1 }, 1 / 60, w);
    if (!x) t.diagnostic(`${type}: run ${ran.toFixed(1)} units in ${time.toFixed(2)} s, ${(s.y - 8.5).toFixed(1)} above the runway's end`);
    assert.ok(ran < 14 && s.mode === 'air' && s.y > 8.8);
    assert.ok(!s.events.some((e) => e.type === 'touch'));
  }
});

// What players do from 6 units up, then the sink at touch.
const landing = (type, input, dt = 1 / 60) => {
  const s = air(type, 0, 6.5), w = open(); let time = 0;
  while (s.mode === 'air' && time < 20) { stepFlight(s, typeof input === 'function' ? input(s) : input, dt, w); time += dt; }
  return { s, w, e: s.events.find((e) => e.type === 'touch') };
};
test('soft touch for a careful player, hard for a careless one', (t) => {
  for (const type of types) {
    const brake = { ...none, brake: true };
    const soft = {
      'brake only': brake, 'brake, half down': { ...brake, y: -0.5 },
      'brake, down, let go late': (s) => ({ ...brake, y: s.y > 2 ? -0.6 : 0 }),
      'brake, flare': (s) => ({ ...brake, y: s.y > 2.5 ? -0.5 : 0.1 }),
    };
    const said = [];
    for (const [name, input] of Object.entries(soft)) {
      const { e } = landing(type, input); said.push(`${name} ${e?.sink.toFixed(2)}`);
      assert.ok(e && e.sink > 0.4 && e.sink < (name === 'brake, half down' ? 3 : 1.5), `${type} ${name} ${e?.sink}`);
    }
    for (const [name, input] of Object.entries({ 'full dive': { ...none, y: -1 }, 'boost dive': { ...none, y: -1, boost: true } })) {
      const { e } = landing(type, input); said.push(`${name} ${e.sink.toFixed(1)}`); assert.ok(e.sink > 4);
    }
    said.push(`brake, full down ${landing(type, { ...brake, y: -1 }).e.sink.toFixed(1)}`);
    t.diagnostic(`${type}: ${said.join(', ')}`);
  }
});

test('on the wheels: stops, boosts away, rolls off an edge, climbs a rug', (t) => {
  for (const type of types) {
    const { s, w } = landing(type, { ...none, brake: true }), from = s.z;
    run(s, { ...none, brake: true }, 4, w); assert.equal(s.mode, 'stopped'); assert.equal(s.speed, 0);
    t.diagnostic(`${type}: stops in ${(from - s.z).toFixed(1)} units`);
    assert.ok(from - s.z < 9 && Math.abs(s.y - 0.5) < 0.02);
    run(s, { ...none, boost: true }, 2, w); assert.equal(s.mode, 'air'); assert.ok(s.y > 2);
    const again = landing(type, { ...none, y: -0.3 });
    run(again.s, { ...none, boost: true }, 0.5, again.w); assert.equal(again.s.mode, 'air');

    const edge = boxWorld([[-50, 50, -5, 0, -99, 99, 'floor'], [-5, 5, 0, 8, -2, 20, 'table']]);
    const e = Object.assign(air(type, 0, 8.6, 1, 0, 6), { pitch: -0.2 });
    run(e, none, 0.3, edge); assert.ok(e.events.some((v) => v.type === 'touch'));
    run(e, none, 1, edge); assert.equal(e.mode, 'air'); assert.ok(e.z < -2);
    assert.equal(e.events.filter((v) => v.type === 'touch').length, 1);

    const rug = boxWorld([[-50, 50, -5, 0, -99, 99, 'floor'], [-5, 5, 0, 0.2, -40, -2, 'rug']]);
    const r = Object.assign(air(type, 0, 0.55, -0.8, 0, 6), { pitch: -0.1, mode: 'ground' });
    run(r, none, 0.8, rug); assert.ok(r.z < -2 && r.y > 0.69 && !r.events.length);
  }
});

test('never through a wall at boost and 30 fps, stun short', () => {
  const rand = rng(7); let longest = 0;
  for (let i = 0; i < 600; i++) {
    const type = types[i % 3], a = rand() * 40 - 20, thin = 0.05 + rand() * 0.3;
    const w = boxWorld([...room(), [-35, 35, -1, 27, -15 - thin, -15, 'thin'], [a, a + thin, -1, 27, -15, 30, 'cross']]);
    const s = air(type, a > 0 ? a - 6 : a + 6, 3 + rand() * 20, rand() * 12, (rand() - 0.5) * 3, PLANES[type].boost);
    const left = s.x < a;
    run(s, { x: rand() * 2 - 1, y: rand() * 2 - 1, boost: true, brake: false }, 4, w, 1 / 30, () => {
      longest = Math.max(longest, s.stun);
      assert.ok(s.z > -15 && (s.x < a) === left && s.z < 30 && Math.abs(s.x) < 35, `run ${i}`);
    });
  }
  assert.ok(longest < 0.4);
});

test('head-on, grazing and corner bumps turn the plane away', (t) => {
  const w = boxWorld(room());
  for (const type of types) {
    const s = air(type, 0, 12, -20), away = run(s, none, 2.5, w);
    const bumps = s.events.filter((e) => e.type === 'bump');
    t.diagnostic(`${type}: head-on force ${bumps[0].force.toFixed(2)}, bumps ${bumps.length}, speed after ${away.speed.toFixed(1)}`);
    assert.equal(bumps.length, 1); assert.ok(Math.cos(s.heading) < 0.1 && s.z > -29.5);
    const g = run(air(type, 33, 12, 20, -0.15), none, 1.5, w);
    assert.ok(!g.events.some((e) => e.force > 0.2) && g.speed > PLANES[type].cruise * 0.8, 'graze');
    const c = run(air(type, 25, 12, -20, -Math.PI / 4), none, 3, w);
    assert.ok(Math.hypot(c.x - 35, c.z + 30) > 8, 'corner');
    const up = run(air(type, 0, 22, 25), { ...none, y: 1 }, 1.5, w);
    assert.ok(up.mode === 'air' && up.y > 25 && up.speed > PLANES[type].cruise * 0.7, 'ceiling slides');
  }
});

test('gets out of narrow places with no thumb on the screen', () => {
  for (const type of types) {
    const pit = boxWorld([...room(), [-10, -1, 0, 9, -5, 5, 'a'], [1, 10, 0, 9, -5, 5, 'b'], [-1, 1, 0, 9, -5, -3, 'c'], [-1, 1, 0, 9, 3, 5, 'd']]);
    const s = run(air(type, 0, 6, 0), none, 6, pit, 1 / 30);
    assert.ok(s.y > 9 || Math.hypot(s.x, s.z) > 6, `pit ${type} ${s.x} ${s.y} ${s.z} ${s.mode}`);
    const slot = boxWorld([...room(), [-10, -0.8, 0, 26, -29, 5, 'a'], [0.8, 10, 0, 26, -29, 5, 'b']]);
    const q = run(air(type, 0, 12, 3), none, 14, slot, 1 / 30);
    assert.ok(q.z > 5 || Math.abs(q.x) > 10, `slot ${type} ${q.x} ${q.y} ${q.z} ${q.mode}`);
  }
});

test('60 s of random thumb in a furnished room', (t) => {
  const N = Number(process.env.SEEDS) || 60; let worst = Infinity, inAir = 0, all = 0, bumps = 0; const w = boxWorld([...room(), ...furniture]);
  for (let seed = 1; seed <= N; seed++) {
    const rand = rng(seed * 977), s = air(types[seed % 3], 0, 15, 0, rand() * 6), dt = [1 / 30, 1 / 60, 1 / 120, 0.05][seed % 4];
    let input = none, until = 0, trail = [];
    run(s, (time) => {
      if (time >= until) {
        until = time + rand() * 1.5;
        input = { x: Math.max(-1, Math.min(1, rand() * 4 - 2)), y: Math.max(-1, Math.min(1, rand() * 3 - 1.5)), boost: rand() < 0.35, brake: rand() < 0.25 };
      }
      return input;
    }, 60, w, dt, () => {
      for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'speed', 'heading', 'pitch', 'roll', 'throttle', 'boost']) assert.ok(Number.isFinite(s[k]), k);
      assert.ok(clear(w, s), `inside something, seed ${seed} ${s.x} ${s.y} ${s.z}`);
      all++;
      if (s.mode !== 'air') { trail = []; return; }
      inAir++; trail.push([s.x, s.y, s.z]);
      if (trail.length > 1 / dt) {
        const b = trail.shift(), far = Math.max(...trail.map((q) => Math.hypot(q[0] - b[0], q[1] - b[1], q[2] - b[2])));
        worst = Math.min(worst, far); assert.ok(far > 0.5, `stationary, seed ${seed} ${far}`);
      }
    });
    bumps += s.events.filter((e) => e.type === 'bump').length;
  }
  t.diagnostic(`least movement in 1 s of air: ${worst.toFixed(1)} units; in the air ${(inAir / all * 100).toFixed(0)} %; ${(bumps / N).toFixed(0)} bumps a minute`);
});

test('same flight at 30, 60 and 120 Hz', (t) => {
  const plan = (time) => ({ x: time < 1 ? 1 : time < 3 ? -0.6 : 0.2, y: time < 2 ? 0.5 : -0.2, boost: time > 2 && time < 4, brake: time > 5 });
  for (const type of types) {
    const ends = [30, 60, 120].map((hz) => run(air(type, 0, 30), (time) => plan(time + 1e-9), 8, open(), 1 / hz));
    const gap = Math.max(...ends.map((e) => Math.hypot(e.x - ends[2].x, e.y - ends[2].y, e.z - ends[2].z)));
    const odd = run(air(type, 0, 30), { ...none, x: 0.5 }, 8, open(), 1 / 144), even = run(air(type, 0, 30), { ...none, x: 0.5 }, 8, open(), 1 / 60);
    const gap2 = Math.hypot(odd.x - even.x, odd.y - even.y, odd.z - even.z);
    t.diagnostic(`${type}: ${gap.toFixed(4)} units apart after 8 s, 144 Hz ${gap2.toFixed(3)}`);
    assert.ok(gap < 0.05 && gap2 < 0.5);
    const sinks = [30, 60, 120].map((hz) => landing(type, { ...none, brake: true }, 1 / hz).e.sink);
    assert.ok(Math.max(...sinks) - Math.min(...sinks) < 0.02);
  }
});

test('odd input and lift', () => {
  const w = open(), s = air('jet');
  for (const bad of [undefined, {}, { x: NaN, y: Infinity }, { x: 50, y: -50 }]) for (const dt of [0, NaN, -1, 1 / 60, 3]) stepFlight(s, bad, dt, w);
  assert.ok(Number.isFinite(s.x + s.y + s.z + s.heading));
  const y = s.y; lift(s, 5); assert.equal(s.mode, 'air'); assert.equal(s.y, y + 5); assert.equal(s.pitch, 0);
});
