import * as THREE from 'three';
import {
  weaponFor,
  createFireState,
  tryShot,
  beginReload,
  completeReload,
  radiansPerCount,
  verticalFov,
} from './config.js';
import { createWeapon, disposeObject } from './weapons.js';
import { batchStaticMeshes, createTargetPicker, renderPixelRatio } from './optimization.js';
import {
  createRecoilState,
  recoverRecoil,
  prepareShot,
  applyShotKick,
  sampleSpread,
  CLASSIC_BURST,
} from './ballistics.js';

export function createArena(
  canvas,
  settings,
  mode,
  callbacks,
  makeRenderer = (options) => new THREE.WebGLRenderer(options),
) {
  const renderer = makeRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#151d23');
  scene.fog = new THREE.Fog('#151d23', 24, 65);
  const camera = new THREE.PerspectiveCamera(verticalFov(settings.fov), 1, 0.05, 100);
  camera.position.set(0, 1.7, 8);
  camera.rotation.order = 'YXZ';
  scene.add(new THREE.HemisphereLight(0xddeeff, 0x343d25, 2.2));
  const key = new THREE.DirectionalLight(0xe4f6ff, 3);
  key.position.set(5, 12, 7);
  scene.add(key);
  const green = new THREE.PointLight(0xc8f568, 40, 30);
  green.position.set(-5, 4, -8);
  scene.add(green);
  const worldMat = new THREE.MeshStandardMaterial({ color: '#28323b', roughness: 0.85 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 70), worldMat);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const grid = new THREE.GridHelper(60, 60, 0x536449, 0x35434a);
  grid.position.y = 0.005;
  scene.add(grid);
  const back = new THREE.Mesh(new THREE.BoxGeometry(30, 10, 0.5), worldMat);
  back.position.set(0, 5, -14);
  scene.add(back);
  const stripeMat = new THREE.MeshStandardMaterial({
    color: '#a5c75e',
    emissive: '#536d23',
    emissiveIntensity: 0.7,
  });
  for (const x of [-15, 15]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 10, 50), worldMat);
    wall.position.set(x, 5, 4);
    scene.add(wall);
  }
  const ribMat = new THREE.MeshStandardMaterial({ color: '#47564d' });
  for (let x = -14; x <= 14; x += 2) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.035, 10, 0.04), ribMat);
    rib.position.set(x, 5, -13.73);
    scene.add(rib);
  }
  for (const y of [0.18, 6.6]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(29, 0.025, 0.06), stripeMat);
    strip.position.set(0, y, -13.68);
    scene.add(strip);
  }
  for (const x of [-10, -5, 0, 5, 10]) {
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.01, 18), stripeMat);
    mark.position.set(x, 0.011, -2);
    scene.add(mark);
  }
  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 1024;
  labelCanvas.height = 256;
  const ctx = labelCanvas.getContext('2d');
  ctx.fillStyle = '#a8baac';
  ctx.textAlign = 'center';
  ctx.font = '600 84px sans-serif';
  ctx.fillText('D E A D A I M', 512, 112);
  ctx.font = '22px monospace';
  ctx.fillStyle = '#6b8174';
  ctx.fillText('PRECISION LAB     /     TRAINING SECTOR 01', 512, 178);
  const labelTexture = new THREE.CanvasTexture(labelCanvas);
  labelTexture.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 2.25),
    new THREE.MeshBasicMaterial({ map: labelTexture, transparent: true, depthWrite: false }),
  );
  label.position.set(0, 5.2, -13.65);
  scene.add(label);
  batchStaticMeshes(scene);

  const targetGeo = new THREE.SphereGeometry((settings.size / 24) * 0.42, 24, 16);
  const targetMat = new THREE.MeshStandardMaterial({
    color: '#c8f568',
    roughness: 0.26,
    metalness: 0.2,
    emissive: '#779c27',
    emissiveIntensity: 0.3,
  });
  const targets = Array.from({ length: mode === 'precision' ? 3 : 1 }, () => {
    const t = new THREE.Mesh(targetGeo, targetMat);
    scene.add(t);
    return t;
  });
  function respawn(target) {
    for (let i = 0; i < 30; i++) {
      target.position.set((Math.random() - 0.5) * 12, 0.7 + Math.random() * 3.2, -10);
      if (
        targets.every(
          (other) => other === target || other.position.distanceTo(target.position) > 1.3,
        )
      )
        break;
    }
    target.updateMatrixWorld(true);
  }
  targets.forEach(respawn);
  const raycaster = new THREE.Raycaster(),
    center = new THREE.Vector2(0, 0);
  const pickTarget = createTargetPicker(targets, (settings.size / 24) * 0.42);
  const findHit = () => {
    camera.updateMatrixWorld(true);
    raycaster.setFromCamera(center, camera);
    return pickTarget(raycaster.ray);
  };
  const viewScene = new THREE.Scene(),
    viewCamera = new THREE.PerspectiveCamera(55, 1, 0.01, 10);
  viewScene.add(new THREE.HemisphereLight(0xe4f2ff, 0x3a4034, 2.8));
  const viewLight = new THREE.DirectionalLight(0xffffff, 4);
  viewLight.position.set(-1, 3, 2);
  viewScene.add(viewLight);
  const weapon = weaponFor(settings.weapon),
    gun = createWeapon(weapon.id, settings.game);
  viewScene.add(gun);
  const pistol = gun.userData.pistol,
    base = new THREE.Vector3(pistol ? 0.22 : 0.24, pistol ? -0.205 : -0.23, pistol ? -0.49 : -0.64);
  gun.scale.setScalar(pistol ? 0.85 : 0.72);
  gun.position.copy(base);
  const fire = createFireState(weapon, settings.game, settings.ammoMode);
  const ballisticRecoil = createRecoilState();
  const spread = { x: 0, y: 0 };
  let aimPitch = 0,
    aimYaw = 0;
  const syncCamera = () => {
    camera.rotation.x = THREE.MathUtils.clamp(
      aimPitch + ballisticRecoil.pitch,
      -Math.PI / 2 + 0.02,
      Math.PI / 2 - 0.02,
    );
    camera.rotation.y = aimYaw - ballisticRecoil.yaw;
    camera.updateMatrixWorld(true);
  };
  const beamGeo = new THREE.BufferGeometry();
  beamGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3));
  const beam = new THREE.LineSegments(
    beamGeo,
    new THREE.LineBasicMaterial({ color: 0xe6eabb, transparent: true, opacity: 0.25 }),
  );
  scene.add(beam);
  beam.visible = false;
  let disposed = false,
    finished = false,
    locked = false,
    held = false,
    elapsed = 0,
    hits = 0,
    shots = 0,
    onTarget = 0,
    frame,
    last = performance.now(),
    lastHud = 0;
  let recoil = 0,
    flashTime = 0,
    hitTime = 0,
    audioCtx,
    rawLabel = 'Chưa khóa chuột';
  const anglePerCount = radiansPerCount(settings);
  const shotStart = new THREE.Vector3(),
    shotEnd = new THREE.Vector3();
  const sound = (hit = false) => {
    if (!settings.sound) return;
    try {
      audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
      audioCtx.resume().catch(() => {});
      const o = audioCtx.createOscillator(),
        gain = audioCtx.createGain();
      o.type = hit ? 'sine' : 'triangle';
      const now = audioCtx.currentTime;
      o.frequency.setValueAtTime(hit ? 1100 : weapon.tone, now);
      o.frequency.exponentialRampToValueAtTime(hit ? 700 : 45, now + 0.08);
      gain.gain.setValueAtTime(hit ? 0.025 : weapon.id === 'silenced' ? 0.027 : 0.065, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      o.connect(gain);
      gain.connect(audioCtx.destination);
      o.start();
      o.stop(now + 0.11);
      o.onended = () => {
        o.disconnect();
        gain.disconnect();
      };
    } catch {}
  };
  const shoot = (classicBurst = false) => {
    if (
      !locked ||
      finished ||
      elapsed >= settings.duration ||
      mode === 'tracking' ||
      !tryShot(fire, weapon, elapsed)
    )
      return false;
    const count = classicBurst ? (fire.infinite ? 3 : Math.min(3, fire.ammo + 1)) : 1;
    if (!fire.infinite) fire.ammo -= count - 1;
    if (fire.ammo === 0) beginReload(fire, weapon, settings.game, elapsed);
    if (classicBurst) fire.nextShot = elapsed + 0.45;
    recoil = Math.min(0.16, recoil + weapon.kick);
    flashTime = 0.055;
    if (settings.ballistics) prepareShot(ballisticRecoil, settings.game, weapon.id);
    syncCamera();
    const start = shotStart
      .set(0.2, -0.17, -0.8)
      .applyQuaternion(camera.quaternion)
      .add(camera.position);
    const pos = beamGeo.attributes.position;
    for (let i = 0; i < count; i++) {
      shots++;
      spread.x = spread.y = 0;
      if (settings.ballistics) sampleSpread(spread, ballisticRecoil, settings.game, weapon.id);
      if (classicBurst) {
        spread.x += Math.tan(THREE.MathUtils.degToRad(CLASSIC_BURST[i][0]));
        spread.y += Math.tan(THREE.MathUtils.degToRad(CLASSIC_BURST[i][1]));
      }
      raycaster.ray.origin.copy(camera.position);
      raycaster.ray.direction
        .set(spread.x, spread.y, -1)
        .normalize()
        .applyQuaternion(camera.quaternion);
      const hit = pickTarget(raycaster.ray);
      const end = hit ? hit.point : raycaster.ray.at(35, shotEnd);
      pos.setXYZ(i * 2, start.x, start.y, start.z);
      pos.setXYZ(i * 2 + 1, end.x, end.y, end.z);
      if (hit) {
        hits++;
        hitTime = 0.12;
        sound(true);
        respawn(hit.object);
      }
    }
    if (settings.ballistics) {
      applyShotKick(ballisticRecoil, settings.game, weapon.id);
      syncCamera();
    }
    sound();
    beamGeo.setDrawRange(0, count * 2);
    pos.needsUpdate = true;
    beamGeo.computeBoundingSphere();
    return true;
  };
  const move = (e) => {
    if (!locked || finished) return;
    aimYaw -= e.movementX * anglePerCount;
    aimPitch = THREE.MathUtils.clamp(
      aimPitch - e.movementY * anglePerCount,
      -Math.PI / 2 + 0.02,
      Math.PI / 2 - 0.02,
    );
    syncCamera();
  };
  const down = (e) => {
    if (!locked || mode === 'tracking') return;
    if (e.button === 2 && weapon.id === 'sidearm' && settings.game === 'valorant') {
      shoot(true);
      return;
    }
    if (e.button !== 0) return;
    held = true;
    shoot();
  };
  const up = (e) => {
    if (e.button === 0) held = false;
  };
  const lockChange = () => {
    locked = document.pointerLockElement === canvas;
    held = false;
    syncCamera();
    last = performance.now();
    callbacks.onLock(locked);
    if (locked) callbacks.onError('');
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(tick);
  };
  const lockError = () => {
    if (!disposed && !locked)
      callbacks.onError(
        'Trình duyệt chưa cho phép khóa chuột. Mở trang trong Chrome/Edge máy tính hoặc thử chế độ chuột thường bên dưới.',
      );
  };
  const pause = () => {
    held = false;
    if (document.pointerLockElement === canvas) document.exitPointerLock();
  };
  const hidden = () => {
    if (document.hidden) pause();
  };
  const preventMenu = (e) => e.preventDefault();
  const contextLost = (e) => {
    e.preventDefault();
    pause();
    cancelAnimationFrame(frame);
    callbacks.onFatal(
      'Kết nối đồ họa đã bị ngắt. Quay lại sân tập rồi mở bài tập để khởi tạo lại.',
    );
  };
  document.addEventListener('mousemove', move);
  canvas.addEventListener('mousedown', down);
  document.addEventListener('mouseup', up);
  document.addEventListener('pointerlockchange', lockChange);
  document.addEventListener('pointerlockerror', lockError);
  document.addEventListener('visibilitychange', hidden);
  window.addEventListener('blur', pause);
  canvas.addEventListener('contextmenu', preventMenu);
  canvas.addEventListener('webglcontextlost', contextLost);
  const resize = () => {
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight);
    renderer.setPixelRatio(renderPixelRatio(w, h, window.devicePixelRatio || 1));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    viewCamera.aspect = w / h;
    viewCamera.updateProjectionMatrix();
    if (!locked && !disposed) {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(tick);
    }
  };
  const observer = new ResizeObserver(resize);
  const draw = () => {
    renderer.autoClear = true;
    renderer.render(scene, camera);
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(viewScene, viewCamera);
  };
  const tick = (now) => {
    if (disposed) return;
    const dt = locked ? Math.min((now - last) / 1000, settings.duration - elapsed) : 0;
    last = now;
    if (locked && !finished) {
      elapsed = Math.min(settings.duration, elapsed + dt);
      recoverRecoil(
        ballisticRecoil,
        dt,
        settings.game,
        weapon.id,
        held && weapon.auto && fire.reloadUntil === null && fire.ammo > 0,
      );
      syncCamera();
      completeReload(fire, weapon, settings.game, elapsed);
      if (mode === 'tracking') {
        targets[0].position.set(
          Math.sin(elapsed * 1.1) * 6,
          2.25 + Math.sin(elapsed * 1.7) * 1.35,
          -10,
        );
        targets[0].updateMatrixWorld(true);
        if (findHit()) onTarget += dt;
      }
      if (held && weapon.auto && elapsed < settings.duration) shoot();
      recoil *= Math.exp(-dt * 12);
      flashTime = Math.max(0, flashTime - dt);
      hitTime = Math.max(0, hitTime - dt);
    }
    const accuracy =
        mode === 'tracking'
          ? Math.round((onTarget / Math.max(0.001, elapsed)) * 100)
          : Math.round((hits / Math.max(1, shots)) * 100),
      score = mode === 'tracking' ? Math.round(onTarget * 100) : hits * 100;
    if (elapsed >= settings.duration && !finished) {
      finished = true;
      pause();
      callbacks.onFinish({
        id: Date.now(),
        mode,
        game: settings.game,
        weapon: weapon[settings.game],
        dpi: settings.dpi,
        sensitivity: settings.sensitivity,
        duration: settings.duration,
        score,
        accuracy,
        hits,
        shots,
        onTarget: onTarget.toFixed(1),
      });
      return;
    }
    if (now - lastHud > 50) {
      callbacks.onHud({
        left: (settings.duration - elapsed).toFixed(1),
        score,
        accuracy,
        ammo: fire.ammo,
        capacity: weapon.rounds[settings.game],
        reload: fire.reloadUntil === null ? 0 : Math.max(0, fire.reloadUntil - elapsed),
        hit: hitTime > 0,
        elapsed,
        rawLabel,
      });
      lastHud = now;
    }
    const reloadProgress =
      fire.reloadUntil === null ? 0 : 1 - (fire.reloadUntil - elapsed) / weapon.reload;
    const dip = fire.reloadUntil === null ? 0 : Math.sin(Math.PI * reloadProgress);
    gun.position.copy(base);
    gun.position.z += recoil;
    gun.position.y -= dip * 0.19;
    gun.rotation.set(
      recoil * 1.9 + ballisticRecoil.pitch,
      -0.035 - ballisticRecoil.yaw * 0.4,
      dip * -0.65 - ballisticRecoil.yaw * 0.7,
    );
    gun.userData.flash.visible = locked && flashTime > 0;
    beam.visible = locked && flashTime > 0;
    draw();
    if (locked) frame = requestAnimationFrame(tick);
  };
  observer.observe(canvas);
  resize();
  return {
    async lock(regular = false) {
      if (!canvas.requestPointerLock)
        throw new Error('Trình duyệt không hỗ trợ Pointer Lock. Hãy dùng Chrome/Edge máy tính.');
      const raw = settings.rawInput && !regular;
      try {
        const promise = raw
          ? canvas.requestPointerLock({ unadjustedMovement: true })
          : canvas.requestPointerLock();
        const promiseSupported = !!promise && typeof promise.then === 'function';
        await promise;
        rawLabel = raw
          ? promiseSupported
            ? 'Raw input'
            : 'Raw input: chưa xác nhận'
          : 'Pointer Lock thường';
      } catch (error) {
        if (raw && error.name === 'NotSupportedError') {
          if (disposed) return;
          await canvas.requestPointerLock();
          rawLabel = 'Pointer Lock thường · raw không hỗ trợ';
        } else
          throw new Error(
            'Không thể khóa chuột. Hãy mở trang trực tiếp trong Chrome/Edge, nhấn Bắt đầu hoặc thử chuột thường.',
          );
      }
      if (disposed && document.pointerLockElement === canvas) document.exitPointerLock();
      else if (!disposed) callbacks.onError('');
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener('mousemove', move);
      canvas.removeEventListener('mousedown', down);
      document.removeEventListener('mouseup', up);
      document.removeEventListener('pointerlockchange', lockChange);
      document.removeEventListener('pointerlockerror', lockError);
      document.removeEventListener('visibilitychange', hidden);
      window.removeEventListener('blur', pause);
      canvas.removeEventListener('contextmenu', preventMenu);
      canvas.removeEventListener('webglcontextlost', contextLost);
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      audioCtx?.close().catch(() => {});
      labelTexture.dispose();
      disposeObject(scene);
      disposeObject(viewScene);
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
