// Snap-Fit Flyers. +Y is up, the nose faces -Z; dimensions are house units.
export function build(THREE, mat) {
  const plane = new THREE.Group();

  function mesh(geometry, colour, parent = plane) {
    const part = new THREE.Mesh(geometry, mat(colour));
    parent.add(part);
    return part;
  }

  // Revolve a side profile around the flight axis (nose at negative Z).
  function hull(profile, colour, height = 1, parent = plane) {
    const curve = profile.map(([z, radius]) => new THREE.Vector2(radius, z));
    const geometry = new THREE.LatheGeometry(curve, 16);
    geometry.rotateX(Math.PI / 2);
    geometry.scale(1, height, 1);
    return mesh(geometry, colour, parent);
  }

  function hinge(name, x, y, z) {
    const joint = new THREE.Group();
    joint.name = name;
    joint.position.set(x, y, z);
    plane.add(joint);
    return joint;
  }

  // A clipped foam slab. Vertices are in the local plane of its hinge.
  function slab(points, thickness, colour, vertical = false, parent = plane) {
    const shape = new THREE.Shape(points.map(([u, v]) => new THREE.Vector2(u, v)));
    const bevel = Math.min(0.005, thickness / 4);
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: thickness - 2 * bevel, bevelEnabled: true,
      bevelSegments: 1, steps: 1, bevelThickness: bevel, bevelSize: bevel,
    });
    geometry.translate(0, 0, bevel - thickness / 2);
    if (vertical) geometry.rotateY(-Math.PI / 2);
    else geometry.rotateX(Math.PI / 2);
    return mesh(geometry, colour, parent);
  }

  function canopy(xRadius, yRadius, zRadius, y, z) {
    const glass = mesh(new THREE.SphereGeometry(1, 16, 8), 'runway');
    glass.scale.set(xRadius, yRadius, zRadius);
    glass.position.set(0, y, z);
  }

  // A blunt little dart. Split the deep delta trailing edge into ailerons
  // and an inner elevator pair so the jet keeps its tailless outline.
  hull([[-0.705, 0], [-0.688, 0.045], [-0.545, 0.101], [-0.37, 0.134],
    [-0.21, 0.145], [0.27, 0.144], [0.477, 0.122], [0.5, 0.118],
    [0.502, 0]], 'body', 0.91);
  canopy(0.11, 0.101, 0.209, 0.095, -0.235);

  const elevator = hinge('elevator', 0, -0.032, 0.329);
  for (const side of [-1, 1]) {
    const mirrored = points => points.map(([x, z]) => [side * x, z]);
    const inner = slab(mirrored([[0.079, -0.445], [0.475, 0.066],
      [0.475, 0.317], [0.084, 0.317]]), 0.053, 'body');
    inner.position.y = -0.032;
    const tip = slab(mirrored([[0.481, 0.073], [0.613, 0.246], [0.629, 0.274],
      [0.627, 0.317], [0.481, 0.317]]), 0.053, 'accent');
    tip.position.y = -0.032;
    slab(mirrored([[0.087, 0], [0.294, 0], [0.294, 0.096], [0.087, 0.111]]),
      0.047, 'body', false, elevator);
    const flap = hinge(side < 0 ? 'aileronL' : 'aileronR', side * 0.46, -0.032, 0.329);
    slab(mirrored([[-0.154, 0], [0.015, 0], [0.015, 0.084], [-0.154, 0.095]]),
      0.047, 'body', false, flap);
    slab(mirrored([[0.021, 0], [0.164, 0], [0.153, 0.056],
      [0.124, 0.074], [0.021, 0.084]]), 0.047, 'accent', false, flap);
  }

  slab([[0.037, 0.106], [0.225, 0.349], [0.259, 0.362], [0.324, 0.362],
    [0.324, 0.106]], 0.043, 'accent', true);
  const rudder = hinge('rudder', 0, 0.106, 0.337);
  slab([[0, 0], [0, 0.252], [0.042, 0.241], [0.072, 0.025], [0.066, 0]],
    0.038, 'accent', true, rudder);

  // Rolled exhaust lip with a recessed core. Flame scales from the exit plane.
  hull([[0.466, 0.12], [0.485, 0.131], [0.554, 0.13],
    [0.57, 0.115], [0.57, 0.086], [0.537, 0.074]], 'runway', 0.91);
  const flame = hinge('flame', 0, 0, 0.54);
  hull([[0, 0.067], [0.045, 0.076], [0.105, 0.05], [0.188, 0.009],
    [0.198, 0]], 'flame', 0.88, flame);

  return plane;
}
