// Loads what ChatGPT's team delivers. A broken or missing file is logged once and left out.
import { ROOMS } from './house.js';

const PLANES = ['glider', 'firefighter', 'jet'], TRY = 20000, node = typeof process !== 'undefined' && !!process.versions?.node && typeof document === 'undefined';
const BASIC = { body: '#FFE34D', accent: '#244DE8', runway: '#172044', guide: '#52F5BF', warning: '#FF6558', cream: '#FFF3DC' };
const wait = (ms) => new Promise((go) => setTimeout(go, ms));
const limit = (job) => { let t; return Promise.race([job, new Promise((_, no) => { t = setTimeout(() => no(new Error('took too long')), TRY); })]).finally(() => clearTimeout(t)); };
const twice = (get) => limit(get('')).catch(async () => { await wait(400); return limit(get('?again')); });   // a new address, as a browser may remember the failure

async function json(url) {
  if (url.startsWith('file:')) return JSON.parse(await (await import('node:fs/promises')).readFile(new URL(url), 'utf8'));
  const r = await fetch(url); if (!r.ok) throw new Error(`answer ${r.status}`); return r.json();
}

/** `base` is the content folder, relative to the page (in Node: to the working folder). */
export async function loadContent(base = 'content/', onProgress = () => {}) {
  const from = node ? `file://${process.cwd()}/` : document.baseURI, root = new URL(base.replace(/\/*$/, '/'), from).href;
  const out = { base: root, palette: BASIC, rooms: {}, models: {}, planes: {}, missions: [], missing: [] };
  let done = 0, shown = 0, total = 2 + Object.keys(ROOMS).length + PLANES.length;
  const tell = () => onProgress(shown = Math.max(shown, Math.min(1, done / total)));
  const get = async (file, ok) => {
    try { const url = root + file, m = await twice((again) => (file.endsWith('.json') ? json : (u) => import(u))(url + again)); if (!ok(m)) throw new Error('is not in the agreed form'); return m; }
    catch (e) { out.missing.push(file); console.warn(`Content: ${file} left out: ${e.message}`); return null; }
    finally { done++; tell(); }
  };
  const asked = new Set(), model = async (name) => {
    const m = await get(`models/${name}.js`, (f) => typeof f.build === 'function'); if (m) out.models[name] = { build: m.build, colliders: Array.isArray(m.colliders) ? m.colliders : [] };
  };
  tell();
  await Promise.all([
    get('palette.js', (f) => f.PALETTE).then((m) => { if (m) out.palette = { ...BASIC, ...m.PALETTE }; }),
    get('missions.json', Array.isArray).then((m) => { if (m) out.missions = m; }),
    ...PLANES.map((p) => get(`planes/${p}.js`, (f) => typeof f.build === 'function').then((m) => { if (m) out.planes[p] = m; })),
    ...Object.keys(ROOMS).map(async (id) => {
      const m = await get(`rooms/${id}.js`, (f) => f.default); out.rooms[id] = m?.default || { look: {}, items: [] };
      const fresh = [...new Set((out.rooms[id].items || []).map((i) => i.model))].filter((n) => !asked.has(n)); fresh.forEach((n) => asked.add(n)); total += fresh.length;
      await Promise.all(fresh.map(model));
    }),
  ]);
  // A mission that needs something we could not load must not be offered.
  const has = (kind, ref) => { const [a, b] = String(ref).split('/'); return !!out.rooms[a]?.[kind]?.[b]; };
  out.missions = out.missions.filter((m) => { const ok = has('runways', m.start) && has('runways', m.end) && (m.steps || []).every((s) => has('spots', s)); if (!ok) { out.missing.push(`mission ${m.id}`); console.warn(`Content: mission ${m.id} left out: a place in it is missing`); } return ok; });
  done = total; tell(); return out;
}
