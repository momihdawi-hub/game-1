// ChatGPT's models around the island: boats, lighthouse, windmill, hangar. Loaded after the game is up; the game does not need them.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ground, STRIP, TOWN } from './land.js';
export async function life(scene, lanes) {
  const L = new GLTFLoader(), base = new URL('../assets/', import.meta.url), get = (f) => L.loadAsync(new URL(f, base).href).then((g) => { g.scene.traverse((o) => { if (o.isMesh) { const m = o.material; o.material = new THREE.MeshLambertMaterial({ map: m.map, color: m.color.clone().multiplyScalar(1.25), side: m.side, emissive: m.color, emissiveMap: m.map, emissiveIntensity: 0.22 }); } }); return g.scene; }).catch((e) => (console.warn(f, e.message), null)), moving = [];
  const [sail, ferry, fish, light, mill, church, hangar, tower, truck, sock] = await Promise.all(['life/sailboat.glb', 'life/ferry.glb', 'life/fishing-boat.glb', 'town/lighthouse.glb', 'town/windmill.glb', 'town/church.glb', 'life/hangar.glb', 'life/tower.glb', 'life/firetruck.glb', 'life/windsock.glb'].map(get));
  const put = (o, x, z, turn, scale, y = Math.max(0, ground(x, z))) => { if (!o) return null; const c = o.clone(); c.position.set(x, y, z); c.rotation.y = turn; c.scale.setScalar(scale); scene.add(c); return c; };
  const clear = (x, z) => lanes.every((l) => { const a = x - l.x, b = z - l.z; return Math.abs(a * l.dz - b * l.dx) > 110 || Math.abs(a * l.dx + b * l.dz) > l.L / 2 + 500; });
  let n = 0; for (let i = 0; i < 400 && n < 11; i++) { const a = i * 2.399, r = 250 + i * 6.2, x = TOWN.x + Math.cos(a) * r, z = TOWN.z + Math.sin(a) * r; let deep = true; for (const [u, v] of [[0, 0], [60, 0], [-60, 0], [0, 60], [0, -60]]) if (ground(x + u, z + v) > -5) deep = false; if (!deep || !clear(x, z) || moving.some((m) => Math.hypot(m.x - x, m.z - z) < 230)) continue; const o = put(n === 4 ? ferry : n % 3 === 2 ? fish : sail, x, z, a, n === 4 ? 1.6 : 2.2, 0); if (o) moving.push({ o, x, z, a, r: n === 4 ? 60 : 35, s: 0.03 + (n % 4) * 0.012 }); n++; }
  // Lighthouse on the outermost dry point near the harbour, windmill on the first knoll above the town.
  const best = (score) => { let b = null, c = -1e9; for (let i = 0; i < 700; i++) { const a = i * 2.399, r = 120 + i * 0.75, x = TOWN.x + Math.cos(a) * r, z = TOWN.z + Math.sin(a) * r, y = ground(x, z), v = score(x, y, z, r); if (v > c) { c = v; b = { x, y, z }; } } return b; };
  const shore = best((x, y, z, r) => { if (y < 4 || y > 22 || r < 280) return -1e6; let sea = 0; for (let i = 0; i < 12; i++) if (ground(x + Math.cos(i / 2) * 90, z + Math.sin(i / 2) * 90) < 0) sea++; return sea; }); if (shore) put(light, shore.x, shore.z, 0, 2.6);
  const knoll = best((x, y, z, r) => (r < 270 || r > 430 || ground(x + 8, z) - y > 3 || ground(x, z + 8) - y > 3 ? -1e6 : y - r * 0.05)); if (knoll) put(mill, knoll.x, knoll.z, 2, 2);
  put(church, TOWN.x, TOWN.z, 0.6, 1.7);
  const s = Math.sin(STRIP.heading), c = Math.cos(STRIP.heading), by = (o, along, across, turn, k) => put(o, STRIP.x - s * along + c * across, STRIP.z - c * along - s * across, turn, k); by(hangar, -250, 52, STRIP.heading + Math.PI / 2, 1.3); by(tower, -170, 48, 0, 1.4); by(truck, -285, 27, STRIP.heading, 1.4); by(sock, -120, 28, 0.5, 1.6);
  return (t) => { for (const m of moving) { const a = m.a + t * m.s; m.o.position.set(m.x + Math.cos(a) * m.r, Math.sin(t * 1.1 + m.a) * 0.25, m.z + Math.sin(a) * m.r); m.o.rotation.set(Math.sin(t * 0.9 + m.a) * 0.03, -a + Math.PI, Math.sin(t * 1.3 + m.a) * 0.05); } };
}
