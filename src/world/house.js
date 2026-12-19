// The house plan both teams build on. 1 unit = 10 cm of a real house, y is up, north is -z.
// The plane is a toy with a wingspan of about 1.3 units, so a room feels like a valley.
export const CEILING = 26;
export const ROOMS = {
  living:  { x: 0,  z: 0,   w: 70,  d: 60 },
  hall:    { x: 45, z: 0,   w: 20,  d: 60 },
  kitchen: { x: 80, z: 0,   w: 50,  d: 60 },
  bedroom: { x: 45, z: -55, w: 60,  d: 50 },
  garden:  { x: 35, z: 70,  w: 140, d: 80, open: true },
};
// Openings in the walls, in house coordinates. `axis` is the direction you fly through.
export const DOORS = {
  'living-hall':    { x: 35, z: 0,   axis: 'x', w: 14, y0: 0, y1: 21 },
  'hall-kitchen':   { x: 55, z: 10,  axis: 'x', w: 14, y0: 0, y1: 21 },
  'hall-bedroom':   { x: 45, z: -30, axis: 'z', w: 14, y0: 0, y1: 21 },
  'living-garden':  { x: 0,  z: 30,  axis: 'z', w: 24, y0: 0, y1: 21 },
  'kitchen-garden': { x: 80, z: 30,  axis: 'z', w: 18, y0: 10, y1: 22 },   // the open window over the sink
};
