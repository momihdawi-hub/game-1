// The way to the target: door points in order, then the target itself.
import { ROOMS } from '../world/house.js';

const NEAR = 3.5;        // units: this close to a door point is past it
const FUNNEL = 5;        // units from the line into the door that still lead through it
const BACK = 5;          // units behind a passed point before it shows again
const DETOUR = 0.7;      // another way round must be this much shorter than the usual one
const away = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** Usually world.path. Another way with no more doors wins if it is clearly shorter from here: the garden has two. */
function doors(world, s, from, target) {
  const to = target.room;
  if (!world.path || !from || !to || from === to) return [];
  const length = (way) => [...way, target].reduce((sum, p, i, all) => sum + away(i ? all[i - 1] : s, p), 0);
  const usual = world.path(from, to) || [];
  let best = usual, least = length(usual) * DETOUR;
  for (const via of Object.keys(ROOMS)) {
    if (via === from || via === to) continue;
    const way = [...(world.path(from, via) || []), ...(world.path(via, to) || [])];
    if (way.length <= usual.length && length(way) < least) { best = way; least = length(way); }
  }
  return best;
}

export function createRoute(world) {
  let room = null, target = null, points = [], passed = 0;

  // How far the plane is past a point towards the next one, and how far beside that line.
  function progress(s, p, next) {
    const l = away(p, next) || 1, d = { x: (next.x - p.x) / l, y: (next.y - p.y) / l, z: (next.z - p.z) / l };
    const v = { x: s.x - p.x, y: s.y - p.y, z: s.z - p.z }, along = v.x * d.x + v.y * d.y + v.z * d.z;
    return { along, beside: Math.sqrt(Math.max(0, v.x * v.x + v.y * v.y + v.z * v.z - along * along)) };
  }

  return {
    clear() { room = target = null; points = []; passed = 0; },
    to(goal, s) {
      const here = world.room?.(s) || room;               // outside every room: keep the last one
      if (here !== room || goal !== target) {
        room = here; target = goal; passed = 0;
        points = [...doors(world, s, here, goal), goal];
      }
      while (passed > 0 && progress(s, points[passed - 1], points[passed]).along < -BACK) passed--;
      while (passed < points.length - 1) {
        const q = progress(s, points[passed], points[passed + 1]);
        if (away(s, points[passed]) > NEAR && !(q.along > 0 && q.beside < FUNNEL)) break;
        passed++;
      }
      return points.slice(passed);
    },
  };
}
