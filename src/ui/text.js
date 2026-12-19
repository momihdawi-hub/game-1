// Every word the interface says. Short, plain, friendly.
export const GAME = 'Snap-Fit Flyers'   // as in art/ui/logo.svg; index.html repeats it (a test checks)

export const T = {
  loading: 'Opening the house', almost: 'Almost ready',
  play: 'Play', ar: 'AR', planes: 'Planes', settings: 'Settings',
  back: 'Back', flights: 'Flights', starsOf: (n, all) => `${n} of ${all} stars`, locked: 'Locked',
  lockedWhy: 'Finish the flight before this one first.',
  start: 'Take off', gold: 'Gold time', yourBest: 'Best', flyThe: 'Plane',
  pause: 'Pause', paused: 'Paused', resume: 'Keep flying', restart: 'Start over', leave: 'Leave flight',
  again: 'Land again', retry: 'Whole flight again', next: 'Next', best: 'New best!', landing: 'Landing', time: 'Time', coins: 'Coins',
  crash: 'Ouch. Good thing it is a toy.', done: 'Flight finished',
  unlocked: (name) => `New: ${name}`,
  parts: { soft: 'Soft touch', angle: 'Straight', centre: 'On the line', calm: 'Steady hands' },
  pick: 'Fly this one', picked: 'Ready to fly', starsToOpen: (n) => `Opens at ${n} stars`,
  lent: 'on loan today', faster: (s) => `${s} ${s === 1 ? 'second' : 'seconds'} faster and it is three stars.`, notYet: 'Not down yet',
  speed: 'Speed', go: 'Go!',
  reload: 'Try again', anyway: 'Play here anyway', copy: 'Copy address', copied: 'Address copied',
  computerTitle: 'This one flies on phones', computer: 'Open this address on your phone:',
}

export const PLANES = {
  glider: { name: 'Glider', about: 'Slow and gentle. Floats in softly.' },
  firefighter: { name: 'Firefighter', about: 'Scoops water and puts out fires.' },
  jet: { name: 'Jet', about: 'Very fast. Needs quick thumbs.' },
}

// What to do at each step, for the brief and for screen readers
export const STEPS = {
  water: 'Scoop water', fire: 'Put out the fire', parcel: 'Pick up the parcel', pad: 'Drop the parcel',
  ring: 'Fly through the ring', sight: 'Fly past', runway: 'Land',
}

// Ids come from src/landing
export const HINTS = {
  good: 'Lovely. Keep it there.', 'line-up': 'Line up with the runway', 'too-high': 'Too high. Drag down.',
  'too-low': 'Too low. Drag up.', 'slow-down': 'Slow down. Hold Brake.', 'too-fast': 'Too fast! Hold Brake.',
  flare: 'Nose up, gently', 'go-around': 'Fly past and try again',
}

// First flight only, each one once
export const COACH = {
  steer: 'Drag anywhere to steer',
  job: 'Just fly close. The plane does the job by itself.',
  land: 'Keep the little plane inside the ring',
}

export const SETTINGS = [
  { key: 'tilt', label: 'Tilt to steer', about: 'Lean the phone instead of dragging', type: 'switch', value: false },
  { key: 'invertY', label: 'Swap up and down', about: 'Drag down to climb', type: 'switch', value: false },
  { key: 'side', label: 'Boost button', type: 'pick', value: 'right', choices: [['left', 'Left'], ['right', 'Right']] },
  { key: 'sensitivity', label: 'Steering', type: 'pick', value: 1, choices: [[0.7, 'Calm'], [1, 'Normal'], [1.4, 'Quick']] },
  { key: 'sound', label: 'Sounds', type: 'switch', value: true },
  { key: 'music', label: 'Music', type: 'switch', value: true },
  { key: 'reduced', label: 'Less motion', type: 'switch', value: false },
  { key: 'quality', label: 'Picture', type: 'pick', value: 'auto', choices: [['auto', 'Auto'], ['low', 'Light'], ['high', 'Best']] },
]
export const ERASE = {
  ask: 'Erase progress', sure: 'Erase all stars, coins and best times? You cannot get them back.', yes: 'Erase', no: 'Keep', done: 'Progress erased',
}

// Short news during a flight: the kind of a finished step, or an id from main.js
export const TOASTS = {
  water: 'Tank full!', fire: 'Fire out!', parcel: 'Got the parcel!', pad: 'Delivered!', ring: 'Through!', sight: 'Seen it!',
  'land-now': 'All done. Now land!', 'hurry-3': '10 seconds left for 3 stars', 'hurry-2': '10 seconds left for 2 stars',
  'wrong-runway': 'Wrong runway. Follow the arrow.', 'jobs-first': 'Finish the job first, then land.',
  'tilt-refused': 'Tilt is blocked here. Steer with your thumb.',
}

export const ERRORS = {
  graphics: ['The picture stopped', 'Your phone needed the memory for something else. Try again to carry on.'],
  webgl: ['No 3D on this browser', 'Open this page in Safari or Chrome, and update your phone if it is an old version.'],
  old: ['This browser is too old', 'Update your phone to iOS 16.4 or newer, or open this page in a newer browser.'],
  loading: ['Part of the house is missing', 'The download stopped. Check your connection and try again.'],
  offline: ['You are offline', 'Connect to the internet and try again. Your stars are safe.'],
  ar: ['Your room did not open', 'Allow the camera and motion when the phone asks, or play in the toy house.'],
  unknown: ['Something broke', 'Try again. Your stars are safe.'],
}
