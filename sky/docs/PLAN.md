# Fire flight: the plan (22 December 2026)

Working title. This replaces the toy-house game as the main project. AR is dropped.
The house game stays online untouched until this one is better.

## The game in one breath

You fly an old amphibious water bomber over burning islands. Skim the sea to fill
the tank, fight the heavy climb, cut through the smoke and drop the water on the
fire line before it reaches the town. Then land what is left of your plane.

**Why this:** the drop is the best ten seconds in flying, it reads in a silent
vertical clip, and nobody has made it beautiful on a phone.

## Not easy, not dumb

Easy to understand in one minute, hard to master in a month. The stick never fights
the player; the world does.

- **Standard control ("aim")**: the thumb moves an aim point. The pilot inside the
  plane banks and pulls to put the nose there, as strongly as the plane can.
- **Ace control**: sideways rolls, back pulls. Full loops and rolls. No help. Pays more.
- **Energy is the game.** Height is speed in the bank. Hard turns cost speed. Slow and
  heavy means a wide turn and a stall. A full tank changes everything; the drop makes
  the plane leap.
- **Hard turn**: brake and boost together. Very tight, very expensive.
- **Low is good.** Flying low builds the multiplier. Scooping is a skill: too steep
  skips, too fast bounces, too slow stops you.
- **The drop has physics.** Water keeps the plane's speed, drifts with the wind and
  spreads with height. Low is exact and dangerous, high is safe and thin.
- **Fire is alive.** It climbs hills, follows the wind, jumps roads, eats the forest.
  It makes smoke that hides the hill behind it and air that throws the plane about.
- Hitting things breaks the plane in pieces that matter: a wing tip gone pulls to one side.

## Why they come back

| Every | Hook |
|---|---|
| 10 seconds | Low-flying multiplier, near misses, exact drops |
| 2 to 4 minutes | One fire: how many homes and trees are left. Always "one more try" |
| Day | One daily fire, same for everyone, one leaderboard |
| Week | New planes, upgrades that change handling, new islands and weather |

Two modes: **Career** (contracts, planes, islands) and **Last Stand** (one island, fires
never stop, how long can you hold?).

## Clips

Every fire ends with an automatic replay: the best drop, side camera, slow at the
right moment, upright 9:16, ready to save. The game makes its own advertising.

## Money, planned from day one

Free. Rewarded video by choice (repair now, double pay). One purchase removes other
ads. Planes and paint jobs. Never pay to win the daily fire. Needs `store.js` as one
small layer, so web, App Store and Google Play differ only there.

## Technology

three.js (WebGL 2), plain modules, no build step while we develop. Playable on an
iPhone in Safari from GitHub Pages at `/game-1/sky/`. Same code goes into both stores
through Capacitor. Units are metres, seconds, radians, y up, glTF files.

Budget in any view: 200 draw calls, 350,000 triangles, 60 frames a second on an
iPhone 13, first load under 12 MB.

## Who does what

- **ChatGPT**: everything you see and hear as a file: `sky/assets/`. See `chatgpt.md`.
- **Claude**: flight, fire, water, cameras, world building, light, rules, interface
  code: everything else in `sky/`.

## Steps

1. **Core**: one island, one plane, scoop, drop, living fire. Mohanad plays it. He
   alone decides whether flying feels right. Nothing else starts before that.
2. **Beauty**: ChatGPT's plane, town, forest, sky, smoke and sound go in.
3. **Loop**: career, Last Stand, damage, upgrades, replay clips.
4. **Stores**: both need paid accounts (Google 25 dollars once, Apple 99 a year), only
   after Mohanad says yes. A new personal Google account also needs 12 testers for 14 days.
