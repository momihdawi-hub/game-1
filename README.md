# Room to Room (working title)

An AR plane game for iPhone. Walk through your home to fly a small plane from
one airport to another, then land it by lowering the phone.

**Phase 1 prototype.** It answers two questions: do the airports stay in place
between rooms, and is the landing fun enough to repeat?

## Play

- **iPhone or Android:** open the hosted page over https, tap Start, allow motion
  and camera.
- **Desk:** add `?sim` to the address. Drag to look, WASD to walk, Q and E to
  lower and raise the phone. For local use: `python3 -m http.server`.

## Host it for free

GitHub Pages serves this repo as it is, with no build step. On a free GitHub
plan the repo must be public.

1. Settings, General, Danger Zone: change visibility to public.
2. Settings, Pages: deploy from branch `main`, folder `/ (root)`.

## Test on the phone

1. Place airport A in one room. Put a coin on the pink cross.
2. Walk to another room and place airport B. Put a coin there too.
3. Fly to A, land, then tap **Measure drift** and point the ring at the coin.
4. Do it five times, then reload and tap **Copy my test results**.

Pass: 30 cm or less in three of five tries, and you wanted to land again.

## Code

| File | What it does |
|---|---|
| `src/flight.js` | All rules: placing, flying, landing score. No graphics. |
| `src/scene.js` | Plane, airports, arrows |
| `src/ar.js` | Phone camera tracking, and the desk version |
| `src/main.js` | Screens and buttons |
| `src/sound.js` | Generated sound |

`npm test` checks the rules (Node 22, nothing to install).

## Licences

three.js is MIT. AR tracking is the 8th Wall engine binary, © 2026 Niantic
Spatial, Inc., loaded unmodified from jsDelivr under its
[XR Engine License](https://github.com/8thwall/engine/blob/main/LICENSE). That
licence does not allow selling a product whose value comes mainly from the
engine, so the store version will use Apple's ARKit instead.
