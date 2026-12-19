// A robot flies every mission and says if it is fair:  node tools/fly.mjs [content folder] [--runs 5] [--skill good|beginner|clumsy] [--only id]
// Without --skill it flies as good and as beginner, and suggests times for gold and silver.
import { loadContent } from '../src/world/content.js';
import { flyMission, SKILLS } from '../tests/robot.js';

const args = process.argv.slice(2), take = (name, or) => { const i = args.indexOf(name); return i < 0 ? or : args.splice(i, 2)[1]; };
const runs = Math.max(1, Number(take('--runs', 5)) || 5), one = take('--skill', null), only = take('--only', null), folder = args[0] || 'content';
if (one && !SKILLS[one]) { console.error(`--skill must be ${Object.keys(SKILLS).join(', ')}`); process.exit(1); }
const content = await loadContent(folder), at = (list, q) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * q))];
const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0), f = (v, n = 4) => (Number.isFinite(v) ? v.toFixed(0) : '-').padStart(n);
const top = (list) => Object.entries(list.reduce((m, k) => ({ ...m, [k]: (m[k] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, n]) => `${k} x${n}`).join(', ');

console.log(`${folder}, ${runs} runs each. time = median of finished flights\n${'mission'.padEnd(16)}${'plane'.padEnd(12)}${'pilot'.padEnd(10)}done  time  gold silv  stars 3/2/1  land  bumps  stuck`);
for (const def of content.missions) {
  const times = {};
  for (const skill of one ? [one] : ['good', 'beginner']) {
    const all = Array.from({ length: runs }, (_, i) => flyMission(def, content, { skill, seed: i + 1 })), ok = all.filter((r) => r.finished), n = (k) => ok.filter((r) => r.stars === k).length;
    times[skill] = ok.map((r) => r.time);
    console.log(`${def.id.padEnd(16)}${def.plane.padEnd(12)}${skill.padEnd(9)}${f(ok.length / runs * 100)}% ${f(at(times[skill], 0.5), 5)} ${f(def.gold, 5)} ${f(def.silver)}  ${`${n(3)}/${n(2)}/${n(1)}`.padStart(10)} ${f(mean(ok.map((r) => r.landing.total)), 6)} ${mean(all.map((r) => r.bumps)).toFixed(1).padStart(6)} ${Math.max(...all.map((r) => r.stuck)).toFixed(1).padStart(6)}`);
    const bumped = top(all.flatMap((r) => r.log.filter((l) => l.kind === 'bump').map((l) => `${l.room} ${l.name}`))), stuck = top(all.filter((r) => r.stuck > 1.5).map(({ stuckAt: q }) => `${q.room} ${q.item} at ${q.x.toFixed(0)},${q.y.toFixed(0)},${q.z.toFixed(0)}`));
    const lost = top(all.filter((r) => !r.finished).map((r) => r.broken || `${r.log.findLast((l) => l.kind === 'target')?.id}`));
    if (bumped) console.log(`    bumps: ${bumped}`);
    if (stuck) console.log(`    STUCK: ${stuck}`);
    if (lost) console.log(`    NOT FINISHED, last target: ${lost}`);
  }
  // Gold: what a good pilot makes nine times in ten, with a tenth to spare. Silver: three beginners in four.
  if (!one && times.good.length && times.beginner.length) { const g = Math.ceil(at(times.good, 0.9) * 1.1); console.log(`    suggested: gold ${g}, silver ${Math.max(Math.ceil(g * 1.4), Math.ceil(at(times.beginner, 0.75)))}`); }
}
