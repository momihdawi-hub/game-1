// What the game says after a landing. Short, warm, a little funny.
const WORDS = {
  perfect: ['Like a feather.', 'The teacups did not move.', 'Smooth as butter.', 'Did we even land?', 'The cat stayed asleep.', 'Frame that one.'],
  good: ['Nicely done.', 'Tidy landing.', 'The passengers are clapping.', 'That will do very well.', 'Solid work, captain.'],
  rough: ['Down is down.', 'It still counts.', 'All the wheels are still on.', 'A landing with character.', 'The snacks went flying.'],
  bounce: ['Boing.', 'Landed. Then landed again.', 'Part plane, part frog.', 'So good you did it twice.', 'Bouncy, but home.'],
  overrun: ['Ran out of runway.', 'A bit of extra sightseeing.', 'The runway ended. You did not.', 'So close. Just a little long.'],
  side: ['Off to the side we go.', 'The scenic exit.', 'Runway on the left. Or was it right?', 'Landed, then wandered off.'],
  crash: ['Ouch. Good thing it is a toy.', 'That one left a dent.', 'Nobody saw that. Again?', 'The plane would like a hug.', 'Gravity wins this round.'],
  missed: ['Nice spot, but the runway is over there.', 'Not quite the runway. Keep flying.', 'Close. Up you go again.', 'Wrong patch of floor. Try once more.'],
  touch: ['Wheels down.', 'Contact.', 'Touchdown.'],
};
const last = {};   // shared by every runway, so a retry never hears the same line twice in a row

export const OUTCOMES = Object.keys(WORDS);
export function pickWords(outcome, random = Math.random) {
  const fresh = WORDS[outcome].filter((w) => w !== last[outcome]);
  return (last[outcome] = fresh[Math.min(fresh.length - 1, Math.floor(random() * fresh.length))]);
}

/** One line on the biggest thing that cost points. `f` holds the facts of the landing. */
export function tipFor(f) {
  if (f.crash === 'sink') return 'Came down much too hard. Pull up just before the floor.';
  if (f.crash === 'wing') return 'A wing hit first. Level out before you touch.';
  if (f.crash === 'nose') return 'The nose hit first. Lift it before you touch.';
  if (!f.onRunway) return 'Follow the rings down to the runway.';
  const lost = [
    [40 - f.soft, f.sink < 2 ? 'A little softer and it is perfect.' : f.bounces ? 'It bounced. Drag up gently just before you touch.' : 'Came down a bit hard. Lift the nose just before you touch.'],
    [30 - f.angle, 'Landed at an angle. Point down the runway earlier.'],
    [20 - f.centre, `Touched down too far ${f.across > 0 ? 'right' : 'left'}. Aim for the middle line.`],
    [10 - f.calm, f.bumps ? 'Bumped something on the way. Give it more room.' : 'A lot of wobble at the end. Small, slow moves.'],
    [f.penalty, f.overrun === 'side' ? 'Rolled off the side. Line up before you touch.'
      : f.fast ? 'Came in a bit fast. Brake earlier.' : 'Touched down late. Aim for the start of the runway.'],
  ].sort((a, b) => b[0] - a[0])[0];
  return lost[0] < 3 ? 'Nothing to fix. Can you do it again?' : lost[1];
}
