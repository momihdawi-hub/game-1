// The picnic table sits along the kitchen window's outbound line.
// The second approach passes through the orchard from the living room.
const item = (name, x, z, ry = 0) => ({ model: 'yard-' + name, x, y: 0, z, ry });

export default {
  look: { floor: 'grass.webp', wall: 'sky.webp' },
  items: [
    item('table', 35, -2),
    item('parasol', 20, 1),
    item('parasol', -56, -17, 22),
    item('bath', -8, -10),
    item('snail', 10, 12, -22),
    item('snail', -51, 16, 42),
    item('tree', -57, 27),
    item('tree', -12, 27, 50),
    item('tree', 56, 24, 160),
    item('tree', 60, -22, 70),
    item('tree', -12, -29, 140),
    item('tree', -59, 1, 40),
    item('tree', 13, 29, 30),
    ...[-58, -35, -12, 11, 34, 57].map(x => item('fence', x, 38)),
    ...[-25, 0, 25].flatMap(z => [item('fence', -69, z, 90), item('fence', 69, z, -90)]),
    ...[[-48, -9], [-16, 17], [2, 26], [53, -10], [55, -2], [57, 6], [-20, -23], [19, -24]]
      .map(([x,z]) => item('pot', x, z, -32)),
    ...[[-1, -25], [4, -18], [7, -10], [5, -2], [0, 5], [-5, 12]]
      .map(([x,z]) => item('stone', x, z, x * 8)),
  ],
  runways: {
    table: { x: 35, y: 7.5, z: -2, heading: 180, length: 20, width: 6 },
    lawn: { x: -32, y: 0, z: 1, heading: 180, length: 23, width: 6 },
  },
  spots: {
    pond: { kind: 'water', x: -8, y: 3.3, z: -10, r: 4.5 },
    bridge: { kind: 'ring', x: 35, y: 3.3, z: -2, r: 2.6 },
    snail: { kind: 'sight', x: 10, y: 6.5, z: 11, r: 4 },
    apple: { kind: 'parcel', x: -46, y: 10, z: 27, r: 4 },
    picnic: { kind: 'pad', x: 23, y: 6, z: -6, r: 3 },
    window: { kind: 'ring', x: 45, y: 14, z: -30, r: 4 },
    blossom: { kind: 'ring', x: 50, y: 8, z: 4, r: 4 },
  },
};
