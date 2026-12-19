import { Game, MIN_AIRPORT_GAP, flat, headingOf, wrap } from './rules.js';
import { View } from './scene.js';
import { askMotion, startAR, startSim } from './engine.js';
import * as sound from './sound.js';

const $ = (id) => document.getElementById(id), game = new Game();
const sim = new URLSearchParams(location.search).has('sim');
let view = null, cam = null, aim = null, tracking = false, seen = false, measuring = null, lostFor = 0;
let log = { landings: [], drift: [] };
try { log = JSON.parse(localStorage.getItem('plane-log-1')) || log; } catch {}
const save = () => { try { localStorage.setItem('plane-log-1', JSON.stringify(log)); } catch {} };
const text = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
const show = (id, on) => { $(id).hidden = !on; };

let noteTimer = 0;
function say(t) { text('note', t); show('note', true); clearTimeout(noteTimer); noteTimer = setTimeout(() => show('note', false), 6000); }

const ERRORS = {
  'motion-denied': 'The plane follows your movement, so it needs motion access. Close this tab, open the link again and choose Allow.',
  'camera-denied': 'The game needs the camera to see your room. In Safari, tap the button beside the address, open the website settings and allow Camera. Then reload.',
  'engine-download': 'The AR engine did not download. Check your connection and reload.',
  'engine-timeout': 'The AR engine is taking too long. Use Wi-Fi and reload.',
};
function fail(e) { text('errorText', ERRORS[e.message] || 'AR stopped working on this phone. Reload to try again.'); text('errorCode', e.message || String(e)); show('home', false); show('error', true); }

async function begin() {
  $('start').disabled = true; text('start', 'Starting...'); sound.start();
  const hooks = { onReady: (scene) => { view = new View(scene); show('home', false); show('hud', true); }, onFrame: frame, onError: fail };
  try {
    if (sim) window.__sim = startSim($('view'), hooks);
    else { await askMotion(); await startAR($('view'), hooks); }
  } catch (e) { fail(e); }
}

function frame(dt, c, ok) {
  cam = c; tracking = ok; seen ||= ok;
  lostFor = ok ? 0 : lostFor + dt;
  const p = Game.floorPoint(c); aim = ok && p && { ...p, heading: headingOf(c.f) };
  if (ok) game.update(dt, c);
  for (const e of game.drain()) {
    if (e.type === 'placed') { sound.beep(660, 0.18, 0.14, 990); say('Put a coin on the pink cross. It shows later if the airport moved.'); }
    if (e.type === 'waypoint') sound.beep(880, 0.07, 0.06);
    if (e.type === 'takeoff') { show('card', false); show('note', false); sound.beep(220, 0.5, 0.1, 520); }
    if (e.type === 'landed') finish(e.result);
  }
  const f = game.plane; sound.engine(ok && (game.state === 'fly' || game.state === 'takeoff'), f ? Math.hypot(f.vx, f.vy, f.vz) : 0);
  view?.update(dt, game, aim, measuring); hud();
}

function hud() {
  const s = game.state, lost = !tracking && (!seen || lostFor > 0.4);
  let msg = '', btn = '', enabled = true;
  if (lost) msg = seen ? 'Lost the room. Hold still and point at the floor.' : 'Point at the floor and move the phone slowly, forward and back.';
  else if (measuring) { msg = `Point the blue ring at the coin on airport ${'AB'[measuring.i]}.`; btn = 'Measure'; enabled = !!aim; }
  else if (s === 'placeA') { msg = aim ? 'Choose a clear spot for airport A. Face the way you will walk.' : 'Point at the floor.'; btn = 'Place airport A'; enabled = game.canPlace(aim); }
  else if (s === 'placeB') {
    const d = flat(cam, game.airports[0]), far = aim && flat(aim, game.airports[0]) >= MIN_AIRPORT_GAP;
    msg = far ? `${d.toFixed(1)} m away. Place airport B here, or keep walking.` : 'Now walk to another spot or room. No stairs.'; btn = 'Place airport B'; enabled = game.canPlace(aim);
  } else if (s === 'ready') { const near = game.canTakeOff(cam); msg = near ? `Fly to airport ${'AB'[1 - game.here]}. Walk slowly and look where you step.` : `Go back to airport ${'AB'[game.here]}.`; btn = 'Take off'; enabled = near; }
  else if (s === 'takeoff') msg = 'Up we go!';
  else if (s === 'fly') {
    const d = flat(game.plane, game.dest), off = Math.round(Math.abs(wrap(game.plane.heading - game.dest.heading)) * 57.3);
    if (game.pace > 1.6) msg = 'Too fast. Slow down.';
    else if (!game.armed) msg = 'Step back, then come in again.';
    else if (d > 1.7) msg = `Follow the arrows. ${d.toFixed(1)} m to go.`;
    else if (d > 0.75) msg = off > 25 ? 'Come in along the yellow arrows.' : 'Bring the plane over the runway.';
    else msg = off > 25 ? `Turn with the runway: ${off}° off.` : 'Tilt down slowly, onto the runway.';
  }
  text('msg', msg); show('msg', !!msg); text('act', btn); show('act', !!btn && $('card').hidden); $('act').disabled = !enabled;
  show('cross', !lost && (!!measuring || s === 'placeA' || s === 'placeB'));
  show('drift', game.airports.length === 2 && s !== 'fly' && s !== 'takeoff' && $('card').hidden && !measuring); 
  const guide = s === 'fly' && !lost; show('arrow', guide);
  if (guide) { const r = game.route, q = r[Math.min(game.next, r.length - 1)], a = wrap(Math.atan2(-(q.x - cam.x), -(q.z - cam.z)) - headingOf(cam.f)); show('arrow', Math.abs(a) > 0.6); $('arrow').style.transform = `rotate(${-a}rad)`; }
}

const WORDS = ['', 'You are down', 'Nice landing', 'Perfect! They are clapping'];
function finish(r) {
  sound.landed(r); log.landings.push({ t: Date.now(), total: r.total, sink: +r.sink.toFixed(2), angle: Math.round(r.off * 57.3), hit: r.hit }); save();
  text('title', r.hit ? (r.crash ? 'Ouch. Too hard' : WORDS[r.stars]) : 'Missed the runway');
  $('stars').replaceChildren(...[1, 2, 3].map((i) => { const b = document.createElement('i'); b.className = i <= r.stars ? 'on' : ''; return b; })); $('stars').setAttribute('aria-label', `${r.stars} of 3 stars`);
  text('total', String(r.total));
  const rows = r.hit ? [['Softness', r.soft, 40], ['Angle', r.angle, 30], ['Centre', r.centre, 20], ['Calm walk', r.calm, 10]] : [];
  $('rows').replaceChildren(...rows.map(([n, v, m]) => { const d = document.createElement('div'); const a = document.createElement('span'), t = document.createElement('meter'), b = document.createElement('b'); a.textContent = n; t.max = m; t.value = v; b.textContent = `${v}/${m}`; d.append(a, t, b); return d; }));
  show('next', !r.crash); $('again').className = r.crash ? 'main' : ''; setTimeout(() => show('card', game.state === 'result'), 700);
}

$('start').onclick = begin;
$('reload').onclick = () => location.reload();
$('act').onclick = () => {
  if (measuring) return measure();
  if (game.state === 'placeA' || game.state === 'placeB') game.place(aim, cam); else game.takeOff(cam);
};
$('again').onclick = () => { show('card', false); game.retry(cam); };
$('next').onclick = () => { show('card', false); game.flyBack(); };
$('drift').onclick = () => { const d = game.airports.map((a) => flat(a, cam)); measuring = { i: d[0] < d[1] ? 0 : 1 }; };
function measure() {
  const cm = Math.round(flat(aim, game.airports[measuring.i]) * 100), i = measuring.i; measuring = null;
  log.drift.push({ t: Date.now(), airport: 'AB'[i], cm }); save();
  say(`Airport ${'AB'[i]} moved ${cm} cm. ${cm <= 30 ? 'That passes.' : 'That is too much.'}`);
}
$('report').onclick = async () => {
  const l = log.landings, t = `Landings: ${l.length}\nScores: ${l.map((x) => x.total).join(', ') || 'none'}\nSink m/s: ${l.map((x) => x.sink).join(', ') || 'none'}\nDrift cm: ${log.drift.map((x) => x.airport + x.cm).join(', ') || 'none'}\nPhone: ${navigator.userAgent}`;
  try { await navigator.clipboard.writeText(t); text('report', 'Copied. Paste it to Claude.'); } catch { text('reportText', t); show('reportText', true); }
};
show('report', log.landings.length + log.drift.length > 0);
if (sim) show('keys', true); else if (!/iPhone|iPad|Android/i.test(navigator.userAgent) && !navigator.maxTouchPoints) show('desk', true);
window.__game = game;
