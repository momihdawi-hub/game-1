// What the phone remembers: the home, the runway in it, the goals, and what was going on when AR closed
// (leaving AR reloads the page). Numbers and names only, no pictures. Never throws, whatever the storage does.
const KEY = 'toy-plane-ar-2', FRESH = 15 * 60e3;          // ms a "you were here" note is worth showing
const browser = () => { try { return globalThis.localStorage; } catch { return null; } };

export function createStore(storage = browser(), now = Date.now) {
  let d; try { d = JSON.parse(storage.getItem(KEY)); } catch { /* starts empty */ }
  if (!d || typeof d !== 'object' || Array.isArray(d)) d = {};
  let kept = true;
  const put = (more) => { d = { ...d, ...more }; try { storage.setItem(KEY, JSON.stringify(d)); kept = true; } catch { kept = false; } return kept; };
  return {
    /** {room: text of room.save(), runway, at} or null */
    get home() { return typeof d.home?.room === 'string' ? d.home : null; },
    saveHome(room, runway = null) { return put({ home: { room, runway, at: now() } }); },
    forget() { put({ home: null, last: null, goals: {} }); },
    /** The last thing on the screen: {kind: 'scan' | 'result', ...}. Null once it is old. */
    get last() { return d.last && now() - d.last.at < FRESH ? d.last : null; },
    note(kind, more = {}) { return put({ last: { ...more, kind, at: now() } }); },
    clearNote() { put({ last: null }); },
    get best() { return d.best > 0 && Number.isFinite(d.best) ? d.best : 0; },
    record(total) { const better = total > this.best; if (better) put({ best: total }); return better; },
    get goals() { return d.goals && typeof d.goals === 'object' ? { ...d.goals } : {}; },
    goal(id) { put({ goals: { ...this.goals, [id]: 1 } }); },
    get kept() { return kept; },
  };
}
