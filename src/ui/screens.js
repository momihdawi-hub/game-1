// Every screen as a function: data in, markup out. No state, no page.
import { html, raw, clock } from './html.js'
import { icon } from './icons.js'
import { GAME, T, PLANES, STEPS, SETTINGS, ERASE, ERRORS } from './text.js'

const pic = (name, cls) => raw(icon(name, cls))
const button = (act, label, { cls = '', ico = '', arg, aria, sub } = {}) =>
  html`<button type="button" class="b ${cls}" data-act="${act}" data-arg="${arg ?? ''}" aria-label="${aria ?? label}">${ico && pic(ico)}${label && html`<span>${label}${sub && html`<small>${sub}</small>`}</span>`}</button>`
const round = (act, ico, aria, more) => button(act, '', { ico, aria, cls: 'round', ...more })
const head = (title, side = '') => html`<header class="head">${round('back', 'back', T.back)}<h1 tabindex="-1">${title}</h1>${side}</header>`
// The cardboard hanger of a toy's packet: the house shows through its hole
const hanger = raw('<svg class="hanger" viewBox="0 0 120 46" aria-hidden="true"><path fill="#FFF3DC" stroke="#172044" stroke-width="4" fill-rule="evenodd" d="M2 48V20Q2 2 20 2H100Q118 2 118 20V48M34 18a6 6 0 0 0 0 12h14a12.5 12.5 0 0 0 24 0h14a6 6 0 0 0 0-12H72a12.5 12.5 0 0 0-24 0Z"/></svg>')
const stars = (n, cls = '') => html`<span class="stars ${cls}" role="img" aria-label="${T.starsOf(n, 3)}">${[1, 2, 3].map((i) => pic('star', i <= n ? 'on' : ''))}</span>`
/** A picture from art/ui. If it does not load it removes itself and the spare shows. */
const art = (file, spare) => html`<span class="art ${file ? 'wait' : ''}">${spare}${file && html`<img data-src="${file}" alt="" draggable="false">`}</span>`
const logo = () => html`<span class="logo">${art('logo.svg', html`<b class="word">${GAME}</b>`)}</span>`
export const toy = (type) => art(`${PLANES[type] ? type : 'firefighter'}.svg`, pic('plane'))

const ORDER = ['soft', 'angle', 'centre', 'calm'], FULL = { soft: 40, angle: 30, centre: 20, calm: 10 }

/** The one thing to try next: the clock when only the clock cost the star, else what the landing says. */
export function tipOf(r) {
  const late = r.finished !== false && r.stars < 3 && r.landing?.stars >= 2 && r.time > r.gold
  return late ? T.faster(Math.ceil(r.time - r.gold)) : r.landing?.tip || ''
}
const unlockName = (u) => typeof u === 'string' ? u : u.title ?? PLANES[u.id]?.name ?? u.id

/** The flight path through `n` stops, the first at the bottom, one piece per flight. x 0..100, rows of `row`. */
export function pathOf(n, row = 120) {
  const at = (i) => [i % 2 ? 84 : 16, (n - i - 0.5) * row]
  return Array.from({ length: n }, (_, i) => {
    const [x, y] = at(i)
    if (!i) return `M50 ${n * row}Q${x} ${n * row} ${x} ${y}`
    const [x0, y0] = at(i - 1), m = (y0 + y) / 2
    return `M${x0} ${y0}C${x0} ${m} ${x} ${m} ${x} ${y}`
  })
}

export const SCREENS = {
  loading: ({ text = T.loading } = {}) => html`<div class="boot" id="boot">${logo()}
    <div class="strip" role="progressbar" aria-label="${text}" aria-valuemin="0" aria-valuemax="100"><i></i><b>${toy('firefighter')}</b></div><p class="bootText" role="status">${text}</p></div>`,

  title: ({ next, ar = true } = {}) => html`<h1 class="brand" tabindex="-1" aria-label="${GAME}">${logo()}</h1>
    <div class="doors">${button('play', T.play, { cls: 'huge', ico: 'play', sub: next?.title })}
    <div class="row">${button('missions', T.flights, { cls: 'small', ico: 'path' })}${button('planes', T.planes, { cls: 'small', ico: 'plane' })}${ar && button('ar', T.ar, { cls: 'small', ico: 'room' })}${button('settings', T.settings, { cls: 'small', ico: 'gear' })}</div></div>`,

  missions({ missions: list = [] } = {}) {
    const here = list.findIndex((m) => !m.locked && !m.stars), done = here < 0 ? list.length : here
    const got = list.reduce((n, m) => n + (m.stars || 0), 0), all = list.length * 3, bits = pathOf(list.length)
    return html`${head(T.flights, html`<span class="chip tally" role="img" aria-label="${T.starsOf(got, all)}">${pic('star')}<b>${got}</b><small>of ${all}</small></span>`)}
    <div class="scroll"><ol class="path">
      <svg viewBox="0 0 100 ${list.length * 120}" preserveAspectRatio="none" aria-hidden="true">${bits.map((d) => html`<path class="under" d="${d}"/>`)}${bits.map((d, i) => html`<path class="${i <= done ? 'flown' : 'ahead'}" d="${d}"/>`)}</svg>
      ${list.map((m, i) => html`<li class="${i % 2 ? 'right' : ''}"><button type="button" class="stop ${m.locked ? 'shut' : m.stars ? 'past' : 'open'}" data-act="${m.locked ? 'shut' : 'mission'}" data-arg="${m.id}"
        ${raw(i === here ? 'data-here' : '')} aria-disabled="${!!m.locked}" aria-label="${`${i + 1}. ${m.title}. ${m.locked ? T.locked : T.starsOf(m.stars || 0, 3)}`}">
        <span class="disc">${art(m.picture, html`<em>${i + 1}</em>`)}${m.locked && pic('lock')}${i === here && html`<span class="me">${toy(m.plane)}</span>`}</span>
        <span class="name"><b>${m.title}</b>${!m.locked && stars(m.stars || 0)}</span></button></li>`)}</ol></div>`
  },

  /** m = { ...mission, plane, jobs?: the kind of each step } */
  brief(m = {}) {
    const jobs = (m.jobs ?? []).filter((k) => STEPS[k])
    return html`${round('back', 'back', T.back, { cls: 'round corner' })}<div class="card">${hanger}<h1 tabindex="-1">${m.title}</h1><p class="say">${m.brief}</p>
      ${jobs.length > 0 && html`<ol class="jobs">${[...jobs, 'runway'].map((k) => html`<li class="${k}" role="img" aria-label="${STEPS[k]}">${pic(k)}</li>`)}</ol>`}
      <div class="facts"><div class="ride">${toy(m.plane)}<span><b>${PLANES[m.plane]?.name ?? m.plane}</b>${m.lent && html`<small>${T.lent}</small>`}</span></div>
      ${m.gold && html`<div class="gold"><small>${T.gold}</small><b>${clock(m.gold)}</b>${m.best?.time && html`<small>${T.yourBest} ${clock(m.best.time)}</small>`}</div>`}</div>
      ${button('start', T.start, { cls: 'big', ico: 'plane' })}</div>`
  },

  flying: () => html`<div class="top"><div class="chip job" data-at="job"><span data-at="ico"></span><b data-at="far"></b></div><div class="chip time" role="timer"><b data-at="time">0:00</b></div>${round('pause', 'pause', T.pause)}</div>
    <div class="pips" data-at="pips" aria-hidden="true"></div>
    <div class="guide" data-at="guide" hidden><svg viewBox="-44 -44 88 88" aria-hidden="true"><path class="way" d="M-9-40H9L22 40H-22Z"/><path class="mid" d="M0-34V36"/><circle class="aim" r="15"/><g data-at="dot"><path d="M0-13C2.5-13 3.5-10 3.5-6L14-1V4L3.2 3 2.5 8 7 11v2.5L0 12-7 13.5V11L-2.5 8-3.2 3-14 4V-1L-3.5-6C-3.5-10-2.5-13 0-13Z"/></g></svg>
      <div class="tell"><p data-at="hint"></p><div class="speed"><small>${T.speed}</small><i><b data-at="speed"></b></i></div></div></div>
    <div class="off" data-at="off" hidden>${pic('arrow')}</div><div class="coach" data-at="coach" role="status"></div>`,

  pause: (m = {}) => html`<div class="card">${hanger}<h1 tabindex="-1">${T.paused}</h1>${m.title && html`<p class="say">${m.title}</p>`}
    ${button('resume', T.resume, { cls: 'big', ico: 'play' })}<div class="row">${button('retry', T.restart, { cls: 'small', ico: 'retry' })}${button('settings', T.settings, { cls: 'small', ico: 'gear' })}${button('home', T.leave, { cls: 'small', ico: 'exit' })}</div></div>`,

  /** r = { ...missionResult, title, canLandAgain, hasNext, gold? } */
  result(r = {}) {
    const l = r.landing ?? {}, tip = tipOf(r), news = (r.unlocked ?? []).map(unlockName), once = r.canLandAgain ? 'again' : 'retry'
    if (r.finished === false) return html`<div class="card sad"><h1 tabindex="-1">${l.words || T.notYet}</h1>${tip && html`<p class="tip">${tip}</p>`}
      ${button(once, r.canLandAgain ? T.again : T.restart, { cls: 'big', ico: r.canLandAgain ? 'runway' : 'retry' })}${button('home', T.leave, { cls: 'plain' })}</div>`
    const hook = r.canLandAgain && (l.stars ?? 0) < 3, next = r.hasNext
    return html`${round('missions', 'back', T.flights, { cls: 'round corner' })}<div class="card result">
      <div class="won"><div class="prize" role="img" aria-label="${T.starsOf(r.stars || 0, 3)}">${[0, 1, 2].map((i) => html`<span class="${i < r.stars ? 'on' : ''}" style="--i:${i}">${pic('star')}${pic('star', 'fill')}</span>`)}</div>
        <h1 tabindex="-1">${l.words || T.done}</h1>
        <div class="sum"><b class="total" data-at="total" data-to="${l.total ?? 0}" role="img" aria-label="${T.landing} ${l.total ?? 0}">0</b>${r.isBest && html`<span class="best">${T.best}</span>`}</div>
        <p class="took"><span>${pic('clock')}${clock(r.time)}</span>${r.coins > 0 && html`<span>${pic('coin')}+${r.coins}</span>`}</p></div>
      <div class="more"><dl class="parts">${ORDER.map((k, i) => html`<div style="--i:${i}"><dt>${T.parts[k]}</dt><dd><i style="width:${FULL[k] * 2.5}%"><b style="--to:${Math.min(1, (l[k] || 0) / FULL[k])}"></b></i></dd><dd>${l[k] ?? 0}</dd></div>`)}</dl>
        ${tip && html`<p class="tip">${tip}</p>`}${news.length > 0 && html`<p class="news">${pic('star')}<span>${T.unlocked(news.join(', '))}</span></p>`}
        <div class="row two">${r.canLandAgain && button('again', T.again, { cls: `big ${hook ? 'hook' : 'calm'}`, ico: 'runway' })}${next && button('next', T.next, { cls: `big ${hook ? 'calm' : 'hook'}`, ico: 'next' })}</div>
        ${button('retry', T.retry, { cls: r.canLandAgain || next ? 'plain' : 'big', ico: r.canLandAgain || next ? '' : 'retry' })}</div></div>`
  },

  planes: ({ planes = [] } = {}) => html`${head(T.planes)}<div class="scroll"><div class="sheet" role="radiogroup" aria-label="${T.planes}">${planes.map((p) => html`
    <button type="button" class="toyRow ${p.locked ? 'shut' : ''}" role="radio" aria-checked="${!!p.chosen}" aria-disabled="${!!p.locked}" data-act="${p.locked ? 'shut' : 'plane'}" data-arg="${p.type}">
      ${toy(p.type)}<span><b>${PLANES[p.type]?.name ?? p.type}</b><small>${PLANES[p.type]?.about}</small>
      <span class="state">${p.locked ? html`${pic('lock')}${T.starsToOpen(p.stars)}` : html`<span class="yes">${pic('check')}${T.picked}</span><span class="no">${T.pick}</span>`}</span></span></button>`)}</div></div>`,

  settings: ({ settings = {} } = {}) => html`${head(T.settings)}<div class="scroll"><div class="sheet list">${SETTINGS.map((s) => setting(s, settings[s.key] ?? s.value))}
    <div class="erase" data-at="erase">${eraseButton()}</div></div></div>`,

  error({ kind = 'unknown', text } = {}) {
    const [title, say] = ERRORS[kind] ?? ERRORS.unknown
    return html`<div class="card" role="alert">${hanger}<div class="oops">${pic('warn')}</div><h1 tabindex="-1">${title}</h1><p class="say">${text ?? say}</p>${button('reload', T.reload, { cls: 'big', ico: 'retry' })}${kind === 'ar' && button('home', T.back, { cls: 'plain' })}</div>`
  },

  computer: ({ url = '' } = {}) => html`<div class="card">${hanger}<div class="oops">${pic('phone')}</div><h1 tabindex="-1">${T.computerTitle}</h1><p class="say">${T.computer}</p><p class="url">${String(url).replace(/^https?:\/\//, '')}</p>
    ${button('copy', T.copy, { cls: 'big', arg: url })}${button('anyway', T.anyway, { cls: 'plain' })}</div>`,
}

function setting(s, value) {
  const words = html`<span class="what" id="set-${s.key}">${s.label}${s.about && html`<small>${s.about}</small>`}</span>`
  if (s.type === 'switch') return html`<button type="button" class="set" role="switch" aria-checked="${!!value}" data-act="switch" data-arg="${s.key}">${words}<i class="knob"></i></button>`
  const near = typeof value === 'number' ? s.choices.reduce((a, c) => Math.abs(c[0] - value) < Math.abs(a - value) ? c[0] : a, s.choices[0][0]) : value
  return html`<div class="set" role="radiogroup" aria-labelledby="set-${s.key}" data-key="${s.key}">${words}<span class="pick">${s.choices.map(([v, label]) => html`<button type="button" role="radio" aria-checked="${v === near}" data-act="pick" data-arg="${v}">${label}</button>`)}</span></div>`
}
export const eraseAsk = () => html`<p>${ERASE.sure}</p><div class="row two">${button('keep', ERASE.no, { cls: 'big calm' })}${button('erase', ERASE.yes, { cls: 'big coral' })}</div>`
export const eraseButton = () => button('ask', ERASE.ask, { cls: 'plain' })
