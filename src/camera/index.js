// Puts the chase rig from math.js on a THREE.PerspectiveCamera.
import { createRig } from './math.js';

export function createChase(camera) {
  const rig = createRig();
  camera.rotation.order = 'YXZ';
  let fov = 0, aspect = 0;

  function apply(p) {
    camera.position.set(p.x, p.y, p.z);
    camera.rotation.set(p.pitch, p.yaw, p.roll);
    const deg = p.fov * 180 / Math.PI;
    if (Math.abs(deg - fov) > 0.01 || camera.aspect !== aspect) {
      camera.fov = fov = deg;
      aspect = camera.aspect;
      camera.updateProjectionMatrix();
    }
  }

  return {
    /** Call after stepFlight, once a frame. Reads camera.aspect, so set that on resize. */
    update(dt, s, world, { boost } = {}) { apply(rig.update(dt, s, world, { boost, aspect: camera.aspect })); },
    /** Straight to the chase view on the next update. */
    cut: rig.cut,
    shake: rig.shake,
    /** 'title' | 'takeoff' | 'landing' | 'result', or null for chase. Blends, unless `now` is true. 'takeoff' ends by itself. */
    shot: rig.shot,
    setReduced: rig.setReduced,
    get shotName() { return rig.shotName; },
  };
}
