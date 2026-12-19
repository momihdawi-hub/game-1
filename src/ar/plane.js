// The plane of the main game, made 28 cm wide. Order: the real content, the example, a simple shape.
import * as THREE from 'three';
import { WINGSPAN } from './rules.js';

const FALLBACK = { body: '#FFE34D', accent: '#244DE8', runway: '#172044', guide: '#52F5BF', warning: '#FF6558', cream: '#FFF3DC', white: '#FFFDF7', glass: '#7FD0F2', flame: '#FF9A3D', rubber: '#3A3F55' };
const TYPES = ['firefighter', 'glider', 'jet'], ROOTS = ['../../content/', '../../docs/v3/example/'];
const first = async (paths) => { for (const p of paths) try { return await import(p); } catch {} return null; };

// The plane chosen in the main game.
function chosen() {
  let t = new URLSearchParams(location.search).get('plane');
  try { t ||= JSON.parse(localStorage.getItem('toy-plane-v3'))?.plane; } catch {}
  return TYPES.includes(t) ? t : TYPES[0];
}

function simple(T, mat) {
  const g = new T.Group(), put = (geo, c, x, y, z) => { const m = new T.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  put(new T.CapsuleGeometry(0.15, 0.6, 4, 12).rotateX(Math.PI / 2), 'body', 0, 0, 0); put(new T.SphereGeometry(0.11, 10, 8), 'glass', 0, 0.12, -0.12);
  put(new T.BoxGeometry(0.9, 0.05, 0.25), 'body', 0, 0, -0.05); for (const s of [-1, 1]) put(new T.BoxGeometry(0.2, 0.05, 0.25), 'accent', s * 0.55, 0, -0.05);
  put(new T.BoxGeometry(0.5, 0.04, 0.14), 'accent', 0, 0.04, 0.4); put(new T.BoxGeometry(0.04, 0.26, 0.16), 'accent', 0, 0.16, 0.4);
  put(new T.BoxGeometry(0.4, 0.05, 0.02), 'white', 0, 0, -0.47).name = 'prop';
  return g;
}

export async function loadPlane() {
  const type = chosen(), palette = { ...FALLBACK, ...(await first(ROOTS.map((r) => `${r}palette.js`)))?.PALETTE };
  const made = new Map(), mat = (name) => {
    if (!made.has(name)) made.set(name, new THREE.MeshStandardMaterial({ color: palette[name] || '#ffffff', roughness: name === 'glass' ? 0.15 : 0.5, metalness: 0.02 }));
    return made.get(name);
  };
  const file = await first(ROOTS.map((r) => `${r}planes/${type}.js`));
  let model; try { model = file.build(THREE, mat); } catch { model = simple(THREE, mat); }
  const box = new THREE.Box3().setFromObject(model), k = WINGSPAN / (box.max.x - box.min.x), g = new THREE.Group();
  model.scale.setScalar(k); model.position.y = -0.045 - box.min.y * k;       // wheels just under the point that flies
  g.add(model); g.userData = Object.fromEntries(['prop', 'aileronL', 'aileronR', 'rudder', 'elevator'].map((n) => [n, model.getObjectByName(n)]));
  return g;
}

// A picture of the plane for the first page, so it shows exactly what will fly.
export function portrait(plane, canvas) {
  const w = canvas.clientWidth, h = canvas.clientHeight, r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(2); r.setSize(w, h, false);
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(24, w / h, 0.05, 5), sun = new THREE.DirectionalLight(0xffffff, 2.6); sun.position.set(-1, 2, 1);
  s.add(new THREE.HemisphereLight(0xffffff, 0xffe9c0, 1.7), sun, plane); plane.rotation.set(0.12, 0.65, -0.16, 'YXZ'); c.position.set(0, 0.13, -0.56); c.lookAt(0, 0, 0);
  r.render(s, c); const url = canvas.toDataURL(); s.remove(plane); plane.rotation.set(0, 0, 0); r.dispose(); r.forceContextLoss();
  const img = new Image(); img.alt = ''; img.id = canvas.id; img.src = url; canvas.replaceWith(img);
}
