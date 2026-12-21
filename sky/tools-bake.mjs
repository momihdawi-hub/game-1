// Writes the island as a grid, so a phone does not have to compute it. node sky/tools-bake.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { shape, SIZE, GRID } from './src/land.js';
const out = new Int16Array(GRID * GRID); for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) out[j * GRID + i] = Math.round(shape((i / (GRID - 1) - 0.5) * SIZE, (j / (GRID - 1) - 0.5) * SIZE) * 50);
mkdirSync(new URL('./data/', import.meta.url), { recursive: true }); writeFileSync(new URL('./data/island.bin', import.meta.url), Buffer.from(out.buffer)); console.log('baked', out.byteLength);
