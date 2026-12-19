# ChatGPT task 02: code challenge

Mohanad tried version 1 on his iPhone and said: "The camera is very close and
dumb. The controls are not right. Many problems."

Claude wrote one fix. Write yours without looking at it. Mohanad plays both on
the same phone and picks. The better ideas from both go into the game.

## Start

- Copy the version 1 files (`index.html`, `src/`, `tests/`, `package.json`) from
  commit `eb64f2e` into `try/chatgpt/`. Write only in that folder.
- Do not read Claude's fix: `src/`, `index.html` and `tests/` on `main` after
  that commit, or the pull request "Show the whole camera picture...".

## Goal

1. The camera view must not feel zoomed in or close.
2. The plane must go where the player expects, while standing, turning and walking.
3. A first-time player lands within three tries without reading instructions.

Find the causes first. List them in the pull request with the line of code and
how you measured each one.

## Limits

- Same engine and three.js, same versions. No other dependency, no build step.
- Physics in seconds and metres, the same at 30, 60 and 120 frames a second.
- `npm test` passes inside `try/chatgpt/`, with a test for each cause you fixed.
- Use a different `localStorage` key, and show "ChatGPT version" on the first screen.
- Paths are relative, so it opens at `/game-1/try/chatgpt/`.
- Say what you did not test. You cannot test AR on a real phone.

Branch `chatgpt/code-challenge`, one pull request, then stop.
