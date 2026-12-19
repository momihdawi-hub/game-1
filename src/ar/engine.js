// Two ways to look at the world: the phone camera (8th Wall engine) or a made-up flat for a desk.
// Both call onFrame(seconds, cam, tracking). cam = {x, y, z, f} with f the direction the phone looks.
import * as THREE from 'three';

const ENGINE = 'https://cdn.jsdelivr.net/npm/@8thwall/engine-binary@1.0.0/dist/xr.js';
const dir = new THREE.Vector3();
const read = (camera) => { camera.updateMatrixWorld(); camera.getWorldDirection(dir); const p = camera.position; return { x: p.x, y: p.y, z: p.z, f: { x: dir.x, y: dir.y, z: dir.z } }; };

// Show the whole camera picture. Filling a tall phone screen cuts the sides off, which looks zoomed in.
// `aspect` is the long side of the picture over the short side.
export function fitView(canvas, aspect) {
  const w = innerWidth, h = innerHeight, high = Math.min(h, Math.round(h > w ? w * aspect : w / aspect));
  canvas.style.setProperty('width', `${w}px`, 'important'); canvas.style.setProperty('height', `${high}px`, 'important');
  document.documentElement.style.setProperty('--view', `${high}px`);
  return { w, h: high };
}

function loadEngine() {
  return new Promise((done, fail) => {
    if (window.XR8) return done(window.XR8);
    const timer = setTimeout(() => fail(new Error('engine-timeout')), 45000);
    window.addEventListener('xrloaded', () => { clearTimeout(timer); done(window.XR8); }, { once: true });
    const s = document.createElement('script');
    s.src = ENGINE; s.async = true; s.crossOrigin = 'anonymous'; s.dataset.preloadChunks = 'slam';
    s.onerror = () => { clearTimeout(timer); fail(new Error('engine-download')); };
    document.head.append(s);
  });
}

// iPhone only shows the motion question straight after a tap, so call this first in the tap.
export async function askMotion() {
  for (const E of [window.DeviceMotionEvent, window.DeviceOrientationEvent]) {
    if (typeof E?.requestPermission === 'function' && (await E.requestPermission()) !== 'granted') throw new Error('motion-denied');
  }
}

export async function startAR(canvas, { onReady, onFrame, onError }) {
  const XR8 = await loadEngine();
  window.THREE = THREE;                                   // the engine's three.js module reads this
  XR8.XrController.configure({ scale: 'absolute', disableWorldTracking: false });
  let aspect = 4 / 3;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2), v = fitView(canvas, aspect); canvas.width = Math.round(v.w * d); canvas.height = Math.round(v.h * d); };
  const video = ({ videoWidth: a, videoHeight: b }) => { if (a > 0 && b > 0) { aspect = Math.max(a, b) / Math.min(a, b); size(); } };
  size(); addEventListener('resize', size);
  let last = 0, xr = null, tracking = false;
  XR8.addCameraPipelineModules([
    XR8.GlTextureRenderer.pipelineModule(), XR8.Threejs.pipelineModule(), XR8.XrController.pipelineModule(),
    {
      name: 'plane-game',
      onVideoSizeChange: video,
      onStart: (e) => {
        video(e);
        xr = XR8.Threejs.xrScene(); xr.camera.position.set(0, 1.5, 0);
        XR8.XrController.updateCameraProjectionMatrix({ origin: xr.camera.position, facing: xr.camera.quaternion });
        onReady(xr.scene);
      },
      onUpdate: ({ processCpuResult }) => {
        const r = processCpuResult?.reality; if (!xr || !r) return;
        tracking = r.trackingStatus ? r.trackingStatus === 'NORMAL' : !!r.position;
        const now = performance.now(), dt = last ? (now - last) / 1000 : 0; last = now;
        onFrame(dt, read(xr.camera), tracking);
      },
      onCameraStatusChange: ({ status }) => { if (status === 'failed') onError(new Error('camera-denied')); },
      onException: (e) => onError(e instanceof Error ? e : new Error(String(e))),
    },
  ]);
  XR8.run({ canvas, allowedDevices: XR8.XrConfig.device().ANY });
}

export function startSim(canvas, { onReady, onFrame }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(66, 1, 0.02, 60);
  scene.background = new THREE.Color(0xd9e3ea);
  const box = (w, h, d, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c })); m.position.set(x, y, z); scene.add(m); };
  box(9, 0.02, 13, 0, -0.011, -4, 0xb98a5e); for (let i = -8; i < 9; i++) box(0.012, 0.001, 13, i * 0.5, 0, -4, 0x9c7048);
  box(3.6, 2.4, 0.12, -2.4, 1.2, -4, 0xf2eadb); box(3.6, 2.4, 0.12, 2.4, 1.2, -4, 0xf2eadb);
  box(0.9, 0.42, 2, -2.6, 0.21, -1.4, 0x56708f); box(0.25, 0.8, 2, -3.1, 0.4, -1.4, 0x48607c); box(1.5, 0.7, 0.8, 2.4, 0.35, -6.8, 0x8a5a3a);
  const s = { x: 0, y: 1.5, z: 1, yaw: 0, pitch: -0.75, keys: {} };
  addEventListener('keydown', (e) => { s.keys[e.code] = 1; }); addEventListener('keyup', (e) => { s.keys[e.code] = 0; });
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = e; }); addEventListener('pointerup', () => { drag = null; });
  addEventListener('pointermove', (e) => { if (!drag) return; s.yaw -= (e.clientX - drag.clientX) * 0.004; s.pitch = Math.max(-1.45, Math.min(1, s.pitch - (e.clientY - drag.clientY) * 0.004)); drag = e; });
  const step = (dt) => {
    const k = s.keys, fw = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), sd = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), v = 0.9 * dt;
    s.x += (-Math.sin(s.yaw) * fw + Math.cos(s.yaw) * sd) * v; s.z += (-Math.cos(s.yaw) * fw - Math.sin(s.yaw) * sd) * v;
    s.y = Math.max(0.35, Math.min(1.7, s.y + ((k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0)) * 0.18 * dt * (k.ShiftLeft ? 6 : 1)));
    camera.position.set(s.x, s.y, s.z); camera.rotation.set(s.pitch, s.yaw, 0, 'YXZ');
    onFrame(dt, read(camera), true);
  };
  const draw = () => { const { w, h } = fitView(canvas, 4 / 3); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.render(scene, camera); };
  onReady(scene);
  let last = 0, hold = false; const loop = (n) => { requestAnimationFrame(loop); if (!hold) step(Math.min(0.05, (n - last) / 1000)); last = n; draw(); }; requestAnimationFrame(loop);
  return { state: s, step, hold: (v) => { hold = v; } };
}
