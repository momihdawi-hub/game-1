// What the player keeps: stars, best results, coins, planes and settings. Never throws, whatever the store does.

const KEY = 'toy-plane-v3', VERSION = 1;
export const PLANE_STARS = { glider: 0, firefighter: 6, jet: 14 };   // stars to own a plane; the plane of mission 1 is free
const STAR_COINS = 10, LANDING_COINS = 5, GOOD_LANDING = 2;          // coins are only for looks
const OPEN_AHEAD = 2;                                                // unfinished missions open at any time

const DEFAULTS = { tilt: false, invertY: false, side: 'right', sensitivity: 1, sound: true, music: true, reduced: false, quality: 'auto' };
const CHOICES = { side: ['left', 'right'], quality: ['auto', 'low', 'high'] };
const fits = (key, v) => Object.hasOwn(DEFAULTS, key) && typeof v === typeof DEFAULTS[key]
  && (!CHOICES[key] || CHOICES[key].includes(v)) && (key !== 'sensitivity' || (v >= 0.2 && v <= 3));

const number = (v, low, high) => (Number.isFinite(v) ? Math.min(high, Math.max(low, v)) : low);
const object = (v) => (v && typeof v === 'object' ? v : {});

/** Keeps every part of a save that makes sense and drops the rest. */
function clean(raw) {
  const d = object(raw), missions = Object.create(null), settings = { ...DEFAULTS };
  for (const [id, m] of Object.entries(object(d.missions))) {
    const stars = Math.round(number(m?.stars, 0, 3));
    if (stars) missions[id] = { stars, time: m.time > 0 && Number.isFinite(m.time) ? m.time : null, total: number(m.total, 0, 100) };
  }
  for (const [k, v] of Object.entries(object(d.settings))) if (fits(k, v)) settings[k] = v;
  return { v: VERSION, coins: Math.floor(number(d.coins, 0, 1e9)), plane: Object.hasOwn(PLANE_STARS, d.plane) ? d.plane : null, missions, settings };
}

function browserStore() { try { return globalThis.localStorage; } catch { return null; } }

export function createProgress(store = browserStore()) {
  let data, saved = true, list = [];
  const recorded = new WeakSet();
  try { data = clean(JSON.parse(store.getItem(KEY))); } catch { data = clean(null); }
  function save() { try { store.setItem(KEY, JSON.stringify(data)); saved = true; } catch { saved = false; } }

  // Missions that were renamed or removed keep counting, so a plane is never taken away.
  const stars = () => Object.values(data.missions).reduce((sum, m) => sum + m.stars, 0);
  const locked = (type) => type !== list[0]?.plane && stars() < PLANE_STARS[type];
  const planes = () => Object.entries(PLANE_STARS).map(([type, need]) => ({ type, locked: locked(type), stars: type === list[0]?.plane ? 0 : need, chosen: type === chosen() }));
  const chosen = () => (data.plane && !locked(data.plane) ? data.plane : PLANE_STARS[list[0]?.plane] === undefined ? 'glider' : list[0].plane);

  /** `locked` missions cannot start yet. `lent`: the player does not own this plane, the mission lends it. */
  function missions(next = list) {
    list = Array.isArray(next) ? next : [];
    let waiting = 0;
    return list.map((def) => {
      const m = data.missions[def.id], shut = !m && waiting++ >= OPEN_AHEAD;
      return { ...def, stars: m?.stars || 0, best: m ? { ...m } : null, locked: shut, lent: Object.hasOwn(PLANE_STARS, def.plane) && locked(def.plane) };
    });
  }

  const open = () => [
    ...missions().filter((m) => !m.locked).map((m) => ({ kind: 'mission', id: m.id, title: m.title })),
    ...planes().filter((p) => !p.locked).map((p) => ({ kind: 'plane', id: p.type })),
  ];

  /** Saves a finished mission and fills in coins, best, isBest and unlocked of the same result. */
  function record(result) {
    if (!result?.finished || recorded.has(result)) return result;
    recorded.add(result);
    const old = data.missions[result.id], before = open(), total = number(result.landing?.total, 0, 100);
    const time = Math.min(old?.time ?? Infinity, result.time), best = { stars: Math.max(old?.stars || 0, result.stars), time, total: Math.max(old?.total || 0, total) };
    const landed = total > (old?.total || 0);
    const coins = STAR_COINS * (best.stars - (old?.stars || 0)) + (landed && result.landing.stars >= GOOD_LANDING ? LANDING_COINS : 0);
    data.missions[result.id] = best; data.coins += coins; save();
    const had = new Set(before.map((u) => `${u.kind} ${u.id}`));
    return Object.assign(result, {
      coins, best: { ...best }, isBest: !old || landed || best.stars > old.stars || time < (old.time ?? Infinity),
      unlocked: open().filter((u) => !had.has(`${u.kind} ${u.id}`)),
    });
  }

  return {
    missions, record, planes,
    setPlane(type) { if (!Object.hasOwn(PLANE_STARS, type) || locked(type)) return false; data.plane = type; save(); return true; },
    set(key, value) { if (!fits(key, value)) return false; data.settings[key] = value; save(); return true; },
    /** Forgets the game, keeps the settings. */
    reset() { data = { ...clean(null), settings: data.settings }; save(); },
    get coins() { return data.coins; }, get stars() { return stars(); }, get plane() { return chosen(); },
    get picked() { return data.plane && !locked(data.plane) ? data.plane : null; },      // only when the player chose one
    get settings() { return { ...data.settings }; },
    get saved() { return saved; },             // false: the last save was refused, nothing is kept after closing
  };
}
