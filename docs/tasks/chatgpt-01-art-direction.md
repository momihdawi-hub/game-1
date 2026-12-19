# ChatGPT task 01: art direction

Branch: `chatgpt/art-direction`. Write only in `art/`.

Make **three clearly different art styles** for the game, so Mohanad can pick one.
No code in this task.

## For each style (A, B, C)

1. One picture, landscape, showing the same three toy planes together on a plain
   light background, three-quarter view from above:
   - **Glider**: light and quiet, long thin wings.
   - **Firefighter**: chubby propeller plane with a water tank.
   - **Jet**: small, fast, cartoon fighter. No weapons visible, no insignia.
2. One picture of the planes in use: one plane about 30 cm long flying through a
   normal living room, with a toy runway about 1.2 m long on the floor.
3. Five colours with hex codes: body, accent, runway, guide arrows, warning.
4. Two sentences: who this style attracts, and its weak point.

## Must hold for every style

- Each plane can be rebuilt from 8 to 15 simple 3D shapes (boxes, cones,
  cylinders, flat wings). No fine detail that only works in a picture.
- The plane reads clearly at 5 cm on a phone screen, over a messy real room,
  both by day and in dim light. Avoid beige, grey and dark brown bodies.
- Guide arrows and runway stand out on wood, tile and carpet.
- Original work only. See rule 4 in `AGENTS.md`.

## Deliver

- `art/styles/style-a.png`, `style-a-room.png`, and the same for `b` and `c`.
  Longest side 1600 px at most.
- `art/styles/README.md`: the colours and the two sentences for each style, then
  **your own pick and why**, judged on how it reads over a real room.
- If you cannot write to the repo, give Mohanad the images and the README text
  in the chat and say so.

Done when Mohanad can choose A, B or C from his phone without asking a question.
