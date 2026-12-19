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

  // The long straight wing and fine tail boom carry the sailplane silhouette.
  hull([[-0.605, 0], [-0.59, 0.045], [-0.51, 0.084], [-0.36, 0.103],
    [-0.20, 0.098], [-0.035, 0.073], [0.16, 0.048], [0.49, 0.03],
    [0.565, 0.026], [0.58, 0]], 'body', 0.87);
  canopy(0.076, 0.075, 0.142, 0.064, -0.31);

  for (const side of [-1, 1]) {
    const mirrored = points => points.map(([x, z]) => [side * x, z]);
    slab(mirrored([[0.046, -0.19], [0.58, -0.15], [0.58, 0.039],
      [0.41, 0.067], [0.046, 0.078]]), 0.038, 'body');
    slab(mirrored([[0.586, -0.15], [0.763, -0.126], [0.819, -0.097],
      [0.822, -0.038], [0.808, -0.012], [0.586, -0.012]]), 0.038, 'accent');
    const flap = hinge(side < 0 ? 'aileronL' : 'aileronR', side * 0.70, 0, -0.002);
    slab(mirrored([[-0.114, 0], [0.105, 0], [0.085, 0.028], [-0.114, 0.041]]),
      0.033, 'accent', false, flap);
  }

  const tail = slab([[-0.235, 0.437], [-0.207, 0.412], [0, 0.394],
    [0.207, 0.412], [0.235, 0.437], [0.23, 0.491], [-0.23, 0.491]], 0.027, 'accent');
  tail.position.y = 0.012;
  const elevator = hinge('elevator', 0, 0.012, 0.502);
  slab([[-0.227, 0], [0.227, 0], [0.207, 0.042], [0, 0.052], [-0.207, 0.042]],
    0.026, 'accent', false, elevator);
  slab([[0.35, 0.026], [0.441, 0.212], [0.477, 0.239],
    [0.516, 0.239], [0.516, 0.026]], 0.031, 'accent', true);
  const rudder = hinge('rudder', 0, 0.026, 0.527);
  slab([[0, 0], [0, 0.207], [0.029, 0.201], [0.052, 0.035], [0.048, 0]],
    0.028, 'accent', true, rudder);

  return plane;
}
