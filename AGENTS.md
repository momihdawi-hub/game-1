# Toy plane game: rules for both agents

A casual 3D flying game in the phone browser. Phone only, held upright. Worldwide
audience, ages 13+, English UI. You are a toy plane in a giant house. Take off,
do a job on the way, land somewhere surprising. AR is a second mode.
**The landing is the moment that matters.** The plan is `docs/v3/PLAN.md`.

## Who owns what

| Agent | Writes only in |
|---|---|
| Claude | `index.html`, `ar.html`, `src/`, `tests/`, `tools/`, `docs/`, `package.json` |
| ChatGPT | `content/`, `art/`, `store/`, `reviews/` |

Mohanad decides, tests on his iPhone, and merges into `main`. Claude combines
both teams' work in the branch `v3`. If you need a change in a
folder you do not own, write the request in your pull request.

## Working rules

1. One task, one branch, one pull request: `claude/<task>` or `chatgpt/<task>`.
   Never push to `main`.
2. Your task is in `docs/v3/`. Work from the branch `v3` and open pull requests
   into `v3`. Do only your task.
3. The agent that did not write a pull request reviews it.
4. Everything is original. No real airlines, aircraft makers, logos, military
   insignia, or looks taken from existing games.
5. No secrets, keys or personal data in the repo.
6. Nothing that costs money. If a task seems to need it, stop and say so.
7. Say what you did not test. Nobody here can test AR except Mohanad.

## Phases

1. **Version 3** (now): the full game on the web, with AR as a second mode.
2. **People**: eight testers, short clips. Gate: five replay without being asked.
3. **iPhone app**: only after Mohanad approves the cost of the paid account.
4. **Launch**, then flying with friends.

## Code review rules

- Flag anything that can leave the player stuck, looking at a blank screen, or
  walking without seeing the room in AR.
- Flag physics that depends on frame rate. All movement uses seconds and metres.
- Flag new dependencies. The game ships with three.js and the AR engine only.
