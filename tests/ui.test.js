import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { html, raw, clock, metres, edge, dial } from '../src/ui/html.js'
import { SCREENS, tipOf, pathOf } from '../src/ui/screens.js'
import { GAME, HINTS, STEPS, TOASTS, ERRORS, SETTINGS } from '../src/ui/text.js'
import { ACTIONS, createUI } from '../src/ui/index.js'
import { createProgress } from '../src/missions/index.js'
import { EVENTS } from '../src/missions/steps.js'

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
const missions = JSON.parse(read('content/missions.json')), progress = createProgress(null)
const data = { missions: progress.missions(missions), planes: progress.planes(), settings: progress.settings }
const result = { id: 'a', finished: true, stars: 2, time: 52, gold: 44, coins: 5, isBest: true, title: 'A', canLandAgain: true, hasNext: true, unlocked: [{ kind: 'plane', id: 'jet' }],
  landing: { soft: 31, angle: 24, centre: 12, calm: 8, total: 75, stars: 2, words: 'Nice.', tip: 'Softer.' } }
const acts = (markup) => [...markup.matchAll(/data-act="([^"]+)"/g)].map((m) => m[1])

test('loads without a page', () => assert.equal(typeof createUI, 'function'))

test('content text is escaped, our own markup is not', () => {
  assert.equal(html`<b title="${'"x"'}">${'<img>'}</b>${raw('<i></i>')}${false}${0}`.raw, '<b title="&quot;x&quot;">&lt;img&gt;</b><i></i>0')
  const bad = '<script>alert(1)</script>'
  for (const out of [SCREENS.brief({ title: bad, brief: bad, plane: bad }), SCREENS.missions({ missions: [{ id: bad, title: bad }] }), SCREENS.title({ next: { title: bad } }),
    SCREENS.pause({ title: bad }), SCREENS.computer({ url: bad }), SCREENS.result({ ...result, unlocked: [{ title: bad }], landing: { words: bad, tip: bad } })]) assert.ok(!out.raw.includes('<script'))
})

test('every screen draws, also with no data', () => {
  for (const [name, screen] of Object.entries(SCREENS)) for (const d of [undefined, data, result]) {
    const out = screen(d).raw
    assert.ok(out.length > 100, name)
    if (d === data && name !== 'brief') assert.doesNotMatch(out, /undefined|NaN|\[object/, name)
  }
})

test('result: landing again is the hook until the landing is perfect', () => {
  const two = SCREENS.result(result).raw, three = SCREENS.result({ ...result, landing: { ...result.landing, stars: 3 } }).raw
  assert.match(two, /class="b big hook" data-act="again"/); assert.match(two, /class="b big calm" data-act="next"/)
  assert.match(three, /class="b big calm" data-act="again"/); assert.match(three, /class="b big hook" data-act="next"/)
  assert.deepEqual(acts(two), ['missions', 'again', 'next', 'retry'])
  assert.deepEqual(acts(SCREENS.result({ ...result, canLandAgain: false, hasNext: false }).raw), ['missions', 'retry'])
  assert.deepEqual(acts(SCREENS.result({ ...result, finished: false }).raw), ['again', 'home'])
  assert.deepEqual(acts(SCREENS.result({ ...result, finished: false, canLandAgain: false }).raw), ['retry', 'home'])
})

test('tip: the clock only when only the clock cost the star', () => {
  assert.match(tipOf(result), /^8 seconds faster/)
  assert.equal(tipOf({ ...result, time: 40 }), 'Softer.')
  assert.equal(tipOf({ ...result, landing: { ...result.landing, stars: 1 } }), 'Softer.')
  assert.equal(tipOf({ ...result, finished: false }), 'Softer.')
})

test('every button has a name and leads somewhere', () => {
  const own = ['shut', 'switch', 'pick', 'ask', 'keep', 'reload', 'anyway', 'copy']
  for (const [name, screen] of Object.entries(SCREENS)) for (const d of [data, result]) {
    const out = screen(d).raw
    for (const act of acts(out)) assert.ok(ACTIONS.includes(act) || own.includes(act), `${name}: ${act}`)
    for (const [tag, inside] of [...out.matchAll(/<button([^>]*)>(.*?)<\/button>/gs)].map((m) => [m[1], m[2]]))
      assert.ok(/aria-label="[^"]+"/.test(tag) || inside.replace(/<[^>]+>/g, '').trim(), `${name}: button without a name`)
  }
})

test('settings match what the game saves', () => {
  assert.deepEqual(SETTINGS.map((s) => s.key).sort(), Object.keys(progress.settings).sort())
  for (const s of SETTINGS) {
    assert.equal(s.value, progress.settings[s.key])
    for (const [v] of s.choices ?? [[true], [false]]) assert.ok(progress.set(s.key, v), `${s.key} ${v}`)
  }
})

test('words for every id of the other parts', () => {
  const landing = read('src/landing/index.js'), main = read('src/main.js')
  for (const [, id] of landing.matchAll(/return '([a-z-]+)';/g)) assert.ok(HINTS[id], `hint ${id}`)
  for (const kind of Object.keys(EVENTS)) assert.ok(STEPS[kind] && TOASTS[kind], kind)
  for (const [, id] of main.matchAll(/ui\.toast\('([a-z0-9-]+)'/g)) assert.ok(TOASTS[id], `toast ${id}`)
  assert.ok(TOASTS['hurry-3'] && TOASTS['hurry-2'])
  for (const [, id] of main.matchAll(/ui\.error\([^)]*?'([a-z]+)'/g)) assert.ok(ERRORS[id], `error ${id}`)
})

test('pictures exist for every flight and plane', () => {
  missions.forEach((m, i) => assert.ok(existsSync(new URL(`../art/ui/mission-${String(i + 1).padStart(2, '0')}.svg`, import.meta.url)), m.id))
  for (const f of ['logo', 'app-icon', 'glider', 'firefighter', 'jet']) assert.ok(existsSync(new URL(`../art/ui/${f}.svg`, import.meta.url)), f)
})

test('arrow stays on the edge, on the right side', () => {
  const box = { left: 40, right: 350, top: 110, bottom: 510 }, near = (p, x, y) => assert.ok(Math.hypot(p.x - x, p.y - y) < 1e-6, JSON.stringify(p))
  near(edge(0, box), 195, 110); near(edge(Math.PI / 2, box), 350, 310); near(edge(Math.PI, box), 195, 510); near(edge(-Math.PI / 2, box), 40, 310)
  for (let a = 0; a < 7; a += 0.1) { const p = edge(a, box); assert.ok(p.x >= 39.999 && p.x <= 350.001 && p.y >= 109.999 && p.y <= 510.001) }
})

test('landing dial: too high is up, right is right, in the ring when good', () => {
  const g = { distance: 10, across: 0, height: 2, wanted: 2, angle: 0 }
  assert.deepEqual(dial(g, 9), { x: 0, y: 0, turn: -0, speed: 1 / 3, fast: false })
  assert.ok(dial({ ...g, height: 5 }, 9).y < 0); assert.ok(dial({ ...g, across: 2 }, 9).x > 0)
  assert.ok(dial({ ...g, angle: 0.3 }, 9).turn < 0, 'nose to the left')
  assert.ok(dial(g, 12).fast); assert.equal(dial(g, 99).speed, 1)
})

test('time, distance and path', () => {
  assert.equal(clock(75.4), '1:15'); assert.equal(clock(undefined), '0:00')
  assert.equal(metres(13), '1.4 m'); assert.equal(metres(43), '4 m'); assert.equal(metres(230), '23 m'); assert.equal(metres(-1), '0.0 m')
  assert.equal(pathOf(10).length, 10); assert.equal(pathOf(0).length, 0)
})

test('index.html: same name, same three.js as AR, the three places the game needs', () => {
  const page = read('index.html'), map = /<script type="importmap">.*<\/script>/
  assert.ok(page.includes(`<title>${GAME}</title>`) && page.includes(`alt="${GAME}"`))
  assert.equal(page.match(map)[0], read('ar.html').match(map)[0])
  for (const id of ['view', 'controls', 'ui', 'boot']) assert.ok(page.includes(`id="${id}"`), id)
  assert.match(read('art/ui/logo.svg'), new RegExp(`aria-label="${GAME}"`))
})
