// Stand-in water bomber until assets/planes/bomber.glb arrives. Same node names, nose towards -z, metres.
import * as THREE from 'three';
const V3 = THREE.Vector3;
/** Skin over cross sections: [z, width, height, y, squareness]. */
function loft(rows, sides = 22) {
  const pos = [], ix = [], uv = []; rows.forEach(([z, w, h, y, sq = 2.2, keel = 0], j) => { for (let i = 0; i <= sides; i++) { const a = i / sides * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 2 / sq; let px = Math.sign(c) * Math.abs(c) ** e * w / 2, py = Math.sign(s) * Math.abs(s) ** e * h / 2; if (s < 0 && keel) { px *= 1 + s * 0.25 * keel; py -= keel * h * 0.16 * (1 - Math.abs(c)); } pos.push(px, y + py, z); uv.push(i / sides, j / (rows.length - 1)); if (i && j) { const k = j * (sides + 1) + i; ix.push(k - 1, k, k - sides - 1, k - 1, k - sides - 1, k - sides - 2); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
/** A wing panel from the root to the tip along +x or -x (or up). */
function wing(span, root, tip, thick, { sweep = 0, up = 0, vertical = false } = {}) {
  const n = 14, m = 7, pos = [], ix = [], uv = []; for (let j = 0; j <= m; j++) { const t = j / m, round = j === m ? 0.55 : 1, c = (root + (tip - root) * t) * round; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, x = 0.5 - 0.5 * Math.cos(a), y = Math.sign(Math.sin(a)) * 2.6 * thick * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4) * 2 * (a < Math.PI ? 1.15 : 0.75), z = (x - 0.32) * c + sweep * t, s = span * t; vertical ? pos.push(y * c, s, z) : pos.push(s, y * c + up * t, z); uv.push(x, t); if (i && j) { const k = j * (n + 1) + i; ix.push(k - 1, k, k - n - 1, k - 1, k - n - 1, k - n - 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function skin() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'), r = Math.random; x.fillStyle = '#e9e4da'; x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '255,250,235' : '90,70,45'},${r() * 0.07})`; x.fillRect(r() * 1024, r() * 1024, 30 + r() * 190, 20 + r() * 120); }
  x.strokeStyle = 'rgba(40,28,15,.42)'; x.lineWidth = 1.6; for (let i = 0; i <= 16; i++) { x.beginPath(); x.moveTo(0, i * 64); x.lineTo(1024, i * 64); x.stroke(); if (i % 2) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, 1024); x.stroke(); } }
  x.fillStyle = 'rgba(30,20,10,.36)'; for (let i = 0; i < 16; i++) for (let j = 0; j < 128; j++) { x.fillRect(j * 8, i * 64 + 5, 1.8, 1.8); x.fillRect(j * 8, i * 64 - 6, 1.8, 1.8); }
  for (let i = 0; i < 150; i++) { const a = r() * 1024, b = r() * 1024, g = x.createLinearGradient(a, b, a, b + 60 + r() * 160); g.addColorStop(0, 'rgba(35,22,12,.32)'); g.addColorStop(1, 'rgba(35,22,12,0)'); x.fillStyle = g; x.fillRect(a, b, 2 + r() * 7, 230); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
export function bomber(env) {
  const map = skin(), M = (color, rough = 0.5, metal = 0.05, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, map, envMap: env, envMapIntensity: 0.75, ...o });
  const yellow = M('#eda81c'), red = M('#b33426'), belly = M('#d58d0d', 0.6), dark = M('#25211d', 0.8), metal = M('#9b958a', 0.32, 0.85), glass = new THREE.MeshStandardMaterial({ color: '#0d1c24', roughness: 0.06, metalness: 0.6, envMap: env, envMapIntensity: 1.6 }), g = new THREE.Group();
  const add = (geo, mat, x = 0, y = 0, z = 0, to = g, name = '') => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); if (name) o.name = name; to.add(o); return o; };
  // Boat hull with a step, nose at -z.
  add(loft([[-10.4, 0.1, 0.1, 0.15], [-10.1, 1.1, 1.0, 0.1, 2.2, 0.5], [-9.2, 2.0, 2.0, 0, 2.3, 0.8], [-7.6, 2.6, 2.75, 0, 2.5, 1], [-5, 2.75, 3.1, 0.05, 2.7, 1], [-1, 2.75, 3.15, 0.05, 2.8, 1], [1.4, 2.7, 3.1, 0.1, 2.7, 1], [1.5, 2.6, 2.8, 0.25, 2.6, 0.7], [4.5, 2.1, 2.3, 0.6, 2.4, 0.5], [7.5, 1.35, 1.6, 1.05, 2.2, 0.3], [10.2, 0.5, 0.7, 1.5], [10.4, 0.05, 0.05, 1.55]]), yellow);
  add(loft([[-10.45, 0.1, 0.1, 0.15], [-10.13, 1.14, 1.05, 0.1, 2.2, 0.5], [-9.25, 2.03, 2.04, 0, 2.3, 0.8]]), red);
  add(loft([[-8.4, 2.5, 0.75, -1.18, 2.6, 1], [-5, 2.82, 0.95, -1.25, 2.8, 1], [1.35, 2.78, 0.95, -1.2, 2.8, 1]]), M('#8c1d12', 0.62));
  add(loft([[-7.9, 0.2, 0.1, 1.05], [-7.3, 1.75, 0.75, 1.35, 2.6], [-6.2, 2.15, 1.35, 1.5, 2.8], [-4.8, 2.15, 1.4, 1.5, 2.8], [-3.8, 1.9, 0.8, 1.45, 2.6]]), glass); for (const x of [-0.72, 0, 0.72]) add(new THREE.BoxGeometry(0.07, 0.07, 1.9), yellow, x, 2.14, -5.7); for (const z of [-6.35, -5.2]) add(new THREE.TorusGeometry(1.06, 0.05, 6, 20, Math.PI).scale(1.02, 0.72, 1), yellow, 0, 1.45, z);
  add(loft([[-4.2, 1.5, 0.5, 1.6], [-2.8, 2.2, 1.5, 1.7], [0.6, 2.2, 1.6, 1.7], [2.8, 1.4, 0.8, 1.5]]), yellow);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const w = add(new THREE.CircleGeometry(0.23, 16), glass, s * 1.395, 0.55, -2.6 + i * 1.15); w.rotation.y = s * Math.PI / 2; }
  for (const s of [-1, 1]) {
    const L = s < 0 ? 'L' : 'R', w = new THREE.Group(); w.position.set(0, 2.35, -1.1); w.scale.x = s; g.add(w); const flip = s < 0;
    const side = (m) => { const q = m.clone(); q.side = flip ? THREE.BackSide : THREE.FrontSide; return m; }; void side;
    add(wing(11.2, 3.5, 2.9, 0.15, { up: 0.25 }), yellow, 0, 0, 0, w); const tip = add(wing(2.9, 2.9, 2.0, 0.14, { up: 0.08 }), red, 11.2, 0.25, 0, w, `wingtip${L}`); void tip;
    add(new THREE.BoxGeometry(5.6, 0.1, 0.75).translate(0, 0, 0.37), belly, 4.7, 0.06, 2.05, w, `flap${L}`); add(new THREE.BoxGeometry(3.6, 0.09, 0.62).translate(0, 0, 0.31), red, 9.5, 0.2, 1.86, w, `aileron${L}`);
    add(loft([[-3.2, 1.0, 1.0, 0], [-3.05, 1.42, 1.42, 0], [-2.2, 1.52, 1.55, 0], [-0.5, 1.45, 1.5, 0], [1.6, 1.0, 1.1, 0.1], [3.3, 0.15, 0.2, 0.3]]), yellow, 4.5, 0.05, 0, w); add(loft([[-3.24, 0.95, 0.95, 0], [-3.08, 1.45, 1.45, 0], [-2.7, 1.52, 1.52, 0]]), red, 4.5, 0.05, 0, w); add(new THREE.CircleGeometry(0.6, 20).rotateY(Math.PI), dark, 4.5, 0.05, -3.25, w); add(new THREE.CylinderGeometry(0.16, 0.2, 1.3, 10).rotateX(Math.PI / 2), dark, 4.0, -0.62, 0.3, w);
    const p = new THREE.Group(); p.name = `prop${L}`; p.position.set(4.5, 0.05, -3.55); w.add(p); add(new THREE.SphereGeometry(0.34, 16, 10).scale(1, 1, 1.5), metal, 0, 0, 0, p); for (let i = 0; i < 4; i++) { const b = add(new THREE.BoxGeometry(0.3, 1.95, 0.07).translate(0, 1.0, 0), dark, 0, 0, 0, p); b.rotation.set(0, 0.5, i * Math.PI / 2, 'ZYX'); b.name = 'blade'; }
    const disc = add(new THREE.CircleGeometry(2.0, 40), new THREE.MeshBasicMaterial({ color: '#2b2723', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }), 0, 0, -0.05, p); disc.name = 'disc'; const ring = add(new THREE.RingGeometry(1.82, 1.98, 40), new THREE.MeshBasicMaterial({ color: '#f1b12a', transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }), 0, 0, -0.06, p); ring.name = 'disc';
    add(loft([[-2.0, 0.1, 0.1, 0], [-1.4, 0.55, 0.6, 0, 2.2, 0.8], [0.2, 0.6, 0.62, 0, 2.2, 0.8], [1.9, 0.08, 0.1, 0.15]], 14), yellow, 10.4, -1.75, 0.1, w); add(new THREE.CylinderGeometry(0.07, 0.07, 1.75, 6), metal, 10.4, -0.75, -0.4, w); add(new THREE.CylinderGeometry(0.07, 0.07, 1.75, 6), metal, 10.4, -0.75, 0.6, w);
    const h = new THREE.Group(); h.position.set(0, 4.3, 9.1); h.scale.x = s; g.add(h); add(wing(4.9, 2.2, 1.5, 0.12), yellow, 0, 0, 0, h);
    const gear = new THREE.Group(); gear.name = `gear${L}`; gear.position.set(s * 1.55, -0.7, 0.4); g.add(gear); add(new THREE.CylinderGeometry(0.09, 0.09, 1.3, 8), metal, s * 0.25, -0.6, 0, gear); const wh = add(new THREE.TorusGeometry(0.42, 0.2, 10, 20).rotateY(Math.PI / 2), dark, s * 0.38, -1.35, 0, gear); void wh;
    const door = add(new THREE.BoxGeometry(1.0, 0.06, 2.6).translate(s * 0.5, 0, 0), belly, 0, -1.78, -1.6, g, `door${L}`); void door;
  }
  const oc = document.createElement('canvas'); oc.width = 64; oc.height = 128; const ox = oc.getContext('2d'), og = ox.createLinearGradient(0, 0, 0, 128); og.addColorStop(0, 'rgba(18,12,8,.9)'); og.addColorStop(1, 'rgba(18,12,8,0)'); ox.fillStyle = og; for (let i = 0; i < 26; i++) ox.fillRect(10 + Math.random() * 40, Math.random() * 14, 2 + Math.random() * 8, 60 + Math.random() * 60); const oil = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(oc), transparent: true, opacity: 0.62, depthWrite: false, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -3 });
  for (const s of [-1, 1]) for (const q of [-1.15, 1.15]) add(new THREE.PlaneGeometry(1.5, 2.7).rotateX(-Math.PI / 2 + 0.13), oil, s * 4.5 + q, 2.68, 0.25);
  const nose = new THREE.Group(); nose.name = 'gearN'; nose.position.set(0, -1.2, -7.4); g.add(nose); add(new THREE.CylinderGeometry(0.07, 0.07, 1.0, 8), metal, 0, -0.35, 0, nose); add(new THREE.TorusGeometry(0.3, 0.14, 8, 18).rotateY(Math.PI / 2), dark, 0, -1.05, 0, nose);
  add(wing(4.6, 3.9, 2.0, 0.13, { vertical: true, sweep: 1.7 }), yellow, 0, 1.6, 8.0); add(wing(1.2, 2.3, 1.7, 0.13, { vertical: true, sweep: 0.4 }), red, 0, 6.15, 9.62);
  add(new THREE.BoxGeometry(0.12, 4.0, 1.05).translate(0, 2.0, 0.5), red, 0, 1.9, 9.95, g, 'rudder'); add(new THREE.BoxGeometry(9.0, 0.1, 0.75).translate(0, 0, 0.37), red, 0, 4.3, 10.35, g, 'elevator'); add(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 5), dark, 0.4, 2.9, -2.6);
  // The number on both sides.
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.font = '900 112px Arial'; x.textAlign = 'center'; x.lineWidth = 12; x.strokeStyle = '#f6ead2'; x.strokeText('37', 128, 104); x.fillStyle = '#2a1a12'; x.fillText('37', 128, 104); const num = new THREE.CanvasTexture(c); num.colorSpace = THREE.SRGBColorSpace; for (const s of [-1, 1]) { const o = add(new THREE.PlaneGeometry(3.0, 1.5), new THREE.MeshStandardMaterial({ map: num, transparent: true, roughness: 0.6, envMap: env, polygonOffset: true, polygonOffsetFactor: -2 }), s * 1.2, 0.95, 4.1); o.rotation.y = s * (Math.PI / 2 + 0.11); }
  g.traverse((o) => { if (o.isMesh && o.parent.scale.x < 0) { o.material = o.material.clone(); o.material.side = THREE.DoubleSide; } });
  return g;
}
export function rig(g) {
  const n = {}; for (const k of ['propL', 'propR', 'rudder', 'elevator', 'aileronL', 'aileronR', 'flapL', 'flapR', 'doorL', 'doorR', 'gearL', 'gearR', 'gearN', 'wingtipL', 'wingtipR']) n[k] = g.getObjectByName(k); let gear = 1, door = 0; void V3;
  return { pose(s, input, dt) { const fast = s.throttle > 0.12, e = (v, to, k) => v + (to - v) * Math.min(1, dt * k); for (const [p, d] of [[n.propL, 1], [n.propR, -1]]) { if (!p) continue; p.rotation.z += d * dt * (6 + 50 * s.throttle); for (const o of p.children) { if (o.name === 'disc') o.visible = fast; if (o.name === 'blade') o.visible = !fast; } }
    const x = s.stick.x, y = s.stick.y; if (n.aileronL) n.aileronL.rotation.x = -x * 0.4; if (n.aileronR) n.aileronR.rotation.x = x * 0.4; if (n.elevator) n.elevator.rotation.x = -y * 0.38; if (n.rudder) n.rudder.rotation.y = -x * 0.25; for (const f of [n.flapL, n.flapR]) if (f) f.rotation.x = 0.55 * s.brake;
    gear = e(gear, s.mode === 'ground' || (s.agl < 40 && input.brake && !s.wet && s.y > 6) ? 1 : 0, 2.5); for (const k of ['gearL', 'gearR', 'gearN']) if (n[k]) { n[k].scale.setScalar(Math.max(0.001, gear)); n[k].visible = gear > 0.03; } door = e(door, s.dropping ? 1 : 0, 14); if (n.doorL) n.doorL.rotation.z = door * 1.25; if (n.doorR) n.doorR.rotation.z = -door * 1.25; if (n.wingtipL) n.wingtipL.visible = s.wingL > 0.8; if (n.wingtipR) n.wingtipR.visible = s.wingR > 0.8; } };
}
