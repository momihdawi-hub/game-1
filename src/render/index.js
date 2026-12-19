// The picture: renderer, light, materials, detail that follows the phone, and the effects.
import { lightHouse, MOODS, SUN } from './light.js';
import { createStepper, LEVELS } from './quality.js';
import { createEffects } from './effects.js';

const FIRST = { wood: '#D9A066', tiles: '#F4E3C8', rug: '#D78467', wallpaper: '#FFF3DC', grass: '#9BD873', sky: '#BDE6FB' };   // until the picture has arrived
const PLANE = ['body', 'accent'], WET = ['water'], SMOOTH = { porcelain: 0.35, tile: 0.4, steel: 0.5, glass: 0.6, brass: 0.35, runway: 0.12, floorwood: 0.45 };
const GIVE = 4000, RANGE = 36;                                  // half the width of the square that has shadows

/** `onLost()` is called only when the phone took the graphics away and did not give them back within a few seconds. */
export function createRender({ THREE, canvas, palette = {}, quality = 'auto', textures = 'art/textures/', onLost = null }) {
  const now = new THREE.Color(), shared = {
    uSun: { value: new THREE.Color() }, uKey: { value: new THREE.Color() }, uSky: { value: new THREE.Color() }, uGround: { value: new THREE.Color() }, uTime: { value: 0 },
    uLampAt: { value: [new THREE.Vector3(), new THREE.Vector3()] }, uLampHue: { value: [new THREE.Color(0), new THREE.Color(0)] },      // a fire near the plane, the room's lamp
    uPlane: { value: new THREE.Vector4() }, uPose: { value: new THREE.Vector4(0, 1, 1, 0) },          // x y z strength; sin, cos of heading, width when banked, ground
  };
  lightHouse(THREE, shared);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.CustomToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 1, 0.2, 900);
  scene.background = new THREE.Color('#CDEBFA'); scene.fog = new THREE.FogExp2('#FFE6C4', 0.002);

  // The sun only draws shadows here; its light is worked out in light.js. Furniture casts, the plane does not: its shadow is straight below it.
  const sun = new THREE.DirectionalLight('#ffffff', 1), cam = sun.shadow.camera; scene.add(sun, sun.target);
  sun.castShadow = true; Object.assign(cam, { left: -RANGE, right: RANGE, top: RANGE, bottom: -RANGE, near: 1, far: 150 }); cam.updateProjectionMatrix();
  sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.3; sun.shadow.radius = 2.6; sun.shadow.intensity = 0.9;
  const last = new THREE.Vector3(1e9, 0, 0); let shadowAge = 99, kids = 0, open = -1, house = null;
  function shadows(dt, at) {
    house ??= scene.getObjectByName('house'); let seen = 0; if (house) for (const g of house.children) seen = seen * 2 + (g.visible ? 1 : 0);
    shadowAge += dt; const moved = Math.hypot(at.x - last.x, at.z - last.z);
    if (moved < 10 && shadowAge < 20 && seen === open && kids === scene.children.length) return;
    if (kids !== scene.children.length) for (const o of scene.children) if (o.name !== 'house') o.traverse((q) => { if (q.isMesh) q.castShadow = false; });       // this map is drawn now and then: only what stands still may be in it
    kids = scene.children.length; shadowAge = 0; open = seen;
    if (moved >= 10) { last.set(Math.round(at.x / 4) * 4, 8, Math.round(at.z / 4) * 4); sun.target.position.copy(last); sun.position.set(last.x + SUN[0] * 75, last.y + SUN[1] * 75, last.z + SUN[2] * 75); }
    renderer.shadowMap.needsUpdate = true;
  }

  // ---------- materials ----------
  const mats = new Map(), files = new Map(), loader = new THREE.TextureLoader();
  function mat(name) {
    if (!mats.has(name)) {
      if (!palette[name]) console.warn(`Render: no colour called ${name}`);
      const m = new THREE.MeshLambertMaterial({ color: palette[name] || palette.cream || '#FFF3DC', shadowSide: THREE.FrontSide }); m.name = name;
      m.userData = { rim: PLANE.includes(name) ? 0.75 : 0.3, gloss: WET.includes(name) ? 0.9 : PLANE.includes(name) ? 0.1 : SMOOTH[name] || 0 };
      if (WET.includes(name)) m.defines = { ...m.defines, WAVES: 1 };
      mats.set(name, m);
    }
    return mats.get(name);
  }
  function surface(file, repeat = 1) {
    if (palette[file]) return mat(file);
    const key = `${file}|${repeat}`; if (files.has(key)) return files.get(key);
    const base = String(file).replace(/\.\w+$/, ''), c = now.set(FIRST[base] || palette.cream || '#FFF3DC').getHex(THREE.SRGBColorSpace);
    const dot = new THREE.DataTexture(new Uint8Array([c >> 16, (c >> 8) & 255, c & 255, 255]), 1, 1); dot.colorSpace = THREE.SRGBColorSpace; dot.needsUpdate = true;
    const m = new THREE.MeshLambertMaterial({ map: dot, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 });
    m.name = base; m.userData = { rim: 0, gloss: { wood: 0.4, tiles: 0.45 }[base] || 0 }; files.set(key, m);       // the offset lets a picture frame or a rug that just touches it win
    loader.load(textures + (/\.\w+$/.test(file) ? file : `${file}.webp`), (t) => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(repeat); t.anisotropy = 4; m.map = t; dot.dispose(); }, undefined, () => console.warn(`Render: picture ${file} is missing`));
    return m;
  }

  // ---------- the mood of a room ----------
  const mood = { to: MOODS.living, exposure: 1.05, air: 1, lamp: 0 }, hue = (v, [c, k], a) => v.lerp(now.set(c).multiplyScalar(k), a), lampHue = shared.uLampHue.value[1], lampAt = shared.uLampAt.value[1];
  let room = '';
  function blend(a) {
    const m = mood.to; hue(shared.uSun.value, m.sun, a); hue(shared.uKey.value, m.key, a); hue(shared.uSky.value, m.sky, a); hue(shared.uGround.value, m.ground, a);
    scene.fog.color.lerp(now.set(m.fog[0]), a); scene.fog.density += (m.fog[1] - scene.fog.density) * a; mood.exposure += (m.exposure - mood.exposure) * a; mood.air += (m.air - mood.air) * a;
    if (m.lamp) { lampAt.set(m.lamp[2], m.lamp[3], m.lamp[4]); hue(lampHue, m.lamp, a); } else lampHue.lerp(now.set(0), a);
    renderer.toneMappingExposure = mood.exposure;
  }
  /** Call as often as you like. The first call, and `cut`, change at once. */
  function setRoom(id, cut = false) { if (!MOODS[id] || id === room) return; const first = !room; room = id; mood.to = MOODS[id]; if (first || cut) blend(1); }
  blend(1);

  // ---------- size and detail ----------
  let wide = 0, high = 0, ratio = 0, lost = false, mode = quality, stepper = createStepper(1), level = 1, stamp = 0, frame = 0;
  if (!canvas.style.width) Object.assign(canvas.style, { width: '100%', height: '100%', display: 'block' });
  function detail() {
    level = mode === 'low' ? 3 : mode === 'high' ? 0 : stepper.level; const L = LEVELS[level];
    if (sun.shadow.mapSize.x !== L.shadow) { sun.shadow.mapSize.set(L.shadow, L.shadow); sun.shadow.radius = L.shadow > 600 ? 2.6 : 1.6; sun.shadow.map?.depthTexture?.dispose(); sun.shadow.map?.dispose(); sun.shadow.map = null; shadowAge = 99; }
    ratio = Math.min(globalThis.devicePixelRatio || 1, L.ratio); effects.air(L.air); resize(true);
  }
  function resize(force = false) {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; if (!w || !h || (force !== true && w === wide && h === high)) return;
    wide = w; high = h; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  const watch = globalThis.ResizeObserver ? new ResizeObserver(() => { turned = true; }) : null; let turned = false; watch?.observe(canvas);
  const turn = () => { turned = true; }; addEventListener('resize', turn); addEventListener('orientationchange', turn);

  const gone = (e) => { e.preventDefault(); lost = true; count(); }, count = () => { clearTimeout(wait); if (lost && !document.hidden) wait = setTimeout(() => { if (lost) onLost?.(); }, GIVE); }, back = () => { lost = false; clearTimeout(wait); shadowAge = 99; sun.shadow.map = null; detail(); }; let wait = 0;
  document.addEventListener('visibilitychange', count); canvas.addEventListener('webglcontextlost', gone); canvas.addEventListener('webglcontextrestored', back);

  const effects = createEffects({ THREE, scene, palette, shared });
  detail();

  /** dt: seconds of the game's clock. Detail follows the real clock. */
  function render(dt) {
    const t = performance.now(), real = stamp ? (t - stamp) / 1000 : 0; dt ??= real; stamp = t; if (lost) return;
    if (turned) { turned = false; resize(); }               // in the same frame as the picture, so nothing blinks
    if (mode === 'auto' && !document.hidden && stepper.feed(real)) detail();
    const step = Math.min(dt, 0.1); blend(1 - Math.exp(-step / 0.55)); shared.uTime.value = (shared.uTime.value + step) % 600;
    effects.light(mood, camera); shadows(step, effects.focus || camera.position);
    renderer.render(scene, camera); frame = performance.now() - t;
  }
  return {
    renderer, scene, camera, mat, surface, resize, render, setRoom, effects,
    setQuality(v) { mode = ['low', 'high'].includes(v) ? v : 'auto'; stepper = createStepper(1); detail(); }, get quality() { return mode; }, get lost() { return lost; },
    stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, ms: frame, mean: stepper.mean, level, ratio, lost, room }),
    /** Where the room's lamp stands, if not where light.js thinks. */
    lamp(p) { lampAt.copy(p); },
    /** Makes every shader before the first frame, so nothing stutters on the runway. */
    async warm() { effects.warm(true); try { await (renderer.compileAsync?.(scene, camera) ?? renderer.compile(scene, camera)); } finally { effects.warm(false); } },
    dispose() { clearTimeout(wait); document.removeEventListener('visibilitychange', count); watch?.disconnect(); removeEventListener('resize', turn); removeEventListener('orientationchange', turn); canvas.removeEventListener('webglcontextlost', gone); canvas.removeEventListener('webglcontextrestored', back); effects.dispose(); mats.forEach((m) => m.dispose()); files.forEach((m) => { m.map?.dispose(); m.dispose(); }); renderer.dispose(); },
  };
}
