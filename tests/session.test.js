import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../src/session.js';
import { createSolid } from '../src/world/collide.js';
import { loadContent } from '../src/world/content.js';

const content = await loadContent('docs/v3/example/'), world = createSolid(content);

test('every mission starts, leaves the runway and keeps moving for a minute without a thumb', () => {
  for (const def of content.missions) {
    const g = createSession(def, world, { random: () => 0.5 }); g.go(); let still = 0, worst = 0, flew = false;
    for (let i = 0; i < 3600 && !g.over; i++) { g.update(1 / 60, { x: 0.35, y: 0.05 }); const s = g.s; flew ||= s.mode === 'air'; still = s.speed < 1 ? still + 1 / 60 : 0; worst = Math.max(worst, still); assert.ok(Number.isFinite(s.x + s.y + s.z) && world.room(s), `${def.id} left the house`); }
    assert.ok(flew, def.id); assert.ok(worst < 3, `${def.id} stood still for ${worst.toFixed(1)} s`);
  }
});
