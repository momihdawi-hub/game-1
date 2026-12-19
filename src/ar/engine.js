// Two ways to look at the world: the phone camera (8th Wall engine) or a made-up flat for a desk.
// Both call onFrame(seconds, cam, tracking). cam = {x, y, z, f} with f the direction the phone looks.
// tracking = {ok, why}: why is 'dark', 'fast', 'plain' (nothing to hold on to) or ''.
import * as THREE from 'three';

const ENGINE = 'https://cdn.jsdelivr.net/npm/@8thwall/engine-binary@1.0.0/dist/';
const PARTS = [['xr.js', 1036695], ['xr-slam.js', 5538007]];   // bytes, for the progress bar
const STALL = 25000;                                            // ms without a new byte
const dir = new THREE.Vector3();
const read = (camera) => { camera.updateMatrixWorld(); camera.getWorldDirection(dir); const p = camera.position; return { x: p.x, y: p.y, z: p.z, f: { x: dir.x, y: dir.y, z: dir.z } }; };

// Show the whole camera picture. Filling a tall phone screen cuts the sides off, which looks zoomed in.
// `aspect` is the long side of the picture over the short side. What is left below belongs to the buttons.
export function fitView(canvas, aspect) {
  const w = innerWidth, h = innerHeight, high = Math.min(h, Math.round(h > w ? w * aspect : w / aspect));
  canvas.style.setProperty('width', `${w}px`, 'important'); canvas.style.setProperty('height', `${high}px`, 'important');
  document.documentElement.style.setProperty('--view', `${high}px`);
  return { w, h: high };
}

// Null when this browser can run AR, otherwise the reason.
export function whyNot() {
  if (!/iPhone|iPad|iPod|Android/i.test(navigator.userAgent) && !navigator.maxTouchPoints) return 'computer';
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) return 'no-camera-here';
  const gl = typeof WebAssembly === 'object' && document.createElement('canvas').getContext('webgl2');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return gl ? null : 'no-ar';
}

// Fetch the engine into the browser's cache first: a script tag alone cannot tell how far it is.
let loading = null;
export const progress = { value: 0 };
export function preload() {
  loading ||= (async () => {
    const got = PARTS.map(() => 0), all = PARTS.reduce((n, p) => n + p[1], 0);
    await Promise.all(PARTS.map(async ([file], i) => {
      const stop = new AbortController(); let timer;
      const alive = () => { clearTimeout(timer); timer = setTimeout(() => stop.abort(), STALL); };
      try {
        alive(); const r = await fetch(ENGINE + file, { signal: stop.signal }); if (!r.ok) throw new Error(r.status);
        for (const body = r.body.getReader(); ;) { const { done, value } = await body.read(); if (done) break; alive(); got[i] += value.length; progress.value = Math.min(0.97, got.reduce((a, b) => a + b) / all); }
      } catch { throw new Error(stop.signal.aborted ? 'engine-timeout' : 'engine-download'); } finally { clearTimeout(timer); }
    }));
  })();
  loading.catch(() => {});
  return loading;
}

async function loadEngine() {
  await preload();
  return window.XR8 || new Promise((done, fail) => {
    const timer = setTimeout(() => fail(new Error('engine-timeout')), STALL);
    window.addEventListener('xrloaded', () => { clearTimeout(timer); progress.value = 1; done(window.XR8); }, { once: true });
    const s = document.createElement('script');             // the engine itself, unmodified, from its own address
    s.src = `${ENGINE}xr.js`; s.async = true; s.crossOrigin = 'anonymous'; s.dataset.preloadChunks = 'slam';
    s.onerror = () => { clearTimeout(timer); fail(new Error('engine-download')); };
    document.head.append(s);
  });
}

// iPhone only shows the motion question straight after a tap, so call this first in the tap.
export async function askMotion() {
  for (const E of [window.DeviceMotionEvent, window.DeviceOrientationEvent]) {
    if (typeof E?.requestPermission !== 'function') continue;
    let answer; try { answer = await E.requestPermission(); } catch { answer = 'denied'; }
    if (answer !== 'granted') throw new Error('motion-denied');
  }
}

// How bright the camera picture is, 0 to 1. Looked at only while tracking is lost.
function lightMeter() {
  const c = document.createElement('canvas'); c.width = c.height = 12; const x = c.getContext('2d', { willReadFrequently: true });
  return (video) => { try { x.drawImage(video, 0, 0, 12, 12); const d = x.getImageData(0, 0, 12, 12).data; let n = 0; for (let i = 0; i < d.length; i += 4) n += d[i] * 0.3 + d[i + 1] * 0.6 + d[i + 2] * 0.1; return n / 144 / 255; } catch { return 1; } };
}

export async function startAR(canvas, { onReady, onFrame, onError, onCamera }) {
  const XR8 = await loadEngine();
  if (XR8.XrDevice && !XR8.XrDevice.isDeviceBrowserCompatible({ allowedDevices: XR8.XrConfig.device().ANY })) throw new Error('no-ar');   // run() would do nothing, without a word
  window.THREE = THREE;                                   // the engine's three.js module reads this
  XR8.XrController.configure({ scale: 'absolute', disableWorldTracking: false });
  let aspect = 4 / 3;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2), v = fitView(canvas, aspect); canvas.width = Math.round(v.w * d); canvas.height = Math.round(v.h * d); };
  const shape = ({ videoWidth: a, videoHeight: b }) => { if (a > 0 && b > 0) { aspect = Math.max(a, b) / Math.min(a, b); size(); } };
  size(); addEventListener('resize', size); addEventListener('orientationchange', () => setTimeout(size, 300));
  canvas.addEventListener('webglcontextlost', () => onError(new Error('stopped')));
  const meter = lightMeter(); let last = 0, xr = null, film = null, bright = 1, look = 0;
  const reason = (text, now) => {
    if (film && now > look) { look = now + 700; bright = meter(film); }
    return bright < 0.12 ? 'dark' : /MOTION/.test(text) ? 'fast' : /TEXTURE|FEATURE/.test(text) ? 'plain' : '';
  };
  XR8.addCameraPipelineModules([
    XR8.GlTextureRenderer.pipelineModule(), XR8.Threejs.pipelineModule(), XR8.XrController.pipelineModule(),
    {
      name: 'plane-game',
      onVideoSizeChange: shape,
      onStart: (e) => {
        shape(e);
        xr = XR8.Threejs.xrScene(); xr.camera.position.set(0, 1.5, 0);
        XR8.XrController.updateCameraProjectionMatrix({ origin: xr.camera.position, facing: xr.camera.quaternion });
        onReady(xr.scene);
      },
      onUpdate: ({ processCpuResult }) => {
        const r = processCpuResult?.reality; if (!xr || !r) return;
        const now = performance.now(), dt = last ? (now - last) / 1000 : 0, ok = r.trackingStatus ? r.trackingStatus === 'NORMAL' : !!r.position; last = now;
        onFrame(dt, read(xr.camera), { ok, why: ok ? '' : reason(String(r.trackingReason), now) });
      },
      onCameraStatusChange: ({ status, video }) => { if (video) film = video; onCamera?.(status); if (status === 'failed') onError(new Error('camera-denied')); },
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
  const s = { x: 0, y: 1.5, z: 1, yaw: 0, pitch: -0.75, keys: {}, tracking: { ok: true, why: '' } };
  addEventListener('keydown', (e) => { s.keys[e.code] = 1; }); addEventListener('keyup', (e) => { s.keys[e.code] = 0; });
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = e; }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { drag = null; });
  addEventListener('pointermove', (e) => { if (drag?.pointerId !== e.pointerId) return; s.yaw -= (e.clientX - drag.clientX) * 0.004; s.pitch = Math.max(-1.45, Math.min(1, s.pitch - (e.clientY - drag.clientY) * 0.004)); drag = e; });
  const pad = document.createElement('div'); pad.id = 'walk'; document.body.append(pad);
  for (const [sign, key, name] of [['▲', 'KeyW', 'Walk forward'], ['◀', 'KeyA', 'Step left'], ['▼', 'KeyS', 'Walk back'], ['▶', 'KeyD', 'Step right']]) {
    const b = document.createElement('button'); b.textContent = sign; b.setAttribute('aria-label', name); pad.append(b);
    b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); s.keys[key] = 1; }; b.onpointerup = b.onpointercancel = () => { s.keys[key] = 0; };
  }
  const step = (dt) => {
    const k = s.keys, fw = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), sd = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), v = 0.9 * dt;
    s.x += (-Math.sin(s.yaw) * fw + Math.cos(s.yaw) * sd) * v; s.z += (-Math.cos(s.yaw) * fw - Math.sin(s.yaw) * sd) * v;
    camera.position.set(s.x, s.y, s.z); camera.rotation.set(s.pitch, s.yaw, 0, 'YXZ');
    onFrame(dt, read(camera), s.tracking);
  };
  const draw = () => { const { w, h } = fitView(canvas, 4 / 3); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.render(scene, camera); };
  onReady(scene);
  let last = 0, hold = false; const loop = (n) => { requestAnimationFrame(loop); if (!hold) step(Math.min(0.05, Math.max(0, n - last) / 1000)); last = n; draw(); }; requestAnimationFrame(loop);
  return { state: s, step, hold: (v) => { hold = v; } };
}
