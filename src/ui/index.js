// The interface: screens over the living house. See docs/v3/code.md, section "ui".
import { SCREENS, eraseAsk, eraseButton } from './screens.js'
import { createHud } from './hud.js'
import { addStyle } from './style.js'
import { T, ERASE, SETTINGS, TOASTS } from './text.js'
export { GAME } from './text.js'

/** Everything `on(action, data)` can be called with. */
export const ACTIONS = ['play', 'missions', 'mission', 'start', 'pause', 'resume', 'again', 'retry', 'next', 'home', 'back',
  'planes', 'plane', 'settings', 'setting', 'erase', 'ar', 'sound']
const browserStore = () => { try { return globalThis.localStorage } catch { return null } }

export function createUI(root, { on = () => {}, art = 'art/ui/', store = browserStore() } = {}) {
  addStyle()
  let name = null, data = {}, section = null, hud = null, retry = null, timers = [], frame = 0, toastTimer, pictures = {}, shown = -1
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let reduced = false
  const calm = () => reduced || still.matches
  const paintCalm = () => root.classList.toggle('still', calm())
  still.addEventListener?.('change', paintCalm); paintCalm()

  const note = document.createElement('div')
  note.className = 'toast'; note.setAttribute('role', 'status')
  root.append(note)

  const later = (ms, fn) => timers.push(setTimeout(fn, ms))
  function clear() {
    timers.forEach(clearTimeout); timers = []
    cancelAnimationFrame(frame); hud?.dispose(); hud = null
    section?.remove(); section = null; name = null; shown = -1
    root.querySelector('#boot')?.remove()
  }

  function show(screen, next = {}) {
    if (!SCREENS[screen]) screen = 'error'
    if (screen === 'loading' && root.querySelector('#boot')) { name = screen; return }       // index.html drew it already
    // The same screen again, after a setting or a choice of plane: stay where the player was
    const same = screen === name && section, place = same && section.querySelector('.scroll')?.scrollTop, had = same && section.contains(document.activeElement) && document.activeElement.dataset
    const focus = had?.act && `[data-act="${had.act}"][data-arg="${CSS.escape(had.arg ?? '')}"]`
    if (!same) hush()
    clear()
    name = screen; data = { ...next }
    if (data.missions) data.missions = data.missions.map((m, i) => ({ ...m, picture: pictures[m.id] = `mission-${String(i + 1).padStart(2, '0')}.svg` }))
    if (data.settings) { reduced = !!data.settings.reduced; paintCalm() }
    section = document.createElement('section')
    section.className = `screen s-${screen}`
    if (screen !== 'flying') section.dataset.noStick = ''
    section.innerHTML = SCREENS[screen](data).raw
    for (const img of section.querySelectorAll('img[data-src]')) {
      img.onload = () => img.parentNode?.classList.replace('wait', 'has')
      img.onerror = () => { img.parentNode?.classList.remove('wait'); img.remove() }
      img.src = art + img.dataset.src
    }
    root.prepend(section)
    if (screen === 'flying') hud = createHud(section, { store, busy: () => note.classList.contains('on') })
    else ((focus && section.querySelector(focus)) || section.querySelector('h1'))?.focus({ preventScroll: true })
    if (place) section.querySelector('.scroll').scrollTop = place
    else if (screen === 'missions') openAt(section.querySelector('[data-here]') ?? section.querySelector('li:last-child .stop'))
    if (screen === 'result') celebrate()
  }
  function openAt(stop) {
    const scroll = section.querySelector('.scroll'), row = stop?.closest('li')
    if (row) scroll.scrollTop = row.offsetTop + row.offsetHeight / 2 - scroll.clientHeight * 0.55
  }

  // Stars land one by one, then the total runs up. Buttons work from the first moment.
  function celebrate() {
    const total = section.querySelector('[data-at=total]'), won = data.stars || 0
    if (!total) return
    const to = +total.dataset.to || 0
    if (calm()) { total.textContent = to; return }
    for (let i = 0; i < won; i++) later(350 + i * 320, () => on('sound', 'star'))
    const start = performance.now() + 350 + won * 320
    const run = (now) => {
      const t = Math.min(1, Math.max(0, (now - start) / 800)), n = String(Math.round(to * (1 - (1 - t) ** 3)))
      if (total.textContent !== n) total.textContent = n
      if (t < 1) frame = requestAnimationFrame(run)
    }
    frame = requestAnimationFrame(run)
  }

  const check = (el) => { for (const b of el.closest('[role=radiogroup]').querySelectorAll('[role=radio]')) b.setAttribute('aria-checked', b === el) }
  // Shows the new value at once. main.js answers with show('settings'), which puts a refused one back.
  // on() is reached inside the tap: iPhones ask for motion only then.
  function change(key, value) {
    if (key === 'reduced') { reduced = value; paintCalm() }
    on('setting', { key, value })
  }

  const acts = {
    back: () => on(name === 'brief' ? 'missions' : 'back'),
    shut(el) {
      el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope')
      toast(name === 'planes' ? T.starsToOpen(data.planes.find((p) => p.type === el.dataset.arg)?.stars) : T.lockedWhy)
    },
    plane(el) { check(el); on('plane', el.dataset.arg) },
    switch(el) { const value = el.getAttribute('aria-checked') !== 'true'; el.setAttribute('aria-checked', value); change(el.dataset.arg, value) },
    pick(el) {
      const key = el.closest('[data-key]').dataset.key
      check(el)
      change(key, SETTINGS.find((s) => s.key === key).choices.find(([v]) => String(v) === el.dataset.arg)[0])
    },
    ask: () => erase(eraseAsk(), 'keep'),
    keep: () => erase(eraseButton(), 'ask'),
    erase() { on('erase'); toast(ERASE.done) },
    reload: () => (retry ? retry() : location.reload()),
    anyway() { const url = new URL(location.href); url.searchParams.set('desk', ''); location.href = url },
    async copy(el) {
      try { await navigator.clipboard.writeText(el.dataset.arg); toast(T.copied, 'good') }
      catch { getSelection()?.selectAllChildren(section.querySelector('.url')) }
    },
  }
  function erase(markup, focus) {
    const el = section.querySelector('[data-at=erase]')
    el.innerHTML = markup.raw
    el.querySelector(`[data-act=${focus}]`).focus({ preventScroll: true })
    el.scrollIntoView({ block: 'end' })
  }

  function click(e) {
    const el = e.target.closest?.('[data-act]')
    if (!el || !section?.contains(el)) return
    const act = el.dataset.act
    if (acts[act]) acts[act](el); else on(act, el.dataset.arg || undefined)
  }
  // Arrow keys inside a group of choices, as screen readers and keyboards expect
  function keys(e) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], el = e.target.closest?.('[role=radio]')
    if (!step || !el) return
    const all = [...el.closest('[role=radiogroup]').querySelectorAll('[role=radio]')]
    all[(all.indexOf(el) + step + all.length) % all.length].focus()
    e.preventDefault()
  }
  const resize = () => hud?.measure()
  // A second finger gives no click while the first one steers, so Pause listens to the finger itself
  function finger(e) { if (e.pointerType === 'touch' && e.target.closest?.('[data-act=pause]') && section?.contains(e.target)) { e.preventDefault(); on('pause') } }
  root.addEventListener('pointerup', finger)
  root.addEventListener('click', click)
  root.addEventListener('keydown', keys)
  addEventListener('resize', resize)

  /** An id from TOASTS or plain words; it replaces the one on screen. kind: 'step', 'good', 'warn' or nothing. */
  function toast(id, kind = '') {
    const words = TOASTS[id] ?? String(id)
    clearTimeout(toastTimer)
    if (note.textContent !== words) note.textContent = words
    note.className = `toast on ${kind}`
    toastTimer = setTimeout(() => note.classList.remove('on'), 1300 + words.length * 45)
  }

  // A new screen starts without old news. The same screen again keeps it: "Tilt is blocked" comes just before settings redraw.
  function hush() { clearTimeout(toastTimer); note.className = 'toast'; note.textContent = '' }

  /** Loading, 0 to 1. */
  function busy(p) {
    const n = Math.round(Math.min(1, Math.max(0, p || 0)) * 100), boot = root.querySelector('#boot')
    if (!boot || n === shown) return
    shown = n
    boot.style.setProperty('--p', n / 100)
    boot.classList.add('real')
    boot.querySelector('[role=progressbar]').setAttribute('aria-valuenow', n)
    const words = n > 79 ? T.almost : T.loading, el = boot.querySelector('.bootText')
    if (el.textContent !== words) el.textContent = words
  }

  return {
    show, toast, busy,
    hide() { hush(); clear() },
    update(view) { hud?.update(view) },
    hint: (id) => hud?.hint(id) ?? false,
    error(kind, again) { retry = again ?? null; show('error', { kind }) },
    get screen() { return name },
    dispose() {
      clear(); clearTimeout(toastTimer); note.remove()
      root.removeEventListener('click', click); root.removeEventListener('keydown', keys); removeEventListener('resize', resize)
      still.removeEventListener?.('change', paintCalm)
    },
  }
}
