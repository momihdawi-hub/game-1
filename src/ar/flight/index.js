// The toy plane in a real home: thumb, boost and brake as in the house game, on a map of the home (room.js).
// It never asks where the phone is, so it flies on, bumps and stays in a room nobody sees. No three.js, no page.
// In and out: metres and radians in the map's world. Inside: game units (1 = 10 cm), because src/flight does the flying.
import { PLANES, newFlight, stepFlight, takeOff, lift } from '../../flight/index.js';
import { createLanding } from '../../landing/index.js';
import { clamp, wrap, flat, gap, headingTo, steer, goTo, findCircle, orbit } from './pilot.js';
import { corners } from './shape.js';
import { sight, map } from './view.js';

const DEG = Math.PI / 180, STEP = 1 / 120;
// 0.7 m/s cruise, 1.2 boost, 0.35 brake. Turning circles of 0.4, 0.6 and 0.2 m radius: a full circle fits beside a sofa.
export const AR_PLANE = { radius: 0.9, min: 3.5, cruise: 7, boost: 12, max: 13.5, turn: 1.8, climb: 30 * DEG, dive: 30 * DEG, bank: 45 * DEG, bankLag: 0.13, noseLag: 0.16 };
export const WINGSPAN = 0.25;                // m, only for drawing: the ball that hits things is 18 cm wide
export const RUNWAY = { length: 1.3, width: 0.44 };

const T = {
  hill: 3.5,                                 // units/s given back of the 5 that src/flight takes for a straight climb: at 0.7 m/s it would hang
  freeze: 0.05, stun: 0.35, face: 0.1,       // s: the hit stands still, no control, and how long it flies backwards before it turns
  kick: 15, kickForce: 5,                    // units/s backwards, and more for a hard hit: about 30 cm
  wobble: 0.22, shake: 2.6,                  // s, swings a second
  still: 0.06,                               // less stick than this is a released thumb
  away: 7.5, door: 14, pull: 0.3,            // units ahead where it turns from a wall, units from a doorway, strength of the pull while steering
  hold: 3, holdAtStart: 1.2,                 // s without a thumb until it circles
  crumb: 3.5, crumbs: 400,                   // units between the points of the flown path
  soft: 5,                                   // units past the edge of the known home where the turn back is complete
  skid: 0.5,                                 // s on the floor beside a runway, then it hops up again
  wedged: 2,                                 // s without moving, then back to the last clear place
  land: 0.35,                                // m, the narrowest top that counts as a place to land
};
const LEVEL = 5;                             // units ahead it aims at to hold a height
let made = 0;

/**
 * room: createRoom(). runway: {x, z, y?, heading, length?, width?}, x and z its middle. plane: numbers that replace those of AR_PLANE.
 * steering: 'plane' (right is the plane's right) or 'viewer' (stick towards where it should go, seen by the player; needs `viewer` in update).
 */
export function createArFlight({ room, runway, plane = {}, steering = 'plane', random = Math.random }) {
  const base = { ...AR_PLANE, ...plane }, type = `ar-${++made}`, p = PLANES[type] = { ...base }, U = room.scale;
  let s, home, pads = [], known = -1, aimed = 'runway', out = [];
  let over, rest, idle, height, side, order, circle, path, bounce, freeze, rooms, still, safe, past, clock, last;

  const units = (r) => ({ ...RUNWAY, ...r, ...room.toGame(r), length: (r.length || RUNWAY.length) * U, width: (r.width || RUNWAY.width) * U, heading: r.heading || 0 });
  const landingOn = (r) => createLanding(r, { random, gear: base.radius, blocked: (a, b) => !!room.sweep(a, b, base.radius) });

  function reset() {
    home = { ...units(runway), id: 'runway', name: 'runway' };
    s = newFlight(type, home); known = -1; pads = [];
    over = bounce = circle = safe = past = last = null; rest = idle = freeze = clock = side = 0; order = null; height = null; out = [];
    path = [{ x: home.x, y: home.y + 10, z: home.z }]; rooms = room.room(s); still = { x: s.x, y: s.y, z: s.z, t: 0 };
    findPads();
  }

  // The runway, and every measured top that is wide enough; nearly square ones can be landed on in both directions.
  function findPads() {
    if (known === room.version) return; known = room.version;
    const list = [home];
    room.things.filter((t) => t.kind === 'box').forEach((t, i) => {
      if (!t.land || Math.min(t.w, t.d) < T.land) return;
      const at = { ...room.toGame({ x: t.x, z: t.z }), y: (t.y + t.h) * U, name: t.name, id: `${t.name}-${i}` };
      const lay = (length, width, heading) => list.push({ ...at, length: length * U, width: width * U, heading });
      if (t.w >= t.d * 0.8) lay(t.w, t.d, t.ry - Math.PI / 2);
      if (t.d >= t.w * 0.8) lay(t.d, t.w, t.ry);
    });
    pads = list.map((r) => ({ r, landing: pads.find((q) => JSON.stringify(q.r) === JSON.stringify(r))?.landing || landingOn(r) }));
  }
  const emit = (type, data) => out.push({ type, ...data });

  // ---------- who steers ----------

  function command(input, viewer, h) {
    const thumb = Math.hypot(input.x, input.y) > T.still || input.boost || input.brake;
    idle = thumb ? 0 : idle + h; if (thumb) circle = null;
    if (s.mode !== 'air') { height = null; idle = s.mode === 'roll' ? T.hold - T.holdAtStart : 0; return input; }
    if (s.climbOut > 0 || thumb) height = null; else height ??= s.y + s.vy * 0.15;
    const o = thumb ? byThumb(input, viewer) : order === 'home' ? flyHome() : idle > T.hold && !landingNow() ? hold() : glide();
    return backInside(o);
  }

  const level = (y) => clamp(Math.atan2(y - s.y, LEVEL) / (y > s.y ? base.climb : base.dive), -0.8, 0.8);

  function byThumb(i, viewer) {
    let o = i; const push = Math.min(1, Math.hypot(i.x, i.y));
    if (steering === 'viewer' && viewer) {                  // the stick is a direction; boost also climbs, brake also sinks
      const h = push > 0.12 ? viewer.heading - Math.atan2(i.x, i.y) : s.heading;
      o = { ...i, x: clamp(steer(s, base, h, 0).x * Math.min(1, push * 1.4), -1, 1), y: i.boost ? 0.7 : i.brake ? -0.35 : level(last?.level ?? s.y) };
      last = { level: i.boost || i.brake || last?.level === undefined ? s.y : last.level };
    }
    const d = doorAhead(); if (!d) return o;
    return { ...o, x: clamp(o.x + clamp(-d.off * 1.5, -T.pull, T.pull), -1, 1), y: s.y > d.top ? Math.min(o.y, -0.2) : o.y };
  }

  // The doorway it flies towards: how far the nose is off its middle, and the highest the plane may be.
  function doorAhead() {
    for (const d of room.doorways()) {
      const x = s.x - d.x, z = s.z - d.z, across = x * d.ux + z * d.uz, through = x * -d.uz + z * d.ux, way = Math.sign(through) || 1;
      if (Math.abs(through) > T.door || Math.abs(across) > d.w / 2 + Math.abs(through) * 0.7) continue;
      const aim = { x: d.x + way * d.uz * 4, z: d.z - way * d.ux * 4 }, off = wrap(headingTo(s, aim) - s.heading);
      if (Math.abs(off) < 0.8) return { off, top: d.h - base.radius - 1.5 };
    }
    return null;
  }

  // Nobody steers: level, at this height, through doorways, and gently away from what is ahead.
  function glide() {
    const d = doorAhead(), y = Math.min(height, d ? d.top : Infinity), o = { x: 0, y: level(y), boost: false, brake: false };
    if (d) { side = 0; const x = clamp(-d.off * 2, -0.8, 0.8); if (!ahead(s.heading + d.off)) return { ...o, x }; }
    const t = ahead(s.heading); if (!t) { side = 0; return o; }
    side ||= (ahead(s.heading - 1)?.t ?? 1) >= (ahead(s.heading + 1)?.t ?? 1) ? 1 : -1;
    return { ...o, x: side * Math.min(1, 1.1 - 0.6 * t.t), brake: t.t < 0.35 };
  }
  const ahead = (h) => room.sweep(s, { x: s.x - Math.sin(h) * T.away, y: s.y, z: s.z - Math.cos(h) * T.away }, base.radius);

  // Low over a place to land: let it touch, so no circling.
  const landingNow = () => !circle && pads.some(({ r }) => s.y - r.y < 2.5 && s.y > r.y && flat(s, r) < r.length);

  function hold(about) {
    if (!circle || (circle.none && clock > circle.none)) circle = findCircle(s, base, room, about) || { none: clock + 1 };
    if (circle.none) return glide();
    if (!circle.told) { circle.told = true; emit('hold', {}); }
    return orbit(s, base, room, circle);
  }

  // Back along the flown path, so through the same doorways, cutting every corner it can see round.
  function flyHome() {
    const start = path[0];
    if (circle || (flat(s, start) < 14 && !room.sweep(s, start, base.radius * 0.8))) { if (!circle) emit('home', {}); return hold(start); }
    const aim = path.find((c) => !room.sweep(s, c, base.radius + 0.6)) || path.find((c) => !room.sweep(s, c, base.radius * 0.9)) || path.at(-1);
    return goTo(s, base, room, aim);
  }

  function backInside(o) {
    const e = room.limit(s); if (!e) { past = null; return o; }
    if (!past) { past = true; emit('edge', {}); } circle = null;
    const k = clamp(e.out / T.soft, 0.3, 1), back = steer(s, base, e.heading, 0);
    return { ...o, x: o.x + (back.x - o.x) * k, boost: o.boost && k < 0.6 };
  }

  // ---------- what happens ----------

  function hit(e) {
    const n = room.near(s, base.radius + 0.5, e.name) || { nx: Math.sin(s.heading), ny: 0, nz: Math.cos(s.heading), x: s.x, y: s.y, z: s.z };
    emit('bump', { ...room.toMetres(n), nx: n.nx, ny: n.ny, nz: n.nz, name: e.name, soft: !!n.soft, force: e.force, room: room.room(s) });
    bounce = { t: 0, force: e.force, turn: s.roll >= 0 ? 1 : -1, clear: null }; freeze = T.freeze; circle = null;
    if (s.mode !== 'air') {                                 // a roll-out ends here; a plane sliding over the floor bounces and flies
      if (over || pads.some((q) => q.landing.phase === 'roll')) return;
      lift(s, 0); s.away = { heading: Math.atan2(-n.nx, -n.nz), pitch: 0.2 };
    }
    const k = T.kick + T.kickForce * e.force; s.kick = { x: n.nx * k, y: n.ny * k * 0.5, z: n.nz * k };
    if (!s.away) return;                                    // the ceiling: pushed down, still under control
    bounce.clear = s.away; s.away = { heading: s.heading, pitch: 0 }; s.stun = T.stun; s.speed = base.min * 0.5;
  }

  function touched(e) {
    let best = null;
    for (const q of pads) {
      if (Math.abs(e.y - q.r.y) > 1) continue;
      const a = Math.abs(Math.sin(s.heading - q.r.heading)); if (best && best.a <= a) continue;
      if (q.landing.phase === 'done') q.landing.reset();
      const r = q.landing.touch(e, s); if (r.onRunway) { best?.q.landing.reset(); best = { a, q }; }
    }
    if (!best) emit('skid', { name: e.name, ...room.toMetres(e) });
  }

  function slice(input, viewer, h) {
    clock += h;
    if (bounce) bounce.t += h;
    if (freeze > 0) { freeze -= h; return; }
    if (bounce?.clear && bounce.t > T.freeze + T.face) { if (s.stun > 0) s.away = bounce.clear; bounce.clear = null; }
    const o = command(input, viewer, h), help = s.mode === 'air' ? Math.sin(s.pitch) * T.hill : 0;
    for (const k of ['min', 'cruise', 'boost', 'max']) p[k] = base[k] + help;
    stepFlight(s, o, h, room);
    const events = s.events.splice(0);
    for (const e of events) if (e.type === 'touch') touched(e);
    for (const { r, landing } of pads) {
      s.events = events; const result = landing.update(s, h); s.events = [];
      if (result && !over) { over = { place: r.name, id: r.id, result }; emit('landed', over); if (r === home) order = null; }
    }
    for (const e of events) if (e.type === 'bump') hit(e);
    if (s.mode === 'air') {
      rest = 0; if (over) { over = null; for (const q of pads) q.landing.reset(); }
      remember();
    } else if (!over && (s.mode === 'ground' || s.mode === 'stopped') && pads.every((q) => q.landing.phase !== 'roll') && (rest += h) > T.skid) { rest = 0; lift(s, 0); s.climbOut = 0.9; }
    unstick(h);
  }

  // The flown path without its loops: back near an older point, what came after it is dropped.
  function remember() {
    if (s.stun > 0 || gap(s, path.at(-1)) < T.crumb) return;
    const c = { x: s.x, y: s.y, z: s.z }, i = path.findIndex((q) => gap(q, c) < T.crumb * 1.2 && !room.sweep(q, c, base.radius * 0.9));
    if (i >= 0) path.length = i + 1; else if (path.length < T.crumbs) path.push(c);
  }

  function unstick(h) {
    if (s.mode === 'air' && !room.near(s, base.radius + 0.6)) safe = { x: s.x, y: s.y, z: s.z };
    if (over || s.mode === 'parked' || gap(s, still) > 1.5) { still = { x: s.x, y: s.y, z: s.z, t: 0 }; return; }
    if ((still.t += h) < T.wedged) return;
    Object.assign(s, safe || { x: home.x, y: home.y + 8, z: home.z }); lift(s, 0); still = { x: s.x, y: s.y, z: s.z, t: 0 }; emit('freed', {});
  }

  /** Moves the plane by dt seconds. input: {x, y, boost, brake} as createInput gives it. Returns what happened, in metres:
   *  bump {x,y,z, nx,ny,nz, name, soft, force, room}, landed {place, id, result}, skid, room {name}, hold, home, edge, freed. */
  function update(dt, input = {}, viewer = null) {
    if (!(dt > 0)) return [];
    findPads(); dt = Math.min(dt, 0.25);
    const n = Math.max(1, Math.ceil(dt / STEP - 1e-6)), i = { x: +input.x || 0, y: +input.y || 0, boost: !!input.boost, brake: !!input.brake };
    for (let k = 0; k < n; k++) slice(i, viewer, dt / n);
    const now = room.room(s); if (now && now !== rooms && (now !== 'home' || !rooms)) { rooms = now; emit('room', { name: now }); }
    return out.splice(0);
  }

  /** Where to draw it: metres, with the wobble after a bump. Rotation as in the house game: (pitch, heading, -roll), order YXZ. */
  function pose() {
    const t = bounce ? bounce.t - T.freeze : 9, a = t < 0 ? 0 : (0.3 + 0.5 * (bounce?.force || 0)) * Math.exp(-t / T.wobble) * Math.sin(t * T.shake * 2 * Math.PI) * (bounce?.turn || 1);
    return { ...room.toMetres(s), heading: s.heading + a * 0.5, pitch: s.pitch + Math.abs(a) * 0.4, roll: s.roll + a, speed: s.speed / U, mode: s.mode, room: rooms };
  }

  reset();
  const pad = () => pads.find((q) => q.r.id === aimed) || pads[0];
  return {
    update, pose, reset,
    go() { if (s.mode === 'parked' || s.mode === 'stopped' || s.mode === 'ground') { over = null; idle = 0; for (const q of pads) q.landing.reset(); takeOff(s); } },
    /** 'Bring it back': flies to the runway and circles there. The thumb wins while it steers; false ends the order. */
    bringBack(on = true) { order = on ? 'home' : null; circle = null; },
    steer(frame) { steering = frame === 'viewer' ? 'viewer' : 'plane'; last = null; },
    setRunway(r) { runway = r; reset(); },
    places: () => { findPads(); return pads.map(({ r }) => ({ id: r.id, name: r.name, ...room.toMetres(r), heading: r.heading, length: r.length / U, width: r.width / U })); },
    aimAt(id) { aimed = id; },
    /** The landing guide of src/landing in game units, for the runway or the place set by aimAt. */
    guide: () => pad().landing.guide(s),
    /** Is it hidden from the phone, how far, which way: for the sound and the small picture. viewer: {x,y,z,f}. */
    sight: (viewer) => sight(room, pose(), viewer),
    map: (viewer) => map(room, { plane: pose(), path: path.map(room.toMetres), runway: { ...RUNWAY, ...runway, corners: corners({ x: home.x / U, z: home.z / U, w: home.width / U, d: home.length / U, ry: home.heading }) } }, viewer),
    dispose() { delete PLANES[type]; },
    get s() { return s; }, get over() { return over; }, get auto() { return s.mode !== 'air' || idle === 0 ? null : order === 'home' ? 'home' : circle && !circle.none ? 'hold' : 'level'; }, get stunned() { return freeze > 0 || s.stun > 0; },
  };
}
