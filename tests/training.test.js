import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  defaults,
  normalizeSettings,
  WEAPONS,
  cm360,
  convertSensitivity,
  radiansPerCount,
  verticalFov,
  createFireState,
  tryShot,
  beginReload,
  completeReload,
} from '../src/game/config.js';
import { createWeapon, disposeObject } from '../src/game/weapons.js';
import { save, read, SETTINGS_KEY } from '../src/game/storage.js';
import { renderPixelRatio, createTargetPicker } from '../src/game/optimization.js';
import {
  BALLISTICS,
  CLASSIC_BURST,
  createRecoilState,
  prepareShot,
  applyShotKick,
  recoverRecoil,
  baseSpreadRadians,
  sampleSpread,
  spreadRadians,
  recoveryTime,
  recoilProfile,
} from '../src/game/ballistics.js';

test('standing spread and recovery honor source data and requested CS2 rifle override', () => {
  const expected = {
    valorant: [
      [0.4, 0.24],
      [0.25, 0.375],
      [0.2, 0.32],
      [0.25, 0.42],
    ],
    cs2: [
      [7.6, 0.22],
      [6.2, 0.81],
      [5.4, 0.32],
      [7.01, 0.42],
    ],
  };
  for (const game of Object.keys(expected))
    WEAPONS.forEach((w, i) => {
      assert.deepEqual(
        [BALLISTICS[game][w.id].spread, recoveryTime(game, w.id)],
        expected[game][i],
      );
      assert.equal(
        baseSpreadRadians(game, w.id),
        expected[game][i][0] * (game === 'cs2' ? 0.001 : Math.PI / 180),
      );
    });
  assert.equal(normalizeSettings({}).ballistics, true);
  assert.equal(normalizeSettings({ ballistics: false }).ballistics, false);
  assert.equal(normalizeSettings({}).ammoMode, 'auto');
  assert.equal(normalizeSettings({ ammoMode: 'unknown' }).ammoMode, 'auto');
  assert.equal(normalizeSettings({ ammoMode: 'infinite' }).ammoMode, 'infinite');
});

test('CS2 coordinates are cumulative, repeatable and follow the detailed table', () => {
  const rad = Math.PI / 180;
  for (const id of ['sidearm', 'heavy', 'silenced', 'assault']) {
    const a = createRecoilState(),
      b = createRecoilState();
    for (const [x, y] of BALLISTICS.cs2[id].pattern) {
      prepareShot(a, 'cs2', id, () => 0);
      prepareShot(b, 'cs2', id, () => 0.99);
      assert.equal(a.yaw, x * rad);
      assert.equal(a.pitch, y * rad);
      assert.equal(a.pitch, b.pitch);
      assert.equal(a.yaw, b.yaw);
      applyShotKick(a, 'cs2', id);
      recoverRecoil(a, 0.05, 'cs2', id);
    }
  }
  assert.equal(BALLISTICS.cs2.assault.pattern.length, 30);
  assert.equal(BALLISTICS.cs2.silenced.pattern.length, 20);
  assert.deepEqual(BALLISTICS.cs2.assault.pattern[18], [-2.85, 7.9]);
  assert.deepEqual(BALLISTICS.cs2.assault.pattern[26], [2.5, 8.6]);
  assert.deepEqual(BALLISTICS.cs2.silenced.pattern[16], [-1.25, 5.95]);
});

test('recovery resets first shot at specified duration regardless of frame rate', () => {
  for (const game of ['cs2', 'valorant'])
    for (const w of WEAPONS) {
      const state = createRecoilState();
      prepareShot(state, game, w.id);
      assert.equal(state.pitch, 0);
      assert.equal(state.yaw, 0);
      applyShotKick(state, game, w.id);
      const initial = state.pitch;
      assert.ok(initial > 0, w[game] + ' must kick after first shot');
      recoverRecoil(state, recoveryTime(game, w.id) / 2, game, w.id);
      assert.ok(Math.abs(state.pitch - initial / 2) < 1e-10);
      assert.equal(state.index, 1);
      for (let n = 0; n < 60; n++) recoverRecoil(state, recoveryTime(game, w.id) / 120, game, w.id);
      assert.deepEqual(state, createRecoilState());
      prepareShot(state, game, w.id);
      assert.equal(state.pitch, 0);
    }
});

test('Phantom and Vandal use half their CS2 donor recoil through spray and recovery', () => {
  const halfRecoil = (state) => ({
    ...state,
    pitch: state.pitch / 2,
    yaw: state.yaw / 2,
    peakPitch: state.peakPitch / 2,
    peakYaw: state.peakYaw / 2,
  });
  for (const id of ['silenced', 'assault']) {
    const donor = createRecoilState(),
      recipient = createRecoilState();
    const original = JSON.stringify(BALLISTICS.cs2[id]);
    assert.equal(recoilProfile('valorant', id), BALLISTICS.cs2[id]);
    for (let n = 0; n < 60; n++) {
      prepareShot(donor, 'cs2', id, () => 0);
      prepareShot(recipient, 'valorant', id, () => 0.9);
      assert.deepEqual(recipient, halfRecoil(donor));
      applyShotKick(donor, 'cs2', id);
      applyShotKick(recipient, 'valorant', id);
      recoverRecoil(donor, 0.016, 'cs2', id, true);
      recoverRecoil(recipient, 0.016, 'valorant', id, true);
      assert.deepEqual(recipient, halfRecoil(donor));
    }
    for (let n = 0; n < 60; n++) {
      recoverRecoil(donor, 0.016, 'cs2', id);
      recoverRecoil(recipient, 0.016, 'valorant', id);
      assert.deepEqual(recipient, halfRecoil(donor));
    }
    assert.equal(JSON.stringify(BALLISTICS.cs2[id]), original);
  }
});

test('spread is bounded, separate from recoil and Deagle spam widens then recovers', () => {
  const state = createRecoilState(),
    out = { x: 0, y: 0 };
  prepareShot(state, 'cs2', 'heavy');
  assert.ok(Math.abs(spreadRadians(state, 'cs2', 'heavy') - 0.0062) < 1e-12);
  prepareShot(state, 'cs2', 'heavy');
  assert.ok(Math.abs(spreadRadians(state, 'cs2', 'heavy') - 0.0482) < 1e-12);
  const before = { ...state };
  for (const seed of [0, 0.2, 0.7, 0.999]) {
    sampleSpread(out, state, 'cs2', 'heavy', () => seed);
    assert.ok(Math.hypot(out.x, out.y) <= Math.tan(0.0482));
  }
  assert.deepEqual(state, before);
  recoverRecoil(state, 0.81, 'cs2', 'heavy');
  assert.ok(Math.abs(spreadRadians(state, 'cs2', 'heavy') - 0.0062) < 1e-12);
});

test('Classic secondary fire uses supplied triangle coordinates', () => {
  assert.deepEqual(CLASSIC_BURST, [
    [0, 0.15],
    [-0.18, -0.1],
    [0.18, -0.1],
  ]);
});

test('standard mouse math preserves physical rotation across games and DPI', () => {
  assert.ok(Math.abs(cm360(800, 0.35, 'valorant') - 46.6530612244898) < 1e-10);
  const converted = convertSensitivity(0.35, 'valorant', 'cs2', 800, 1600);
  assert.ok(Math.abs(cm360(1600, converted, 'cs2') - cm360(800, 0.35, 'valorant')) < 1e-10);
  assert.ok(Math.abs(convertSensitivity(converted, 'cs2', 'valorant', 1600, 800) - 0.35) < 1e-10);
  assert.equal(
    radiansPerCount({ ...defaults, dpi: 800 }),
    radiansPerCount({ ...defaults, dpi: 1600 }),
  );
  assert.equal(radiansPerCount({ ...defaults, calibration: 2 }), radiansPerCount(defaults) * 2);
  assert.ok(
    Math.abs(
      (2 * Math.atan((Math.tan((verticalFov(103) * Math.PI) / 360) * 16) / 9) * 180) / Math.PI -
        103,
    ) < 1e-10,
  );
});

test('old or invalid settings migrate to finite valid settings and a saved crosshair', () => {
  const old = normalizeSettings({ game: 'cs2', sensitivity: 1.1 });
  assert.equal(old.dpi, 800);
  assert.equal(old.fov, 106.26);
  assert.deepEqual(old.crosshair, defaults.crosshair);
  const corrupt = normalizeSettings({
    dpi: 'broken',
    sensitivity: NaN,
    calibration: Infinity,
    fov: -40,
    weapon: 'missing',
    crosshair: { color: 'bad', length: 400, thickness: -1 },
  });
  assert.equal(corrupt.dpi, 800);
  assert.equal(corrupt.sensitivity, 0.35);
  assert.equal(corrupt.fov, 70);
  assert.equal(corrupt.crosshair.color, '#c8f568');
  assert.equal(corrupt.crosshair.length, 20);
  assert.equal(corrupt.crosshair.thickness, 1);
});

test('all eight meshes are distinct, finite and include a usable muzzle', () => {
  const signatures = new Set();
  for (const game of ['cs2', 'valorant'])
    for (const w of WEAPONS) {
      const model = createWeapon(w.id, game),
        box = new THREE.Box3().setFromObject(model);
      assert.equal(box.isEmpty(), false);
      assert.ok(box.max.length() < 3);
      assert.ok(Number.isFinite(box.min.length()));
      assert.ok(model.userData.muzzle.position.z < -0.2);
      assert.equal(model.userData.flash.visible, false);
      let triangles = 0,
        bytes = 0;
      const positions = [];
      model.traverse((o) => {
        if (o.isMesh) {
          positions.push([
            o.geometry.type,
            o.geometry.attributes.position.count,
            ...o.position.toArray(),
          ]);
          triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
          for (const attr of Object.values(o.geometry.attributes)) bytes += attr.array.byteLength;
        }
      });
      assert.ok(positions.length <= 8, `${w[game]} exceeds mesh budget`);
      assert.ok(triangles <= 1000);
      assert.ok(bytes < 128 * 1024);
      signatures.add(JSON.stringify(positions));
      disposeObject(model);
    }
  assert.equal(signatures.size, 8);
});

test('render resolution stays within a 1080p pixel budget on Retina and 4K', () => {
  for (const [w, h, dpr] of [
    [1920, 1080, 2],
    [3840, 2160, 2],
    [800, 600, 3],
    [7680, 4320, 4],
  ]) {
    const ratio = renderPixelRatio(w, h, dpr);
    assert.ok(ratio <= 1.5);
    assert.ok(w * h * ratio * ratio <= 1920 * 1080 + 1);
  }
});

test('analytic target picking selects nearest sphere, rejects misses and targets behind camera', () => {
  const near = { position: new THREE.Vector3(0, 0, -5) },
    far = { position: new THREE.Vector3(0, 0, -10) },
    behind = { position: new THREE.Vector3(0, 0, 5) };
  const pick = createTargetPicker([far, behind, near], 0.5),
    ray = new THREE.Ray(new THREE.Vector3(), new THREE.Vector3(0, 0, -1));
  assert.equal(pick(ray).object, near);
  assert.equal(pick(ray).point.z, -4.5);
  ray.direction.set(1, 0, 0);
  assert.equal(pick(ray), null);
  ray.direction.set(0, 0, 1);
  assert.equal(pick(ray).object, behind);
});

test('geometry and material disposal releases every unique model resource once', () => {
  const model = createWeapon('assault', 'cs2'),
    geometries = new Set(),
    materials = new Set();
  model.traverse((o) => {
    if (o.geometry) geometries.add(o.geometry);
    if (o.material) materials.add(o.material);
  });
  let g = 0,
    m = 0;
  geometries.forEach((item) => item.addEventListener('dispose', () => g++));
  materials.forEach((item) => item.addEventListener('dispose', () => m++));
  disposeObject(model);
  assert.equal(g, geometries.size);
  assert.equal(m, materials.size);
});

test('every weapon respects cadence, empty magazine and reload state', () => {
  for (const game of ['cs2', 'valorant'])
    for (const w of WEAPONS) {
      const s = createFireState(w, game);
      const capacity = w.rounds[game];
      assert.equal(beginReload(s, w, game, 0), false);
      assert.equal(tryShot(s, w, 0), true);
      assert.equal(tryShot(s, w, 0.001), false);
      for (let i = 1; i < capacity; i++) assert.equal(tryShot(s, w, i), true);
      assert.equal(s.ammo, 0);
      assert.equal(tryShot(s, w, capacity), false);
      assert.equal(beginReload(s, w, game, capacity), true);
      assert.equal(beginReload(s, w, game, capacity + 0.1), false);
      assert.equal(tryShot(s, w, capacity + 1), false);
      assert.equal(completeReload(s, w, game, capacity + w.reload - 0.01), false);
      assert.equal(completeReload(s, w, game, capacity + w.reload), true);
      assert.equal(s.ammo, capacity);
      assert.equal(tryShot(s, w, capacity + w.reload), true);
    }
});

test('sensitivity and crosshair survive serialization, storage failures do not crash', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const map = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) },
  });
  try {
    const configured = normalizeSettings({
      ...defaults,
      dpi: 1600,
      ammoMode: 'infinite',
      sensitivity: 0.173,
      fov: 107,
      crosshair: { ...defaults.crosshair, style: 'dot', color: '#ff00ff', dot: true, length: 0 },
    });
    assert.equal(save(SETTINGS_KEY, configured), true);
    assert.deepEqual(normalizeSettings(read(SETTINGS_KEY, {})), configured);
    map.set(SETTINGS_KEY, '{broken');
    assert.deepEqual(read(SETTINGS_KEY, {}), {});
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('Denied');
      },
    });
    assert.equal(save(SETTINGS_KEY, configured), false);
    assert.deepEqual(read(SETTINGS_KEY, {}), {});
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  }
});
