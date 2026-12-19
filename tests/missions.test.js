import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMission, createProgress, missionStars } from '../src/missions/index.js';
import { createSolid } from '../src/world/collide.js';
import { ROOMS } from '../src/world/house.js';
import { PLANES, newFlight, stepFlight, takeOff } from '../src/flight/index.js';
import living from '../docs/v3/example/rooms/living.js';

const KINDS = { ring: 'ring', water: 'scoop', fire: 'splash', parcel: 'pickup', pad: 'drop', sight: 'sight' };
const spots = Object.fromEntries(Object.keys(KINDS).map((kind, i) => [kind, { kind, x: -25 + i * 10, y: 8, z: 0, r: 1.5 }]));
const runways = { a: { x: 0, y: 0, z: 20, heading: 90, length: 20, width: 5 }, b: { x: 0, y: 0, z: -20, heading: 90, length: 20, width: 5 }, c: { x: -25, y: 0, z: 0, heading: 0, length: 20, width: 5 } };
const world = createSolid({ rooms: { living: { spots, runways } }, models: {} });
const make = (steps, more = {}) => ({ id: 'm', title: 'M', plane: 'glider', start: 'living/a', end: 'living/b', steps: steps.map((s) => `living/${s}`), gold: 30, silver: 60, ...more });
const at = (x, y, z, mode = 'air') => ({ x, y, z, mode });
const GOOD = { onRunway: true, final: true, crash: false, stars: 3, total: 90 };
function fly(m, from, to, speed = 26, dt = 1 / 30) {
  const l = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z), n = Math.ceil(l / (speed * dt)), out = [];
  for (let i = 0; i <= n; i++) { const k = i / n; out.push(...m.update(dt, at(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k, from.z + (to.z - from.z) * k))); }
  return out;
}
const types = (list) => list.map((e) => e.type);

test('every kind of step gives its own event, then step and complete', () => {
  for (const [kind, event] of Object.entries(KINDS)) {
    const m = createMission(make([kind]), world), q = world.spots[`living/${kind}`];
    assert.equal(m.target().kind, kind);
    const e = fly(m, { x: q.x, y: 9, z: 20 }, { x: q.x, y: 9, z: -20 });
    assert.deepEqual(types(e), [event, 'step', 'complete']);
    assert.deepEqual([e[0].x, e[0].y, e[0].z, e[0].spot], [q.x, q.y, q.z, q.id]);
    assert.equal(m.steps[0].done, true);
    assert.deepEqual([m.target().kind, m.target().id], ['runway', 'living/b']);
  }
});

test('zones are generous, but not everywhere', () => {
  const passes = (kind, dx, dy) => { const q = spots[kind]; return types(fly(createMission(make([kind]), world), at(q.x + dx, 8 + dy, 12), at(q.x + dx, 8 + dy, -12))).includes(KINDS[kind]); };
  for (const kind of Object.keys(KINDS)) { assert.ok(passes(kind, 2.45, 0), kind); assert.ok(passes(kind, 0, 2.45), kind); assert.ok(passes(kind, 0, -2.45), kind); assert.ok(!passes(kind, 6, 0), kind); }
  assert.ok(passes('water', 0, 3.9)); assert.ok(!passes('water', 0, 5));
  assert.ok(passes('fire', 3, 7.5)); assert.ok(!passes('ring', 0, 3));
});

test('steps only count in order, and cargo follows', () => {
  const m = createMission(make(['water', 'fire', 'parcel', 'pad']), world);
  const over = (k) => fly(m, at(spots[k].x, 8, 10), at(spots[k].x, 8, -10));
  assert.deepEqual(over('fire'), []); assert.deepEqual(over('pad'), []);
  assert.equal(over('water')[0].type, 'scoop'); assert.equal(m.cargo.water, true);
  assert.deepEqual(over('pad'), []);
  assert.equal(over('fire')[0].type, 'splash');
  over('parcel'); assert.equal(m.cargo.parcel, true);
  assert.deepEqual(types(over('pad')), ['drop', 'step', 'complete']); assert.equal(m.cargo.parcel, false);
});

test('a row of steps in one slow frame counts, backwards does not', () => {
  const near = createSolid({ rooms: { living: { runways, spots: { p: { kind: 'ring', x: 0, y: 8, z: 4, r: 0 }, q: { kind: 'ring', x: 0, y: 8, z: 0, r: 0 } } } }, models: {} });
  const go = (from, to) => { const m = createMission(make(['p', 'q']), near); m.update(0.2, at(0, 8, from)); m.update(0.2, at(0, 8, to)); return m.step; };
  assert.equal(go(6, -2), 2); assert.equal(go(-2, 6), 1);
});

test('no step is skipped at 30 frames a second with boost, wherever the frames fall', () => {
  for (const kind of Object.keys(KINDS)) for (let i = 0; i < 40; i++) {
    const m = createMission(make([kind]), world), q = spots[kind], side = q.r + 0.95;
    fly(m, at(q.x + side, 8, 14 + i * 0.03), at(q.x + side, 8, -14), PLANES.jet.max); assert.equal(m.step, 1, `${kind} ${i}`);
  }
});

test('being put somewhere else is not flying there', () => {
  const m = createMission(make(['ring']), world);
  m.update(0.03, at(spots.ring.x, 8, 25)); m.update(0.03, at(spots.ring.x, 8, -25)); assert.equal(m.step, 0);
});

test('a spot behind a wall does not count, through a door it does', () => {
  const w = createSolid({ rooms: { living: { runways }, hall: { spots: { wall: { kind: 'ring', x: -9, y: 8, z: 20, r: 3 }, door: { kind: 'ring', x: -9, y: 8, z: 0, r: 3 } } } }, models: {} });
  const go = (spot, z) => { const m = createMission({ ...make([]), steps: [`hall/${spot}`] }, w); m.update(0.03, at(33, 8, z)); return m.step; };
  assert.equal(go('wall', 20), 0); assert.equal(go('door', 0), 1);
});

test('the clock starts at lift-off, ignores long pauses and warns before a star is lost', () => {
  const m = createMission(make(['ring']), world);
  for (const mode of ['parked', 'roll']) m.update(0.1, at(0, 0.5, 20, mode));
  assert.deepEqual([m.time, m.state], [0, 'wait']);
  m.update(60, at(0, 5, 20)); assert.deepEqual([m.time, m.state], [0.25, 'fly']);
  const e = []; for (let i = 0; i < 1000; i++) e.push(...m.update(0.1, at(0, 5, 20)));
  assert.deepEqual(e.map((x) => [x.type, x.stars]), [['hurry', 3], ['hurry', 2]]);
  assert.equal(m.state, 'fly');
  m.reset(); assert.deepEqual([m.time, m.state, m.step], [0, 'wait', 0]);
});

test('star table', () => {
  const d = { gold: 30, silver: 60 };
  for (const [time, landing, stars] of [[30, 3, 3], [30, 2, 3], [30, 1, 2], [30.01, 3, 2], [60, 1, 2], [60.01, 3, 1], [999, 1, 1]]) assert.equal(missionStars(d, time, landing), stars, `${time} ${landing}`);
});

test('finish: jobs first, a crash or a miss can be tried again, the clock runs on', () => {
  const m = createMission(make(['ring']), world);
  m.update(0.1, at(0, 5, 20)); assert.equal(m.finish(GOOD).why, 'jobs');
  fly(m, at(-25, 8, 10), at(-25, 8, -10));
  assert.equal(m.finish({ ...GOOD, crash: true, stars: 0 }).why, 'crash');
  assert.equal(m.finish({ ...GOOD, onRunway: false }).why, 'missed');
  assert.equal(m.finish({ ...GOOD, final: false }).why, 'rolling');
  const before = m.time; m.update(0.1, at(0, 5, 0)); assert.ok(m.time > before);
  const r = m.finish(GOOD); assert.deepEqual([r.finished, r.stars, m.state, m.target()], [true, 3, 'done', null]);
  assert.deepEqual(m.route(at(0, 5, 0)), []); assert.equal(m.finish(GOOD), r);
});

test('a wrong runway is a friendly word, once, and the mission goes on', () => {
  const m = createMission(make(['ring']), world);
  const land = (x, z) => { m.update(0.1, at(x, 1, z)); return m.update(0.1, at(x, 0.51, z, 'ground')); };
  let e = land(0, 20); assert.deepEqual([e[0].type, e[0].id, e[0].early], ['wrong-runway', 'living/a', false]);
  assert.deepEqual(land(0, 20), []);                       // only a bounce
  e = land(0, -20); assert.deepEqual([e[0].id, e[0].early], ['living/b', true]);
  assert.deepEqual(land(15, 0), []);                       // the floor is no runway
  assert.equal(m.state, 'fly');
  fly(m, at(-25, 8, 10), at(-25, 8, -10)); for (let i = 0; i < 40; i++) m.update(0.1, at(0, 5, 0));
  assert.deepEqual(land(0, -20), []);
});

test('missing spots and runways never make a mission impossible', () => {
  const m = createMission(make(['nothing', 'ring'], { end: 'attic/none' }), world);
  assert.equal(m.steps.length, 1); assert.equal(m.problems.length, 2);
  fly(m, at(-25, 8, 10), at(-25, 8, -10)); assert.equal(m.target().id, 'living/a');
  const none = createMission(make([]), world); assert.equal(none.target().kind, 'runway'); none.update(0.1, at(0, 5, 0)); assert.equal(none.finish(GOOD).stars, 3);
});

test('land again: a snapshot brings back jobs, cargo and clock, and the new result is recorded', () => {
  const m = createMission(make(['water', 'ring']), world), p = createProgress(null); p.missions([m.def]);
  const over = (k) => fly(m, at(spots[k].x, 8, 10), at(spots[k].x, 8, -10));
  over('water'); const early = m.snapshot(); over('ring');
  const snap = m.snapshot(), time = m.time; m.update(0.2, at(0, 5, 0));
  const first = p.record(m.finish({ ...GOOD, stars: 1, total: 40 })); assert.deepEqual([first.stars, first.coins, m.state], [2, 20, 'done']);
  for (let i = 0; i < 2; i++) {                            // the same snapshot works more than once
    assert.equal(m.restore(snap), true);
    assert.deepEqual([m.time, m.step, m.state, m.target().kind, m.cargo.water], [time, 2, 'fly', 'runway', true]);
    assert.deepEqual(m.update(0.1, at(-25, 8, 0)), []); assert.ok(m.time > time); assert.equal(m.route(at(0, 5, 0)).length, 1);
    const r = p.record(m.finish(GOOD)); assert.notEqual(r, first);
    assert.deepEqual([r.stars, r.coins, r.isBest, p.coins], i ? [3, 0, false, 35] : [3, 15, true, 35]);
  }
  m.restore(early); assert.deepEqual([m.step, m.steps.map((q) => q.done)], [1, [true, false]]);
  assert.equal(m.finish(GOOD).why, 'jobs'); assert.deepEqual(types(over('ring')), ['ring', 'step', 'complete']);
  assert.equal(m.restore(null), false);
});

// ---------- the way ----------

const all = Object.keys(ROOMS);
const house = createSolid({ rooms: Object.fromEntries(all.map((id) => [id, { spots: { s: { kind: 'sight', x: 5, y: 12, z: -8, r: 1 } }, runways: {} }])), models: {} });
const trip = (to) => createMission({ id: 'trip', steps: [`${to}/s`] }, house);

test('following the route reaches every room from every room without touching a wall', () => {
  for (const from of all) for (const to of all) for (const [fx, fz] of [[0, 0], [0.4, 0.4], [-0.4, 0.4], [0.4, -0.4], [-0.4, -0.4]]) {
    const R = ROOMS[from], m = trip(to), p = at(R.x + fx * R.w, 5, R.z + fz * R.d), name = `${from} to ${to} from ${fx},${fz}`;
    let n = 0;
    for (; n < 1500 && !m.step; n++) {
      const way = m.route(p), q = way[0], l = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z), k = Math.min(1, 0.4 / l);
      assert.equal(way.at(-1), m.target());
      const next = at(p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k, p.z + (q.z - p.z) * k);
      const hit = house.sweep(p, next, 0.5); assert.ok(!hit, `${name}: hits ${hit?.name}`);
      Object.assign(p, next); m.update(1 / 30, p);
    }
    assert.ok(m.step, `${name}: never arrives`);
  }
});

test('the route drops what is passed, brings it back, and only plans again in a new room', () => {
  let plans = 0; const w = { ...house, path: (...a) => { plans++; return house.path(...a); } };
  const m = createMission({ id: 't', steps: ['hall/s'] }, w);
  assert.equal(m.route(at(0, 8, 0)).length, 4); const once = plans;
  assert.equal(m.route(at(30, 9, 2)).length, 3);          // past the first point, lined up with the door
  assert.equal(m.route(at(30, 9, 20)).length, 3);
  assert.equal(m.route(at(10, 9, 2)).length, 4);          // turned round
  assert.equal(m.route(at(30, 9, 20)).length, 4);         // beside the door: line up first
  assert.equal(plans, once);
  assert.equal(m.route(at(40, 9, 0)).length, 1);          // through
  assert.equal(m.route(at(0, 8, 50))[0].door, 'living-garden');   // wrong way, out in the garden
  assert.equal(m.route(at(0, 8, 500))[0].door, 'living-garden');  // outside everything
});

test('from the far side of the garden the way in is the kitchen window', () => {
  assert.equal(trip('bedroom').route(at(95, 8, 60))[0].door, 'kitchen-garden');
  assert.equal(trip('bedroom').route(at(-10, 8, 60))[0].door, 'living-garden');
  assert.equal(trip('kitchen').route(at(0, 8, 0))[0].door, 'living-hall');
});

test('the example mission with the real flight: lift-off starts it', () => {
  const [def] = JSON.parse(readFileSync(new URL('../docs/v3/example/missions.json', import.meta.url)));
  const w = createSolid({ rooms: { living }, models: {} }), m = createMission(def, w), s = newFlight(def.plane, w.runways[def.start]);
  assert.deepEqual(m.problems, []); takeOff(s);
  for (let i = 0; i < 90; i++) { stepFlight(s, {}, 1 / 30, w); m.update(1 / 30, s); }
  assert.equal(m.state, 'fly'); assert.ok(m.time > 1 && m.time < 2.5);
});

// ---------- progress ----------

const store = (text = null) => ({ text, getItem() { return this.text; }, setItem(k, v) { this.text = v; } });
const LIST = Array.from({ length: 10 }, (_, i) => ({ id: `m${i}`, title: `M${i}`, plane: i < 1 ? 'glider' : i < 5 ? 'firefighter' : 'jet' }));
const done = (id, stars = 3, total = 90, time = 40) => ({ id, finished: true, stars, time, landing: { total, stars: total >= 85 ? 3 : total >= 60 ? 2 : 1 } });

test('two missions are always open ahead, and any order works', () => {
  const p = createProgress(store()), open = () => p.missions(LIST).filter((m) => !m.locked).map((m) => m.id);
  assert.deepEqual(open(), ['m0', 'm1']);
  assert.deepEqual(p.record(done('m1')).unlocked.filter((u) => u.kind === 'mission').map((u) => u.id), ['m2']);
  assert.deepEqual(open(), ['m0', 'm1', 'm2']);
  for (let i = 2; i < 10; i++) { assert.ok(open().includes(`m${i}`)); p.record(done(`m${i}`, 1)); }
  assert.equal(open().length, 10);
});

test('planes open by stars, and a mission lends the one you do not own', () => {
  const p = createProgress(store()); p.missions(LIST);
  const mine = () => p.planes().filter((x) => !x.locked).map((x) => x.type);
  assert.deepEqual(mine(), ['glider']); assert.equal(p.missions(LIST)[1].lent, true); assert.equal(p.setPlane('jet'), false);
  p.record(done('m0')); assert.deepEqual(p.record(done('m1')).unlocked.filter((u) => u.kind === 'plane'), [{ kind: 'plane', id: 'firefighter' }]);
  assert.equal(p.setPlane('firefighter'), true); assert.equal(p.plane, 'firefighter'); assert.equal(p.missions(LIST)[1].lent, false);
  const q = createProgress(store()); q.missions([{ id: 'x', plane: 'firefighter' }]);
  assert.equal(q.plane, 'firefighter'); assert.equal(q.planes()[0].locked, false);
});

test('coins: ten for a new star, five for a best good landing, nothing twice', () => {
  const p = createProgress(store()); p.missions(LIST);
  const r = p.record(done('m0', 2, 70, 50)); assert.deepEqual([r.coins, r.isBest], [25, true]);
  assert.equal(p.record(r).coins, 25); assert.equal(p.coins, 25);
  assert.deepEqual([p.record(done('m0', 2, 70, 50))].map((x) => [x.coins, x.isBest])[0], [0, false]);
  const b = p.record(done('m0', 1, 95, 80)); assert.equal(b.coins, 5); assert.deepEqual(b.best, { stars: 2, time: 50, total: 95 });
  assert.equal(p.record(done('m0', 3, 60, 20)).coins, 10); assert.equal(p.coins, 40);
  p.record({ id: 'm1', finished: false, stars: 0 }); assert.equal(p.missions(LIST)[1].stars, 0);
});

test('a save comes back, also when missions were added or renamed', () => {
  const s = store(), p = createProgress(s); p.missions(LIST); p.record(done('m0')); p.record(done('m1')); p.setPlane('firefighter'); p.set('side', 'left');
  const q = createProgress(s), list = q.missions([{ id: 'new', plane: 'glider' }, { id: 'renamed', plane: 'glider' }, ...LIST.slice(1)]);
  assert.deepEqual([q.coins, q.stars, q.plane, q.settings.side], [70, 6, 'firefighter', 'left']);
  assert.deepEqual(list.slice(0, 5).map((m) => m.locked), [false, false, false, true, true]); assert.equal(list[2].stars, 3);
});

test('broken saves and blocked storage never throw', () => {
  const texts = ['', '{', 'null', '7', '[]', '"x"', '{"missions":7}', '{"missions":{"m0":null,"m1":{"stars":"3"},"__proto__":{"stars":2}},"coins":"lots","plane":"toString","settings":{"side":4,"hasOwnProperty":1}}', '{"missions":{"m0":{"stars":99,"time":-5,"total":1e9}},"coins":-4}'];
  for (const t of texts) {
    const p = createProgress(store(t)); p.missions(LIST); p.planes();
    assert.ok(p.coins === 0 && p.plane === 'glider' && p.settings.side === 'right', t); assert.equal(p.missions(LIST)[1].stars, 0);
    const r = p.record(done('m0')); assert.ok(r.best.time === 40 && r.best.total <= 100, t);
  }
  const no = () => { throw new Error('blocked'); };
  for (const s of [null, undefined, {}, { getItem: no, setItem: no }]) { const p = createProgress(s); p.missions(LIST); p.record(done('m0')); assert.equal(p.coins, 35); if (s !== undefined) assert.equal(p.saved, false); }
});

test('settings: defaults, checked values, and kept by reset', () => {
  const s = store(), p = createProgress(s); p.missions(LIST);
  assert.deepEqual(p.settings, { tilt: false, invertY: false, side: 'right', sensitivity: 1, sound: true, music: true, reduced: false, quality: 'auto' });
  assert.equal(p.set('side', 'up'), false); assert.equal(p.set('sensitivity', NaN), false); assert.equal(p.set('nothing', 1), false);
  assert.equal(p.set('music', false), true); p.record(done('m0')); p.reset();
  const q = createProgress(s); assert.deepEqual([q.coins, q.stars, q.settings.music], [0, 0, false]);
});
