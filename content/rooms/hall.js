// Narrow enough to skim the runner or dart through the console legs.
const item = (name, x, y, z, ry = 0) => ({ model: 'yard-' + name, x, y, z, ry });

export default {
  look: { floor: 'wood.webp', wall: 'seafoam', ceiling: 'cream' },
  items: [
    item('runner', 0, 0, 1),
    item('console', -7, 0, -15, 90),
    item('boots', -7, 0, 13, 90),
    item('portrait', -9.95, 11, -15, 90),
    item('portrait', 9.95, 10, -9, -90),
    item('portrait', 9.95, 12, 23, -90),
    item('pot', -7.3, 7, -18, 90),
    item('pot', 7, 0, -18),
    item('console', 0, 0, 26, 180),
    item('boots', 3, 7, 26, 180), // Who left their boots on the table?
    item('shade', 0, 17, -14),
    item('shade', 0, 17, 1),
    item('shade', 0, 17, 18),
  ],
  runways: {},
  spots: {
    arch: { kind: 'ring', x: -7, y: 3.1, z: -15, r: 2.2 },
    bell: { kind: 'ring', x: 0, y: 13, z: 1, r: 3 },
    shoes: { kind: 'sight', x: 3, y: 12, z: 22, r: 3.2 },
    post: { kind: 'parcel', x: -6, y: 9, z: -12, r: 2.8 },
    door: { kind: 'pad', x: -3, y: 9, z: 25, r: 3 },
    bend: { kind: 'ring', x: 0, y: 8, z: 10, r: 3.4 },
  },
};
