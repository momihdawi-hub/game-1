# Snap-Fit Flyers

A little foam toy turns household furniture into architecture. The four chair legs frame a fly-through bridge. A mug handle can be a tunnel. A stack of books makes a skyline. The planes have soft edges and simple colour breaks, while household objects have broad painted faces, thick rims and a little exposed wood. Give each room one object that would make a player smile on a second pass.

## What the pilot sees

At thumb size, the lemon fuselage and inner wing form one continuous shape. Cobalt caps carry the bank angle through bright backgrounds. Keep the fin and tailplane cobalt, the canopy ink navy and the glider's wings appreciably longer and narrower than the firefighter's. The fighter-like toy reads as a stubby delta sport jet with a single fin.

The landing strip is the darkest large shape in the room. Break its near edge with a pair of shoulders and run broad mint chevrons towards touchdown. Leave clean floor or tabletop around its edges. The pilot should be able to pick out the runway, the way in and one landmark beside it in a single portrait frame. Keep both approach ends and the space under the table open.

## Material and colour

The material key is in [palette.js](../content/palette.js). Pass the key to the model's material provider. For illustration and interface assets, use the same sRGB hex values.

| Use | Colour | Shape cue |
| --- | --- | --- |
| Foam plane body and wing roots | Lemon `#FFE34D` | A single long bright silhouette |
| Foam tips, tail and moving surfaces | Cobalt `#244DE8` | Two wing ends and one upright fin |
| Runway and canopy | Navy `#172044` | A long flat strip or a rounded dome |
| Flight guidance | Mint `#52F5BF` | Broad arrowheads or an open ring |
| Warning | Coral `#FF6558` | Notched triangle with dark centre mark |

For room edges and lettering use ink, bark or walnut from the palette. For larger surfaces use the room's softer supporting colours. Give a shelf a lip, a cushion a welt or a jar a rim. A single profile change should do more for the silhouette than a field of tiny marks.

| Place | Supporting colours | Visual landmark and scale |
| --- | --- | --- |
| Living room | Oak, terracotta, rose, linen | An upholstered mass and a tabletop high enough to fly under |
| Kitchen | Teal, porcelain, seafoam, clay | An arched tap over a clearly visible water surface |
| Bedroom | Lavender, denim, berry, cream | A tall handmade toy or shelf with a recognizable sawtooth skyline |
| Hall | Seafoam, walnut, brass, cream | Repeated objects mark distance between the doors |
| Garden | Sage, moss, terracotta, sky | Foliage at two heights frames the clear tabletop landing |

## Surfaces and small artwork

| File in art/textures | Intended use |
| --- | --- |
| wood.webp | Seamless plank grain, long enough to give motion parallax |
| tiles.webp | Seamless low-contrast ceramic grid |
| rug.webp | Broad woven areas with an edge treatment supplied by the rug model |
| wallpaper.webp | Quiet repeat behind furniture and doors |
| grass.webp | Tileable soft ground beneath the garden furniture |
| sky.webp | Air and distant colour above garden foliage |
| book-covers.webp | Original covers for the house's oversized books |
| posters.webp | Original household prints |

At 60 points, a UI icon needs one thick silhouette, a short inset stripe or notch, and breathing room. Give the three plane icons the same planforms as the models. The logo and app icon should share a recognizable shape at home-screen size. A triangle, ring or star must also read by shape. Keep mission art and the body of the icon clear of the lower thumb corners.

## Proof review

Use the real builders and palette for the pictures. Check a portrait room view, the room in landscape and the approach to each runway. Look at the toy from behind as well as from above. Check the plane against a bright wall, a busy prop and the dark landing strip. Look for a visible gap beneath low bridges, doors clear for a turn, objects attached to a real surface and silhouettes that survive a phone-size thumbnail. Lighting, performance, steering and landing feel in a live iPhone game need an on-device pass.
