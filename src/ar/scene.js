// Everything you see in the air and on the floor of the room.
import * as THREE from 'three';
import { RUNWAY, RING } from './rules.js';

const C = { lemon: 0xffe34d, cobalt: 0x244de8, navy: 0x172044, mint: 0x52f5bf, cream: 0xfff3dc, red: 0xff6558 };
const solid = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.55 });
const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, side: THREE.DoubleSide });
const add = (g, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
const lying = (geo) => geo.rotateX(-Math.PI / 2);

function roundRect(w, l, r) {
  const s = new THREE.Shape(), x = w / 2, y = l / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return lying(new THREE.ShapeGeometry(s, 6));
}
function chevron(size, m) {
  const s = new THREE.Shape(), a = size, b = size * 0.45, t = a * 0.55;
  s.moveTo(-a, -b); s.lineTo(0, b); s.lineTo(a, -b); s.lineTo(a, -b - t); s.lineTo(0, b - t); s.lineTo(-a, -b - t);
  return new THREE.Mesh(lying(new THREE.ShapeGeometry(s)), m);
}

// A runway like a big sticker: cream edge, navy field, lemon lights, a small tower.
function makeRunway() {
  const g = new THREE.Group(), { length: L, width: W } = RUNWAY, cream = glow(C.cream);
  add(g, roundRect(W + 0.1, L + 0.1, 0.09), cream, 0, 0.003); add(g, roundRect(W, L, 0.05), glow(C.navy), 0, 0.005);
  for (let i = -2; i <= 2; i++) add(g, roundRect(0.028, 0.13, 0.01), cream, 0, 0.007, i * 0.2);
  for (const e of [-1, 1]) for (let i = -2; i <= 2; i++) add(g, roundRect(0.036, 0.1, 0.01), cream, i * 0.075, 0.007, e * (L / 2 - 0.08));
  for (const s of [-1, 1]) for (let i = -3; i <= 3; i++) add(g, new THREE.SphereGeometry(0.014, 10, 6), glow(C.lemon), s * (W / 2 + 0.022), 0.012, i * L / 6.6);
  const t = new THREE.Group(); t.position.set(W / 2 + 0.2, 0, -0.1); g.add(t);
  add(t, new THREE.CylinderGeometry(0.04, 0.055, 0.2, 14), solid(C.cream), 0, 0.1); add(t, new THREE.CylinderGeometry(0.075, 0.055, 0.07, 14), solid(C.cobalt), 0, 0.235); add(t, new THREE.ConeGeometry(0.088, 0.06, 14), solid(C.lemon), 0, 0.3); add(t, new THREE.SphereGeometry(0.016, 8, 6), solid(C.red), 0, 0.34);
  // The way to come in, falling towards the runway.
  const lane = new THREE.Group(); g.add(lane); g.userData.lane = lane;
  for (let i = 0; i < 3; i++) { const a = chevron(0.1, glow(C.mint, 0.92 - i * 0.2)); a.position.set(0, 0, L / 2 + 0.16 + i * 0.22); lane.add(a); }
  return g;
}

function makeRing() {
  const g = new THREE.Group(), m = glow(C.mint, 0.999), edge = glow(C.navy, 0.999); m.depthWrite = edge.depthWrite = true;
  add(g, new THREE.TorusGeometry(RING, 0.024, 10, 44), m); add(g, new THREE.TorusGeometry(RING, 0.033, 8, 44), edge).material.side = THREE.BackSide;   // dark edge, so it shows before a white wall
  const spot = new THREE.Group(); add(spot, lying(new THREE.RingGeometry(0.075, 0.1, 28)), glow(C.mint, 0.75)); add(spot, new THREE.CylinderGeometry(0.004, 0.004, 1, 6), glow(C.mint, 0.5), 0, 0.5);
  return Object.assign(g, { userData: { m, edge, spot, gone: 0 } });
}

const BITS = 70;
export class View {
  constructor(scene, plane) {
    this.time = 0; this.root = new THREE.Group(); scene.add(this.root);
    const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(1, 3, 1.5); this.root.add(new THREE.HemisphereLight(0xffffff, 0xb8a890, 1.9), sun);
    this.plane = plane; this.root.add(plane);
    this.shadow = new THREE.Mesh(lying(new THREE.CircleGeometry(0.09, 24)), glow(0x000000, 0.35)); this.drop = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 1, 6), glow(C.cream, 0.8));
    this.aim = new THREE.Mesh(lying(new THREE.RingGeometry(0.1, 0.13, 40)), glow(C.cream)); this.ghost = makeRunway(); this.ghost.userData.lane.visible = false;
    this.root.add(this.shadow, this.drop, this.aim, this.ghost);
    this.arrows = Array.from({ length: 4 }, (_, i) => { const a = chevron(0.14, glow(C.mint, 0.95 - i * 0.2)); this.root.add(a); return a; });
    this.bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.022, 0.034), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), BITS); this.bits.visible = false; this.bits.frustumCulled = false; this.root.add(this.bits);
    this.runways = []; this.rings = [];
  }
  match(list, want, make) { while (list.length > want) { const o = list.pop(); this.root.remove(o); if (o.userData.spot) this.root.remove(o.userData.spot); } while (list.length < want) { const o = make(); list.push(o); this.root.add(o); if (o.userData.spot) this.root.add(o.userData.spot); } }

  confetti(p, n = BITS, up = 1.6) {
    const colours = [C.lemon, C.cobalt, C.mint, C.cream, C.red].map((c) => new THREE.Color(c)), r = () => Math.random() * 2 - 1;
    this.paper = Array.from({ length: n }, (_, i) => { this.bits.setColorAt(i, colours[i % 5]); return { x: p.x, y: p.y + 0.05, z: p.z, vx: r() * 0.7, vy: up * (0.5 + Math.random() * 0.6), vz: r() * 0.7, a: r() * 3, s: r() * 9 }; });
    this.bits.count = n; this.bits.instanceColor.needsUpdate = true; this.bits.visible = true; this.paperTime = 0;
  }
  fall(dt) {
    if (!this.bits.visible) return; this.paperTime += dt; const o = (this.dummy ||= new THREE.Object3D()), slow = Math.exp(-dt * 1.8);
    this.paper.forEach((b, i) => { b.vx *= slow; b.vz *= slow; b.vy = Math.max(-0.5, b.vy - 3.2 * dt); if (b.y > 0.01) { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += b.s * dt; } o.position.set(b.x, Math.max(0.01, b.y), b.z); o.rotation.set(b.a, b.a * 0.7, 0); o.scale.setScalar(Math.min(1, Math.max(0, 4 - this.paperTime))); o.updateMatrix(); this.bits.setMatrixAt(i, o.matrix); });
    this.bits.instanceMatrix.needsUpdate = true; if (this.paperTime > 4) this.bits.visible = false;
  }

  update(dt, game, aim, pointing) {
    this.time += dt; const T = this.time;
    this.match(this.runways, game.runways.length, makeRunway); this.match(this.rings, game.rings.length, makeRing);
    this.runways.forEach((o, i) => {
      const a = game.runways[i], l = o.userData.lane; o.position.set(a.x, 0, a.z); o.rotation.y = a.heading;
      l.visible = game.landing && a === game.dest; l.children.forEach((c, k) => { c.position.y = 0.07 + k * 0.11 + Math.sin(T * 5 - k) * 0.012; });
    });
    const next = game.ring;
    this.rings.forEach((o, i) => {
      const r = game.rings[i], u = o.userData, on = r === next; o.position.set(r.x, r.y, r.z); o.rotation.y = r.heading;
      u.gone = r.done ? u.gone + dt : 0; o.visible = u.gone < 0.35;
      o.scale.setScalar(r.done ? 1 + u.gone * 2.4 : on ? 1 + Math.sin(T * 5) * 0.04 : 0.9);
      u.m.opacity = u.edge.opacity = r.done ? Math.max(0, 1 - u.gone / 0.35) : 0.999; u.m.color.set(on || r.done ? C.mint : C.cream);
      u.spot.visible = on; u.spot.position.set(r.x, 0.012, r.z); u.spot.children[1].scale.y = Math.max(0.01, r.y - RING - 0.04); u.spot.children[1].position.y = u.spot.children[1].scale.y / 2;
    });

    const placing = game.state === 'place' || game.state === 'second', ok = game.canPlace(aim);
    this.ghost.visible = placing && ok; this.aim.visible = !!aim && (pointing || (placing && !ok));
    if (aim) { this.ghost.position.set(aim.x, Math.sin(T * 4) * 0.004 + 0.004, aim.z); this.ghost.rotation.y = aim.heading; this.aim.position.set(aim.x, 0.012, aim.z); }

    const p = game.plane, flying = game.flying; this.plane.visible = this.shadow.visible = !!p; this.drop.visible = !!p && flying;
    if (p) {
      const u = this.plane.userData, swing = Math.max(-0.5, Math.min(0.5, p.bank));
      this.plane.position.set(p.x, p.y, p.z); this.plane.rotation.set(Math.max(-0.4, Math.min(0.4, p.vy * 0.35)), p.heading, p.bank, 'YXZ');
      if (u.prop) u.prop.rotation.z += dt * (flying ? 38 : 4); if (u.rudder) u.rudder.rotation.y = swing; if (u.elevator) u.elevator.rotation.x = -p.vy * 0.4;
      if (u.aileronL) u.aileronL.rotation.x = swing; if (u.aileronR) u.aileronR.rotation.x = -swing;
      const s = 1 + p.y * 0.5; this.shadow.position.set(p.x, 0.014, p.z); this.shadow.scale.set(s, 1, s); this.shadow.material.opacity = 0.42 / s;
      this.drop.position.set(p.x, p.y / 2, p.z); this.drop.scale.y = Math.max(0.01, p.y - 0.06);
    }
    // The longer flight: arrows along the walked way, a little ahead of the plane.
    const r = game.route; this.arrows.forEach((a, i) => {
      const n = game.next + i, q = r[n], prev = r[n - 1]; a.visible = game.long && game.state === 'fly' && n < r.length - 1 && !!prev; if (!a.visible) return;
      a.position.set(q.x, Math.max(0.5, game.eye - 0.45) + Math.sin(T * 4 - i * 0.8) * 0.03, q.z); const to = r[n + 1] || q; a.rotation.set(0.75, Math.atan2(-(to.x - prev.x), -(to.z - prev.z)), 0, 'YXZ');   // tilted up, so it reads from behind
    });
    this.fall(dt);
  }
}
