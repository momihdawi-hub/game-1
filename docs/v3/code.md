# How Claude's code fits together

Plain ES modules, three.js only, no build step. Units: 1 = 10 cm. Seconds.
Radians. y up. Heading 0 looks along -z, and heading grows turning left:
direction = (-sin h, 0, -cos h). Runway `heading` in content is in degrees, same sense.

Logic modules (flight, landing, missions, input shaping) run in Node without
three.js or a page. `src/main.js` joins everything and is written by the lead.
Nobody edits another agent's folder. Write to the interface below exactly; you
may export more. Every module has tests in `tests/<name>.test.js` (node:test).

## Plane state `s` (made by flight, read by all)

```
{ type, mode, x,y,z, vx,vy,vz, speed, heading, pitch, roll,
  throttle 0..1, boost 0..1, aileron, elevator, rudder (-1..1, for moving parts), time, events: [] }
```
pitch > 0 is nose up. roll > 0 is right wing down. Apply to three.js as
`rotation.set(pitch, heading, -roll, 'YXZ')`.
`mode`: `parked` → `roll` (take-off run) → `air` → `ground` (touched, slowing) → `stopped`.
Events are `{type, ...}`; main drains them every frame.

## flight: `src/flight/index.js`
- `PLANES` = `{ glider, firefighter, jet }` with cruise, min, max, boost speeds, turn and climb numbers, `radius` 0.5.
- `newFlight(type, runway)` → `s` parked at the start of the runway, facing along it.
- `stepFlight(s, input, dt, world)`: any dt; steps itself at 1/120 s. Hits use `world.sweep`.
  Bumps push an event `{type:'bump', force 0..1, name}` and never trap the plane.
  When wheels meet an upward surface it calls nothing itself: it pushes `{type:'touch', sink, speed, x,y,z, name}` and goes to mode `ground`.
- `takeOff(s)` starts the run. `lift(s, height)` puts a stuck plane back in clear air.

## input: `src/input/index.js`
- `createInput(element, options)` → `{ read(dt) → {x -1..1 right, y -1..1 climb, boost, brake}, set(options), calibrate(), askTilt(), show(on), dispose() }`
- Pure shaping (dead zone, curve, smoothing) in `src/input/shape.js`.

## camera: `src/camera/index.js`
- `createChase(camera)` → `{ update(dt, s, world, {boost}), cut(s), shake(0..1), shot(name, s, target) }`
- `shot`: `'title'`, `'takeoff'`, `'landing'`, `'result'`.

## world: `src/world/index.js`
- `createWorld({ THREE, scene, mat, content })` → world; `content` comes from `src/world/content.js` `loadContent(base, onProgress)`.
- `world.sweep(from, to, radius)` → `null` or `{ t 0..1, x,y,z, nx,ny,nz, name }` (first hit of a moving ball).
- `world.floor(x, y, z)` → height of the first surface under the point. `world.room(p)` → room id or null.
- `world.runways['living/rug']`, `world.spots['living/bowl']`: in house coordinates, with `id`, heading in radians.
- `world.path(fromRoom, toRoom)` → door points to fly through, for guide arrows and the robot pilot.
- `world.update(dt, cameraPosition)`. Collision lives in `src/world/collide.js`, no three.js.

## landing: `src/landing/index.js`
- `createLanding(runway)` → `{ update(s, dt), guide(s) → {distance, across, height, angle, hint}, touch(event, s) → result, reset() }`
- result: `{ onRunway, soft, angle, centre, calm, total 0..100, stars 0..3, crash, words }`.

## Colours
`mat(name)` gives the one shared material for a palette name. Only `src/render/` makes materials for models.

## Looking at your work
Chromium through Playwright for Python is installed; three.js is in `node_modules`.
Serve the repo on your own port and route nothing to the internet. The machine has
two cores and no GPU: take few, small pictures (390 x 700), and stop your server.
