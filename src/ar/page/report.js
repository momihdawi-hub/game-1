// The text he can paste to us after a scan. Numbers and names of things only: no pictures, no place, no address.
const n = (v, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : '?');

/** Middle, spread and count of the floor hits: is the floor one level? */
export function createFloorStats() {
  let y = [];
  return { add(v) { y.push(v); if (y.length > 600) y = y.filter((_, i) => i % 2); }, reset() { y = []; },
    get stats() { const s = [...y].sort((a, b) => a - b), at = (k) => s[Math.min(s.length - 1, Math.floor(s.length * k))]; return { count: s.length, middle: at(0.5), spread: s.length ? at(0.9) - at(0.1) : NaN }; } };
}

export function report({ room, pace, floor, drift, walked, progress, device, photos, seconds, jumps, light }) {
  const p = pace.stats, f = floor.stats, lines = [
    'Toy plane AR scan',
    `${device.width}x${device.height} @${device.ratio} ${device.system} | ${device.bridge}`,
    `scan ${n(seconds, 0)} s, walked ${n(walked, 1)} m, jumps ${jumps}, light ${n(light)}`,
    `frames ${n(p.fps, 1)}/s, work ${n(p.ms, 1)} ms, worst ${n(p.worst, 0)} ms, over 8 ms ${n(p.over * 100, 0)}%, level ${p.level}, pictures ${photos}`,
    `tests ${n(p.casts, 1)}/s, hits ${n(p.hits, 1)}/s`,
    `floor y ${n(f.middle)} m, spread ${n(f.spread * 100, 1)} cm, ${f.count} hits, area ${n(progress?.area, 1)} m2`,
    `drift ${drift ? `${n(drift.dx * 100, 1)} ${n(drift.dy * 100, 1)} ${n(drift.dz * 100, 1)} cm, ${n(drift.turn * 180 / Math.PI, 1)} deg` : 'not measured'}`,
  ];
  for (const t of room.things) {
    if (t.kind === 'wall') lines.push(`wall ${n(Math.hypot(t.x1 - t.x0, t.z1 - t.z0))} long ${n(t.h)} high, ${n(t.x0)},${n(t.z0)} to ${n(t.x1)},${n(t.z1)}`);
    else if (t.kind === 'box') lines.push(`${t.name} ${n(t.w)} x ${n(t.d)} x ${n(t.h)} high, at ${n(t.x)},${n(t.z)} turn ${n(t.ry * 180 / Math.PI, 0)}`);
    else lines.push(`${t.kind} ${n(t.w)} x ${n(t.d ?? t.h)}, at ${n(t.x)},${n(t.z)}`);
  }
  return lines.join('\n');
}
