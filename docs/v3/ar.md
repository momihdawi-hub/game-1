# AR mode, second attempt

The first one floated and slid: the web engine only guesses the floor. This one
runs on Apple's ARKit through WebXR. Mohanad tested the free viewer HelloXR
(Apache-2.0, https://github.com/wem-technology/ios-webxr): objects stand on his
real floor. The 8th Wall engine goes.

Our own part is a small engine, `src/ar/kit/`: it turns a real home into a game
world. It must not import anything from the game, so it can move to its own open
source repository later. The game (plane, runway, score) sits on top of it.

## What the player gets

1. **Scan** (under 40 s): walk slowly, point around. Floor, walls, sofa and table
   are found from surface hits and appear as a growing copy of the home.
2. **Runway**: point at the floor, tap. It lies on the real floor.
3. **Fly** with the same stick, boost and brake as the house game. Sit down, stay put.
4. Hit the sofa: the plane bounces back and wobbles. Fly behind the sofa: it is hidden.
5. Fly into a scanned room you cannot see: the screen turns into a chase view
   inside the copy of your home, with a small map. It flies, bumps and stays there.
6. More rooms can be added at any time. The home is saved on the phone only.

**Real** means: sits exactly on the surface, soft contact shadow, lit like the room,
hidden behind real furniture, size and speed of a real 25 cm toy, sound from its side.

First test for Mohanad: `ar.html?scan`, the scan alone. He walks round his living
room and sees whether his sofa and walls are found.

## What the viewer gives a page (read in its source, commit f97636f)

Source copy: `/home/claude/ref/ios-webxr`, page side in
`WebXRKit/Sources/WebXRKit/Resources/webxr-polyfill.js`, phone side in `ARWebCoordinator.swift`.

- `navigator.xr` with `_mozillaXRViewer === true`; features `hit-test`, `dom-overlay`,
  `local-floor`, `camera-access`. Touches inside the overlay root are normal HTML.
- Every frame `window.NativeARData`: `camera_transform`, `camera_view`,
  `projection_camera` (16 numbers, column order, metres, y up), `light_intensity`
  (1000 = normal), `timestamp`. The next frame comes only when the page has finished.
- With camera access, every 4th frame a JPEG of the visible picture at half size in
  `video_data` (base64), `video_width`, `video_height`, `video_updated`. Can be asked
  for only at the start of the session.
- Any point of the screen can be tested against real surfaces, horizontal and vertical:
  `webkit.messageHandlers.hitTest.postMessage({ x: 0..1, y: 0..1, callback: 'name' })`
  → `name([{ world_transform: [16], uuid? }])`, nearest first. `uuid` = a surface ARKit
  has confirmed; without it the surface is estimated. The y axis of the transform is the normal.
- Not there: anchors (calls never answer), tracking state, shapes of planes, mesh, vibration.
- Always upright, full screen behind the page. The viewer's own X sits top right
  (about 60 x 60 points under the island): keep clear.
- Leaving AR **reloads the page**. Store anything worth keeping first.

## Parts (metres, seconds, radians; `src/ar/`)

| Folder | Job |
|---|---|
| `flight/` | done: stick flight, bounce, sight, map data. `room.js`, `shape.js` are the home model |
| `kit/xr/` | session, poses, hits, pictures, light |
| `kit/scan/` | surface hits → floor, walls, furniture boxes, doors |
| `kit/home/` | the copy of the home: shapes, photo paint, chase picture, map |
| `look/` | plane, runway, light, shadows, hiding behind real things |
| `page/`, `ar.html` | flow, words, stick, score, saving |
| `tests/fake-iphone/` | the viewer's real page code with a made-up flat, for Chromium |

### `createXR()` in `kit/xr/index.js`
`{ supported(), start({ overlay, canvas, photos }) → Promise, stop(), onFrame(f), onEnd(f),
cast(x, y) → Promise<[{ point:{x,y,z}, normal:{x,y,z}, sure, id }]> }`
frame: `{ time, dt, view:[16], pose:[16], projection:[16], eye:{x,y,z}, look:{x,y,z}, light 0..2,
photo: { image, width, height, view, projection } | null, steady }`.
`steady` is false while the pose jumps in a way a hand cannot.

### `createScan({ room })` in `kit/scan/index.js` (no three.js)
`{ aim(frame) → [{x,y}…] screen points worth testing now, add(hit, eye, time), update(time) → changes,
progress → { floor, area, walls, things, advice }, floor, lock(), undo(), reset(), drift() → { dx, dy, dz, turn } | null }`
It fills a `room` with the interface of `src/ar/flight/room.js`. By hand too: `corner(point)`, `box(a, b, name)`.

### `createHome({ THREE, renderer })` in `kit/home/index.js`
`{ setRoom(room), paint(photo), update(dt, s), render(target?, size), map(canvas, data), hull(), ready }`
`hull()` is the invisible depth-only shape of the home, used to hide things behind furniture.

### `createLook({ THREE, scene, camera, renderer })` in `look/index.js`
`{ plane(type), runway(r), update(dt, { flight, frame, room, sight }), bump(event), touch(event), ghost(point|null), show(on) }`
