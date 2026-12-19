import test from 'node:test';
import assert from 'node:assert/strict';
import { createLanding, createReplay, scoreLanding, glideHeight, SCORE, CRASH } from '../src/landing/index.js';

const RAD = Math.PI / 180, GEAR = 0.5;
const RUNWAY = { id: 'living/table', x: -14, y: 4, z: -12, heading: 90 * RAD, length: 18, width: 5 };

// A made-up plane on a straight approach. Moves at 240 steps a second whatever `hz` is, like the real one.
function fly(o = {}) {
  const { sink = 0.7, angle = 0, across = 0, along = -5, speed = 8, brake = 6, jitter = 0, hops = [], hz = 60,
    reverse = false, roll = 0, pitch = 0.05, bumpAt = null, away = false, runway = RUNWAY, before = 3.5 } = o;
  const L = o.landing || createLanding(runway, { random: () => 0.3 });
  const line = runway.heading + (reverse ? Math.PI : 0), h = line + angle;
  const f = [-Math.sin(h), -Math.cos(h)], c = [-Math.sin(line), -Math.cos(line)], r = [Math.cos(line), -Math.sin(line)];
  const s = { type: 'glider', mode: 'air', x: runway.x + c[0] * along + r[0] * across - f[0] * speed * before, y: runway.y + GEAR + sink * before,
    z: runway.z + c[1] * along + r[1] * across - f[1] * speed * before, vx: f[0] * speed, vy: -sink, vz: f[1] * speed,
    speed, heading: h, pitch, roll, throttle: 0.5, boost: 0, aileron: 0, elevator: 0, rudder: 0, time: 0, events: [] };
  const left = [...hops], results = [], log = [], per = 240 / hz, D = 1 / 240;
  let first = null;
  for (let i = 1; i <= 15 * 240; i++) {
    s.time = i * D;
    if (s.mode === 'air') { if (first) s.vy -= 10 * D; }
    else { s.speed = Math.max(0, s.speed - brake * D); if (!s.speed) s.mode = 'stopped'; }
    s.aileron = jitter * Math.sin(s.time * 9);
    s.x += f[0] * s.speed * D; s.z += f[1] * s.speed * D; s.y += s.vy * D;
    if (bumpAt && Math.abs(s.time - bumpAt) < D / 2) s.events.push({ type: 'bump', force: 0.5, name: 'lamp' });
    if (s.mode === 'air' && s.vy < 0 && s.y <= runway.y + GEAR) {
      s.events.push({ type: 'touch', sink: -s.vy, speed: s.speed, x: s.x, y: runway.y, z: s.z, name: 'table' });
      s.y = runway.y + GEAR; s.vy = 0; s.mode = 'ground';
      if (left.length) { s.vy = left.shift(); s.mode = 'air'; }
    }
    if (i % per) continue;
    for (const e of s.events) if (e.type === 'touch') { const t = L.touch(e, s); first ??= t; }
    const done = L.update(s, per * D); if (done) results.push(done);
    s.events.length = 0;
    log.push(L.guide(s).hint);
    if (away && first) { s.mode = 'air'; s.vy = 4; }
  }
  return { L, s, first, results, result: results[0] ?? null, log };
}

test('a careful landing gets three stars, from both ends, exactly once', () => {
  for (const reverse of [false, true]) {
    const { first, results } = fly({ reverse });
    assert.equal(first.onRunway, true); assert.equal(first.final, false);
    assert.equal(results.length, 1);
    const r = results[0];
    assert.equal(r.total, 100); assert.equal(r.stars, 3); assert.equal(r.crash, false);
    assert.ok(r.words && r.tip);
  }
});

test('hard, angled and off-centre landings lose the right points and say so', () => {
  const hard = fly({ sink: 3.5 }).result, turned = fly({ angle: 18 * RAD }).result, right = fly({ across: 1.9 }).result, left = fly({ across: -1.9, reverse: true }).result;
  assert.ok(hard.soft < 10 && hard.angle === 30 && !hard.crash); assert.match(hard.tip, /bounced/); assert.match(fly({ sink: 2.3 }).result.tip, /hard/);
  assert.ok(turned.angle < 20 && turned.soft === 40); assert.match(turned.tip, /angle/);
  assert.ok(right.centre < 8); assert.match(right.tip, /right/); assert.match(left.tip, /left/);
  assert.ok(fly({ sink: 1.5 }).result.stars === 3, 'a careful 1.5 units/s is still three stars');
  assert.equal(fly({ sink: 1.5, angle: 10 * RAD, across: 1, jitter: 0.1 }).result.stars, 2);
});

test('crashes: too much sink, a wing, the nose', () => {
  for (const [o, tip] of [[{ sink: CRASH.sink + 0.3 }, /hard/], [{ roll: 1 }, /wing/], [{ pitch: -0.8 }, /nose/]]) {
    const { results } = fly(o); assert.equal(results.length, 1);
    const r = results[0];
    assert.ok(r.crash && r.stars === 0 && r.total <= 20); assert.match(r.tip, tip);
  }
});

test('a wing that hits the runway instead of the wheels is a crash', () => {
  const at = (o) => ({ mode: 'air', x: RUNWAY.x, y: RUNWAY.y + GEAR, z: RUNWAY.z, vy: -2, speed: 8, heading: RUNWAY.heading, pitch: 0, roll: 0.9, events: [{ type: 'bump', force: 0.3, name: 'table' }], ...o });
  const L = createLanding(RUNWAY), s = at();
  const r = L.update(s, 1 / 60); assert.ok(r.crash && r.stars === 0); assert.equal(L.update(s, 1 / 60), null);
  for (const o of [{ y: RUNWAY.y + 3 }, { z: RUNWAY.z + 9 }]) assert.equal(createLanding(RUNWAY).update(at(o), 1 / 60), null);
});

test('a heavy touch hops for show and counts as a bounce', () => {
  for (const [sink, n] of [[1.5, 0], [2.8, 1], [3.8, 2]]) {
    assert.equal(fly({ sink }).result.bounces, n);
    const L = createLanding(RUNWAY), s = { ...hang(0), mode: 'ground' }; let top = 0, ups = 0, was = 0;
    L.touch({ type: 'touch', sink, speed: 8, x: s.x, y: RUNWAY.y, z: s.z }, s);
    for (let i = 0; i < 90; i++) { L.update(s, 1 / 60); assert.ok(L.hop >= 0); if (L.hop > 0 && !was) ups++; was = L.hop > 0.02; top = Math.max(top, L.hop); }
    assert.ok(n ? ups === n && top > 0.05 && top < 0.5 : top === 0, `${sink} ${ups} ${top}`); assert.equal(L.hop, 0);
  }
});

test('bounces cost softness one by one and still end in one result', () => {
  const soft = [[], [1], [1, 0.8], [1, 0.8, 0.7]].map((hops) => {
    const { results } = fly({ hops, along: -7 }); assert.equal(results.length, 1);
    assert.equal(results[0].bounces, hops.length); assert.ok(results[0].stars >= 1);
    return results[0].soft;
  });
  assert.ok(soft[0] > soft[1] && soft[1] > soft[2] && soft[2] > soft[3], String(soft));
  assert.equal(soft[3], 0);
});

test('rolling off an end or a side costs points, not everything', () => {
  const long = fly({ brake: 1, speed: 11 }), side = fly({ angle: 40 * RAD, brake: 2 });
  assert.equal(long.results.length, 1);
  assert.equal(long.result.overrun, 'end'); assert.equal(long.result.total, 80); assert.equal(long.result.stars, 2); assert.match(long.result.tip, /fast/);
  assert.match(fly({ brake: 1, along: 5 }).result.tip, /late/);
  assert.equal(side.result.overrun, 'side'); assert.ok(side.result.stars >= 1);
  assert.equal(fly({ brake: 0, speed: 2.5, along: -8.5, before: 2 }).results.length, 1);
});

test('missing the runway is no landing, and the next try still counts', () => {
  const { L, first, results } = fly({ across: 6 });
  assert.equal(first.onRunway, false); assert.equal(first.crash, false); assert.equal(first.stars, 0); assert.ok(first.words);
  assert.equal(results.length, 0); assert.equal(L.phase, 'fly');
  assert.equal(fly({ landing: L }).result.stars, 3);
  const below = createLanding(RUNWAY).touch({ type: 'touch', sink: 1, speed: 8, x: RUNWAY.x, y: 0, z: RUNWAY.z }, { heading: 0, roll: 0, pitch: 0, y: 0.5 });
  assert.equal(below.onRunway, false, 'the floor under the table is not the runway');
});

test('touch and go: flying away again gives no result', () => {
  const { L, first, results } = fly({ away: true });
  assert.equal(first.onRunway, true); assert.equal(results.length, 0); assert.equal(L.phase, 'fly');
});

test('wobble and bumps cost calm only', () => {
  const calm = fly().result, shaky = fly({ jitter: 0.6 }).result, bumped = fly({ bumpAt: 2 }).result, old = fly({ bumpAt: 0.2 }).result;
  assert.equal(calm.calm, 10); assert.ok(shaky.calm < 3); assert.equal(shaky.total - shaky.calm, 90);
  assert.equal(bumped.calm, 5); assert.equal(old.calm, 10, 'a bump long before the touch is forgotten');
});

test('score never rises when a factor gets worse', () => {
  const base = { sink: 0.5, angle: 0, across: 0, wobble: 0, bounces: 0, bumps: 0 };
  for (const [key, step, n] of [['sink', 0.05, 120], ['angle', 0.01, 120], ['across', 0.05, 60], ['wobble', 0.1, 120], ['bounces', 1, 5], ['bumps', 1, 5]]) {
    let prev = 101, first;
    for (let i = 0; i <= n; i++) {
      const { total } = scoreLanding({ ...base, [key]: base[key] + i * step });
      assert.ok(total <= prev, key); first ??= total; prev = total;
    }
    assert.ok(prev < first, `${key} matters`);
  }
  assert.equal(SCORE.soft.points + SCORE.angle.points + SCORE.centre.points + SCORE.calm.points, 100);
});

test('same result at 30, 60 and 120 frames a second', () => {
  for (const o of [{}, { sink: 2.4, angle: 0.2, across: 1.1, jitter: 0.2 }, { hops: [1, 0.8], sink: 1.6 }, { brake: 1, speed: 10 }, { sink: 6 }]) {
    const [a, b, c] = [30, 60, 120].map((hz) => { const { soft, angle, centre, calm, total, stars, bounces, overrun } = fly({ ...o, hz }).result; return { soft, angle, centre, calm, total, stars, bounces, overrun }; });
    assert.deepEqual(a, b); assert.deepEqual(b, c);
  }
});

// A plane hung in the air at `d` units before the aim point of a landing in direction `h`.
const hang = (d, o = {}) => {
  const h = RUNWAY.heading + (o.reverse ? Math.PI : 0), back = RUNWAY.length / 4 + d, side = o.side || 0;
  return { mode: 'air', x: RUNWAY.x + Math.sin(h) * back + Math.cos(h) * side, y: RUNWAY.y + GEAR + glideHeight(d) + (o.up || 0), z: RUNWAY.z + Math.cos(h) * back - Math.sin(h) * side,
    vx: 0, vy: o.vy ?? -0.5, vz: 0, speed: o.speed || 9, heading: h + (o.turn || 0), pitch: 0, roll: 0, aileron: 0, elevator: 0, rudder: 0, events: [] };
};
const hintAt = (d, o) => createLanding(RUNWAY).guide(hang(d, o)).hint;

test('hints say the right thing', () => {
  assert.equal(hintAt(20), 'good');
  assert.equal(hintAt(20, { up: 5 }), 'too-high'); assert.equal(hintAt(20, { up: -3 }), 'too-low');
  assert.equal(hintAt(20, { side: 6 }), 'line-up'); assert.equal(hintAt(20, { turn: 0.5 }), 'line-up');
  assert.equal(hintAt(20, { speed: 16 }), 'slow-down'); assert.equal(hintAt(8, { speed: 13 }), 'too-fast');
  assert.equal(hintAt(4.5, { vy: -2 }), 'flare');
  const L = createLanding(RUNWAY); L.guide(hang(10));
  for (let i = 0; i < 60; i++) { const s = hang(-9, { up: 2 }); L.update(s, 1 / 60); L.guide(s); }
  assert.equal(L.guide(hang(-9, { up: 2 })).hint, 'go-around');
});

test('the guide shows only on a plausible approach, from either end', () => {
  for (const reverse of [false, true]) {
    const g = createLanding(RUNWAY).guide(hang(20, { reverse }));
    assert.ok(g.active && g.gates.length === 5 && g.next === 2);
    assert.ok(Math.abs(g.distance - 20) < 1e-9 && Math.abs(g.angle) < 1e-9 && Math.abs(g.height - g.wanted) < 1e-9);
    assert.ok(g.gates.every((r, i) => !i || r.distance > g.gates[i - 1].distance && r.y > g.gates[i - 1].y));
    assert.ok(createLanding(RUNWAY).guide(hang(20, { side: 2, reverse })).across > 1.9);
  }
  for (const s of [hang(60), hang(20, { turn: Math.PI }), hang(20, { side: 25 }), hang(20, { up: 14 }), { ...hang(20), mode: 'roll' }]) {
    const g = createLanding(RUNWAY).guide(s); assert.equal(g.active, false); assert.equal(g.hint, null); assert.equal(g.gates.length, 0);
  }
  const L = createLanding(RUNWAY, { blocked: (a, b) => b.x > 12 });
  const g = L.guide(hang(15)); assert.ok(g.active && g.gates.length === 3, 'no rings behind a wall');
});

test('the chosen end does not flip back and forth', () => {
  const L = createLanding(RUNWAY), seen = []; let flips = 0;
  for (let i = 0; i < 400; i++) {
    const s = hang(-RUNWAY.length / 4 + Math.sin(i) * 1.5, { turn: Math.PI / 2 + Math.sin(i * 2.3) * 0.25 });
    seen.push(L.guide(s).heading); if (i && seen[i] !== seen[i - 1]) flips++;
  }
  assert.equal(flips, 0);
  const a = L.guide(hang(20)).heading, b = L.guide(hang(20, { reverse: true })).heading;
  assert.ok(Math.abs(Math.abs(a - b) - Math.PI) < 1e-9, 'it does turn round when the player does');
});

test('hints stay calm on a noisy approach', () => {
  let seed = 7; const noise = () => (seed = (seed * 16807) % 2147483647) / 1073741824 - 1;
  for (let run = 0; run < 20; run++) {
    const L = createLanding(RUNWAY), changes = []; let last = null;
    for (let t = 0; t < 4; t += 1 / 60) {
      const s = hang(34 - t * 9, { up: noise() * 3, side: noise() * 4, turn: noise() * 0.4, speed: 11 + noise() * 4, vy: -1 + noise() });
      L.update(s, 1 / 60);
      const { hint } = L.guide(s); L.guide(s);   // asking twice in a frame is harmless
      if (hint !== last) { changes.push(t); last = hint; }
    }
    for (const t of changes) assert.ok(changes.filter((c) => c >= t && c < t + 1).length <= 2);
  }
});

test('the same words never come twice in a row', () => {
  for (const o of [{}, { sink: 6 }, { across: 6 }]) {
    let prev = null;
    for (let i = 0; i < 8; i++) {
      const { result, first } = fly({ ...o, landing: createLanding(RUNWAY, { random: () => 0 }) }), w = (result || first).words;
      assert.notEqual(w, prev); prev = w;
    }
  }
});

test('replay keeps six seconds and turns the short way across pi', () => {
  for (const hz of [30, 60, 120]) {
    const R = createReplay(); assert.equal(R.sample(0), null);
    const s = { type: 'jet', x: 0, heading: 0, roll: 0, pitch: 0 };
    for (let i = 0; i <= 10 * hz; i++) { const t = i / hz; s.x = t; s.heading = Math.atan2(Math.sin(t), Math.cos(t)); s.roll = -s.heading; R.push(s, i ? 1 / hz : 0); }
    assert.ok(Math.abs(R.duration - 6) < 1e-9);
    for (let t = 0; t <= 6; t += 0.0137) {
      const p = R.sample(t); assert.ok(Math.abs(p.x - 4 - t) < 1e-6);
      assert.ok(Math.abs(Math.sin(p.heading - p.x)) < 1e-6 && Math.cos(p.heading - p.x) > 0.99);
      assert.ok(Math.abs(p.heading) <= Math.PI && Math.abs(Math.sin(p.roll + p.x)) < 1e-6);
    }
    assert.equal(R.sample(99).x, R.sample(6).x); assert.equal(R.sample(0).type, 'jet');
  }
  const R = createReplay(); R.push({ heading: 3.1 }, 0); R.push({ heading: -3.1 }, 1 / 30);
  assert.ok(Math.abs(Math.abs(R.sample(1 / 60).heading) - Math.PI) < 1e-9);
});
