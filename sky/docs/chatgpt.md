# ChatGPT: art and sound for the fire-flight game

Read `sky/docs/PLAN.md` first. You own `sky/assets/` and nothing else. You decide how
this game looks. It must stand next to paid games, not next to browser games.

## The look (changed on 22 December, this replaces the golden-hour realism)

A bright storybook day. **Clean shapes, flat clear colours, two tones of light, no grit, no
photo textures.** Fat white clouds, turquoise sea in clear steps, round green trees, cream
cliffs with stripes, orange roofs, a shiny yellow and red toy-like flying boat, dark plum
smoke made of round puffs, flames in four flat colours. Run the game and look at it first.
Colours: sky #29A5F0 #6BCCF7 #CCF2FA, sea #8CF5DB #38DBDB #14B3D6 #0D8CCC, sand #FCE6A8,
grass #99D154 #78BD4D #4F994A, cliff #EDC999 #D9A87A, plane #FFC21F #F0442C, fire #F5421A
#FF8C1A #FFD438 #FFF7BD, smoke #453A45, burnt ground #45363F.

You are strongest at painting. Paint first, model second.

## Make real 3D files

Blender runs without a screen: `pip install bpy`. Write one Python script per group of
models in `sky/assets/source/`, model properly (bevels, curves, real proportions,
clean shading), bake ambient occlusion and wear, export `.glb`. Paint textures with
image generation and make them tile. Render every model and **look at it** before you
hand it in. Redo what looks cheap.

glTF rules: metres, y up, **nose or front towards -z**, origin on the ground in the
middle (planes: at the centre of gravity). Applied transforms. One material per model
if possible. Textures as WebP or JPG inside the glb. Colour plus normal plus
roughness/occlusion.

## Deliver

| # | Role | Files | Limits |
|---|---|---|---|
| 1 | Art director | `STYLE.md`, three paintings of the finished game in `concept/` (drop at sunset, skimming the sea, town in danger) | First. Everyone follows them |
| 2 | Hero plane | `planes/bomber.glb`: our own twin-propeller flying boat with a high wing, wingspan 28 m. Rivets, panel lines, scratches, oil, yellow and red paint, number, cockpit glass with a pilot | 25k triangles, 2048 texture. Second version `bomber-far.glb` 3k |
| 3 | Moving parts of the plane | Separate named nodes with the origin on the hinge: `propL propR rudder elevator aileronL aileronR flapL flapR doorL doorR scoop gearL gearR gearN wingtipL wingtipR` | With 2 |
| 4 | Forest | `nature/pine-a/b/c.glb`, `olive.glb`, `cypress.glb`, `bush.glb`, each also `-burnt` | 400 triangles each, one shared 1024 texture sheet |
| 5 | Rock and shore | `nature/rock-a..d.glb`, `cliff-a/b.glb`, `seastack.glb` | 600 each |
| 6 | Town | `town/house-a..e.glb`, `church.glb`, `windmill.glb`, `lighthouse.glb`, `pier.glb`, `wall.glb` | 900 each, one shared 2048 sheet |
| 7 | Life | `life/sailboat.glb`, `fishing-boat.glb`, `ferry.glb`, `firetruck.glb`, `hangar.glb`, `tower.glb`, `windsock.glb` | 1,500 each |
| 8 | Ground | `ground/` tiling colour + normal: `grass`, `drygrass`, `forestfloor`, `rock`, `sand`, `burnt`, `farmland`, `runway` | 1024, 250 KB each |
| 9 | Fire, smoke, water | `fx/` flipbook sheets 8 x 8 with alpha, simulated in Blender: `flame`, `smoke` (soft, lit from one side), `splash`, `spray`, `mist`, `ember` | 2048, 700 KB each |
| 10 | Sky | `sky/` panorama without a sun disc: `gold`, `noon`, `storm`; `cloud-a..d` sprites with alpha | 4096 x 2048, 900 KB |
| 11 | Interface and store | `ui/`: name ideas with a logo each, app icon 1024, button icons as SVG, three store pictures | |
| 12 | Sound | `audio/`: radial engine at idle, cruise and full power as seamless loops, wind loop, water scoop, big water drop, fire near and far, creaks, splash, touchdown, one music theme calm and one tense that share a tempo | OGG and M4A, 200 KB each, made by you |

Most important, in this order: **1, 2 and 3, 9, 4, 6, 8.** Finish each one completely
before starting the next. Ten excellent files beat forty weak ones.

## Rules

- Everything original. No real aircraft model, maker, airline, fire service, flag or
  logo. Free public-domain (CC0) sources are allowed if listed in `SOURCES.md`.
- Nothing that costs money.
- `sky/assets/proof/`: one rendered picture of each model from two sides, and the
  flipbooks as short animations.
- `sky/assets/README.md`: what is done, what is weak, what is missing.

Branch `chatgpt/sky-art` from `sky`, one pull request **into `sky`**. Push after every
finished role, so nothing is lost if you reach a limit.

## The small details

- **Plane:** sun-faded yellow on top, two replaced panels in another yellow, rivets, dents,
  chipped front edges, oil behind the engines, soot, salt marks and a waterline, belly
  scratches. Cockpit with frames, seats, panel and a pilot (`pilotHead` is its own node).
  Aerials, lights, tow ring, pipes in the wheel wells, one small mark per fire put out.
- **Trees** come healthy, scorched and burnt. **Houses** are never copies: shutters, missing
  tiles, laundry, awnings, tanks, pots. Windows are a separate material named `window`.
- **Drop:** solid mass, then sheets, then fingers, then mist. **Steam** when it meets fire:
  one more sheet, `fx/steam`.
- **Interface:** an old pilot's logbook and enamel badges, readable at a glance.
- At least two improvement rounds on plane, drop and fire.
