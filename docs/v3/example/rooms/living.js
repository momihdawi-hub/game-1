// A room: positions are from the middle of the room's floor. `ry` turns an item, in degrees.
export default {
  look: { floor: 'wood', wall: 'cream', ceiling: 'cream' },                    // palette names or files in art/textures
  items: [{ model: 'coffee-table', x: -14, y: 0, z: -12, ry: 0 }],
  runways: { table: { x: -14, y: 4, z: -12, heading: 90, length: 18, width: 5 }, rug: { x: 14, y: 0, z: 8, heading: 0, length: 20, width: 5 } },
  spots: { candle: { kind: 'fire', x: 20, y: 9, z: -20, r: 3 }, bowl: { kind: 'water', x: -25, y: 2, z: 15, r: 4 } },
};
