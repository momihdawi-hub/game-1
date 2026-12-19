// A room: positions are from the middle of the room's floor. `ry` turns an item, in degrees.
export default {
  look: { floor: 'floorwood', wall: 'cream', ceiling: 'white' },               // palette names or files in art/textures
  items: [
    { model: 'rug', x: 8, y: 0, z: 0, ry: 0 }, { model: 'sofa', x: -14, y: 0, z: -25, ry: 0 }, { model: 'coffee-table', x: -14, y: 0, z: -11, ry: 0 },
    { model: 'bookshelf', x: 14, y: 0, z: -27, ry: 0 }, { model: 'bookshelf', x: 28, y: 0, z: -27, ry: 0 }, { model: 'side-table', x: 21, y: 0, z: -16, ry: 0 },
    { model: 'lamp', x: 3, y: 0, z: -26, ry: 0 }, { model: 'armchair', x: 27, y: 0, z: 22, ry: -150 }, { model: 'plant', x: -31.5, y: 0, z: 26.5, ry: 0 },
    { model: 'pendant', x: 2, y: 17.5, z: -2, ry: 0 }, { model: 'picture', x: 34.4, y: 9, z: 18, ry: -90 }, { model: 'toy-arch', x: 19, y: 0, z: 15, ry: 25 }, { model: 'pool', x: -19, y: 0, z: 13, ry: 0 },
  ],
  runways: { table: { x: -14, y: 4, z: -11, heading: 90, length: 18, width: 5 }, rug: { x: 8, y: 0, z: 0, heading: -90, length: 24, width: 5 } },
  spots: { candle: { kind: 'fire', x: 21, y: 9, z: -16, r: 3 }, bowl: { kind: 'water', x: -19, y: 3, z: 13, r: 5 }, arch: { kind: 'ring', x: 19, y: 4, z: 15, r: 2.5 }, shelf: { kind: 'parcel', x: -14, y: 13, z: -22, r: 3 }, sofa: { kind: 'pad', x: -14, y: 6.5, z: -22, r: 4 }, lamp: { kind: 'sight', x: 2, y: 14, z: -2, r: 4 } },
};
