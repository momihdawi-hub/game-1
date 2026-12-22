// The camera behind the plane: wide, heavy, alive. It never goes under ground.
import * as THREE from 'three';
import { axes, V } from './flight.js';
import { ground } from './land.js';
export function createView(cam) {
  const pos = new THREE.Vector3(), look = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), to = new THREE.Vector3(), at = new THREE.Vector3(), u2 = new THREE.Vector3(); let low = 0, fov = 62, first = true, t = 0, orbit = 0; const e = (k, dt) => 1 - Math.exp(-k * dt);
  return {
    cut() { first = true; },
    update(s, dt, { mode = 'fly', calm = false } = {}) {
      t += dt; low += ((s.wet || s.scooping ? 1 : 0) - low) * e(1.6, dt); const ax = axes(s), tall = cam.aspect < 1, back = (tall ? 50 : 34) - low * 5, lift = (tall ? 13 : 10) - low * 2;
      if (mode === 'show' || mode === 'over') { orbit += dt * (mode === 'over' ? 0.16 : 0.10); const d = mode === 'over' ? 75 : tall ? 44 : 31, a = orbit + 0.7 + Math.atan2(s.dir.x, s.dir.z); to.set(s.x + Math.sin(a) * d, s.y + (mode === 'over' ? 42 : 5.5), s.z + Math.cos(a) * d); const side = tall || mode === 'over' ? 0 : 11; at.set(s.x - Math.cos(a) * side, s.y + (tall ? -5 : 1.5), s.z + Math.sin(a) * side); u2.set(0, 1, 0); }
      else { // Behind the flight path, so the nose moves in the picture and the plane feels heavy.
        const d = V.unit(V.add(V.mul(s.dir, 0.72), ax.f, 0.28)); const flat = s.mode === 'ground' ? 0.5 : 1; to.set(s.x - d.x * back, s.y - d.y * back * flat + lift, s.z - d.z * back); const lead = 34; at.set(s.x + d.x * lead, s.y + d.y * lead + (tall ? 12 : 7), s.z + d.z * lead); u2.set(s.u.x * 0.30, 1, s.u.z * 0.30).addScaledVector(up, 0); if (s.u.y < 0.1) u2.set(s.u.x, Math.max(0.15, s.u.y * 0.5 + 0.4), s.u.z); u2.normalize(); }
      if (first) { pos.copy(to); look.copy(at); up.copy(u2); first = false; } else { pos.x += s.dir.x * s.speed * dt * (mode === 'fly' ? 1 : 0); pos.y += s.dir.y * s.speed * dt * (mode === 'fly' ? 1 : 0); pos.z += s.dir.z * s.speed * dt * (mode === 'fly' ? 1 : 0); look.x += s.dir.x * s.speed * dt; look.y += s.dir.y * s.speed * dt; look.z += s.dir.z * s.speed * dt; pos.lerp(to, e(mode === 'fly' ? 3.4 : 1.6, dt)); look.lerp(at, e(6, dt)); up.lerp(u2, e(3, dt)).normalize(); }
      const floor = Math.max(0, ground(pos.x, pos.z)) + 2.2; if (pos.y < floor) pos.y = floor;
      cam.position.copy(pos); const q = calm ? 0 : s.shake * 1.1 + s.boost * 0.05 + s.stalled * 0.35 + (s.scooping ? 0.16 : 0) + Math.max(0, s.g - 3.5) * 0.06; cam.position.x += Math.sin(t * 47) * q * 0.5; cam.position.y += Math.sin(t * 59 + 1) * q * 0.5; cam.up.copy(up); cam.lookAt(look);
      const want = (tall ? 74 : 58) + s.boost * 7 + Math.max(0, s.speed - 80) * 0.16 - (mode === 'fly' ? 0 : 8); fov += (want - fov) * e(2.5, dt); cam.fov = fov; cam.updateProjectionMatrix();
    },
  };
}
