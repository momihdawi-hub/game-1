import test from 'node:test';
import assert from 'node:assert/strict';
import { createCollider, createSolid, roomAt, rect, WALL, TOP } from '../src/world/collide.js';
import { loadContent } from '../src/world/content.js';
import * as THREE from 'three';
import { createWorld } from '../src/world/index.js';
import { ROOMS, DOORS, CEILING } from '../src/world/house.js';
import { PLANES, newFlight, stepFlight, takeOff } from '../src/flight/index.js';

const rng = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const content = await loadContent(new URL('../docs/v3/example/', import.meta.url).href), world = createSolid(content);
const add = (p, d, k) => ({ x: p.x + d.x * k, y: p.y + d.y * k, z: p.z + d.z * k });
/** Distance from a point to a turned box, worked out apart from collide.js. */
const away = (p, b) => { const s = Math.sin(b.ry || 0), k = Math.cos(b.ry || 0), x = p.x - b.x, z = p.z - b.z, e = (v, h) => Math.max(0, Math.abs(v) - h); return Math.hypot(e(x * k - z * s, b.w / 2), e(p.y - b.y, b.h / 2), e(x * s + z * k, b.d / 2)); };
const inside = (p, r = 0.499) => { const id = roomAt(p), q = id && rect(id); return !!id && p.y >= r && p.y <= (ROOMS[id].open ? TOP : CEILING) - r && !world.boxes.some((b) => ['wall', 'floor', 'ground', 'ceiling', 'edge'].includes(b.name) && away(p, b) < r) && !!q; };

test('sweep agrees with brute force on random turned boxes', () => {
  const R = rng(7), v = (n) => (R() - 0.5) * n; let hits = 0;
  for (let n = 0; n < 60; n++) {
    const boxes = Array.from({ length: 12 }, (_, i) => ({ name: `b${i}`, x: v(30), y: v(20), z: v(30), w: 1 + R() * 8, h: 1 + R() * 8, d: 1 + R() * 8, ry: v(7) })), c = createCollider(boxes);
    for (let i = 0; i < 50; i++) {
      const a = { x: v(44), y: v(34), z: v(44) }, d = { x: v(60), y: v(40), z: v(60) }, r = i % 5 ? 0.2 + R() : 0; if (boxes.some((b) => away(a, b) <= r)) continue;
      const hit = c.sweep(a, add(a, d, 1), r), N = 3000; let first = null;
      for (let k = 1; k <= N && first === null; k++) if (boxes.some((b) => away(add(a, d, k / N), b) <= r)) first = k / N;
      if (first !== null) assert.ok(hit && hit.t <= first + 1e-9, 'missed a box');
      if (!hit) continue; hits++;
      const p = add(a, d, hit.t), b = boxes.find((q) => q.name === hit.name); assert.ok(Math.abs(away(p, b) - r) < 2e-4, 'touches the box'); assert.ok(boxes.every((q) => away(p, q) > r - 2e-4), 'nothing came earlier');
      assert.ok(Math.abs(Math.hypot(hit.nx, hit.ny, hit.nz) - 1) < 1e-9); assert.ok(hit.nx * d.x + hit.ny * d.y + hit.nz * d.z < 1e-9, 'normal faces the ball');
      if (r) assert.ok(away(add(p, { x: hit.nx, y: hit.ny, z: hit.nz }, 0.01), b) > r + 0.0097, 'normal is the shortest way off');
    }
  }
  assert.ok(hits > 250, `${hits} hits`);
});

test('starting inside gives the way out, and a ball on its way out is free', () => {
  const c = createCollider([{ name: 'box', x: 0, y: 0, z: 0, w: 4, h: 4, d: 4, ry: 0.5 }]), top = { x: 0, y: 2.4, z: 0 };
  const hit = c.sweep(top, { x: 1, y: 1, z: 0 }, 0.5); assert.equal(hit.t, 0); assert.ok(hit.ny > 0.999); assert.ok(Math.abs(hit.depth - 0.1) < 1e-9);
  assert.equal(c.sweep(top, { x: 1, y: 3, z: 0 }, 0.5), null);
  assert.ok(c.sweep({ x: 0, y: 1.5, z: 0 }, { x: 0, y: 1.4, z: 0 }, 0.5).ny > 0.999);
});

test('a ball exactly on a wall or floor can slide along it and leave, but not enter', () => {
  const p = { x: 54, y: 8, z: -20 }; assert.equal(world.sweep(p, add(p, { x: 0, y: 1, z: 1 }, 1), 0.5), null); assert.equal(world.sweep(p, add(p, { x: -1, y: 0, z: 1 }, 1), 0.5), null); assert.equal(world.sweep(p, add(p, { x: 0.01, y: 0, z: 1 }, 1), 0.5).t, 0);
  assert.equal(world.sweep({ x: 45, y: 0.5, z: 5 }, { x: 45, y: 0.5, z: 9 }, 0.5), null);
});

test('a ball resting or sliding on a surface in tiny steps never sinks', () => {
  const R = rng(3);
  for (let i = 0; i < 20000; i++) {       // a floor or a turned table top, met from any height: rounding must not let it through
    const [x, y, z] = i % 2 ? [0, 0, 10] : [80, 7.5, -5], a = { x: x + R(), y: y + 0.5 + R() * 0.2, z: z + R() }, hit = world.sweep(a, { x: a.x + R() * 0.2, y: y + 0.45, z: a.z + R() * 0.2 }, 0.5);
    assert.ok(hit && Math.abs(hit.y - y - 0.5) < 1e-9, `fell through from ${a.y}`);
  }
  for (const [x, y, z] of [[0, 0, 10], [8, 0, 0], [-14, 4, -11], [80, 0, 14], [35, 0, 80]]) for (const gap of [0, 1e-15, 1e-9, 1e-4, 0.01]) {
    const p = { x, y: y + 0.5 + gap, z }, push = 0.02 + R() * 0.2; let h = R() * 6;
    for (let i = 0; i < 4000; i++) {
      if (i % 50 === 0) h += R() * 2; if (Math.hypot(p.x - x, p.z - z) > 4) h = Math.atan2(z - p.z, x - p.x);
      let d = { x: Math.cos(h) * 0.02, y: -push / 120, z: Math.sin(h) * 0.02 };
      for (let k = 0; k < 3; k++) { const hit = world.sweep(p, add(p, d, 1), 0.5); if (!hit) { Object.assign(p, add(p, d, 1)); break; } Object.assign(p, add(p, d, hit.t)); const into = (d.x * hit.nx + d.y * hit.ny + d.z * hit.nz) * (1 - hit.t); d = { x: d.x * (1 - hit.t) - hit.nx * into, y: d.y * (1 - hit.t) - hit.ny * into, z: d.z * (1 - hit.t) - hit.nz * into }; }
      assert.ok(p.y > y + 0.5 - 1e-6, `sank to ${p.y - y} at step ${i}`);
    }
  }
});

test('ten minutes of wild flying at 30 Hz stays in the house and garden', () => {
  const R = rng(11), seen = new Set(), p = { x: 0, y: 12, z: 0 }; let yaw = 0, pitch = 0, goal = null;
  for (let i = 0; i < 18000; i++) {
    if (i % 25 === 0) { yaw += (R() - 0.5) * 2.5; pitch = (R() - 0.5) * 2; }
    if (i % 400 === 0) { const here = roomAt(p), other = Object.keys(ROOMS)[Math.floor(R() * 5)]; goal = world.path(here, other); }
    let d = { x: Math.cos(yaw) * Math.cos(pitch), y: Math.sin(pitch), z: Math.sin(yaw) * Math.cos(pitch) };
    if (goal?.length && i % 400 < 300) { const g = goal[0], q = { x: g.x - p.x, y: g.y - p.y, z: g.z - p.z }, l = Math.hypot(q.x, q.y, q.z); if (l < 3) goal.shift(); else d = { x: d.x * 0.5 + q.x / l, y: d.y * 0.5 + q.y / l, z: d.z * 0.5 + q.z / l }; }
    const l = Math.hypot(d.x, d.y, d.z); let m = { x: d.x / l * 20 / 30, y: d.y / l * 20 / 30, z: d.z / l * 20 / 30 };
    for (let k = 0; k < 4; k++) { const hit = world.sweep(p, add(p, m, 1), 0.5); if (!hit) { Object.assign(p, add(p, m, 1)); break; } Object.assign(p, add(p, m, hit.t)); const into = m.x * hit.nx + m.y * hit.ny + m.z * hit.nz; m = { x: (m.x - hit.nx * into) * (1 - hit.t), y: (m.y - hit.ny * into) * (1 - hit.t), z: (m.z - hit.nz * into) * (1 - hit.t) }; }
    assert.ok(inside(p), `left the house at ${JSON.stringify(p)}`); assert.ok(world.boxes.every((b) => away(p, b) > 0.499), 'inside something'); seen.add(roomAt(p));
  }
  assert.equal(seen.size, 5);
});

test('every door can be flown through both ways', () => {
  for (const [name, d] of Object.entries(DOORS)) for (const [a, b] of [name.split('-'), name.split('-').reverse()]) {
    const s = Math.sign(ROOMS[b][d.axis] - d[d.axis]), at = (k) => ({ x: d.x + (d.axis === 'x' ? k * s : 0), y: (d.y0 + d.y1) / 2, z: d.z + (d.axis === 'z' ? k * s : 0) });
    assert.equal(roomAt(at(-7)), a); assert.equal(roomAt(at(7)), b); assert.equal(world.sweep(at(-7), at(7), 0.5), null, name);
    for (const side of [-1, 1]) { const off = side * (d.w / 2 - 0.6), m = (k) => { const p = at(k); p[d.axis === 'x' ? 'z' : 'x'] += off; return p; }; assert.equal(world.sweep(m(-2), m(2), 0.5), null); const far = side * (d.w / 2 + 0.4), q = (k) => { const p = at(k); p[d.axis === 'x' ? 'z' : 'x'] += far; return p; }; assert.ok(world.sweep(q(-2), q(2), 0.5), 'the frame is solid'); }
  }
  for (const a of Object.keys(ROOMS)) for (const b of Object.keys(ROOMS)) {
    const path = world.path(a, b); assert.equal(path.length % 3, 0); if (a === b) { assert.equal(path.length, 0); continue; }
    assert.equal(path[0].room, a); assert.equal(path.at(-1).room, b); for (let i = 0; i < path.length; i += 3) assert.equal(world.sweep(path[i], path[i + 2], 0.5), null);
  }
});

test('walls are solid from both sides wherever there is no opening', () => {
  for (const l of [['x', -35, 0, 0], ['x', 35, 0, 20], ['x', 105, 0, 0], ['z', -30, -10, 0], ['z', 30, 45, 0], ['z', 30, 25, 0], ['x', 15, 0, -55], ['z', -80, 45, 0]]) for (const s of [-1, 1]) for (const y of [1, 12, 25]) {
    const p = (k) => (l[0] === 'x' ? { x: l[1] + k * s, y, z: l[3] } : { x: l[2], y, z: l[1] + k * s }), hit = world.sweep(p(-3), p(3), 0.5); assert.ok(hit, `${l} ${s} ${y}`); assert.ok(hit.t <= (3 - WALL - 0.5) / 6 + 1e-6);
  }
});

test('runways and spots are free and can be reached', () => {
  // Fill the free space from the living room in steps of 1 with a ball of 0.5, through clear air only.
  const key = (x, y, z) => ((y * 200 + (z + 85)) * 150 + (x + 40)), seen = new Set(), queue = [[0, 12, 0]]; seen.add(key(0, 12, 0));
  for (let i = 0; i < queue.length; i++) { const [x, y, z] = queue[i]; for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const q = [x + a, y + b, z + c], k = key(...q); if (q[1] < 1 || q[1] > 38 || seen.has(k) || world.sweep({ x, y, z }, { x: q[0], y: q[1], z: q[2] }, 0.5)) continue; seen.add(k); queue.push(q); } }
  const free = (p, r) => { for (let x = Math.ceil(p.x - r); x <= p.x + r; x++) for (let y = Math.ceil(p.y - r); y <= p.y + r; y++) for (let z = Math.ceil(p.z - r); z <= p.z + r; z++) if (Math.hypot(x - p.x, y - p.y, z - p.z) <= r && seen.has(key(x, y, z))) return true; return false; };
  for (const s of Object.values(world.spots)) { assert.ok(roomAt(s) === s.room, s.id); assert.ok(free(s, s.r * 0.8), `${s.id} cannot be reached`); if (s.kind === 'ring') assert.equal(world.sweep(s, add(s, { x: 0, y: 1e-3, z: 0 }, 1), 0.5), null, `${s.id} is inside something`); }
  for (const q of Object.values(world.runways)) {
    const at = (k, up) => ({ x: q.x - Math.sin(q.heading) * k, y: q.y + up, z: q.z - Math.cos(q.heading) * k }); assert.equal(world.floor(q.x, q.y + 0.2, q.z), q.y, q.id);
    assert.equal(world.sweep(at(-q.length / 2 + 0.5, 0.51), at(q.length / 2 - 0.5, 0.51), 0.5), null, q.id); assert.ok(free(at(0, 2), 1.5), q.id); assert.equal(world.sweep(at(q.length / 2, 0.8), at(q.length / 2 + 9, 4.5), 0.5), null, `${q.id} take-off`);
  }
});

test('the real plane flies at random through the house: never stuck, never outside', () => {
  const R = rng(5), starts = Object.values(world.runways), seen = new Set(); let longest = 0;
  for (let n = 0; n < 24; n++) {
    const s = newFlight(Object.keys(PLANES)[n % 3], starts[n % starts.length]), input = { x: 0, y: 0, boost: false, brake: false }; takeOff(s); let mark = { x: s.x, y: s.y, z: s.z }, still = 0, goal = [];
    for (let i = 0; i < 30 * 60; i++) {
      if (i % 20 === 0) Object.assign(input, { x: R() * 2.4 - 1.2, y: R() * 2 - 0.9, boost: R() > 0.6, brake: R() > 0.8 });
      if (i % 300 === 0) goal = world.path(roomAt(s), Object.keys(ROOMS)[Math.floor(R() * 5)]);
      if (goal.length && i % 300 < 220) { const g = goal[0], h = Math.atan2(s.x - g.x, s.z - g.z) - s.heading; input.x = -Math.sin(h) * 1.5; input.y = Math.max(-1, Math.min(1, (g.y - s.y) / 3)); if (Math.hypot(g.x - s.x, g.y - s.y, g.z - s.z) < 2.5) goal.shift(); }
      stepFlight(s, input, 1 / 30, world); s.events.length = 0; if (s.mode === 'stopped' || s.mode === 'parked') { takeOff(s); mark = { x: s.x, y: s.y, z: s.z }; still = 0; }
      assert.ok([s.x, s.y, s.z].every(Number.isFinite)); assert.ok(inside(s, 0.49), `outside at ${s.x} ${s.y} ${s.z}`); seen.add(roomAt(s));
      if (Math.hypot(s.x - mark.x, s.y - mark.y, s.z - mark.z) > 2) { mark = { x: s.x, y: s.y, z: s.z }; still = 0; } else if (s.mode === 'air') longest = Math.max(longest, still += 1 / 30);
      assert.ok(still < 3, `stuck at ${s.x.toFixed(1)} ${s.y.toFixed(1)} ${s.z.toFixed(1)} near ${world.sweep(s, { x: s.x, y: s.y - 1, z: s.z }, 1)?.name}`);
    }
  }
  assert.equal(seen.size, 5); console.log(`longest time within 2 units in the air: ${longest.toFixed(2)} s`);
});

test('sweep is fast enough for a phone', () => {
  const R = rng(9), N = 100000, pts = Array.from({ length: 1000 }, () => ({ x: R() * 130 - 30, y: 1 + R() * 24, z: R() * 130 - 25 })), t = performance.now();
  for (let i = 0; i < N; i++) { const p = pts[i % 1000]; world.sweep(p, { x: p.x + 0.15, y: p.y, z: p.z - 0.1 }, 0.5); }
  const us = (performance.now() - t) * 1000 / N; console.log(`${us.toFixed(2)} microseconds a sweep`); assert.ok(us < 20);
});

test('broken and missing files are left out, the rest loads, and progress never runs backwards', async () => {
  const { mkdtemp, cp, writeFile, rm } = await import('node:fs/promises'), { tmpdir } = await import('node:os'), { join } = await import('node:path'), { pathToFileURL } = await import('node:url');
  const dir = await mkdtemp(join(tmpdir(), 'house-')), old = console.warn, said = [], seen = [];
  try {
    await cp(new URL('../docs/v3/example/', import.meta.url), dir, { recursive: true }); await rm(join(dir, 'models/sofa.js')); await writeFile(join(dir, 'models/lamp.js'), 'this is not code'); await rm(join(dir, 'rooms/bedroom.js')); await writeFile(join(dir, 'package.json'), '{"type":"module"}');
    console.warn = (m) => said.push(m); const c = await loadContent(pathToFileURL(dir).href, (p) => seen.push(p));
    assert.ok(!c.models.sofa && !c.models.lamp && c.models.chair); assert.equal(said.filter((m) => m.includes('sofa')).length, 1); assert.ok(c.missions.length > 0 && c.missions.length < content.missions.length); assert.ok(createSolid(c).runways['living/rug']);
    assert.equal(seen.at(-1), 1); assert.ok(seen.every((p, i) => !i || p >= seen[i - 1]));
  } finally { console.warn = old; await rm(dir, { recursive: true, force: true }); }
});

test('the drawn walls, floors and ceilings face into every room, and dispose leaves nothing', () => {
  const mats = new Map(), mat = (n) => { if (!mats.has(n)) mats.set(n, new THREE.MeshLambertMaterial()); return mats.get(n); }, scene = new THREE.Scene(), w = createWorld({ THREE, scene, mat, content }), ray = new THREE.Raycaster(); scene.updateMatrixWorld(true);
  for (const [id, R] of Object.entries(ROOMS)) for (const [x, y, z, gap] of [[-1, 0, 0, R.w / 2], [1, 0, 0, R.w / 2], [0, 0, -1, R.d / 2], [0, 0, 1, R.d / 2], [0, -1, 0, 23.5], [0, 1, 0, 2.5]]) {
    if (R.open && !(z < 0 || y < 0)) continue; w.update(0, { x: R.x, y: 23.5, z: R.z });
    ray.set(new THREE.Vector3(R.x + (y ? 4.6 : 0), 23.5, R.z + (y ? 4.6 : 0)), new THREE.Vector3(x, y, z)); const hit = ray.intersectObject(w.groups[id], true).filter((h) => h.object.name !== 'sky')[0];
    assert.ok(hit && hit.distance <= gap + 1e-3, `${id} is open towards ${x} ${y} ${z}`);
  }
  w.dispose(); assert.equal(scene.children.length, 0);
});
