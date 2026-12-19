// Joins all parts: loading, screens, the loop. The rules of a flight are in session.js.
import * as THREE from 'three';
import { loadContent } from './world/content.js';
import { createWorld } from './world/index.js';
import { createRender } from './render/index.js';
import { createChase } from './camera/index.js';
import { createInput } from './input/index.js';
import { createProgress } from './missions/index.js';
import { createUI } from './ui/index.js';
import { createSound, make } from './sound.js';
import { createSession } from './session.js';

const $ = (id) => document.getElementById(id), query = new URLSearchParams(location.search);
const BASE = query.get('content') || 'content/', SPARE = 'docs/v3/example/';
const AFTER = 2.3;                          // s the landing is shown before the result covers it
const progress = createProgress(), ui = createUI($('ui'), { on, art: 'art/ui/' });
let content, world, render, chase, input, sound = createSound(), game = null, planes = {}, model = null;
let state = 'loading', list = [], chosen = null, clock = 0, showAt = 0, pending = null, last = 0, floorY = 0, room = null, fresh = true;

const set = () => progress.settings;
const index = () => list.findIndex((m) => m.id === chosen?.id);
const nextOpen = () => list.find((m) => !m.stars && !m.locked) || list.find((m) => !m.locked) || list[0];

async function load() {
  ui.show('loading'); state = 'loading';
  try {
    content = await loadContent(BASE, (v) => ui.busy(v * 0.8));
    if (!content.missions.length && BASE !== SPARE) content = await loadContent(SPARE, (v) => ui.busy(v * 0.8));
    if (!content.missions.length) throw new Error('no missions');
    if (content.missing.some((f) => f.startsWith('rooms/'))) throw new Error('a room is missing');
    build(); ui.busy(0.9); home(); await Promise.race([render.warm?.(), new Promise((go) => setTimeout(go, 4000))]); ui.busy(1); requestAnimationFrame(frame);
  } catch (e) { console.error(e); ui.error(navigator.onLine === false ? 'offline' : 'loading', () => location.reload()); }
}

function build() {
  render = createRender({ THREE, canvas: $('view'), palette: content.palette, quality: set().quality, textures: 'art/textures/', onLost: () => { state = 'error'; game = null; input?.show(false); sound.engine(0, 0); ui.error('graphics', () => location.reload()); } });
  world = createWorld({ THREE, scene: render.scene, mat: render.mat, surface: render.surface, content });
  render.effects.water?.(Object.values(world.spots).filter((q) => q.kind === 'water'));
  chase = createChase(render.camera); render.camera.near = 0.2; render.camera.far = 420;
  input = createInput($('controls'), set()); chase.setReduced(calm());
  for (const [type, m] of Object.entries(content.planes)) { const g = m.build(THREE, render.mat); g.rotation.order = 'YXZ'; g.visible = false; g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); render.scene.add(g); const low = new THREE.Box3().setFromObject(g).min.y; planes[type] = { drop: -0.5 - low, group: g, parts: Object.fromEntries(['prop', 'flame', 'rudder', 'elevator', 'aileronL', 'aileronR'].map((n) => [n, g.getObjectByName(n)]).filter(([, o]) => o)) }; }
  addEventListener('resize', () => render.resize()); render.resize();
  sound.set(set());
  import(new URL(`${BASE}sounds.js`, document.baseURI).href).then((m) => { if (typeof m.create === 'function') { const was = sound.awake; sound.dispose(); sound = createSound(m.create); sound.set(set()); if (was) sound.wake(); } }).catch(() => {});
}
const calm = () => set().reduced || matchMedia('(prefers-reduced-motion: reduce)').matches;

function usePlane(type) { const p = planes[type] || Object.values(planes)[0]; if (p === model) return; if (model) model.group.visible = false; model = p; if (model) model.group.visible = true; }

function prepare(def) {
  chosen = def;
  const needs = (def.steps || []).some((id) => ['water', 'fire'].includes(world.spots[id]?.kind));
  game = createSession(def, world, { plane: needs ? def.plane : progress.picked || def.plane });
  usePlane(game.s.type); render.effects.clear(); pending = null; showAt = 0;
  for (const q of game.mission.steps) { if (q.kind === 'fire') render.effects.fire(q.id, q.spot); if (q.kind === 'parcel') render.effects.parcel('wait', q.spot); }
}

// ---------- screens ----------
function refresh() { list = progress.missions(content.missions); return { missions: list, coins: progress.coins, stars: progress.stars, planes: progress.planes(), plane: progress.plane, settings: set() }; }
function home() { const d = refresh(); state = 'menu'; input?.show(false); prepare(nextOpen()); chase.cut(game.s); chase.shot('title', game.s, null, true); ui.show('title', { ...d, next: chosen }); }
function brief(def) { refresh(); prepare(list.find((m) => m.id === def.id) || def); state = 'menu'; chase.shot('title', game.s, null, true); ui.show('brief', { ...chosen, plane: game.s.type, lent: chosen.lent && game.s.type === chosen.plane, jobs: game.mission.steps.map((q) => q.kind) }); }
let asking = false;
/** Saved tilt needs the phone's permission again in a new visit. Ask first, fly after the answer. */
async function start() {
  if (asking) return; const def = chosen;
  if (set().tilt) { asking = true; const ok = await input.askTilt(); asking = false; if (ok === false) { progress.set('tilt', false); input.set(set()); ui.toast('tilt-refused'); } if (state !== 'menu' || chosen !== def || ui.screen !== 'brief') return; }
  fly();
}
function fly() {
  state = 'fly'; ui.show('flying', { first: !progress.stars, title: chosen.title, steps: game.mission.steps.length, side: set().side });
  input.show(true); input.calibrate(); chase.shot('takeoff', game.s); game.go(); sound.play('takeoff');
}
function pause() { if (state !== 'fly') return; state = 'pause'; input.show(false); sound.engine(0, 0); ui.show('pause', { title: chosen.title, settings: set() }); }
function resume() { if (state !== 'pause') return; state = 'fly'; ui.show('flying', { title: chosen.title, steps: game.mission.steps.length, side: set().side, resumed: true }); input.show(true); input.calibrate(); last = 0; }
function finish() {
  const r = pending; pending = null; state = 'result'; input.show(false);
  if (r.finished) { if (r.stars === 3) { render.effects.confetti(game.s); setTimeout(() => { if (state === 'result') sound.play('win'); }, 1500); } }
  const d = refresh(), i = index(); chase.shot('result', game.s);
  ui.show('result', { ...r, title: chosen.title, gold: chosen.gold, silver: chosen.silver, canLandAgain: game.canLandAgain(), hasNext: !!list[i + 1] && !list[i + 1].locked, coinsTotal: d.coins });
}

function on(action, data) {
  sound.wake(); if (action !== 'sound') sound.play('tap');
  const go = {
    sound: () => sound.play(data),
    play: () => brief(nextOpen()),
    missions: () => ui.show('missions', refresh()), mission: () => { const m = list.find((q) => q.id === (data?.id ?? data)); if (m && !m.locked) brief(m); },
    start, pause, resume, home,
    retry: () => { prepare(chosen); chase.cut(game.s); fly(); },
    again: () => { if (!game.landAgain()) return go.retry(); state = 'fly'; pending = null; render.effects.clear(); ui.show('flying', { title: chosen.title, steps: game.mission.steps.length, side: set().side, again: true }); input.show(true); input.calibrate(); chase.cut(game.s); },
    next: () => { const m = refresh().missions[index() + 1]; m && !m.locked ? brief(m) : ui.show('missions', refresh()); },
    planes: () => ui.show('planes', refresh()), plane: () => { progress.setPlane(data?.type ?? data); const d = refresh(); usePlane(progress.plane); ui.show('planes', d); },
    settings: () => ui.show('settings', { ...refresh(), from: state }),
    setting: () => change(data), back: () => (state === 'pause' ? ui.show('pause', { title: chosen.title, settings: set() }) : home()),
    erase: () => { progress.reset(); home(); }, ar: () => { location.href = 'ar.html'; },
  };
  go[action]?.();
}
async function change({ key, value }) {
  if (key === 'tilt' && value) { const ok = await input.askTilt(); if (ok === null) return; if (!ok) { ui.toast('tilt-refused'); value = false; } }
  progress.set(key, value); const now = set(); input.set(now); sound.set(now); chase.setReduced(calm()); if (key === 'quality') render.setQuality?.(value);
  if (ui.screen === 'settings') ui.show('settings', { ...refresh(), from: state });
}

// ---------- flying ----------
const SOUND = { ring: 'ring', scoop: 'scoop', splash: 'splash', pickup: 'pickup', drop: 'drop', sight: 'star' };
function happen(e) {
  const fx = render.effects, s = game.s;
  if (SOUND[e.type]) sound.play(SOUND[e.type]);
  if (e.type === 'bump') { chase.shake(e.force); if (e.force > 0.15) { sound.play('bump'); fx.puff(e.x === undefined ? s : e, 4); navigator.vibrate?.(20); } }
  else if (e.type === 'touch') { sound.play(e.sink > 3 ? 'land-hard' : 'land-soft'); fx.puff({ x: s.x, y: s.y - 0.4, z: s.z }, 6 + Math.min(10, e.sink * 3)); chase.shake(Math.min(1, e.sink / 6)); }
  else if (e.type === 'scoop') fx.splash(e);
  else if (e.type === 'splash') { fx.drops(s); fx.splash(e); fx.douse(e.spot); }
  else if (e.type === 'pickup') fx.parcel(true); else if (e.type === 'drop') fx.parcel(false, e);
  if (e.type === 'step') ui.toast(e.kind, 'step');
  if (e.type === 'complete') ui.toast('land-now', 'good');
  if (e.type === 'hurry') ui.toast(`hurry-${e.stars}`, 'warn');
  if (e.type === 'wrong-runway' && !e.early) ui.toast('wrong-runway', 'warn');
  if (e.type === 'not-yet' && e.why === 'jobs') ui.toast('jobs-first', 'warn');
  if (e.type === 'over') { if (e.result.finished) { refresh(); progress.record(e.result); } pending = e.result; showAt = clock + (e.result.finished ? AFTER : 1.2); input.show(false); if (e.result.finished) chase.shot('landing', s); }
}

function draw(dt) {
  const s = game.s, g = model?.group, p = model?.parts || {}, fx = render.effects;
  if (g) {
    g.position.set(s.x, s.y + model.drop + (game.landing.hop || 0), s.z); g.rotation.set(s.pitch, s.heading, -s.roll);
    if (p.prop) p.prop.rotation.z += dt * (6 + s.throttle * 55);
    if (p.flame) p.flame.scale.setScalar(0.5 + s.throttle * 0.5 + s.boost * 0.6 + Math.sin(clock * 60) * 0.06);
    if (p.rudder) p.rudder.rotation.y = -s.rudder * 0.5; if (p.elevator) p.elevator.rotation.x = s.elevator * 0.45;
    if (p.aileronL) p.aileronL.rotation.x = -s.aileron * 0.45; if (p.aileronR) p.aileronR.rotation.x = s.aileron * 0.45;
  }
  floorY = world.floor(s.x, s.y, s.z); fx.shadow(s, floorY); if (s.mode === 'air') fx.trail(s);
  const target = state === 'fly' ? game.mission.target() : null, rings = [];
  if (state === 'fly') {
    game.mission.steps.forEach((q, i) => { if (q.kind === 'ring' && !q.done) rings.push({ ...q.spot, heading: q.spot.heading || 0, r: q.spot.r, state: i === game.mission.step ? 'next' : 'later' }); });
    if (game.guide?.active) game.guide.gates.forEach((q, i) => { if (i <= game.guide.next) rings.push({ ...q, r: q.radius, state: i === game.guide.next ? 'next' : 'later' }); });
  }
  fx.rings(rings); fx.marker(target && target.kind !== 'ring' ? target : null); fx.arrows(state === 'fly' && !game.guide?.active ? game.mission.route(s) : [], s);
}

const eye = new THREE.Vector3();
function view() {
  const s = game.s, q = game.mission.target(); let target = null;
  if (q) {
    const way = game.guide?.active ? [q] : game.mission.route(s), to = way[0] || q;
    eye.set(to.x, to.y, to.z).project(render.camera); const back = eye.z > 1, x = back ? -eye.x : eye.x, y = back ? -eye.y : eye.y;
    target = { kind: q.kind, distance: Math.hypot(q.x - s.x, q.y - s.y, q.z - s.z), angle: Math.atan2(y, x), off: !game.guide?.active && (back || Math.abs(x) > 0.92 || Math.abs(y) > 0.92) };
  }
  return { time: game.mission.time, gold: chosen.gold, silver: chosen.silver, step: game.mission.step, steps: game.mission.steps.length, target, hint: game.guide?.hint || null, guide: game.guide, speed: s.speed, height: s.y - 0.5 - floorY, mode: s.mode, landing: game.landing.phase };
}

function frame(now) {
  requestAnimationFrame(frame); if (!game || document.hidden) { last = 0; return; }
  const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60; last = now; if (!query.has('hold')) step(dt);
}
function step(dt) {
  if (state !== 'pause') {
    clock += dt; let order = { x: 0, y: 0, boost: false, brake: false };
    if (state === 'fly') {
      order = window.__pilot?.(game, dt) || input.read(dt); if (game.over) order = { x: 0, y: 0, boost: false, brake: true };
      for (const e of game.update(dt, order)) happen(e);
      if (pending && clock >= showAt) finish();
    }
    const s = game.s, r = world.room(s) || room; if (r !== room) render.setRoom(room = r);
    draw(dt); chase.update(dt, s, world, { boost: s.boost }); world.update(dt, render.camera.position); render.effects.update(dt, s, render.camera);
    sound.engine(state === 'fly' ? Math.max(0.05, s.throttle) : 0, Math.min(1, s.speed / 22), { type: s.type, climb: s.pitch / 0.6, turn: s.roll });
    if (state === 'fly') ui.update(view());
  }
  render.render(dt);
}
addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('pagehide', pause);
window.__game = { step, get state() { return state; }, get game() { return game; }, get world() { return world; }, get render() { return render; }, progress, on };
const phone = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
if (phone || query.has('desk')) load(); else { ui.show('computer', { url: location.href }); window.__game.load = load; }
