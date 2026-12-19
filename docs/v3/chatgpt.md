# ChatGPT: your part of version 3

Read `AGENTS.md` and `docs/v3/PLAN.md` first. You own `content/` and `art/`.
You make the house worth flying through.

Use ten agents, one per row. If you cannot run ten at once, do the rows in order,
each as its own careful pass. Nobody writes in another row's files.

| # | Agent | Delivers |
|---|---|---|
| 1 | Art lead | `content/palette.js`, `art/STYLE.md`. Goes first. Checks all others at the end |
| 2 | Plane builder | `content/planes/glider.js`, `firefighter.js`, `jet.js` |
| 3 | Living room | `content/rooms/living.js` and its models |
| 4 | Kitchen | `content/rooms/kitchen.js` and its models |
| 5 | Kid's bedroom | `content/rooms/bedroom.js` and its models |
| 6 | Hall and garden | `content/rooms/hall.js`, `garden.js` and their models |
| 7 | Texture artist | `art/textures/`: wood, tiles, rug, wallpaper, grass, sky, book covers, posters |
| 8 | Interface artist | `art/ui/`: game logo, app icon, plane and mission pictures, button icons (SVG) |
| 9 | Mission designer | `content/missions.json`: ten missions, easy to hard |
| 10 | Sound designer | `content/sounds.js`: everything generated in code, no audio files |

## Style

Style A, approved by Mohanad, with one change: **lemon yellow bodies, cobalt
wingtips and tails.** Cobalt on the navy runway was hard to see at landing, and
blue with yellow tips is close to a real military display team. The house is
warm, bright and slightly toy-like. The plane must stand out in every room.

## Made for a phone

The game is played on a phone held upright, about 390 by 700 points. Computers
do not matter.

- Every thing in a room must read at thumb size: big shapes, clear colours, no
  fine detail. The screen is narrow, so use height: shelves, lamps, curtains.
- Interface pictures work at 60 points wide. Thumbs cover the bottom corners.
- Keep it light: a phone on mobile data loads all of it.

## Rules for the files

Copy the form of `docs/v3/example/`. Positions, doors and room sizes come from
`src/world/house.js`. 1 unit is 10 cm, so a table top is at height 7 to 8.

- **Models:** `build(THREE, mat)` returns a group, built from simple shapes. Use
  only `mat('palette name')`. At most 1,500 triangles. No imports.
- **Colliders:** a few boxes that a player would call fair. Leave the space under
  tables open: flying under them is the fun.
- **Planes:** nose towards -z, wingspan 1 to 1.7 along x, at most 2,500 triangles.
  Moving parts are named, with their origin on the hinge. All need `rudder`,
  `elevator`, `aileronL`, `aileronR`. Firefighter: `prop`, `tank`. Jet: `flame`.
- **Rooms:** 25 to 45 items each, hall 8 to 15. Put things at every height. Give
  each room two runways (hall none), at least six `spots`, one tight shortcut and
  one funny thing to discover.
- **Spots:** kinds are `ring`, `water`, `fire`, `parcel`, `pad`, `sight`.
- **Missions:** 40 to 120 seconds. Fly speed is 10 to 16 units a second. Mission 1
  is one room, take off and land. Each mission adds one new idea. Use every room.
- **Textures:** at most 1024 px and 250 KB each, 4 MB in total, WebP or JPG.
  They tile where they cover floors and walls.
- **Sounds:** `export function create(ac, out)` returns
  `{ play(name), engine(power, speed), music(on) }`. Names: `takeoff`, `land-soft`,
  `land-hard`, `bump`, `ring`, `scoop`, `splash`, `pickup`, `drop`, `star`, `tap`,
  `win`. Engine and music must be pleasant for ten minutes.
- Everything is original. No brands, no text from real books or posters.

## Before you hand in

1. `npm install`, then `npm run check -- --all` passes.
2. Make one picture of each room and plane from the real files with three.js, look at it,
   and fix what looks wrong. Save them in `art/proof/`.
3. The art lead goes through all pictures and rejects anything that looks cheap.
4. State plainly what is weak and what you did not test.

Branch `chatgpt/v3-content` from `v3`. One pull request **into `v3`, not `main`**.
Then stop. Claude combines, and you get the code to review next.
