// Writes the list of files the first screen needs into index.html, so a phone asks for all at once.
// node tools/preload.mjs          node tools/preload.mjs --check
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
const root = new URL('..', import.meta.url).pathname, seen = new Set();
const visit = (f) => { if (seen.has(f)) return; seen.add(f); for (const [, to] of readFileSync(join(root, f), 'utf8').matchAll(/(?:from|import)\s*\(?\s*'(\.{1,2}\/[^']+\.js)'/g)) visit(normalize(join(dirname(f), to))); };
visit('src/main.js');
const list = (d) => readdirSync(join(root, 'content', d)).filter((f) => f.endsWith('.js')).sort().map((f) => `content/${d}/${f}`);
const rooms = list('rooms');
const files = [...seen, 'content/palette.js', ...rooms, ...list('planes'), ...list('models')];
const cdn = ['three.module.min.js', 'three.core.min.js'].map((f) => `<link rel="modulepreload" href="https://cdn.jsdelivr.net/npm/three@0.183.2/build/${f}" crossorigin>`);
const block = `<!-- preload -->\n${[...cdn, ...files.map((f) => `<link rel="modulepreload" href="${f}">`)].join('\n')}\n<!-- /preload -->`;
const page = readFileSync(join(root, 'index.html'), 'utf8'), old = /<!-- preload -->[\s\S]*<!-- \/preload -->/;
const next = old.test(page) ? page.replace(old, block) : page.replace(/(<script type="importmap">.*<\/script>)/, `$1\n${block}`);
if (process.argv.includes('--check')) { if (next !== page) { console.log('index.html needs: node tools/preload.mjs'); process.exit(1); } } else { writeFileSync(join(root, 'index.html'), next); console.log(`${files.length} files listed`); }
