// Everything you see in the air and on the floor. Placeholder shapes until the art style is chosen.
import * as THREE from 'three';
import { RUNWAY, dirOf, flat } from './flight.js';

const C = { body: 0xff5a3c, wing: 0xffffff, dark: 0x1d2440, runway: 0x27305a, mark: 0xffffff, guide: 0x18d8ff, go: 0xffd23c };
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, flatShading: true, ...o });
const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, side: THREE.DoubleSide });
const add = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };

function chevron(size, m) {
  const s = new THREE.Shape(), a = size, b = size * 0.45;
  s.moveTo(-a, -b); s.lineTo(0, b); s.lineTo(a, -b); s.lineTo(a, -b - a * 0.45); s.lineTo(0, b - a * 0.45); s.lineTo(-a, -b - a * 0.45);
  return new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), m);
}

function makePlane() {                              // about 22 cm long, nose towards -z
  const g = new THREE.Group(), body = mat(C.body), wing = mat(C.wing), dark = mat(C.dark);
  add(g, new THREE.CylinderGeometry(0.034, 0.018, 0.2, 10), body, 0, 0, 0.03, -Math.PI / 2);
  add(g, new THREE.SphereGeometry(0.034, 12, 8), body, 0, 0, -0.07).scale.z = 1.35;
  add(g, new THREE.SphereGeometry(0.023, 10, 8), mat(0x8fe9ff, { roughness: 0.15 }), 0, 0.026, -0.03).scale.z = 1.5;
  add(g, new THREE.BoxGeometry(0.36, 0.009, 0.066), wing, 0, 0.004, -0.015);
  for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.05, 0.011, 0.068), body, s * 0.155, 0.004, -0.015);
  add(g, new THREE.BoxGeometry(0.13, 0.007, 0.038), wing, 0, 0.008, 0.125);
  add(g, new THREE.BoxGeometry(0.008, 0.062, 0.042), body, 0, 0.036, 0.127);
  for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(0.013, 0.013, 0.01, 10), dark, s * 0.036, -0.04, -0.03, 0, 0, Math.PI / 2);
  const prop = new THREE.Group(); prop.position.set(0, 0, -0.122); g.add(prop);
  add(prop, new THREE.BoxGeometry(0.1, 0.011, 0.005), dark); add(prop, new THREE.BoxGeometry(0.011, 0.1, 0.005), dark);
  add(prop, new THREE.ConeGeometry(0.012, 0.026, 8), mat(C.go), 0, 0, -0.01, -Math.PI / 2);
  g.userData.prop = prop; g.scale.setScalar(0.74);
  return g;
}

function makeAirport(letter) {
  const g = new THREE.Group(), L = RUNWAY.length, W = RUNWAY.width;
  add(g, new THREE.PlaneGeometry(W + 0.04, L + 0.04), glow(C.mark), 0, 0.003, 0, -Math.PI / 2);
  add(g, new THREE.PlaneGeometry(W, L), glow(C.runway), 0, 0.005, 0, -Math.PI / 2);
  for (let i = -2; i <= 2; i++) add(g, new THREE.PlaneGeometry(0.025, 0.12), glow(C.mark), 0, 0.007, i * 0.2, -Math.PI / 2);
  for (let i = -3; i <= 3; i++) add(g, new THREE.PlaneGeometry(0.028, 0.1), glow(C.mark), i * 0.055, 0.007, L / 2 - 0.08, -Math.PI / 2);
  const cross = glow(0xff3b6b); // the exact centre, for the drift test
  add(g, new THREE.PlaneGeometry(0.12, 0.014), cross, 0, 0.009, 0, -Math.PI / 2); add(g, new THREE.PlaneGeometry(0.014, 0.12), cross, 0, 0.009, 0, -Math.PI / 2);
  for (const s of [-1, 1]) for (let i = -3; i <= 3; i++) add(g, new THREE.SphereGeometry(0.011, 8, 6), glow(C.go), s * (W / 2 + 0.035), 0.012, i * L / 6.4);
  const t = new THREE.Group(); t.position.set(W / 2 + 0.2, 0, 0); g.add(t);
  add(t, new THREE.CylinderGeometry(0.035, 0.05, 0.24, 8), mat(C.wing), 0, 0.12); add(t, new THREE.CylinderGeometry(0.07, 0.05, 0.07, 8), mat(0x8fe9ff), 0, 0.275); add(t, new THREE.ConeGeometry(0.08, 0.05, 8), mat(C.body), 0, 0.335);
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#ffd23c'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.fillStyle = '#1d2440'; x.font = '800 84px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(letter, 64, 70);
  const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c) })); sign.scale.setScalar(0.16); sign.position.set(W / 2 + 0.2, 0.46, 0); g.add(sign);
  // Approach lane: the way to come in, falling towards the runway.
  const lane = new THREE.Group(); g.add(lane);
  for (let i = 0; i < 4; i++) { const a = chevron(0.09, glow(C.go, 0.9)); a.position.set(0, 0.08 + i * 0.14, L / 2 + 0.16 + i * 0.28); lane.add(a); }
  g.userData.lane = lane;
  return g;
}

export class View {
  constructor(scene) {
    this.time = 0; this.root = new THREE.Group(); scene.add(this.root);
    this.root.add(new THREE.HemisphereLight(0xffffff, 0x8a86a0, 2.2)); const sun = new THREE.DirectionalLight(0xffffff, 2); sun.position.set(1, 3, 1.5); this.root.add(sun);
    this.plane = makePlane(); this.root.add(this.plane);
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.07, 24).rotateX(-Math.PI / 2), glow(0x000000, 0.35)); this.root.add(this.shadow);
    this.drop = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 1, 6), glow(0xffffff, 0.75)); this.root.add(this.drop);
    this.ring = new THREE.Group(); this.root.add(this.ring);
    this.ring.add(new THREE.Mesh(new THREE.RingGeometry(0.1, 0.125, 40).rotateX(-Math.PI / 2), glow(C.guide)));
    this.ghost = makeAirport('?'); this.ghost.userData.lane.visible = false; this.root.add(this.ghost);
    this.airports = []; this.arrows = Array.from({ length: 5 }, (_, i) => { const a = chevron(0.13, glow(C.guide, 0.95 - i * 0.16)); this.root.add(a); return a; });
    this.reset();
  }
  reset() { this.airports.forEach((a) => this.root.remove(a)); this.airports = []; }

  update(dt, game, aim, measuring) {
    this.time += dt;
    while (this.airports.length < game.airports.length) { const a = makeAirport('AB'[this.airports.length]); this.airports.push(a); this.root.add(a); }
    const flying = game.state === 'fly' || game.state === 'takeoff';
    this.airports.forEach((o, i) => { const a = game.airports[i]; o.position.set(a.x, 0, a.z); o.rotation.y = a.heading; const l = o.userData.lane; l.visible = flying && i !== game.here; l.children.forEach((c, k) => { c.position.y = 0.08 + k * 0.14 + Math.sin(this.time * 5 + k) * 0.012; }); });

    const placing = game.state === 'placeA' || game.state === 'placeB', ok = game.canPlace(aim);
    this.ghost.visible = placing && ok; this.ring.visible = !!aim && (measuring || (placing && !ok));
    if (aim) { this.ghost.position.set(aim.x, 0, aim.z); this.ghost.rotation.y = aim.heading; this.ring.position.set(aim.x, 0.012, aim.z); }

    const p = game.plane; this.plane.visible = !!p; const near = p && flying && game.armed && flat(p, game.dest) < 1.7;
    this.shadow.visible = !!p; this.drop.visible = !!near;
    if (p) {
      this.plane.position.set(p.x, p.y, p.z); this.plane.rotation.set(Math.max(-0.5, Math.min(0.5, p.vy * 0.35)), p.heading, p.bank, 'YXZ');
      this.plane.userData.prop.rotation.z += dt * (flying ? 45 : 5);
      this.shadow.position.set(p.x, 0.013, p.z); const s = 1 + p.y * 0.5; this.shadow.scale.set(s, 1, s); this.shadow.material.opacity = 0.4 / s;
      this.drop.position.set(p.x, p.y / 2, p.z); this.drop.scale.y = Math.max(0.01, p.y - 0.02);
    }
    // Arrows along the walked way, a little ahead of the plane.
    const r = game.route; this.arrows.forEach((a, i) => {
      const n = game.next + i, q = r[n], prev = r[n - 1]; a.visible = game.state === 'fly' && n < r.length - 1 && !!prev; if (!a.visible) return;
      a.position.set(q.x, Math.max(0.5, game.eye - 0.45) + Math.sin(this.time * 4 - i * 0.8) * 0.03, q.z); const to = r[n + 1] || q; a.rotation.set(0.75, Math.atan2(-(to.x - prev.x), -(to.z - prev.z)), 0, 'YXZ'); // tilted up, so it reads from behind
    });
  }
}
