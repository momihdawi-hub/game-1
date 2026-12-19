// The page of the AR mode: first page, loading, what to say when, result.
import { Game, bearing, flat, headingOf, outside, wrap } from './rules.js';
import { View } from './scene.js';
import { loadPlane, portrait } from './plane.js';
import { askMotion, preload, progress, startAR, startSim, whyNot } from './engine.js';
import { pickWords } from '../landing/words.js';
import * as sound from './sound.js';

const $ = (id) => document.getElementById(id), query = new URLSearchParams(location.search), sim = query.has('sim'), game = new Game();
const text = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
const show = (id, on) => { $(id).hidden = !on; };
const page = (name) => { for (const p of ['home', 'error', 'hud']) show(p, p === name); };
let view = null, cam = null, aim = null, track = { ok: false, why: '' }, seen = false, lostFor = 0, away = 0, flown = 0, lastFrame = 0, failed = false, tools = null;
const plane = loadPlane();

// ---- Problems. Each one says what to do, and the way back is always on the page.
const ERRORS = {
  computer: ['This one needs a phone', 'Open this page on your phone. The plane flies in your own room.'],
  'no-camera-here': ['No camera here', 'This browser does not give games the camera. Open the page in Safari or Chrome.'],
  'no-ar': ['Not on this phone', 'This phone or browser cannot show the plane in your room. The house game works fine.'],
  'motion-denied': ['It needs to feel you move', 'Close this tab, open the page again and tap Allow.'],
  'camera-denied': ['It needs the camera', 'Safari: tap the button beside the address, then Website Settings, and allow Camera. Then try again.'],
  'engine-download': ['No connection', 'The camera part did not load. Check your internet and try again.'],
  'engine-timeout': ['Slow connection', 'The camera part is taking too long. Wi-Fi helps.'],
};
function fail(e) {
  if (failed) return; failed = true; const code = e?.message || String(e), [title, words] = ERRORS[code] || ['The camera stopped', 'Try again. If it keeps happening, close other apps first.'];
  sound.engine(false, 0); try { window.XR8?.stop(); } catch {}
  text('errorTitle', title); text('errorText', words); text('errorCode', ERRORS[code] ? '' : code.slice(0, 120)); show('reload', !['computer', 'no-ar', 'no-camera-here'].includes(code)); show('simLink', code === 'computer'); page('error');
}
$('reload').onclick = () => location.reload();

// ---- Start
async function begin() {
  sound.start(); show('start', false); show('load', true); text('loadText', 'Getting ready');
  const bar = setInterval(() => { $('bar').style.setProperty('--done', progress.value); if (progress.value > 0.96) clearInterval(bar); }, 150);
  const hooks = {
    onReady: async (scene) => { const p = await plane; view = new View(scene, p); lastFrame = performance.now(); page('hud'); },
    onFrame: frame, onError: fail,
    onCamera: (s) => { if (s === 'requesting') text('loadText', 'Tap Allow for the camera'); if (s === 'hasVideo') text('loadText', 'Here we go'); },
  };
  try {
    if (sim) { progress.value = 1; window.__sim = startSim($('view'), hooks); }
    else {
      await askMotion(); await startAR($('view'), hooks);
      setTimeout(() => { if (!view && !failed) { text('loadText', 'Still waiting for the camera'); show('loadAgain', true); } }, 12000);
    }
  } catch (e) { fail(e); } finally { if (failed) clearInterval(bar); }
}
$('start').onclick = begin; $('loadAgain').onclick = () => location.reload();
setInterval(() => { if (view && !failed && !document.hidden && performance.now() - lastFrame > 5000) fail(new Error('stopped')); }, 1000);
document.addEventListener('visibilitychange', () => { lastFrame = performance.now(); sound.sleep(document.hidden); game.resume(); });

// ---- Every frame
function frame(dt, c, t) {
  if (!view || failed) return; lastFrame = performance.now();
  if (t.ok && !track.ok) game.resume();
  cam = c; track = t; seen ||= t.ok; lostFor = t.ok ? 0 : lostFor + dt;
  const p = Game.floorPoint(c); aim = t.ok && p && { ...p, heading: headingOf(c.f) };
  if (t.ok) { game.update(dt, c); if (game.state === 'fly') flown += dt; }
  for (const e of game.drain()) react(e);
  const f = game.plane; sound.engine(t.ok && game.flying, f ? Math.hypot(f.vx, f.vy, f.vz) : 0);
  view.update(t.ok ? dt : 0, game, aim, tools?.pointing); tools?.tick(view.root, aim); hud(dt);
}

function react(e) {
  if (e.type === 'placed') sound.beep(660, 0.18, 0.14, 990);
  if (e.type === 'takeoff') sound.beep(220, 0.5, 0.1, 520);
  if (e.type === 'ring') { const n = game.rings.length - e.left; [0, 4, 7].forEach((k, i) => sound.beep(523 * 2 ** ((k + n * 2) / 12), 0.16, 0.12, undefined, i * 0.06)); view.confetti(e.ring, 18, 0.7); navigator.vibrate?.(20); }
  if (e.type === 'closer') say('The ring came closer.');
  if (e.type === 'waypoint') sound.beep(880, 0.07, 0.06);
  if (e.type === 'landed') finish(e.result);
}

let noteTimer = 0;
function say(t) { text('note', t); show('note', true); clearTimeout(noteTimer); noteTimer = setTimeout(() => show('note', false), 4000); }

const WHY = { dark: 'Too dark. Turn on a light.', fast: 'Too fast. Hold still.', plain: 'Point at something with a pattern.' };
// What to say, and what the two buttons do: [words, main button, small button].
function guide() {
  const s = game.state;
  if (!track.ok && (!seen || lostFor > 0.4)) return [WHY[track.why] || (seen ? 'Lost the room. Point at the floor, slowly.' : 'Point at the floor. Move the phone slowly from side to side.'), seen && lostFor > 6 ? 'Start again here' : '', ''];
  if (s === 'place') return aim ? ['Find a clear bit of floor.', 'Put runway here', ''] : ['Point at the floor.', '-Put runway here', ''];
  if (s === 'second') return game.canPlace(aim) ? [`${flat(cam, game.runways[0]).toFixed(1)} m away. Here, or keep walking.`, 'Put runway here', 'Cancel'] : ['Walk to another spot or room. No stairs.', '-Put runway here', 'Cancel'];
  if (s === 'ready') return game.canTakeOff(cam) ? [game.long ? 'Fly back the way you walked.' : game.flights ? 'Ready for more rings?' : 'Ready!', 'Take off', 'Move runway'] : ['Step closer to the plane.', '-Take off', 'Move runway'];
  if (s === 'takeoff') return ['Up we go!', '', ''];
  if (s !== 'fly') return ['', '', ''];
  if (game.pace > 1.6 || game.spin > 3.5) return ['Slow down.', '', ''];
  const r = game.ring, to = r || game.dest, far = flat(cam, to), b = bearing(cam, { y: 0, ...to });
  if (r) {
    const gap = far - game.ahead, words = flown < 3.5 && !game.flights ? 'The plane goes where you point.' : !b.inside ? 'Follow the arrow.'
      : b.off < 0.3 && gap > 0.22 ? 'Step forward. Mind your feet.' : b.off < 0.3 && gap < -0.22 ? 'Step back a little.' : 'Fly through the ring.';
    return [words, '', 'Land now'];
  }
  if (!game.armed) return ['Lift the phone.', '', ''];
  if (far > 2.6) return [game.long ? `Follow the arrows. ${far.toFixed(1)} m to go.` : 'Walk back to the runway.', '', ''];
  if (!b.inside && !game.near) return ['Follow the arrow to the runway.', '', ''];
  if (far < 0.75) return ['Too close. Step back.', '', ''];
  if (Math.abs(wrap(headingOf(cam.f) - game.dest.heading)) > 0.5) return ['Walk round to the green arrows.', '', ''];
  return [outside(game.dest, game.plane) > 0 ? 'Point at the runway.' : 'Now tilt down, slowly.', '', ''];
}

let said = '', wish = '', wishFor = 0, mood = '';
function hud(dt) {
  const card = !$('card').hidden, [words, main, small] = guide(), key = `${game.state}${track.ok}`;
  // New words must hold for a moment, so the line does not flicker.
  wishFor = words === wish ? wishFor + dt : 0; wish = words;
  if (wishFor > 0.25 || key !== mood || !said) { said = words; mood = key; }
  text('msg', said); show('act', !!main && !card); text('act', main.replace(/^-/, '')); $('act').disabled = main[0] === '-'; show('small', !!small && !card); text('small', small);
  const n = game.rings.length, done = game.rings.filter((r) => r.done).length, dots = $('dots'); show('dots', n > 0 && game.flying);
  if (dots.childElementCount !== n) dots.replaceChildren(...Array.from({ length: n }, () => document.createElement('i')));
  [...dots.children].forEach((d, i) => { d.className = i < done ? 'on' : ''; }); dots.setAttribute('aria-label', `${done} of ${n} rings`);
  point(dt);
}

// One arrow: yellow to a plane that flew out of the picture, green to the next goal.
function point(dt) {
  let a = null, mine = false;
  if (track.ok && game.state === 'fly') {
    const p = bearing(cam, game.plane), r = game.route; away = p.inside ? 0 : away + dt;
    const goal = game.ring || (game.long && flat(cam, game.dest) > 2.6 ? { ...r[Math.min(game.next, r.length - 1)], y: game.eye - 0.45 } : { ...game.dest, y: 0.1 }), g = bearing(cam, goal);
    if (away > 0.4) { a = p; mine = true; } else if (!g.inside && !(game.near && outside(game.dest, game.plane) < 0.1)) a = g;
  }
  show('arrow', !!a); if (!a) return;
  // Behind the player up and down mean little: turning is the way.
  const turn = Math.atan2(a.right, a.ahead < 0 ? a.up * 0.2 : a.up); $('arrow').className = mine ? 'mine' : ''; text('arrowText', mine ? 'Plane' : '');
  $('arrow').style.setProperty('--turn', `${turn}rad`); $('arrow').style.setProperty('--x', Math.sin(turn).toFixed(3)); $('arrow').style.setProperty('--y', (-Math.cos(turn)).toFixed(3));
}

// ---- Result
function tip(r) {
  if (r.crash) return 'Tilt the phone down more slowly.';
  const lost = [[40 - r.soft, 'Tilt down more slowly for a soft touch.'], [30 - r.angle, 'Stand in line with the runway.'], [20 - r.centre, `A bit too far ${r.across > 0 ? 'right' : 'left'} of the line.`], [10 - r.calm, 'Walk a little calmer.']].sort((a, b) => b[0] - a[0])[0];
  return lost[0] < 4 ? 'Nothing to fix.' : lost[1];
}
function finish(r) {
  sound.landed(r); tools?.landed(r); let best = 0; try { best = +localStorage.getItem('toy-plane-ar') || 0; if (r.total > best) localStorage.setItem('toy-plane-ar', r.total); } catch {}
  if (r.stars === 3) view.confetti(game.plane);
  text('title', pickWords(r.crash ? 'crash' : ['', 'rough', 'good', 'perfect'][r.stars])); text('total', String(r.total)); text('best', !r.crash && best && r.total > best ? 'New best!' : ''); text('tip', tip(r));
  [...$('stars').children].forEach((s, i) => { s.classList.toggle('on', i < r.stars); }); $('stars').setAttribute('aria-label', `${r.stars} of 3 stars`);
  for (const [id, part, of] of [['soft', r.soft, 40], ['angle', r.angle, 30], ['centre', r.centre, 20], ['calm', r.calm, 10]]) { $(id).style.setProperty('--part', part / of); text(`${id}Points`, String(part)); }
  text('again', r.crash ? 'Try landing again' : game.long ? 'Fly back' : 'Fly again'); text('other', r.crash ? 'New flight' : game.long ? 'Land again' : 'Fly to another room');
  setTimeout(() => show('card', game.state === 'result'), 900);
}
const next = () => { show('card', false); flown = 0; game.again(); }, retry = () => { show('card', false); game.retry(cam); };
$('again').onclick = () => (game.last.crash ? retry() : next());
$('other').onclick = () => { if (game.last.crash) next(); else if (game.long) retry(); else { show('card', false); game.goFar(); } };
const fresh = () => { show('card', false); game.reset(); flown = 0; };
$('act').onclick = () => {
  if (!track.ok) return fresh();
  if (game.state === 'place' || game.state === 'second') game.place(aim, cam); else game.takeOff(cam);
};
$('small').onclick = () => { if (game.state === 'fly') game.skipRings(); else fresh(); };

// ---- First page
(async () => {
  const reason = sim ? null : whyNot(); if (reason) return fail(new Error(reason));
  if (!sim) preload();
  if (query.has('test')) tools = (await import('./measure.js')).testTools(game, say);
  portrait(await plane, $('toy'));
})();
window.__game = game;
