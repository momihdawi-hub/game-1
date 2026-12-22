// The first playable core: one island, one plane, one fire.
import * as THREE from 'three';
import { loadLand, ground, STRIP, TOWN } from './land.js';
import { newPlane, fly, axes, PLANE, stallSpeed } from './flight.js';
import { createFire } from './fire.js';
import { sky, clouds, uniforms, SUN } from './light.js';
import { land, sea, forest, town, fireMap } from './island.js';
import { bomber, rig } from './bomber.js';
import { createFx } from './fx.js';
import { createWater, buoys } from './water.js';
import { level, lanes as findLanes, nearest } from './levels.js';
import { createView } from './view.js';
import { createControls } from './controls.js';
import { createAudio } from './audio.js';

const $ = (id) => document.getElementById(id), query = new URLSearchParams(location.search), store = { get(k, d) { try { return JSON.parse(localStorage.getItem('fire-flight') || '{}')[k] ?? d; } catch { return d; } }, set(k, v) { try { const o = JSON.parse(localStorage.getItem('fire-flight') || '{}'); o[k] = v; localStorage.setItem('fire-flight', JSON.stringify(o)); } catch { /* private mode */ } } };
const opt = { mode: store.get('mode', 'aim'), invert: store.get('invert', false) };
let water, lanes, L, goal, alive = null, renderer, scene, cam, view, model, pose, fx, controls, sound, trees, homes, paint, s, fire, state = 'load', last = 0, seed = +query.get('fire') || store.get('fire', 1), told = {}, score, scale = 1, slow = 0, mapDue = 0, sayFor = 0, smoke = 0, near = 0, input = { x: 0, y: 0 };

function start() {
  renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.info.autoReset = true;
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(62, 1, 0.5, 40000); view = createView(cam);
  const dome = sky(); scene.add(dome, clouds()); const env = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); es.add(sky()); const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#3aa9b8' })); floor.position.y = -8; es.add(floor); const envMap = env.fromScene(es, 0.02, 0.1, 500).texture;
  model = bomber(envMap); pose = rig(model); model.rotation.order = 'YXZ'; scene.add(model); const sun = new THREE.DirectionalLight('#fff0cf', 2.5); sun.position.copy(SUN).multiplyScalar(100); scene.add(sun, sun.target, new THREE.HemisphereLight('#fff3dc', '#c9b98a', 1.55));
  scene.add(land(), sea()); trees = forest(query.has('few') ? 2500 : 7500); scene.add(trees.group); fx = createFx(); scene.add(fx.mesh); lanes = findLanes(); scene.add(buoys(lanes)); water = createWater(); scene.add(water.group); import('./life.js').then((m) => m.life(scene, lanes)).then((f) => { alive = f; }).catch((e) => console.warn('extras', e.message)); controls = createControls($('play')); controls.set(opt); sound = createAudio();
  addEventListener('resize', size); size(); reset(); options();
  $('go').onclick = () => { sound.wake(); if (state === 'pause') go(); else { if (state === 'end') { reset(); menu(`Fire ${seed}`, L.tell, 'Fly'); state = 'menu'; view.cut(); return; } go(); } }; $('stop').onclick = pause; document.addEventListener('visibilitychange', () => document.hidden && pause());
  $('o1').onclick = () => { opt.mode = opt.mode === 'aim' ? 'ace' : 'aim'; store.set('mode', opt.mode); options(); }; $('o2').onclick = () => { opt.invert = !opt.invert; store.set('invert', opt.invert); controls.set(opt); options(); };
  menu('Fire Flight', L.tell, 'Fly', [['FIRE', seed]]); state = 'menu'; renderer.setAnimationLoop(query.has('hold') ? null : frame);
}
function options() { $('mo').hidden = false; $('o1').textContent = opt.mode === 'aim' ? 'Control: Standard' : 'Control: Ace'; $('o2').textContent = opt.invert ? 'Thumb up: climb' : 'Thumb up: dive'; }
function menu(t, p, b, stats = []) { $('menu').hidden = false; $('mt').textContent = t; $('mp').textContent = p; $('go').textContent = b; $('go').hidden = false; $('ms').innerHTML = stats.map(([k, v]) => `<div class="box"><small>${k}</small><b>${v}</b></div>`).join(''); $('hud').hidden = true; controls?.show(false); }
function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * scale); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
function reset() {
  L = level(seed); const a = seed * 2.4 + 0.6; fire = createFire({ seed, wind: { x: Math.cos(a) * L.wind, z: Math.sin(a) * L.wind }, starts: L.starts, rate: L.rate, last: L.last, size: L.size, soft: seed < 6 }); fire.help = L.help; goal = null; if (homes) { scene.remove(homes.mesh); homes.mesh.geometry.dispose(); homes.mesh.material.dispose(); } homes = town(fire.town); scene.add(homes.mesh); paint = fireMap(fire); paint(); homes.update(); fx.clear();
  const h = STRIP.heading; s = newPlane({ x: STRIP.x + Math.sin(h) * 285, z: STRIP.z + Math.cos(h) * 285, heading: h }); if (L.air) { const l = lanes[0], e = Math.hypot(l.x + l.dx * 900 - TOWN.x, l.z + l.dz * 900 - TOWN.z) > Math.hypot(l.x - l.dx * 900 - TOWN.x, l.z - l.dz * 900 - TOWN.z) ? 1 : -1, d = l.L / 2 + 620; s = newPlane({ x: l.x + l.dx * e * d, z: l.z + l.dz * e * d, y: 62, heading: Math.atan2(l.dx * e, l.dz * e), speed: 64 }); s.airTime = 9; } score = { drops: 0, killed: 0, now: 0, best: 0, low: 0, t: 0 }; told = {}; view.cut(); smoke = 0;
  for (let i = 0; i < L.warm * 10; i++) { fire.update(0.1); fx.fire(fire, cam.position, 0.1); if (i % 4 === 0) fx.update(0.1, cam.position, { x: 0, y: 0, z: 0 }, fire.wind); } fire.events.length = 0;
}
function go() { state = 'fly'; $('menu').hidden = true; $('hud').hidden = false; controls.show(true); last = 0; if (L.air && score.t < 1) say('Follow WATER and go down between the buoys', 5); if (s.mode === 'ground' && s.speed < 2) say(opt.invert ? 'Full power. Push up to lift off.' : 'Full power. Pull down to lift off.', 4); }
function pause() { if (state !== 'fly') return; state = 'pause'; sound.quiet(); menu('Paused', 'The fire waits. This once.', 'Keep flying'); }
function say(t, secs = 2.6, bad = false) { const e = $('say'); e.textContent = t; e.className = bad ? 'on bad' : 'on'; sayFor = secs; }
function once(k, t, secs) { if (!told[k]) { told[k] = 1; say(t, secs); } }
function finish(kind) {
  state = 'end'; sound.quiet(); const left = fire.town.length - fire.lost, burnt = Math.round(fire.gone / fire.forest * 100), T = `${Math.floor(score.t / 60)}:${String(Math.floor(score.t % 60)).padStart(2, '0')}`, stats = [['TIME', T], ['HOMES', `${left}/${fire.town.length}`], ['FOREST LOST', `${burnt}%`], ['DROPS', score.drops], ['BEST DROP', score.best]];
  setTimeout(() => { if (state !== 'end') return; if (kind === 'out') { seed++; store.set('fire', seed); sound.play('win'); menu('Fire out', left === fire.town.length ? 'Every home still stands.' : `${fire.lost} homes were lost.`, 'Next fire', stats); } else { menu(kind === 'town' ? 'The town is gone' : 'Plane down', kind === 'town' ? 'Go for the flames nearest the houses first.' : 'The island needs you back up there.', 'Try again', stats); } }, kind === 'out' ? 1800 : 2600);
}

function happen(e) {
  if (e.type === 'full') { say('FULL! Pull up and find the fire', 2.6); sound.play('pickup'); } else if (e.type === 'liftoff') { sound.play('takeoff'); once('sea', 'Go low over the sea to fill the tank', 5); } else if (e.type === 'sea') { fx.burst(s.x, 0.5, s.z, 12); if (e.sink > 7.5) say('Too steep!', 1.5, true); sound.play(e.sink > 7 ? 'land-hard' : 'splash'); }
  else if (e.type === 'scrape' || e.type === 'ground') { fx.burst(s.x, s.y - 2, s.z, 8); sound.play('bump'); navigator.vibrate?.(40); if (s.health < 0.4) say('She will not take another one', 2, true); } else if (e.type === 'touch') { fx.burst(s.x, s.y - 2.4, s.z, 6); sound.play(e.sink > 4 ? 'land-hard' : 'land-soft'); if (!e.sink || e.sink < 2.5) say('Smooth landing', 2); } else if (e.type === 'stopped' && s.health < 1) { s.health = 1; s.wingL = s.wingR = 1; say('Patched up. Off you go.', 2.5); } else if (e.type === 'crash') { fx.burst(s.x, s.y, s.z, 26, ground(s.x, s.z) > 0); fx.burst(s.x, s.y, s.z, 14); sound.play('land-hard'); model.visible = false; finish('down'); }
}
function step(dt) {
  uniforms.uTime.value += dt; const flying = state === 'fly' || state === 'end';
  if (state === 'fly') { input = { ...controls.read(), mode: opt.mode, help: opt.mode === 'aim' ? L.help : 0, go: s.mode === 'ground' }; if (window.__pilot) input = { ...input, ...window.__pilot(s, fire) }; if (input.boost && s.mode === 'ground') input.go = true; } else if (state === 'end') input = { x: 0, y: s.over ? 0 : 0.1, mode: 'aim', help: 1 };
  if (flying) {
    const had = s.water; fly(s, input, dt, fire.air); model.visible = s.mode !== 'wreck'; for (const e of s.events.splice(0)) happen(e);
    const ax = axes(s); if (had > s.water) { if (!score.open) { score.open = true; score.drops++; score.now = 0; } const v = { x: s.dir.x * s.speed, y: s.dir.y * s.speed - 3, z: s.dir.z * s.speed }, n = 3, kg = (had - s.water) / n; for (let i = 0; i < n; i++) fire.release({ x: s.x - ax.f.x * i * 1.5, y: s.y - 2, z: s.z - ax.f.z * i * 1.5 }, v, kg); fx.drop(s, v, dt); } else if (score.open && !fire.parcels.length) { score.open = false; score.best = Math.max(score.best, score.now); if (score.now > 14) say(`Perfect drop! ${score.now}`, 2.4); else if (score.now > 6) say(`Good drop ${score.now}`, 2); else if (score.now < 1) say('Missed. Wait for the yellow ring.', 2.2, true); }
    if (s.wet || s.scooping || (s.y < 6 && ground(s.x, s.z) < -0.4)) fx.skim(s, ax, dt, s.wet || s.scooping ? 1 : 0.3); if (s.health < 0.75) fx.trail(s, ax, (0.75 - s.health) * 1.6);
    for (const h of fire.update(dt)) { score.now += h.killed; score.killed += h.killed; if (Math.hypot(h.x - s.x, h.z - s.z) < 2600) fx.land(h); }
    for (const e of fire.events.splice(0)) { if (e.type === 'danger') once('danger', 'Homes in danger!', 3); if (e.type === 'house') { say('A home is lost', 2.5, true); sound.play('land-hard'); } if (e.type === 'spark') once('spark', 'Sparks! A new fire has started.', 3); }
    if (state === 'fly') { score.t += dt; if (s.water > 4000 && s.agl > 25) once('drop', 'When the ring turns yellow: DROP', 5); if (!fire.burning.size && !fire.parcels.length) finish('out'); else if (fire.lost >= fire.town.length * 0.6) finish('town'); }
  }
  // Drawing.
  water.update(s, axes(s), flying ? dt : 0); const mark = water.aim(s, fire, state === 'fly' && s.water > 600 && s.mode === 'air' && s.agl > 4); controls.buttons.drop.classList.toggle('now', !!(mark && mark.hot)); alive?.(uniforms.uTime.value);
  const ax = axes(s); model.position.set(s.x, s.y, s.z); m4.makeBasis(v3.set(ax.r.x, ax.r.y, ax.r.z), v4.set(ax.u.x, ax.u.y, ax.u.z), v5.set(-ax.f.x, -ax.f.y, -ax.f.z)); model.quaternion.setFromRotationMatrix(m4); pose.pose(s, input, flying ? dt : dt * 0.2);
  view.update(s, dt, { mode: state === 'menu' ? 'show' : s.mode === 'wreck' ? 'over' : 'fly' }); uniforms.uEye.value.copy(cam.position); uniforms.uPlane.value.set(s.x, s.y, s.z, 1); uniforms.uPlaneDir.value.set(ax.f.x, ax.f.z).normalize();
  let thick = 0; near = 0; const k = fire.at(cam.position.x - fire.wind.x * 5, cam.position.z - fire.wind.z * 5); if (k >= 0) for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) thick += fire.heat[k + a + b * 176] || 0; near = Math.min(1, thick / 14) * Math.max(0, 1 - s.agl / 400); smoke += (Math.min(0.75, near) - smoke) * Math.min(1, dt * 1.2); uniforms.uSmoke.value = smoke;
  fx.fire(fire, cam.position, dt); cam.getWorldDirection(v3); fx.update(dt, cam.position, v3, fire.wind); trees.update(cam.position); if ((mapDue -= dt) < 0) { mapDue = 0.2; paint(); homes.update(); }
  if (state === 'fly') { hud(dt); sound.fly(s, near); } if (!window.__sky.nodraw) renderer.render(scene, cam);
}
const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), v5 = new THREE.Vector3(), shown = {};
const text = (id, v) => { if (shown[id] !== v) { shown[id] = v; $(id).textContent = v; } };
function hud(dt) {
  text('hf', fire.burning.size); text('hh', fire.town.length - fire.lost); text('hs', Math.round(s.speed * 3.6 / 5) * 5); text('ha', Math.max(0, Math.round(s.agl))); controls.buttons.drop.style.setProperty('--tank', `${s.water / PLANE.tank * 100}%`); $('hurt').style.opacity = Math.max(0, (0.5 - s.health) * 0.9) + s.shake * 0.35;
  if (sayFor > 0 && (sayFor -= dt) <= 0) $('say').className = ''; if (s.mode === 'air' && s.stalled > 0.7 && !s.wet) say('STALL. Nose down!', 0.6, true);
  // Where to: the sea when empty, the fire nearest the town when loaded.
  if (s.scooping) { say(`FILLING ${Math.round(s.water / PLANE.tank * 100)}%`, 0.4); goal = null; }
  let t = null; if (s.water < 1500 || (s.water < PLANE.tank * 0.98 && (s.wet || s.scooping))) { if (!goal || Math.hypot(goal.x - s.x, goal.z - s.z) < 150) goal = nearest(lanes, s); const over = lanes.some((l) => { const a = s.x - l.x, c = s.z - l.z; return Math.abs(a * l.dx + c * l.dz) < l.L / 2 && Math.abs(a * l.dz - c * l.dx) < 60; }); if (over && s.y < 40 && !s.wet && !s.scooping) say('Down to the water', 0.4); t = over ? null : { x: goal.x, y: 6, z: goal.z, sea: 1 }; if (over) hold.p = null; }
  else { goal = null; let best = 1e9; for (const k of fire.burning) { const p = fire.mid(k), c = Math.hypot(p.x - TOWN.x, p.z - TOWN.z) + Math.hypot(p.x - s.x, p.z - s.z) * 0.3; if (c < best) { best = c; t = { ...p, y: fire.high[k] + 30 }; } } }
  const e = $('mark'); if (t && (hold.t = (hold.t || 0) - dt) < 0) { hold.t = t.sea ? 1.5 : 0.7; hold.p = t; } const p = hold.p; if (!p) { e.hidden = true; return; } v3.set(p.x, p.y, p.z).project(cam); const back = v3.z > 1; let x = back ? -v3.x : v3.x, y = back ? -v3.y : v3.y; const m = Math.max(Math.abs(x) / 0.80, y > 0 ? y / 0.55 : -y / 0.18); if (m > 1 || back) { const f = 1 / Math.max(m, 0.01); x *= f; y *= f; } e.hidden = false; e.className = p.sea ? 'sea' : ''; e.style.transform = `translate(${(x + 1) / 2 * innerWidth}px,${(1 - y) / 2 * innerHeight}px)`; const d = Math.hypot(p.x - s.x, p.z - s.z); e.lastChild.innerHTML = (p.sea ? 'WATER<br>' : 'FIRE<br>') + (d > 950 ? `${(d / 1000).toFixed(1)} km` : `${Math.round(d / 50) * 50} m`);
}
const hold = {};
function frame(now) { const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60; const raw = last ? now - last : 16; last = now; step(state === 'pause' ? 0.0001 : dt); slow = slow * 0.97 + raw * 0.03; if (slow > 27 && scale > 0.72 && now > 4000) { scale -= 0.12; slow = 17; size(); } }
window.__sky = { step, lanes: () => lanes, nearest, g: ground, TOWN, get s() { return s; }, get fire() { return fire; }, get state() { return state; }, get score() { return score; }, get info() { return renderer.info.render; }, get cam() { return cam; }, go, stallSpeed, fx: () => fx };
loadLand().then(() => new Promise((r) => setTimeout(r, 30))).then(start).catch((e) => { console.error(e); $('mp').textContent = navigator.onLine === false ? 'You are offline. Connect and try again.' : 'The island did not load. Try again.'; $('go').textContent = 'Try again'; $('go').hidden = false; $('go').onclick = () => location.reload(); });
