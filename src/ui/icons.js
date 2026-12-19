// Own drawings. Icons: 40 x 40, one thick shape, currentColor.
const line = (d, w = 5.5) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const solid = (d) => `<path d="${d}" fill="currentColor" fill-rule="evenodd"/>`
const STAR = 'M20 3.5 25 14l11.5 1.5-8.4 8 2.1 11.4L20 29.3 9.8 34.9l2.1-11.4-8.4-8L15 14Z'

const ICONS = {
  play: solid('M11 8.5c0-3 3-4.7 5.6-3.2l17 11.5c2.3 1.5 2.3 4.9 0 6.4l-17 11.5C14 36.2 11 34.5 11 31.5Z'),
  pause: line('M14 10v20M26 10v20', 7),
  back: line('M24 8 12 20l12 12', 6),
  next: line('M6 20h26M22 9l11 11-11 11', 6),
  retry: line('M32 21A12 12 0 1 1 28 11.5L32 15M32.5 6v9.5h-9.5'),
  exit: line('M17 7H8v26h9M18 20h15M26 12.5 33.5 20 26 27.5', 5),
  gear: solid('M16.5 3h7l1 4.6 2.6 1.1 4-2.6 4.9 4.9-2.6 4 1.1 2.6 4.5 1v7l-4.5 1-1.1 2.5 2.6 4-4.9 4.9-4-2.6-2.6 1.1-1 4.5h-7l-1-4.5-2.6-1.1-4 2.6L4 33.1l2.6-4-1.1-2.5L1 25.6v-7l4.5-1L6.6 15 4 11l4.9-4.9 4 2.6 2.6-1.1ZM20 15.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Z'),
  plane: solid('M20 2c2.8 0 4 3.6 4 8v3l13 7c1 .6 1.5 1.5 1.5 2.6V26L24 23.5l-.8 7.5 5.3 3.5V38L20 36l-8.5 2v-3.5l5.3-3.5-.8-7.5L1.5 26v-3.4c0-1.1.5-2 1.5-2.6l13-7v-3c0-4.4 1.2-8 4-8Z'),
  room: line('M5 13V6h7M28 6h7v7M35 27v7h-7M12 34H5v-7', 4.5) + solid('M20 10.5 28.5 15v10L20 29.5 11.5 25V15Z'),
  path: line('M9 33c16 0 22-5 16-12S8 13 20 8', 5) + '<circle cx="8" cy="33" r="5" fill="currentColor"/>' + solid('M19 1l15 6-13 9Z'),
  lock: solid('M9 17h1v-4a10 10 0 0 1 20 0v4h1a3 3 0 0 1 3 3v13a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V20a3 3 0 0 1 3-3Zm6.5 0h9v-4a4.5 4.5 0 0 0-9 0Z'),
  star: solid(STAR),
  check: line('M7 21l9 9L33 11', 7),
  water: solid('M20 3c6 8 12 14 12 21a12 12 0 0 1-24 0C8 17 14 11 20 3Zm-6.5 20a7 7 0 0 0 6 8l.5-3.5a3.5 3.5 0 0 1-3-4.5Z'),
  fire: solid('M22 2c1 7 11 11 11 22a13 13 0 0 1-26 0c0-6 3.5-9 5-13 2 1.5 3 3 3.5 5.5C19 13 21 8 22 2Zm-1.5 19c-1.5 4-5 4.5-5 8a5 5 0 0 0 10 0c0-3.5-3-4.5-5-8Z'),
  parcel: solid('M4 12 20 4l16 8v17l-16 8-16-8Zm4.5 4v10.5L17.5 31V20.5Zm7.5-5 9.5 5 4-2-9.5-5Z'),
  pad: line('M20 4v17M12 14l8 8 8-8', 5.5) + line('M6 26v8h28v-8', 5),
  ring: '<circle cx="20" cy="20" r="13.5" fill="none" stroke="currentColor" stroke-width="7"/>',
  sight: solid('M20 8c9 0 15 7 18 12-3 5-9 12-18 12S5 25 2 20C5 15 11 8 20 8Zm0 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z'),
  runway: solid('M13 3h14l9 34H4Zm5 4-.5 6h5L22 7Zm-1 10-.8 7h7.6l-.8-7Zm-1.5 11-.7 6h10.4l-.7-6Z'),
  coin: solid('M20 3a17 17 0 1 0 0 34 17 17 0 0 0 0-34Zm0 8 2.6 5.7 6.2.7-4.6 4.2 1.3 6.1L20 24.6l-5.5 3.1 1.3-6.1-4.6-4.2 6.2-.7Z'),
  clock: '<circle cx="20" cy="21" r="14" fill="none" stroke="currentColor" stroke-width="5.5"/>' + line('M20 13v8l5 4', 4.5),
  arrow: solid('M20 3 36 23c1.5 2-.5 4.5-3 3.5L20 21.5 7 26.5C4.5 27.5 2.5 25 4 23Z'),
  warn: solid('M17 6c1.4-2.5 4.6-2.5 6 0l14 25c1.4 2.5-.3 5-3 5H6c-2.7 0-4.4-2.5-3-5Zm.5 7 .8 11h3.4l.8-11ZM20 26.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z'),
  phone: '<rect x="10" y="3" width="20" height="34" rx="5" fill="none" stroke="currentColor" stroke-width="5"/>' + line('M18 30h4', 3),
}
export const icon = (name, cls = '') => `<svg class="i ${cls}" viewBox="0 0 40 40" aria-hidden="true">${ICONS[name] ?? ICONS.ring}</svg>`
