# Version 3: the plan

## The game

You are a toy plane in a giant house. Take off from a runway on the living-room
rug, fly through the hall, scoop water from the kitchen sink, put out a candle,
slip out of the window and land on a garden table.

It is a normal 3D game in the browser, for phone and computer. AR is a second
button: the same plane and landing, in the player's own room.

**Wow means:** beautiful on the first screen, flying within 10 seconds of
tapping Play, and a landing people want to repeat.

## Flying

| | Phone | Computer |
|---|---|---|
| Steer | Thumb anywhere on the left: a stick appears there | Arrow keys or WASD |
| Speed | Automatic. Hold right: boost. Second button: brake | Shift, Space |
| Job (water, parcel) | Automatic when close enough | Automatic |
| Option | Tilt steering, inverted up and down | Inverted up and down |

Arcade flying. Turning banks by itself, letting go levels the plane, a light
bump bounces and a hard one costs time. It never traps the player. Landing keeps
the score from version 1: softness 40, angle 30, centre 20, calm 10.

## Who builds what

ChatGPT builds everything you see and hear in the house: `content/`, `art/`.
Claude builds everything that moves and decides: `src/`, `index.html`, `tests/`,
`tools/`, `docs/`.

### Claude's ten

| # | Job | Files |
|---|---|---|
| 1 | Flight feel | `src/flight/` |
| 2 | Touch, keys, tilt | `src/input/` |
| 3 | Chase camera that never enters a wall | `src/camera/` |
| 4 | House shell, loading, collision | `src/world/` |
| 5 | Missions, stars, unlocks, saving | `src/missions/` |
| 6 | Take-off, landing, score, replay | `src/landing/` |
| 7 | Light, shadows, water, smoke, frame rate | `src/render/` |
| 8 | Menus, in-flight display, settings | `src/ui/`, `index.html` |
| 9 | AR mode | `src/ar/` |
| 10 | Robot pilot that plays all missions, and tries to break them | `tests/` |

### ChatGPT's ten

See `chatgpt.md`.

## How the parts fit

1. `src/world/house.js` is the house plan: room sizes, doors, units. Fixed.
2. `docs/v3/example/` shows one of each content file.
3. `npm run check` refuses content that does not fit: wrong colour, blocked door,
   runway in the air, missing part. `npm run check -- --all` must pass at the end.
4. Claude's code runs on the example content until the real content arrives, so
   nobody waits.

## Steps

1. **Build.** Both teams at the same time, each agent in its own files.
2. **Combine.** Claude merges both into `v3` and flies every mission.
3. **Swap reviews.** ChatGPT reviews the code, Claude reviews the look. Each fixes its own.
4. **Polish.** One pass on the first minute of play and on landing only.
5. **Hand over.** One pull request from `v3` to `main`. Mohanad merges and plays.

## Ready when

- All ten missions can be finished by the robot pilot.
- Every room opening is flown through in both directions without getting stuck.
- First screen under 8 MB. No blank screen on slow loading, lost connection, or no AR.
- Screenshots of every room checked by eye on phone size, upright and sideways.
- Fewer than 150 draw calls and 200,000 triangles in any view.

Frame rate and feel on a real iPhone can only be tested by Mohanad.
