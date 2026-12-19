# AR: where we stopped (19 December 2026)

Paused by Mohanad. Branch `claude/ar-2`. The plan is in `ar.md`.

- Done and tested: engine sounds, AR flight rules (`src/ar/flight/`).
- Started, unfinished, unreviewed: `src/ar/kit/xr`, `kit/scan`, `kit/home`, `look`,
  `page`, `tests/fake-iphone`. Some of these may be missing or not run at all.
- The viewer on his phone is probably the newer HelloXR (branch `feature/iwer-2`,
  commit e390209 of wem-technology/ios-webxr), not the commit described in `ar.md`.
  Differences: no `_mozillaXRViewer`, so detect `webkit.messageHandlers.hitTest`;
  the frame loop is the browser's own, so use `NativeARData.timestamp` to tell new
  poses; the world origin moves by -1.6 m after the start; `requestSession` answers
  after 0.5 s. Support both. Keep both top corners free for exit buttons.
- Next: finish the five parts, then give Mohanad `ar.html?scan` as the first test.
- Still open: his iPhone model (LiDAR or not), and whether objects in HelloXR stayed
  in place after walking to another room and back.
