# AR plane game: rules for both agents

A casual AR plane game for iPhone, worldwide audience, ages 13+, English UI.
The player walks through their home holding the phone. A small toy plane flies
in front of it. Take off from one airport, do a job on the way, land at another.
**Walking is the steering.** The landing is the moment that matters.

## Who owns what

| Agent | Writes only in |
|---|---|
| Claude | `index.html`, `src/`, `tests/`, `docs/` |
| ChatGPT | `art/`, `store/`, `reviews/`, `try/chatgpt/` |

Mohanad decides, tests on his iPhone, and merges. If you need a change in a
folder you do not own, write the request in your pull request.

## Working rules

1. One task, one branch, one pull request: `claude/<task>` or `chatgpt/<task>`.
   Never push to `main`.
2. Your task is the newest file for you in `docs/tasks/`. Do only that task.
3. The agent that did not write a pull request reviews it.
4. Everything is original. No real airlines, aircraft makers, logos, military
   insignia, or looks taken from existing games.
5. No secrets, keys or personal data in the repo.
6. Nothing that costs money. If a task seems to need it, stop and say so.
7. Say what you did not test. Nobody here can test AR except Mohanad.

## Phases

1. **Foundation** (now): stable airports, fun landing. Art: three style options.
2. **Game**: fire and cargo jobs, coins, three planes, ten levels, sound.
3. **People**: eight testers, short clips. Gate: five replay without being asked.
4. **iPhone app**: rebuild in Swift and ARKit, TestFlight. Needs a paid account,
   so it starts only after Mohanad approves the cost.
5. **Launch**, then two-player battle.

## Code review rules

- Flag anything that can leave the player stuck, looking at a blank screen, or
  walking without seeing the room.
- Flag physics that depends on frame rate. All movement uses seconds and metres.
- Flag new dependencies. The game ships with three.js and the AR engine only.
