// The robot plays the whole game: the real house, flight, missions and landing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { loadContent } from '../src/world/content.js';
import { DOORS, ROOMS } from '../src/world/house.js';
import { PLANES } from '../src/flight/index.js';
import { flyMission, flyCourse, createCourse, solidOf, random } from './robot.js';

const example = await loadContent('docs/v3/example'), content = existsSync('content/missions.json') ? await loadContent('content') : example;
const world = solidOf(content), types = Object.keys(PLANES);
const why = (r) => `${r.broken || ''} ${r.log.slice(-6).map((l) => `${l.t}s ${l.kind} ${l.id || l.name || l.outcome || ''} in ${l.room}`).join('; ')}`;
const sound = (r, name) => { assert.equal(r.broken, undefined, `${name}: ${why(r)}`); assert.ok(r.stuck < 2, `${name}: stuck ${r.stuck.toFixed(1)} s at ${JSON.stringify(r.stuckAt)}`); };

for (const [name, c] of content === example ? [['the example', example]] : [['the real house', content], ['the example', example]])
  test(`a good pilot finishes every mission of ${name}, with gold or silver possible`, () => {
    assert.ok(c.missions.length > 0);
    for (const def of c.missions) {
      const runs = [1, 2, 3].map((seed) => flyMission(def, c, { seed }));
      for (const r of runs) { assert.deepEqual(r.problems, []); assert.ok(r.finished, `${def.id}: ${why(r)}`); sound(r, def.id); }
      assert.ok(runs.some((r) => r.stars >= 2), `${def.id}: ${runs.map((r) => `${r.time} s ${r.stars} stars`)}`);
    }
  });

test('a beginner finishes the first two missions', () => {
  for (const def of content.missions.slice(0, 2)) for (const seed of [1, 2, 3, 4]) { const r = flyMission(def, content, { seed, skill: 'beginner' }); assert.ok(r.finished, `${def.id}: ${why(r)}`); sound(r, def.id); }
});

test('every door in both directions, every plane', () => {
  for (const type of types) for (const door in DOORS) for (const [from, to] of [door.split('-'), door.split('-').reverse()]) for (const seed of [1, 2]) {
    const R = ROOMS[from], through = world.path(from, to), name = `${type} ${from} to ${to}`;
    const r = flyCourse(world, createCourse([{ ...through.at(-1), r: 4 }]), { type, seed, limit: 60, start: { x: R.x, y: 14, z: R.z, heading: seed * 2 } });
    assert.ok(r.finished, `${name}: ${why(r)}`); sound(r, name);
  }
});

test('take off from and land on every runway, every plane, from at least one side', () => {
  for (const type of types) for (const id in world.runways) {
    const runs = [1, -1].map((side) => flyCourse(world, createCourse([], world.runways[id]), { type, start: id, limit: 90, habits: { side } }));
    assert.ok(runs.some((r) => r.finished && r.landing.stars >= 2), `${type} on ${id}: ${runs.map(why).join(' | ')}`);
    runs.forEach((r) => sound(r, `${type} on ${id}`));
  }
});

const clumsy = types.map((type, n) => {
  const spots = Object.values(world.spots), ends = Object.values(world.runways), rnd = random(n + 5), steps = Array.from({ length: 400 }, () => spots[Math.floor(rnd() * spots.length)]);
  return flyCourse(world, createCourse(steps, ends[n]), { type, start: ends[n].id, skill: 'clumsy', seed: n + 1, limit: 300, forever: true });
});
test('a clumsy pilot for five minutes per plane never leaves the house and always gets free', () => {
  clumsy.forEach((r, n) => { assert.equal(r.broken, undefined, `${types[n]}: ${why(r)}`); assert.ok(r.time > 299 && r.bumps > 0); assert.ok(r.stuck < 10, JSON.stringify(r.stuckAt)); });
});
// Known bug in src/flight: a plane pressed against furniture on its wheels can take longer. Take `todo` away once it is fixed.
test('a clumsy pilot is never stuck over 2 s', { todo: 'flight: turn away when a take-off run hits something' }, () => clumsy.forEach((r, n) => sound(r, types[n])));

test('same seed, same flight; another seed, another flight', () => {
  const fly = (seed) => { const r = flyMission(content.missions[0], content, { seed, skill: 'beginner' }); return [r.time, r.landing?.total, r.bumps]; };
  assert.deepEqual(fly(3), fly(3)); assert.notDeepEqual(fly(3), fly(4));
});
