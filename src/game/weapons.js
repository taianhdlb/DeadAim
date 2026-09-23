import * as THREE from 'three';
import { batchStaticMeshes } from './optimization.js';
export function createWeapon(id, game) {
  const root = new THREE.Group();
  const valorant = game === 'valorant';
  const materials = {
    body: new THREE.MeshStandardMaterial({
      color: valorant ? '#29373e' : '#303336',
      metalness: 0.78,
      roughness: 0.34,
    }),
    dark: new THREE.MeshStandardMaterial({ color: '#13191d', metalness: 0.38, roughness: 0.6 }),
    steel: new THREE.MeshStandardMaterial({
      color: id === 'heavy' && !valorant ? '#aab2b5' : '#6c7a80',
      metalness: 0.88,
      roughness: 0.26,
    }),
    grip: new THREE.MeshStandardMaterial({ color: '#202329', roughness: 0.92 }),
    wood: new THREE.MeshStandardMaterial({ color: '#895333', metalness: 0.03, roughness: 0.62 }),
    accent: new THREE.MeshStandardMaterial({
      color: valorant ? '#84c6c2' : '#b6c1a5',
      emissive: valorant ? '#123a3b' : '#000000',
      roughness: 0.35,
      metalness: 0.45,
    }),
  };
  const box = (w, h, d, x, y, z, mat = 'body', rx = 0) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), materials[mat]);
    mesh.position.set(x, y, z);
    mesh.rotation.x = rx;
    root.add(mesh);
    return mesh;
  };
  const cylinder = (r, length, x, y, z, mat = 'steel', segments = 16) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, length, segments), materials[mat]);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(x, y, z);
    root.add(mesh);
    return mesh;
  };
  const grip = (z, width = 0.1, height = 0.23, mat = 'grip') => {
    box(width, height, 0.12, 0, -0.14, z, mat, -0.22);
    for (let i = 0; i < 5; i++)
      box(width + 0.004, 0.009, 0.09, 0, -0.075 - i * 0.029, z + 0.009, 'dark', -0.22);
  };
  const sights = (back, front, y) => {
    box(0.08, 0.035, 0.026, 0, y, back, 'dark');
    box(0.019, 0.043, 0.025, 0, y, front, 'steel');
    box(0.009, 0.012, 0.028, 0, y + 0.019, front, 'accent');
  };
  const guard = (z) => {
    box(0.06, 0.021, 0.15, 0, -0.16, z, 'dark');
    box(0.06, 0.12, 0.022, 0, -0.11, z - 0.07, 'dark');
    box(0.018, 0.068, 0.021, 0, -0.08, z + 0.015, 'steel', -0.35);
  };
  let muzzleZ;
  if (id === 'sidearm') {
    box(0.112, 0.072, 0.31, 0, 0, -0.065, 'dark');
    box(valorant ? 0.12 : 0.106, 0.089, valorant ? 0.27 : 0.33, 0, 0.069, -0.07, 'body');
    if (valorant) {
      box(0.086, 0.023, 0.18, 0, 0.122, -0.1, 'steel');
      box(0.124, 0.035, 0.09, 0, 0.023, -0.22, 'dark');
    }
    grip(0.05);
    guard(-0.072);
    cylinder(0.026, 0.12, 0, 0.062, -0.21, 'dark');
    for (let i = 0; i < 6; i++) box(0.114, 0.052, 0.008, 0, 0.064, 0.04 + i * 0.011, 'dark');
    box(0.114, 0.018, 0.036, 0, 0.069, -0.026, 'steel');
    sights(0.07, -0.21, 0.126);
    muzzleZ = -0.277;
  } else if (id === 'heavy' && valorant) {
    box(0.12, 0.09, 0.29, 0, 0.035, -0.06, 'body');
    cylinder(0.088, 0.145, 0, 0.025, 0.009, 'steel', 24);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      cylinder(0.021, 0.15, Math.cos(a) * 0.06, 0.025 + Math.sin(a) * 0.06, 0.009, 'dark', 10);
    }
    box(0.099, 0.1, 0.27, 0, 0.054, -0.24, 'body');
    cylinder(0.028, 0.32, 0, 0.062, -0.254, 'steel');
    box(0.045, 0.026, 0.25, 0, 0.12, -0.23, 'steel');
    grip(0.115, 0.105, 0.245);
    guard(-0.035);
    box(0.037, 0.061, 0.04, 0, 0.105, 0.133, 'steel', -0.4);
    sights(0.094, -0.347, 0.14);
    muzzleZ = -0.416;
  } else if (id === 'heavy') {
    box(0.133, 0.095, 0.39, 0, 0.064, -0.1, 'steel');
    box(0.1, 0.027, 0.31, 0, 0.126, -0.13, 'steel');
    box(0.12, 0.055, 0.3, 0, -0.008, -0.07, 'body');
    cylinder(0.033, 0.18, 0, 0.059, -0.237, 'dark');
    grip(0.075, 0.124, 0.26);
    guard(-0.075);
    for (let i = 0; i < 5; i++) box(0.135, 0.063, 0.009, 0, 0.065, 0.034 + i * 0.011, 'dark');
    sights(0.086, -0.256, 0.151);
    muzzleZ = -0.331;
  } else {
    const silenced = id === 'silenced',
      ak = !silenced && !valorant;
    box(0.112, 0.13, 0.33, 0, 0.025, 0, 'body');
    box(0.085, 0.055, 0.3, 0, 0.117, -0.018, ak ? 'steel' : 'dark');
    grip(0.115, 0.085, 0.235);
    guard(-0.025);
    cylinder(0.032, 0.23, 0, 0.06, 0.24, 'dark');
    box(0.095, 0.155, valorant ? 0.24 : 0.19, 0, 0.007, 0.35, ak ? 'wood' : 'body', ak ? -0.1 : 0);
    box(0.109, 0.18, 0.03, 0, -0.008, 0.452, 'grip');
    const handguard = ak ? 'wood' : valorant ? 'body' : 'dark';
    box(valorant ? 0.135 : 0.104, 0.105, valorant ? 0.33 : 0.25, 0, 0.045, -0.285, handguard);
    cylinder(0.021, 0.41, 0, 0.072, -0.485, 'steel');
    if (ak) {
      cylinder(0.019, 0.31, 0, 0.12, -0.37, 'dark');
      box(0.056, 0.09, 0.026, 0, 0.14, -0.57, 'steel');
      const shape = new THREE.Shape();
      shape.moveTo(-0.064, 0);
      shape.lineTo(0.057, 0);
      shape.quadraticCurveTo(0.06, -0.21, 0.16, -0.32);
      shape.lineTo(0.035, -0.355);
      shape.quadraticCurveTo(-0.065, -0.2, -0.064, 0);
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.065,
        bevelEnabled: true,
        bevelSize: 0.004,
        bevelThickness: 0.004,
        bevelSegments: 1,
        steps: 1,
      });
      const mag = new THREE.Mesh(geo, materials.dark);
      mag.rotation.y = Math.PI / 2;
      mag.position.set(-0.032, -0.05, -0.1);
      root.add(mag);
      for (let i = 0; i < 3; i++)
        box(0.071, 0.018, 0.125, 0, -0.14 - i * 0.05, -0.118 - i * 0.017, 'steel', 0.25);
    } else {
      box(
        0.074,
        valorant && !silenced ? 0.29 : 0.235,
        0.12,
        0,
        -0.16,
        -0.12,
        'dark',
        valorant && !silenced ? 0.24 : 0.1,
      );
      for (let i = 0; i < 4; i++)
        box(0.078, 0.013, 0.122, 0, -0.12 - i * 0.042, -0.126 - i * 0.004, 'body', 0.1);
      for (let i = 0; i < 7; i++) box(0.139, 0.032, 0.014, 0, 0.06, -0.19 - i * 0.029, 'dark');
    }
    if (!valorant && silenced) {
      box(0.027, 0.072, 0.15, -0.042, 0.17, 0.015, 'dark');
      box(0.027, 0.072, 0.15, 0.042, 0.17, 0.015, 'dark');
      box(0.11, 0.023, 0.18, 0, 0.21, 0.015, 'body');
    }
    if (valorant) {
      box(0.045, 0.022, 0.47, 0, 0.139, -0.17, 'steel');
      box(0.116, 0.024, 0.14, 0, 0.002, -0.021, 'accent');
    }
    for (let i = 0; i < 9; i++) box(0.092, 0.012, 0.012, 0, 0.156, 0.07 - i * 0.038, 'dark');
    sights(0.065, -0.38, 0.178);
    if (silenced) {
      cylinder(valorant ? 0.043 : 0.038, valorant ? 0.22 : 0.27, 0, 0.072, -0.705, 'dark');
      cylinder(0.044, 0.022, 0, 0.072, -0.61, 'steel');
      muzzleZ = valorant ? -0.819 : -0.844;
    } else {
      cylinder(0.032, 0.076, 0, 0.072, -0.69, 'dark');
      muzzleZ = -0.731;
    }
    box(0.008, 0.045, 0.1, 0.059, 0.062, 0.02, 'dark');
    cylinder(0.018, 0.025, 0.071, 0.015, 0.105, 'steel');
  }
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, id === 'heavy' ? 0.06 : id === 'sidearm' ? 0.062 : 0.072, muzzleZ);
  root.add(muzzle);
  const flash = new THREE.Mesh(
    new THREE.ConeGeometry(0.047, 0.19, 7),
    new THREE.MeshBasicMaterial({
      color: '#ffd68b',
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
  );
  flash.rotation.x = -Math.PI / 2;
  flash.position.z = -0.075;
  flash.visible = false;
  muzzle.add(flash);
  root.userData = { muzzle, flash, pistol: id === 'sidearm' || id === 'heavy' };
  return batchStaticMeshes(root);
}

export function disposeObject(root) {
  const geometries = new Set(),
    materials = new Set();
  root.traverse((o) => {
    if (o.geometry) geometries.add(o.geometry);
    if (o.material)
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => materials.add(m));
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
}
