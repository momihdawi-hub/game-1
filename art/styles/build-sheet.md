# Snap-Fit Flyers · 3D build sheet

Build all three toys at **30 cm nose to tail**. Use the dimensions below for the model and the [lineup](style-a.png) for the silhouette and matte foam finish.

## Assembly convention

All sizes and centres are in centimetres. The origin is halfway from nose to tail on the fuselage axis. From the pilot’s seat, **+X** points right, **+Y** up and **−Z** forward. The nose is at Z = −15 and the tail at Z = +15. Convert centimetres to metres by multiplying by 0.01.

Sizes are full **width × height × length** along X, Y and Z. Centres are **(X, Y, Z)** of the bounding box, including for tapered parts. A ±X centre places one copy on each side. Tiny bevels and rounding belong to the listed solid. Keep adjoining colour blocks flush and bevel only the exposed edges. Use the hex values as sRGB base colours.

## Glider · 30 cm long, 44 cm span, 8 solids

The nose pod carries the canopy. The slim yellow boom leaves an open gap between the main wing and the cobalt tailplane in top view.

| Part | Qty | Simple shape | Size in cm | Centre in cm | Hex |
| --- | ---: | --- | --- | --- | --- |
| Nose pod | 1 | Elongated ellipsoid | 4.4 × 3.8 × 19 | (0, 0, −5.5) | `#FFE34D` |
| Tail boom | 1 | Elliptical frustum, tapering from 3.4 × 2.8 to 1.5 × 1.4 | 3.4 × 2.8 × 18 | (0, 0, 6) | `#FFE34D` |
| Canopy | 1 | Upper half ellipsoid, flat base | 3.4 × 1.8 × 7.2 | (0, 2.2, −6) | `#172044` |
| Main wing | 1 | Thin slab through fuselage | 34 × 1 × 4.2 | (0, 0, −2) | `#FFE34D` |
| Wingtips | 2 | Slabs, rounded outer corners | 5 × 1 × 4.2 | (±19.5, 0, −2) | `#244DE8` |
| Tailplane | 1 | Flat rounded slab | 13 × 0.8 × 3.4 | (0, 0.4, 12.8) | `#244DE8` |
| Fin | 1 | Upright trapezoidal slab, top leading edge set back 2 cm | 0.9 × 5 × 5 | (0, 3, 12.4) | `#244DE8` |

## Firefighter · 30 cm long, 35 cm span, 12 solids

A short round cowling and the capsule under the belly identify the water carrier. Its tank is the lowest part of the level model. The two-blade propeller is one rounded bar behind a separate hub.

| Part | Qty | Simple shape | Size in cm | Centre in cm | Hex |
| --- | ---: | --- | --- | --- | --- |
| Main body | 1 | Cylinder along Z, slightly oval section | 7.8 × 7.2 × 14 | (0, 0, −4.5) | `#FFE34D` |
| Rear body | 1 | Matching elliptical frustum, taper to 2.4 × 2.2 aft | 7.8 × 7.2 × 12.5 | (0, 0, 8.75) | `#FFE34D` |
| Nose cowling | 1 | Short rounded cylinder along Z | 7.8 × 7.2 × 2 | (0, 0, −12.5) | `#FFE34D` |
| Canopy | 1 | Upper half ellipsoid | 5.3 × 2.8 × 9 | (0, 4.3, −4) | `#172044` |
| Main wing | 1 | Thick slab through fuselage | 26 × 1.5 × 7.2 | (0, 0.1, −2) | `#FFE34D` |
| Wingtips | 2 | Slabs, rounded outer corners | 4.5 × 1.5 × 7.2 | (±15.25, 0.1, −2) | `#244DE8` |
| Tailplane | 1 | Flat rounded slab | 15 × 1 × 4.2 | (0, 0.5, 12.6) | `#244DE8` |
| Fin | 1 | Upright trapezoidal slab, top leading edge set back 2.4 cm | 1.2 × 6 × 5.5 | (0, 3.6, 12) | `#244DE8` |
| Water tank | 1 | Horizontal capsule along Z | 5.6 × 4.6 × 13 | (0, −4.6, −2.5) | `#244DE8` |
| Two-blade propeller | 1 | Rounded bar across X at rest, spins about Z | 11 × 1.9 × 0.55 | (0, 0, −13.8) | `#244DE8` |
| Propeller hub | 1 | Squashed ellipsoid | 2.3 × 2.3 × 1.8 | (0, 0, −14.1) | `#244DE8` |

## Jet · 30 cm long, 30 cm span, 9 solids

Use a blunt nose, a single upright fin and two flat delta wings. Each wing is split into an inner panel and a tip along a straight fore-to-aft seam at |X| = 11.5 cm.

| Part | Qty | Simple shape | Size in cm | Centre in cm | Hex |
| --- | ---: | --- | --- | --- | --- |
| Nose | 1 | Rounded cone along Z, base at rear | 5.4 × 5 × 6 | (0, 0, −12) | `#FFE34D` |
| Fuselage | 1 | Elliptical cylinder along Z | 5.4 × 5 × 21 | (0, 0, 1.5) | `#FFE34D` |
| Exhaust | 1 | Short elliptical cylinder along Z, flat end | 5.4 × 5 × 3 | (0, 0, 13.5) | `#172044` |
| Canopy | 1 | Upper half ellipsoid | 4.2 × 2.1 × 9.5 | (0, 3.1, −3.5) | `#172044` |
| Inner wing panels | 2 | Flat four-corner prisms | 10.5 × 1.2 × 17 | (±6.25, −0.5, 1.5) | `#FFE34D` |
| Outer wingtips | 2 | Flat four-corner prisms with rounded outside corners | 3.5 × 1.2 × 6.5 | (±13.25, −0.5, 6.75) | `#244DE8` |
| Fin | 1 | Upright trapezoidal slab, top leading edge set back 3 cm | 1.2 × 6 × 7 | (0, 5.1, 7) | `#244DE8` |

For the delta outline, use these **absolute (X, Z) corners** on the right, listed clockwise when plotted with +Z down. Mirror X for the left. Both panels have a straight trailing edge at Z = 10 and share their full seam.

| Panel | Corners in cm |
| --- | --- |
| Inner | (1, −7), (11.5, 3.5), (11.5, 10), (1, 10) |
| Tip | (11.5, 3.5), (15, 7), (15, 10), (11.5, 10) |

## Touchdown reference

In the [room picture](style-a-room.png), the firefighter is level over the centre of a 120 × 45 cm navy strip. For the same pose, place its origin 8.9 cm above the runway surface so the tank bottom clears it by 2 cm. The yellow inner wings should remain visible between the cobalt tips when viewed from behind.
