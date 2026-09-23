import test from 'node:test';
import assert from 'node:assert/strict';
import { createArena } from '../src/game/engine.js';
import { normalizeSettings, weaponFor } from '../src/game/config.js';
async function withArena(options, run) {
  const saved = new Map();
  const install = (key, value) => {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { configurable: true, value });
  };
  const target = () => {
    const listeners = new Map();
    return {
      listeners,
      addEventListener(name, fn) {
        if (!listeners.has(name)) listeners.set(name, new Set());
        listeners.get(name).add(fn);
      },
      removeEventListener(name, fn) {
        listeners.get(name)?.delete(fn);
      },
      emit(name, event = {}) {
        for (const fn of listeners.get(name) || []) fn(event);
      },
    };
  };
  let time = 0,
    frameId = 0,
    hud,
    camera;
  const frames = new Map();
  const doc = target(),
    canvas = target();
  doc.createElement = () => ({ getContext: () => ({ fillText() {} }) });
  doc.pointerLockElement = null;
  doc.exitPointerLock = () => {
    doc.pointerLockElement = null;
    doc.emit('pointerlockchange');
  };
  canvas.clientWidth = 1280;
  canvas.clientHeight = 720;
  canvas.requestPointerLock = async () => {
    doc.pointerLockElement = canvas;
    doc.emit('pointerlockchange');
  };
  install('document', doc);
  install('window', { ...target(), devicePixelRatio: 1 });
  install('performance', { now: () => time });
  install(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  install('requestAnimationFrame', (fn) => {
    frames.set(++frameId, fn);
    return frameId;
  });
  install('cancelAnimationFrame', (id) => frames.delete(id));
  const renderer = {
    setPixelRatio() {},
    setSize() {},
    clearDepth() {},
    dispose() {},
    forceContextLoss() {},
    render(scene, view) {
      if (scene.background) camera = view;
    },
  };
  const settings = normalizeSettings({ ...options, sound: false, duration: 90 });
  let engine;
  try {
    engine = createArena(
      canvas,
      settings,
      'precision',
      {
        onLock() {},
        onError() {},
        onFatal(message) {
          throw new Error(message);
        },
        onFinish() {},
        onHud(value) {
          hud = value;
        },
      },
      () => renderer,
    );
    const step = (ms) => {
      time += ms;
      const callbacks = [...frames.values()];
      frames.clear();
      callbacks.forEach((fn) => fn(time));
    };
    await engine.lock();
    step(60);
    await run({
      step,
      settings,
      doc,
      down: (button = 0) => canvas.emit('mousedown', { button }),
      up: () => doc.emit('mouseup', { button: 0 }),
      hud: () => hud,
      camera: () => camera,
    });
  } finally {
    engine?.dispose();
    assert.equal(frames.size, 0);
    for (const listeners of doc.listeners.values()) assert.equal(listeners.size, 0);
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
}

test('Phantom and Vandal move the real camera throughout a spray and recover on release', async () => {
  for (const weapon of ['silenced', 'assault'])
    await withArena(
      { game: 'valorant', weapon, ammoMode: 'infinite' },
      ({ down, up, step, camera }) => {
        down();
        let maximum = 0;
        for (let i = 0; i < 150; i++) {
          step(1000 / 60);
          maximum = Math.max(maximum, camera().rotation.x);
        }
        assert.ok(
          maximum > ((weapon === 'silenced' ? 3 : 4.5) * Math.PI) / 180 &&
            maximum <= ((weapon === 'silenced' ? 3.06 : 4.525) * Math.PI) / 180 + 1e-10,
          weapon + ' must use half the CS2 donor recoil',
        );
        const heldPitch = camera().rotation.x;
        step(1);
        assert.equal(
          camera().rotation.x,
          heldPitch,
          'must not recover between held automatic rounds',
        );
        up();
        for (let i = 0; i < 30; i++) step(1000 / 60);
        assert.ok(Math.abs(camera().rotation.x) < 1e-10);
        assert.ok(Math.abs(camera().rotation.y) < 1e-10);
      },
    );
});

test('all weapons automatically reload an empty magazine without R', async () => {
  for (const game of ['cs2', 'valorant'])
    for (const weapon of ['sidearm', 'heavy', 'silenced', 'assault']) {
      await withArena({ game, weapon, ammoMode: 'auto' }, ({ down, up, step, hud, doc }) => {
        const w = weaponFor(weapon);
        for (let i = 0; i < w.rounds[game]; i++) {
          down();
          up();
          step((60 / w.rpm) * 1000 + 1);
        }
        assert.equal(hud().ammo, 0);
        assert.ok(hud().reload > 0);
        assert.equal(doc.listeners.has('keydown'), false);
        down();
        up();
        step(60);
        assert.equal(hud().ammo, 0, 'cannot fire while reloading');
        step(w.reload * 1000);
        assert.equal(hud().ammo, w.rounds[game]);
        assert.equal(hud().reload, 0);
      });
    }
});

test('infinite ammo never reloads and Glock remains one bullet per click', async () => {
  await withArena(
    { game: 'cs2', weapon: 'sidearm', ammoMode: 'auto' },
    ({ down, up, step, hud }) => {
      down();
      step(1000);
      assert.equal(hud().ammo, 19, 'holding Glock must not auto-fire');
      up();
      down(2);
      step(100);
      assert.equal(hud().ammo, 19, 'right click must not fire or toggle Glock');
      down();
      up();
      step(100);
      assert.equal(hud().ammo, 18);
    },
  );
  for (const weapon of ['sidearm', 'heavy', 'silenced', 'assault'])
    await withArena(
      { game: 'valorant', weapon, ammoMode: 'infinite' },
      ({ down, up, step, hud }) => {
        for (let i = 0; i < 80; i++) {
          down();
          up();
          step(300);
        }
        assert.equal(hud().ammo, weaponFor(weapon).rounds.valorant);
        assert.equal(hud().reload, 0);
      },
    );
});

test('Classic burst consumes remaining rounds safely and supports infinite mode', async () => {
  for (const ammoMode of ['auto', 'infinite'])
    await withArena(
      { game: 'valorant', weapon: 'sidearm', ammoMode },
      ({ down, up, step, hud }) => {
        down();
        up();
        step(200);
        for (let i = 0; i < 4; i++) {
          down(2);
          step(460);
        }
        assert.equal(hud().ammo, ammoMode === 'auto' ? 0 : 12);
        assert.equal(hud().reload > 0, ammoMode === 'auto');
      },
    );
});

test('automatic rifles resume firing after auto reload; pause freezes reload', async () => {
  await withArena({ game: 'valorant', weapon: 'assault' }, ({ down, step, hud, doc }) => {
    down();
    for (let i = 0; i < 25; i++) step(101);
    assert.equal(hud().ammo, 0);
    const remaining = hud().reload;
    doc.exitPointerLock();
    step(1000);
    assert.equal(hud().reload, remaining);
  });
  await withArena({ game: 'valorant', weapon: 'assault' }, ({ down, step, hud }) => {
    down();
    for (let i = 0; i < 60; i++) step(101);
    assert.ok(hud().ammo > 0 && hud().ammo < 25);
    assert.equal(hud().reload, 0);
  });
});
