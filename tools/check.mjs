// Checks that content fits the game before anyone combines it.  npm run check [-- folder] [--all]
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { ROOMS, DOORS, CEILING } from '../src/world/house.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2), all = args.includes('--all');
const dir = resolve(root, args.find((a) => !a.startsWith('--')) || 'content'), bad = [], at = (f) => join(dir, f);
const err = (where, what) => bad.push(`${where}: ${what}`), load = (f) => import(pathToFileURL(at(f)));
const num = (o, keys) => keys.every((k) => Number.isFinite(o?.[k]));
const KINDS = ['ring', 'water', 'fire', 'parcel', 'pad', 'sight'], PLANES = ['glider', 'firefighter', 'jet'];
const PARTS = { glider: ['rudder', 'elevator', 'aileronL', 'aileronR'], firefighter: ['rudder', 'elevator', 'aileronL', 'aileronR', 'prop', 'tank'], jet: ['rudder', 'elevator', 'aileronL', 'aileronR', 'flame'] };
const hit = (a, b) => ['x', 'y', 'z'].every((k, i) => Math.abs(a[k] - b[k]) * 2 < a[['w', 'h', 'd'][i]] + b[['w', 'h', 'd'][i]] - 0.02);
// A box turned about y, as the smallest upright box around it.
const turn = (c, ry) => { const a = ry * Math.PI / 180, s = Math.sin(a), k = Math.cos(a); return { x: c.x * k + c.z * s, y: c.y, z: -c.x * s + c.z * k, w: Math.abs(c.w * k) + Math.abs(c.d * s), h: c.h, d: Math.abs(c.w * s) + Math.abs(c.d * k) }; };

let palette = {};
if (existsSync(at('palette.js'))) {
  palette = (await load('palette.js')).PALETTE || {};
  for (const k of ['body', 'accent', 'runway', 'guide', 'warning']) if (!palette[k]) err('palette.js', `needs "${k}"`);
  for (const [k, v] of Object.entries(palette)) if (!/^#[0-9a-f]{6}$/i.test(v)) err('palette.js', `${k} is not a #rrggbb colour`);
} else err('palette.js', 'is missing');

async function model(file, limit) {
  const m = await load(file); let tris = 0; const size = new THREE.Box3(), names = new Set();
  if (typeof m.build !== 'function') { err(file, 'needs export function build(THREE, mat)'); return null; }
  const mats = new Map(), mat = (n) => { if (!palette[n]) err(file, `uses colour "${n}", which is not in palette.js`); if (!mats.has(n)) mats.set(n, new THREE.MeshStandardMaterial()); return mats.get(n); };
  const g = m.build(THREE, mat); if (!g?.isObject3D) { err(file, 'build must return a THREE.Group'); return null; }
  g.traverse((o) => { if (o.name) names.add(o.name); if (!o.isMesh) return; const q = o.geometry; tris += (q.index ? q.index.count : q.attributes.position.count) / 3; if (![...mats.values()].includes(o.material)) err(file, 'every mesh must use mat(name)'); });
  g.updateMatrixWorld(true); size.setFromObject(g);
  if (tris > limit) err(file, `has ${Math.round(tris)} triangles, the limit is ${limit}`);
  return { m, names, size: size.getSize(new THREE.Vector3()), box: size };
}

const models = {}, rooms = {};
if (existsSync(at('models'))) for (const f of readdirSync(at('models')).filter((f) => f.endsWith('.js'))) {
  const r = await model(`models/${f}`, 1500); if (!r) continue;
  if (!Array.isArray(r.m.colliders) || !r.m.colliders.every((c) => num(c, ['x', 'y', 'z', 'w', 'h', 'd']))) err(`models/${f}`, 'needs export const colliders = [{x,y,z,w,h,d}] (may be empty)');
  else models[f.slice(0, -3)] = r.m.colliders;
  if (r.box.min.y < -0.05) err(`models/${f}`, 'goes below its floor');
}
for (const p of PLANES) {
  const f = `planes/${p}.js`; if (!existsSync(at(f))) { if (all) err(f, 'is missing'); continue; }
  const r = await model(f, 2500); if (!r) continue;
  for (const n of PARTS[p]) if (!r.names.has(n)) err(f, `needs a part named "${n}"`);
  if (r.size.x < 1 || r.size.x > 1.7) err(f, `wingspan is ${r.size.x.toFixed(2)}, must be 1 to 1.7 along x, nose towards -z`);
}
const texture = (w, n) => { if (!palette[n] && !existsSync(join(root, 'art/textures', n))) err(w, `look "${n}" is neither a colour nor a file in art/textures`); };
for (const [id, R] of Object.entries(ROOMS)) {
  const f = `rooms/${id}.js`; if (!existsSync(at(f))) { if (all) err(f, 'is missing'); continue; }
  const r = (await load(f)).default, boxes = []; if (!r) { err(f, 'needs export default {...}'); continue; } rooms[id] = r;
  for (const k of ['floor', 'wall', ...(R.open ? [] : ['ceiling'])]) texture(f, r.look?.[k]);
  const inside = (b, w) => { if (Math.abs(b.x) + b.w / 2 > R.w / 2 + 0.1 || Math.abs(b.z) + b.d / 2 > R.d / 2 + 0.1 || (!R.open && b.y + b.h / 2 > CEILING)) err(f, `${w} sticks out of the room`); };
  for (const i of r.items || []) {
    if (!models[i.model]) { err(f, `uses model "${i.model}", which does not exist`); continue; }
    if (!num(i, ['x', 'y', 'z', 'ry'])) { err(f, `${i.model} needs x, y, z, ry`); continue; }
    for (const c of models[i.model]) { const t = turn(c, i.ry), b = { ...t, x: t.x + i.x, y: t.y + i.y, z: t.z + i.z, name: i.model }; inside(b, i.model); boxes.push(b); }
  }
  // Doors stay clear for 8 units on both sides.
  for (const [n, d] of Object.entries(DOORS)) {
    const x = d.x - R.x, z = d.z - R.z; if (!n.split('-').includes(id)) continue;
    const gap = { x, z, y: (d.y0 + d.y1) / 2, h: d.y1 - d.y0, w: d.axis === 'x' ? 16 : d.w, d: d.axis === 'x' ? d.w : 16 };
    for (const b of boxes) if (hit(b, gap)) err(f, `${b.name} blocks the opening ${n}`);
  }
  // A runway needs something to stand on and open air above it and at both ends.
  for (const [n, q] of Object.entries(r.runways || {})) {
    if (!num(q, ['x', 'y', 'z', 'heading', 'length', 'width'])) { err(f, `runway ${n} needs x, y, z, heading, length, width`); continue; }
    if (q.length < 16 || q.width < 4) err(f, `runway ${n} must be at least 16 by 4`);
    const strip = turn({ x: 0, y: 0, z: 0, w: q.width, h: 0.1, d: q.length }, q.heading); inside({ ...strip, x: q.x, y: q.y, z: q.z }, `runway ${n}`);
    if (q.y > 0.01 && !boxes.some((b) => Math.abs(b.y + b.h / 2 - q.y) < 0.15 && Math.abs(b.x - q.x) <= (b.w - strip.w) / 2 + 0.1 && Math.abs(b.z - q.z) <= (b.d - strip.d) / 2 + 0.1)) err(f, `runway ${n} floats or hangs over an edge at height ${q.y}`);
    for (let s = -q.length / 2 - 14; s <= q.length / 2 + 14; s += 2) {
      const out = Math.max(0, Math.abs(s) - q.length / 2), a = q.heading * Math.PI / 180, air = { x: q.x - Math.sin(a) * s, z: q.z - Math.cos(a) * s, y: q.y + 0.2 + out * 0.4 + 2.5, w: q.width, h: 5, d: q.width };
      const b = boxes.find((b) => hit(b, air)); if (b) { err(f, `${b.name} is in the flight path of runway ${n}`); break; }
    }
  }
  for (const [n, s] of Object.entries(r.spots || {})) { if (!KINDS.includes(s.kind) || !num(s, ['x', 'y', 'z', 'r'])) err(f, `spot ${n} needs kind (${KINDS.join(', ')}), x, y, z, r`); else inside({ ...s, w: 0, h: 0, d: 0 }, `spot ${n}`); }
}
if (existsSync(at('missions.json'))) {
  const list = JSON.parse(readFileSync(at('missions.json'), 'utf8')), ids = new Set();
  const find = (kind, ref) => { const [a, b] = String(ref).split('/'); return rooms[a]?.[kind]?.[b]; };
  for (const m of list) {
    const w = `mission ${m.id}`; if (!m.id || ids.has(m.id)) err(w, 'needs its own id'); ids.add(m.id);
    for (const k of ['title', 'brief']) if (!m[k]) err(w, `needs ${k}`); if (m.brief?.length > 90) err(w, 'brief is over 90 characters');
    if (!PLANES.includes(m.plane)) err(w, `plane must be one of ${PLANES.join(', ')}`);
    for (const k of ['start', 'end']) if (!find('runways', m[k])) err(w, `${k} "${m[k]}" is not a runway`);
    let water = false, parcel = false;
    for (const s of m.steps || []) { const q = find('spots', s); if (!q) { err(w, `step "${s}" is not a spot`); continue; } if (q.kind === 'fire' && !water) err(w, `${s} comes before any water`); if (q.kind === 'pad' && !parcel) err(w, `${s} comes before any parcel`); water ||= q.kind === 'water'; parcel ||= q.kind === 'parcel'; }
    if (!(m.gold > 0 && m.silver > m.gold)) err(w, 'needs gold and silver seconds, gold first');
  }
  if (all && list.length < 10) err('missions.json', 'needs ten missions');
} else if (all) err('missions.json', 'is missing');
if (existsSync(join(root, 'art/textures'))) { let sum = 0; for (const f of readdirSync(join(root, 'art/textures'))) { const s = statSync(join(root, 'art/textures', f)).size; sum += s; if (s > 250e3) err(`art/textures/${f}`, `is ${Math.round(s / 1000)} KB, the limit is 250`); } if (sum > 4e6) err('art/textures', 'is over 4 MB in total'); }
console.log(bad.length ? `${bad.length} problem(s)\n- ${bad.join('\n- ')}` : `Content fits. ${Object.keys(models).length} models, ${Object.keys(rooms).length} rooms.`);
process.exit(bad.length ? 1 : 0);
