// What lies on the glass: one message, one main button, found things as tags, cards and pages. No AR and no game rules here.
import { html, raw } from '../../ui/html.js';
import { icon } from '../../ui/icons.js';
import { addStyle } from '../../ui/style.js';
import { addArStyle } from './style.js';
import { T } from '../../ui/text.js';
import { NAMES } from './find.js';
import { VIEWER } from './words.js';

const pic = (n, c) => raw(icon(n, c)), cap = (s) => s[0].toUpperCase() + s.slice(1);
const b = (act, label, { cls = '', ico, arg = '', off, aria } = {}) => html`<button type="button" class="b ${cls}" data-act="${act}" data-arg="${arg}" aria-label="${aria ?? label}" ${raw(off ? 'disabled' : '')}>${ico && pic(ico)}${label && html`<span>${label}</span>`}</button>`;
const art = (inner) => raw(`<svg viewBox="0 0 74 74" aria-hidden="true">${inner}</svg>`);
const PHONE = '<rect x="20" y="6" width="34" height="62" rx="8" fill="#172044"/><rect x="24" y="12" width="26" height="50" rx="3" fill="#FFF3DC"/>';
const STEPS = [
  art(`${PHONE}<path d="M37 20v20M28 32l9 9 9-9M28 50h18" fill="none" stroke="#244DE8" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>`),
  art(`${PHONE}<rect x="14" y="17" width="46" height="18" rx="9" fill="#FFE34D" stroke="#172044" stroke-width="4"/><path d="M22 26h20" stroke="#172044" stroke-width="3.500" stroke-linecap="round" stroke-dasharray="1 6"/><circle cx="50" cy="25" r="3.500" fill="none" stroke="#172044" stroke-width="2.500"/><path d="m53 28 3 3" stroke="#172044" stroke-width="2.500" stroke-linecap="round"/>`),
  art(`${PHONE}<path d="M27 54h20l-4-12H31Z" fill="#52F5BF" stroke="#172044" stroke-width="3" stroke-linejoin="round"/><g transform="translate(19 8) scale(.9) rotate(20 20 20)" color="#FF6558">${icon('plane').replace('<svg', '<svg x="0" y="0" width="38" height="38"')}</g>`),
];
const page = (inner) => html`<section class="screen s-page">${inner}</section>`;
const card = (inner, dim) => html`<section class="screen s-card ${dim && 'dim'}"><div class="card">${inner}</div></section>`;
const house = (cls = 'plain') => html`<a class="b ${cls}" href="index.html">${cls === 'plain' ? '' : pic('play')}<span>Back to the house game</span></a>`;
const stars = (n) => html`<div class="prize" role="img" aria-label="${T.starsOf(n, 3)}">${[0, 1, 2].map((i) => html`<span class="${i < n ? 'on' : ''}" style="--i:${i}">${pic('star')}${pic('star', 'fill')}</span>`)}</div>`;
const SAFE = 'The camera picture stays on your phone.';

export const SHEETS = {
  /** A browser without AR. */
  viewer: ({ phone }) => page(html`<h1 tabindex="-1">Fly in your own room</h1>
    <p class="say">AR needs a free viewer app, HelloXR. It is a separate app, made by someone else.</p>
    ${phone ? '' : html`<p class="say">It is for iPhone only.</p>`}
    <ol class="steps"><li>${STEPS[0]}<span>Get HelloXR<small>Free, from the App Store</small></span></li><li>${STEPS[1]}<span>Tap its magnifying glass, paste the game address, tap Go</span></li><li>${STEPS[2]}<span>Scan your room and fly</span></li></ol>
    ${b('copy', 'Copy the game address', { cls: 'big', ico: 'path' })}<p class="url" data-at="url" hidden></p>
    <a class="b" href="${VIEWER}" target="_blank" rel="noopener">${pic('phone')}<span>Get HelloXR</span></a>
    <small>${SAFE}</small>${house()}`),

  /** In the viewer, before AR. d: {home, scan, note, plan} */
  start: ({ home, scan, note }) => page(html`<h1 tabindex="-1">${scan ? 'Scan test' : 'Fly in your own room'}</h1>
    ${note && html`<p class="say">${note}</p>`}
    ${home ? html`<canvas class="plan" data-at="plan"></canvas><p class="say">Same room? Point at two spots and your home is back.</p>${b('lineup', 'Same room', { cls: 'big', ico: 'room' })}${b('scan', 'Scan again', { ico: 'retry' })}`
      : html`<p class="say">Walk slowly and point the phone around, for about a minute. The plane then knows your walls and your sofa.</p>${b('scan', scan ? 'Start the scan' : 'Start', { cls: 'big', ico: 'room' })}`}
    ${scan && html`${b('report', 'Copy last report', { cls: 'plain' })}`}
    <small>${SAFE} Your scan too. Lights on, floor clear, look up while you walk.</small>${house()}`),

  trouble: ({ title, text, home = true }) => card(html`<div class="oops">${pic('warn')}</div><h1 tabindex="-1">${title}</h1><p class="say">${text}</p>${b('reload', 'Start again', { cls: 'big', ico: 'retry' })}${home && house()}`, true),

  thing: ({ name, size }) => card(html`<h1 tabindex="-1">${cap(name)}</h1><p class="say">${size}</p>${names(name, 'rename')}<div class="row">${b('drop', 'Not there', { cls: 'coral grow', ico: 'exit' })}${b('shut', 'Done', { cls: 'grow', ico: 'check' })}</div>`),
  what: () => card(html`<h1 tabindex="-1">What is it?</h1>${names('', 'name')}${b('shut', 'Cancel', { cls: 'plain' })}`),

  /** r: {title, total, stars, best, tip, place, parts, again, next} */
  result: (r) => card(html`${r.stars > 0 && stars(r.stars)}<h1 tabindex="-1">${r.title}</h1>
    <div class="sum"><b class="total" role="img" aria-label="Landing ${r.total}">${r.total}</b>${r.best && html`<span class="best">New best!</span>`}</div>
    ${r.goal && html`<p class="news">${pic('check')}<span>${r.goal}</span></p>`}${r.tip && html`<p class="tip">${r.tip}</p>`}
    <div class="row two">${r.again && b('again', T.again, { cls: 'big', ico: 'runway' })}${b('go', 'Take off', { cls: `big ${r.again ? 'calm' : ''}`, ico: 'plane' })}</div>
    <div class="row">${b('addroom', 'Add a room', { cls: 'small', ico: 'room' })}${b('move', 'Move runway', { cls: 'small', ico: 'runway' })}${b('menu', 'More', { cls: 'small', ico: 'gear' })}</div>`),

  pause: ({ flying, why }) => card(html`<h1 tabindex="-1">${why ? 'Still there?' : T.paused}</h1>${why && html`<p class="say">${why}</p>`}${flying && b('resume', T.resume, { cls: 'big', ico: 'play' })}
    <div class="row">${b('addroom', 'Add a room', { cls: 'small', ico: 'room' })}${b('move', 'Move runway', { cls: 'small', ico: 'runway' })}${b('lineup', 'Line up', { cls: 'small', ico: 'sight' })}</div>
    <div class="row">${b('scan', 'Scan again', { cls: 'small', ico: 'retry' })}${b('setting', 'Swap up, down', { cls: 'small', ico: 'path', arg: 'invertY' })}${b('quit', 'House game', { cls: 'small', ico: 'exit' })}</div>`, true),

  sure: () => card(html`<h1 tabindex="-1">Scan again?</h1><p class="say">This forgets the saved home.</p>${b('fresh', 'Yes, forget it', { cls: 'big', ico: 'retry' })}${b('shut', 'Keep it', { cls: 'plain' })}`, true),
  text: ({ text }) => card(html`<h1 tabindex="-1">Report</h1><p class="say">Copying did not work. Hold on the text and copy it.</p><textarea class="text" readonly>${text}</textarea>${b('shut', 'Close', { cls: 'big' })}`, true),
};
const names = (now, act) => html`<div class="names">${NAMES.map((n) => b(act, cap(n), { arg: n, cls: n === now ? 'on' : '' }))}</div>`;

export function createGlass(root, { on }) {
  addStyle(); addArStyle();
  root.innerHTML = '<div id="glass"></div><div id="tags"></div><div id="hud"></div><canvas id="mini" hidden></canvas><svg id="aim" viewBox="0 0 64 64" hidden aria-hidden="true"><path d="M32 8v12M32 44v12M8 32h12M44 32h12"/><path d="M32 8v12M32 44v12M8 32h12M44 32h12"/></svg><div id="where" hidden></div><div id="sheet"></div>';
  const $ = (id) => root.querySelector(`#${id}`), hud = $('hud'), sheet = $('sheet'), where = $('where'), tags = new Map();
  hud.innerHTML = '<div class="arTop"></div><div class="arSay" role="status" hidden></div><div class="arGap"></div><div class="arFound" hidden></div><div class="arMain"></div>';
  where.innerHTML = icon('arrow');
  const [top, say, , found, main] = hud.children, was = new Map();
  const put = (key, value, apply) => { const k = typeof value === 'object' ? JSON.stringify(value) : value; if (was.get(key) !== k) { was.set(key, k); apply(value); } };
  let news = null, line = '', lineAt = 0, open = null;

  const act = (e) => { const el = e.target.closest?.('[data-act]'); if (!el || el.disabled) return; on(el.dataset.act, el.dataset.arg || undefined, el); };
  root.addEventListener('click', act);
  root.addEventListener('pointerup', (e) => { if (!e.isPrimary && e.pointerType === 'touch' && !e.target.closest('#glass')) act(e); });       // a second finger makes no click

  return {
    glass: $('glass'), mini: $('mini'),
    /** v: {kind, say, tone, found, goal, main, off, act, ico, small: [[act, label, icon]], keys: [[act, icon, words]], aim, bar, mini}. Touches the page only where something changed. */
    hud(v, now = performance.now()) {
      put('kind', v.kind || '', (k) => { root.classList.toggle('fly', k === 'fly'); root.classList.toggle('scan', k === 'scan'); });
      put('top', [v.goal, v.keys], () => { top.innerHTML = html`${v.goal && html`<div class="chip">${pic(v.goal.icon)}<span>${v.goal.words}${v.goal.progress && html` <small>${v.goal.progress}</small>`}</span></div>`}<span class="fill"></span>${(v.keys || []).map(([a, i, w]) => b(a, '', { ico: i, aria: w, cls: 'round' }))}`.raw; });
      if (news && now > news.until) news = null;
      const words = news ? news.text : v.say || '', tone = news ? news.tone : v.tone || '';       // one message at a time
      if (words !== line && (news || !line || !words || now - lineAt > 900)) { line = words; lineAt = now; say.textContent = words; say.hidden = !words; }
      if (words === line) put('tone', tone, (t) => { say.className = `arSay ${t}`; });
      put('found', v.found || '', (t) => { found.textContent = t; found.hidden = !t; });
      put('main', [v.act, v.main, v.off, v.ico, v.small, v.bar !== undefined], () => {
        main.innerHTML = html`${v.bar !== undefined && html`<div class="arBar"><i></i></div>`}${v.small?.length && html`<div class="row">${v.small.map(([a, l, i]) => b(a, l, { ico: i }))}</div>`}${v.main && b(v.act, v.main, { cls: 'big', ico: v.ico, off: v.off })}`.raw; was.delete('bar');
      });
      if (v.bar !== undefined) put('bar', Math.round(v.bar * 50) / 50, (n) => { main.querySelector('.arBar i').style.transform = `scaleX(${n})`; });
      put('aim', v.aim || '', (a) => { $('aim').toggleAttribute('hidden', !a); $('aim').setAttribute('class', a); });
      put('mini', !!v.mini, (m) => { $('mini').hidden = !m; });
    },
    news(text, tone = '', seconds = 1.6) { news = { text, tone, until: performance.now() + seconds * 1000 }; },
    /** The arrow at the edge towards something out of the picture. angle: 0 up, clockwise; null hides it. */
    point(angle) {
      put('off', angle === null, (o) => { where.hidden = o; }); if (angle === null) return;
      const w = innerWidth / 2 - 44, h = innerHeight / 2 - 250, x = Math.sin(angle), y = -Math.cos(angle), k = Math.min(w / Math.max(Math.abs(x), 1e-6), h / Math.max(Math.abs(y), 1e-6));
      where.style.transform = `translate(${Math.round(innerWidth / 2 + x * k)}px,${Math.round(innerHeight / 2 + y * k)}px) rotate(${Math.round(angle * 57.3)}deg)`;
    },
    /** list: [{key, words, x, y (px), on}] */
    tags(list) {
      const seen = new Set();
      for (const t of list) {
        seen.add(t.key); let el = tags.get(t.key);
        if (!el) { el = document.createElement('button'); el.type = 'button'; el.className = 'tag'; el.dataset.act = 'tag'; el.dataset.arg = t.key; $('tags').append(el); tags.set(t.key, el); }
        if (el.textContent !== t.words) el.textContent = t.words; el.classList.toggle('on', !!t.on);
        el.style.transform = `translate(${t.x.toFixed(0)}px,${t.y.toFixed(0)}px) translate(-50%,-50%)`;
      }
      for (const [k, el] of tags) if (!seen.has(k)) { el.remove(); tags.delete(k); }
    },
    sheet(name, data = {}) { open = name; sheet.innerHTML = name ? SHEETS[name](data).raw : ''; hud.style.visibility = $('tags').style.visibility = name ? 'hidden' : ''; sheet.querySelector('h1')?.focus({ preventScroll: true }); return sheet; },
    get open() { return open; },
    async copy(text) { try { await navigator.clipboard.writeText(text); return true; } catch {
      const el = document.createElement('textarea'); el.value = text; el.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'; root.append(el); el.select(); el.setSelectionRange(0, text.length); let ok = false; try { ok = document.execCommand('copy'); } catch { /* shown as text instead */ } el.remove(); return ok; } },
  };
}

/** The home from above, for the page before AR and for the line-up: walls, things with names, numbered spots. */
export function drawPlan(canvas, room, spots = [], now = -1) {
  const k = Math.min(3, devicePixelRatio || 1), W = canvas.width = canvas.clientWidth * k, H = canvas.height = canvas.clientHeight * k, c = canvas.getContext('2d'), p = room.plan();
  const all = [...p.walls.flatMap((w) => [[w.x0, w.z0], [w.x1, w.z1]]), ...[...p.boxes, ...p.rooms].flatMap((q) => q.corners.map((o) => [o.x, o.z])), ...spots.map((s) => [s.x, s.z])]; if (!all.length || !W) return;
  const x = all.map((q) => q[0]), z = all.map((q) => q[1]), x0 = Math.min(...x), x1 = Math.max(...x), z0 = Math.min(...z), z1 = Math.max(...z), pad = 22 * k, s = Math.min((W - 2 * pad) / Math.max(1, x1 - x0), (H - 2 * pad) / Math.max(1, z1 - z0));
  const X = (v) => W / 2 + (v - (x0 + x1) / 2) * s, Z = (v) => H / 2 + (v - (z0 + z1) / 2) * s;
  c.lineJoin = c.lineCap = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${12 * k}px ui-rounded,system-ui,sans-serif`;
  for (const q of p.boxes) { c.beginPath(); q.corners.forEach((o, i) => c[i ? 'lineTo' : 'moveTo'](X(o.x), Z(o.z))); c.closePath(); c.fillStyle = '#FFE34D'; c.fill(); c.lineWidth = 3 * k; c.strokeStyle = '#172044'; c.stroke(); }
  c.beginPath(); for (const w of p.walls) { c.moveTo(X(w.x0), Z(w.z0)); c.lineTo(X(w.x1), Z(w.z1)); } c.lineWidth = 5 * k; c.strokeStyle = '#172044'; c.stroke();
  c.fillStyle = '#172044'; for (const q of p.boxes) { const m = q.corners.reduce((a, o) => [a[0] + o.x / 4, a[1] + o.z / 4], [0, 0]); if (Math.min(Math.abs(q.corners[0].x - q.corners[2].x), 9) * s > 20 * k) c.fillText(q.name, X(m[0]), Z(m[1])); }
  spots.forEach((q, i) => { c.beginPath(); c.arc(X(q.x), Z(q.z), (i === now ? 13 : 10) * k, 0, 7); c.fillStyle = i === now ? '#FF6558' : i < now ? '#52F5BF' : '#FFF3DC'; c.fill(); c.lineWidth = 3 * k; c.stroke(); c.fillStyle = '#172044'; c.font = `900 ${14 * k}px ui-rounded,system-ui,sans-serif`; c.fillText(i + 1, X(q.x), Z(q.z) + k); });
}
