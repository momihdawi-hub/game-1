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

  // The big circular cowl, blue belly tank and wide paddle prop read from across a room.
  hull([[-0.486, 0], [-0.486, 0.124], [-0.472, 0.154], [-0.406, 0.17],
    [-0.35, 0.16], [-0.17, 0.17], [0.03, 0.154], [0.22, 0.107],
    [0.48, 0.054], [0.565, 0.042], [0.578, 0]], 'body', 0.94);
  canopy(0.123, 0.112, 0.168, 0.12, -0.18);
  const tank = hinge('tank', 0, -0.113, -0.079);
  hull([[-0.255, 0], [-0.243, 0.065], [-0.205, 0.11], [-0.14, 0.124],
    [0.139, 0.124], [0.205, 0.109], [0.243, 0.065], [0.255, 0]], 'accent', 0.86, tank)
    .position.y = -0.063;

  for (const side of [-1, 1]) {
    const mirrored = points => points.map(([x, z]) => [side * x, z]);
    const wing = slab(mirrored([[0.09, -0.235], [0.51, -0.211],
      [0.51, 0.094], [0.09, 0.112]]), 0.063, 'body');
    wing.position.y = 0.015;
    const tip = slab(mirrored([[0.516, -0.211], [0.658, -0.202],
      [0.699, -0.174], [0.704, -0.065], [0.699, 0.002], [0.516, 0.002]]), 0.063, 'accent');
    tip.position.y = 0.015;
    const flap = hinge(side < 0 ? 'aileronL' : 'aileronR', side * 0.605, 0.015, 0.014);
    slab(mirrored([[-0.089, 0], [0.092, 0], [0.092, 0.04],
      [0.072, 0.067], [-0.089, 0.08]]), 0.056, 'accent', false, flap);
  }

  const tail = slab([[-0.28, 0.424], [-0.246, 0.39], [0, 0.349],
    [0.246, 0.39], [0.28, 0.424], [0.279, 0.475], [-0.279, 0.475]], 0.04, 'accent');
  tail.position.y = 0.025;
  const elevator = hinge('elevator', 0, 0.025, 0.486);
  slab([[-0.276, 0], [0.276, 0], [0.248, 0.047], [0, 0.068], [-0.248, 0.047]],
    0.036, 'accent', false, elevator);
  slab([[0.286, 0.044], [0.395, 0.259], [0.428, 0.28],
    [0.484, 0.28], [0.484, 0.044]], 0.041, 'accent', true);
  const rudder = hinge('rudder', 0, 0.044, 0.496);
  slab([[0, 0], [0, 0.234], [0.043, 0.225], [0.068, 0.027], [0.06, 0]],
    0.036, 'accent', true, rudder);

  const prop = hinge('prop', 0, 0, -0.506);
  for (const flip of [0, Math.PI]) {
    const blade = mesh(new THREE.SphereGeometry(1, 12, 6), 'accent', prop);
    blade.scale.set(0.052, 0.136, 0.019);
    const angle = 0.62 + flip;
    blade.position.set(-Math.sin(angle) * 0.117, Math.cos(angle) * 0.117, 0);
    blade.rotation.z = angle;
  }
  hull([[-0.062, 0], [-0.05, 0.04], [-0.017, 0.055], [0.018, 0.047],
    [0.022, 0]], 'accent', 1, prop);

  return plane;
}
