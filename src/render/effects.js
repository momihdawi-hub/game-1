// Every effect behind one small set of calls. Nothing is made while flying; each call writes into what is there.
import { createParticles, createFires, createTrails, createSunAir, still, KIND } from './air.js';
import { createRings, createArrows, createPin } from './guides.js';

const { dust, drop, confetti, steam, ember, ripple, glint } = KIND, NONE = [];
const PARTY = ['#FFE34D', '#244DE8', '#52F5BF', '#FF6558', '#FFFFFF', '#C9B8EE'];
const WET = [0.52, 0.84, 0.97], FOAM = [0.93, 0.98, 1], DUST = [1, 0.94, 0.84], STEAM = [0.97, 0.97, 1], FIRE = [1, 0.6, 0.2], NO_ZONE = { ring: 1, runway: 1, sight: 1 };

export function createEffects({ THREE, scene, palette, shared }) {
  const time = shared.uTime, air = createParticles(THREE), fires = createFires(THREE, time), trails = createTrails(THREE), sun = createSunAir(THREE, shared), rings = createRings(THREE, time), arrows = createArrows(THREE), pin = createPin(THREE, time);
  const pool = air.pool, rnd = pool.rnd, spread = (a) => (rnd() * 2 - 1) * a, party = PARTY.map((c) => { const q = new THREE.Color(c).getRGB({}, THREE.SRGBColorSpace); return [q.r, q.g, q.b]; });
  const at = { x: 0, y: 0, z: 0 }, put = (x, y, z) => { at.x = x; at.y = y; at.z = z; return at; }, near = (p, a, h = 0) => put(p.x + spread(a), p.y + h, p.z + spread(a));
  const add = (kind, p, vx, vy, vz, size, c, alpha, life, floor) => pool.add(kind, p.x, p.y, p.z, vx, vy, vz, size, c[0], c[1], c[2], alpha, life, floor);
  let few = 1, pools = NONE, now = 0, focus = null, guide = NONE, zoned = false, tick = 0, wake = 0, steaming = 0;
  const smoke = { x: 0, y: 0, z: 0, size: 1 }, zone = { x: 0, y: 0, z: 0, heading: 0, r: 3, state: 'later', flat: true }, amount = (n) => Math.max(3, Math.round(n * (few ? 1 : 0.6)));

  // The parcel: a box with a ribbon and a string, in one mesh.
  const red = palette.warning || '#FF6558', parts = [[new THREE.BoxGeometry(0.62, 0.46, 0.5), palette.oak || palette.wood || '#D9A066'], [new THREE.BoxGeometry(0.64, 0.48, 0.12), red], [new THREE.BoxGeometry(0.12, 0.49, 0.52), red], [new THREE.BoxGeometry(0.03, 0.62, 0.03).translate(0, 0.54, 0), '#FFFDF7'], ...[-1, 1].map((s) => [new THREE.TorusGeometry(0.09, 0.035, 6, 10).translate(s * 0.08, 0.28, 0), red])].map(([g, c]) => [g.toNonIndexed(), new THREE.Color(c)]);
  const box = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'color']) box.setAttribute(n, new THREE.Float32BufferAttribute(parts.flatMap(([g, c]) => (n === 'color' ? Array.from({ length: g.attributes.position.count }, () => [c.r, c.g, c.b]).flat() : [...g.attributes[n].array])), 3));
  const cargo = new THREE.Mesh(box, new THREE.MeshLambertMaterial({ vertexColors: true })), load = { state: null, x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, t: 0, sx: 0, sz: 0, wx: 0, wz: 0, vx: 0, vz: 0 }; cargo.material.userData.rim = 0.5; cargo.name = 'parcel'; cargo.visible = false; cargo.rotation.order = 'YXZ';

  const all = [sun.beams, sun.dust, rings.mesh, arrows.mesh, fires.mesh, trails.mesh, air.mesh, pin.group, cargo]; scene.add(...all);

  const fx = {
    /** p.y is where the flame starts. p.size (half its width) is taken from r if left out. */
    fire(id, p) { fires.light(id, p); },
    douse(id) {
      const f = fires.out(id); if (!f) return false; smoke.x = f.x; smoke.y = f.y; smoke.z = f.z; smoke.size = f.size; steaming = 1.6;
      for (let i = amount(14); i--;) add(drop, put(f.x, f.y + f.size, f.z), spread(5), 3 + rnd() * 5, spread(5), 0.1 + rnd() * 0.14, WET, 1, 0.8);
      for (let i = amount(12); i--;) add(steam, near(f, f.size * 0.5, 0.3), spread(2.4), 1.5 + rnd() * 3, spread(2.4), f.size * (0.4 + rnd() * 0.4), STEAM, 0.8, 1 + rnd() * 0.8);
      return true;
    },
    splash(p) {
      for (let i = amount(26); i--;) { const a = rnd() * 6.283, k = 1.2 + rnd() * 3.2; add(drop, near(p, 0.5, 0.1), Math.cos(a) * k, 4 + rnd() * 5.5, Math.sin(a) * k, 0.08 + rnd() * 0.17, i % 3 ? WET : FOAM, 1, 0.75 + rnd() * 0.4, p.y); }
      if (!fires.list.some((f) => f.id !== null && Math.abs(f.x - p.x) + Math.abs(f.z - p.z) < 1))       // rings on water, not round a candle
        for (let i = 0; i < 3; i++) add(ripple, near(p, 0.2, 0.12), 0, 0, 0, 0.7 + i * 0.5, FOAM, 0.9, 0.7 + i * 0.3);
      for (let i = amount(6); i--;) add(dust, near(p, 0.8, 0.3), spread(2), 1 + rnd() * 2, spread(2), 0.35 + rnd() * 0.35, FOAM, 0.4, 0.6);
    },
/** Dust at the wheels: low, thin, left behind, gone in about half a second. */
    puff(p, n = 8) {
      const s = focus, v = s ? Math.hypot(s.vx, s.vz) : 0, bx = v > 1 ? -s.vx / v : 0, bz = v > 1 ? -s.vz / v : 0;
      for (let i = Math.min(16, amount(n)); i--;) { const a = rnd() * 6.283, k = 0.5 + rnd() * 1.1, b = rnd() * 0.6; add(dust, put(p.x + bx * b + spread(0.3), p.y + 0.02, p.z + bz * b + spread(0.3)), Math.cos(a) * k + bx * 1.2, 0.1 + rnd() * 0.35, Math.sin(a) * k + bz * 1.2, 0.09 + rnd() * 0.11, DUST, 0.5, 0.35 + rnd() * 0.25); }
    },
    /** Not needed: update() sees turns and boost in `s`. Kept so a caller may ask. */
    trail() {},
    confetti(p, n = 90) { for (let i = amount(Math.min(n, 120)); i--;) { const a = rnd() * 6.283, k = rnd() * 6; add(confetti, near(p, 0.4, 0.3), Math.cos(a) * k, 6 + rnd() * 8, Math.sin(a) * k, 0.09 + rnd() * 0.09, party[i % party.length], 1, 1.8 + rnd() * 1.6, p.y - 0.45); } },
    /** The tank opens. Give it the plane, so the water keeps its speed. */
    drops(from) { for (let i = amount(26); i--;) add(drop, near(from, 0.25, -0.35 - rnd() * 0.5), (from.vx || 0) * 0.8 + spread(1.1), (from.vy || 0) * 0.5 - rnd() * 3, (from.vz || 0) * 0.8 + spread(1.1), 0.1 + rnd() * 0.2, i % 4 ? WET : FOAM, 1, 1.1 + rnd() * 0.3); },
    /** The whole list: {x, y, z, heading, r, state} with state `next`, `later` or `done`. */
    rings(list) { guide = list || NONE; },
    marker(t) { pin.set(t); zoned = !!t && !NO_ZONE[t.kind]; if (zoned) { zone.x = t.x; zone.y = t.y + (t.kind === 'pad' ? -0.4 : 0.1); zone.z = t.z; zone.r = t.r || 3; } },
    arrows(points, s) { arrows.set(points, s); },
    /** floorY: what is below the plane, from world.floor(x, y, z). */
    shadow(s, floorY) { const on = !!s && Number.isFinite(floorY); shared.uPlane.value.set(s?.x || 0, s?.y || 0, s?.z || 0, on ? 1 : 0); if (on) shared.uPose.value.set(Math.sin(s.heading), Math.cos(s.heading), Math.max(0.25, Math.abs(Math.cos(s.roll))), floorY); },
    /** Spots of kind water: glints, and spray when the plane is low over them. The water itself is the model's, in mat('water'). */
    water(spots) { pools = Object.values(spots || NONE).filter((q) => !q.kind || q.kind === 'water'); },
    /** true or 'carry': under the plane. false: let go, falls to p or to what is below. 'wait': lies at p. null: gone. */
    parcel(state, p) {
      if (state === true || state === 'carry') { if (load.state !== 'carry') { load.state = 'carry'; load.sx = load.sz = load.wx = load.wz = 0; } return; }
      if (state === null || (state === false && load.state !== 'carry')) { if (state === null) load.state = null; return; }
      if (state === false) { const c = cargo.position, u = shared.uPlane.value; load.x = c.x; load.y = c.y; load.z = c.z; load.t = 0; load.state = 'drop'; load.tx = p?.x ?? u.x; load.ty = p?.y ?? shared.uPose.value.w; load.tz = p?.z ?? u.z; return; }
      load.state = 'wait'; load.tx = p.x; load.ty = p.y; load.tz = p.z;
    },
    clear() { pool.clear(); fires.clear(); trails.clear(); rings.clear(); arrows.clear(); pin.clear(); guide = NONE; zoned = false; load.state = null; steaming = 0; focus = null; },

    update(dt, s, camera) {
      dt = Math.min(Math.max(dt, 0) || 0, 0.1); now += dt; focus = s || null; tick += dt; wake += dt; const eye = camera.position;
      rings.set(guide, zoned ? zone : null);
      if (tick > 0.09) {
        tick = 0;
        for (const f of fires.list) if (f.id !== null && !f.out && rnd() < 0.45 && Math.hypot(f.x - eye.x, f.z - eye.z) < 45) add(ember, near(f, f.size * 0.4, f.size * 1.2), spread(0.9), 1 + rnd() * 1.6, spread(0.9), 0.05 + rnd() * 0.07, FIRE, 1, 0.7 + rnd() * 0.6);
        for (const w of pools) if (rnd() < 0.35 && Math.hypot(w.x - eye.x, w.z - eye.z) < 42) add(glint, near(w, Math.min(w.r || 3, 4) * 0.5, 0.25), 0, 0.15, 0, 0.25 + rnd() * 0.3, FOAM, 1, 0.5);
        if (steaming > 0) { steaming -= 0.09; add(steam, near(smoke, smoke.size * 0.3, 0.2), spread(0.4), 1.4, spread(0.4), smoke.size * 0.3, STEAM, 0.6, 1.5); }
      }
      if (s?.mode === 'air' && wake > 0.035) for (const w of pools) if (s.y - w.y < 2.2 && s.y > w.y - 1 && Math.hypot(s.x - w.x, s.z - w.z) < (w.r || 3)) {
        wake = 0; const cx = Math.cos(s.heading), cz = -Math.sin(s.heading); put(s.x, w.y + 0.1, s.z);
        for (let g = -1; g < 2; g += 2) { const k = g * (2 + rnd() * 2); add(drop, at, cx * k + s.vx * 0.3, 2 + rnd() * 3, cz * k + s.vz * 0.3, 0.08 + rnd() * 0.12, FOAM, 1, 0.6, w.y); } add(ripple, at, 0, 0, 0, 0.4, FOAM, 0.7, 0.6); break;
      }
      air.update(dt); fires.update(dt); trails.update(dt, s); rings.update(dt); arrows.update(dt); pin.update(dt, now, camera); hang(dt, s);
    },
    /** For index.js: the fire that lights the room, and how much there is in the air. */
    light(mood, camera) {
      let best = null, d0 = 1e9; const p = focus || camera.position; for (const f of fires.list) if (f.id !== null) { const d = (f.x - p.x) ** 2 + (f.z - p.z) ** 2; if (d < d0) { d0 = d; best = f; } }
      const hue = shared.uLampHue.value[0]; if (best) { shared.uLampAt.value[0].set(best.x, best.y + best.size * 1.4, best.z + 0.01); const t = time.value, k = best.life * best.size * (0.62 + 0.07 * Math.sin(t * 11) + 0.05 * Math.sin(t * 27)); hue.setRGB(1.5 * k, 0.56 * k, 0.14 * k); } else hue.setRGB(0, 0, 0);
      sun.set(few * mood.air, innerHeight * (globalThis.devicePixelRatio || 1));
    },
    air(v) { few = v; }, own: new Set(all), get focus() { return focus; }, get count() { return pool.count; },
    warm(on) { for (const o of all) { if (on) o.userData.was = o.visible; o.visible = on || o.userData.was; } },
    dispose() { for (const o of all) { scene.remove(o); o.traverse((q) => { q.geometry?.dispose(); q.material?.dispose(); }); } },
  };
  function swing(dt, p, w, v, speed) { const a = Math.max(-30, Math.min(30, (speed - load[v]) / dt)); load[v] = speed; load[w] += (-load[p] * 60 - load[w] * 5 - a * 0.9) * dt; load[p] = Math.max(-0.6, Math.min(0.6, load[p] + load[w] * dt)); }
  function hang(dt, s) {
    cargo.visible = !!load.state && (load.state !== 'carry' || !!s); if (!cargo.visible) return; const o = cargo.position;
    if (load.state === 'carry') { if (dt > 0) { swing(dt, 'sx', 'wx', 'vx', s.vx); swing(dt, 'sz', 'wz', 'vz', s.vz); } o.set(s.x + load.sx * 0.8, s.y - 0.95, s.z + load.sz * 0.8); cargo.rotation.set(load.sz * 0.9, s.heading, -load.sx * 0.9); }
    else if (load.state === 'drop') {
      if (load.t < 1) { const k = load.t = Math.min(1, load.t + dt / 0.7); o.set(load.x + (load.tx - load.x) * k, load.y + (load.ty + 0.25 - load.y) * k * k, load.z + (load.tz - load.z) * k); cargo.rotation.set(0, cargo.rotation.y + dt * 2 * (1 - k), 0); if (k === 1) { o.y -= 0.2; fx.puff(o, 8); o.y += 0.2; } }
    } else { o.set(load.tx, load.ty + 0.45 + Math.sin(now * 2.5) * 0.12, load.tz); cargo.rotation.set(0, now * 0.8, 0); }
  }
  return fx;
}
