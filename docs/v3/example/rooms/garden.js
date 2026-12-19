// The garden: `wall` is the outside of the house, there is no ceiling.
export default {
  look: { floor: 'grass', wall: 'cream' },
  items: [
    { model: 'picnic-table', x: -14, y: 0, z: 6, ry: 0 }, { model: 'pool', x: 30, y: 0, z: 10, ry: 0 }, { model: 'swing', x: -52, y: 0, z: 14, ry: 60 }, { model: 'grill', x: 12, y: 0, z: -8, ry: 0 }, { model: 'kennel', x: 10, y: 0, z: 26, ry: 20 },
    { model: 'tree', x: -58, y: 0, z: -22, ry: 0 }, { model: 'tree', x: -16, y: 0, z: 32, ry: 90 }, { model: 'tree', x: 56, y: 0, z: 26, ry: 40 }, { model: 'tree', x: 60, y: 0, z: -14, ry: 200 },
    { model: 'flowers', x: -12, y: 0, z: -35, ry: 0 }, { model: 'flowers', x: 10, y: 0, z: -35, ry: 0 }, { model: 'flowers', x: 24, y: 0, z: -35, ry: 0 }, { model: 'armchair', x: 44, y: 0, z: 18, ry: -110 },
  ],
  runways: { table: { x: -14, y: 7.5, z: 6, heading: 90, length: 22, width: 5 }, lawn: { x: -35, y: 0, z: -2, heading: 180, length: 26, width: 5 } },
  spots: { pool: { kind: 'water', x: 30, y: 3, z: 10, r: 5 }, grill: { kind: 'fire', x: 12, y: 10, z: -8, r: 3 }, swing: { kind: 'ring', x: -54.5, y: 8, z: 18.3, r: 3 }, kennel: { kind: 'ring', x: 10, y: 3.6, z: 26, r: 2.5 }, tree: { kind: 'parcel', x: 45, y: 16, z: 26, r: 3 }, seat: { kind: 'pad', x: 41, y: 6.5, z: 17, r: 3 }, sky: { kind: 'ring', x: 0, y: 30, z: 0, r: 5 } },
};
