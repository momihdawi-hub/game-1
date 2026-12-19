// The house you fly in: drawn from the content, with what is solid, where the runways are and what can be seen.
import { ROOMS, DOORS } from './house.js';
import { createSolid, roomAt, rect } from './collide.js';
import { createBrush } from './brush.js';
import { drawRoom, drawBeyond, drawSky, drawRunway } from './shell.js';

const BARE = { wall: '#FFF3DC', floor: '#DDB07C', ceiling: '#FFFBF2' }, isFile = (n) => /\.(webp|jpe?g|png)$/i.test(n || '');

/**
 * `surface(file, repeat)` may give the material for a picture in art/textures; without it a plain one is made.
 * `textures` is the folder of those pictures, relative to the page.
 */
export function createWorld({ THREE, scene, mat, content, surface = null, textures = 'art/textures/' }) {
  const solid = createSolid(content), root = new THREE.Group(), groups = {}, own = [], keep = (m) => { own.push(m); return m; };
  root.name = 'house'; scene.add(root);
  const paint = keep(new THREE.MeshLambertMaterial({ vertexColors: true })), glow = keep(new THREE.MeshBasicMaterial({ vertexColors: true }));
  const strip = keep(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const pictures = new Map(), picture = (file) => {
    if (!pictures.has(file)) { const t = new THREE.TextureLoader().load(textures + file, undefined, undefined, () => console.warn(`World: picture ${file} is missing`)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; pictures.set(file, t); }
    return pictures.get(file);
  };
  const plain = new Map(), skin = (look, spare) => {          // a palette name, a picture, or nothing we know
    if (content.palette[look]) return mat(look);
    const k = look || spare; if (!plain.has(k)) plain.set(k, isFile(look) ? (surface?.(look, 1) || keep(new THREE.MeshLambertMaterial({ map: picture(look) }))) : keep(new THREE.MeshLambertMaterial({ color: spare })));
    return plain.get(k);
  };

  // Each model is built once and stamped wherever it stands.
  const built = new Map(), parts = (name) => {
    if (!built.has(name)) {
      const list = [], box = new THREE.Box3();
      try {
        const g = content.models[name]?.build(THREE, mat); g?.updateMatrixWorld(true);
        g?.traverse((o) => { if (!o.isMesh || !o.geometry?.attributes?.position) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) { const w = o.matrixWorld.clone(); if (o.isInstancedMesh) { const t = new THREE.Matrix4(); o.getMatrixAt(i, t); w.multiply(t); } list.push({ g: o.geometry, m, w }); } });
        if (g) box.setFromObject(g);
      } catch (e) { list.length = 0; console.warn(`World: model ${name} left out: ${e.message}`); }
      built.set(name, { list, box });
    }
    return built.get(name);
  };

  const colours = { strip: content.palette.runway || '#172044', edge: content.palette.body || '#FFE34D', start: content.palette.guide || '#52F5BF', end: content.palette.warning || '#FF6558' };
  for (const id of Object.keys(ROOMS)) {
    const R = ROOMS[id], room = content.rooms[id] || {}, look = room.look || {}, group = groups[id] = new THREE.Group(), things = createBrush(THREE), shell = createBrush(THREE), boxes = [];
    const m = new THREE.Matrix4(), q = new THREE.Matrix4(); group.name = id; root.add(group);
    for (const i of room.items || []) {
      const p = parts(i.model); if (!p.list.length) continue;
      m.makeRotationY((i.ry || 0) * Math.PI / 180).setPosition(R.x + i.x, i.y, R.z + i.z); boxes.push(p.box.clone().applyMatrix4(m));
      for (const o of p.list) things.add(o.m, o.g, q.multiplyMatrices(m, o.w));
    }
    for (const o of things.meshes((k) => k)) { o.castShadow = o.receiveShadow = true; group.add(o); }
    // Leave a window out where something stands or hangs in front of most of it.
    const seen = (s, a, b, y0, y1) => { const p = s.p(a, y0, 0), o = s.p(b, y1, 4), z = new THREE.Box3().setFromPoints([new THREE.Vector3(...p), new THREE.Vector3(...o)]); return !boxes.some((c) => c.intersectsBox(z) && Math.min(c.max.y, y1) - Math.max(c.min.y, y0) > 3 && (s.axis === 'x' ? Math.min(c.max.z, b) - Math.max(c.min.z, a) : Math.min(c.max.x, b) - Math.max(c.min.x, a)) > 4); };
    drawRoom(shell, id, seen);
    for (const r of Object.values(solid.runways)) if (r.room === id) {
      const reach = new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(r.x, r.y, r.z), new THREE.Vector3(r.width, 0.8, r.width));
      const on = boxes.filter((b) => b.intersectsBox(reach) && b.max.y < r.y + 0.4).map((b) => b.max.y);      // lie on the rug, not under it
      drawRunway(shell, r, Math.max(r.y, ...on) + 0.04, colours);
    }
    if (R.open) drawBeyond(THREE, shell);
    const stuff = { paint, glow, strip, far: paint, floor: () => skin(look.floor, R.open ? '#9BD873' : BARE.floor), wall: () => skin(look.wall, BARE.wall), ceiling: () => skin(look.ceiling, BARE.ceiling) };
    for (const o of shell.meshes((k) => (typeof stuff[k] === 'function' ? stuff[k]() : stuff[k]))) { o.receiveShadow = true; group.add(o); }
  }
  for (const { list } of built.values()) for (const o of list) o.g.dispose(); built.clear();
  const above = content.rooms.garden?.look?.ceiling, sky = drawSky(THREE, isFile(above) ? picture(above) : null); keep(sky.material); groups.garden.add(sky);

  // What can be seen from here: look through each door, and through the doors behind it, in the part of the view that is left.
  const eye = { x: 0, z: 0 }, visible = new Set();
  function look(id, a0, a1, mid, came) {
    visible.add(id);
    for (const [name, d] of Object.entries(DOORS)) {
      const ends = name.split('-'); if (name === came || !ends.includes(id)) continue;
      const next = ends[1 - ends.indexOf(id)], w = d.w / 2 + 1, x = d.x - eye.x, z = d.z - eye.z, ax = d.axis === 'x';
      if (Math.abs(ax ? x : z) < 2 && Math.abs(ax ? z : x) < w + 1) { look(next, -9, 9, null, name); continue; }        // standing in the door
      if (Math.sign(ROOMS[next][d.axis] - d[d.axis]) !== Math.sign(ax ? x : z)) continue;
      const centre = mid ?? Math.atan2(z, x), turn = (u, v) => { const a = Math.atan2(v, u) - centre; return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; };
      const p = ax ? turn(x, z - w) : turn(x - w, z), q = ax ? turn(x, z + w) : turn(x + w, z), lo = Math.max(a0, Math.min(p, q)), hi = Math.min(a1, Math.max(p, q));
      if (lo < hi) look(next, lo, hi, centre, name);
    }
  }
  function update(dt, camera) {
    if (!camera) return; eye.x = camera.x; eye.z = camera.z; visible.clear();
    const id = roomAt(camera); if (id) look(id, -9, 9, null, ''); else for (const k of Object.keys(ROOMS)) visible.add(k);
    for (const k of Object.keys(groups)) groups[k].visible = visible.has(k);
    sky.position.set(camera.x, camera.y, camera.z);
  }
  update(0, { x: 0, y: 10, z: 0 });

  return {
    ...solid, group: root, groups, visible, update, rect,
    dispose() { scene.remove(root); root.traverse((o) => o.geometry?.dispose()); own.forEach((m) => m.dispose()); pictures.forEach((t) => t.dispose()); },
  };
}
