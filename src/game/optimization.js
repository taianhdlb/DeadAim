import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export function batchStaticMeshes(root) {
  const groups = new Map();
  for (const child of root.children) {
    if (!child.isMesh || Array.isArray(child.material) || child.material.transparent) continue;
    const group = groups.get(child.material) || [];
    group.push(child);
    groups.set(child.material, group);
  }
  for (const [material, meshes] of groups) {
    if (meshes.length < 2) continue;
    const geometries = meshes.map((mesh) => {
      mesh.updateMatrix();
      const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      geometry.applyMatrix4(mesh.matrix);
      return geometry;
    });
    const merged = mergeGeometries(geometries, false);
    geometries.forEach((g) => g.dispose());
    if (!merged) continue;
    merged.computeBoundingBox();
    merged.computeBoundingSphere();
    const originals = new Set();
    meshes.forEach((mesh) => {
      originals.add(mesh.geometry);
      root.remove(mesh);
    });
    originals.forEach((g) => g.dispose());
    root.add(new THREE.Mesh(merged, material));
  }
  return root;
}
export function renderPixelRatio(width, height, deviceRatio = 1) {
  return Math.min(
    Math.max(0.1, deviceRatio),
    1.5,
    Math.sqrt((1920 * 1080) / (Math.max(1, width) * Math.max(1, height))),
  );
}
export function createTargetPicker(targets, radius) {
  const sphere = new THREE.Sphere(new THREE.Vector3(), radius),
    scratch = new THREE.Vector3();
  const result = { object: null, point: new THREE.Vector3() };
  return (ray) => {
    let distance = Infinity;
    result.object = null;
    for (const target of targets) {
      sphere.center.copy(target.position);
      if (!ray.intersectSphere(sphere, scratch)) continue;
      const d = ray.origin.distanceToSquared(scratch);
      if (d < distance) {
        distance = d;
        result.object = target;
        result.point.copy(scratch);
      }
    }
    return result.object ? result : null;
  };
}
