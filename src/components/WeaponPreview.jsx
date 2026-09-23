import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createWeapon, disposeObject } from '../game/weapons';
import { renderPixelRatio } from '../game/optimization';

export default function WeaponPreview({ weapon, game }) {
  const host = useRef(null),
    viewer = useRef(null),
    [failed, setFailed] = useState(false);
  useEffect(() => {
    const el = host.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFailed(true);
      return;
    }
    setFailed(false);
    renderer.setClearColor(0x000000, 0);
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera(34, 1, 0.01, 20);
    scene.add(new THREE.HemisphereLight(0xe0f2ff, 0x4f5843, 3));
    const light = new THREE.DirectionalLight(0xffffff, 4);
    light.position.set(2, 3, 1);
    scene.add(light);
    const rim = new THREE.DirectionalLight(0xc8f568, 2);
    rim.position.set(-2, 1, -2);
    scene.add(rim);
    let frame,
      dragging = false,
      px = 0,
      py = 0,
      azimuth = 1.17,
      elevation = 0.32,
      size = 1,
      gun;
    const render = () => {
      if (document.hidden) return;
      const w = Math.max(1, el.clientWidth),
        h = Math.max(1, el.clientHeight);
      renderer.setPixelRatio(renderPixelRatio(w, h, window.devicePixelRatio || 1));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const distance = size * 1.45 * Math.max(1, 1 / camera.aspect);
      camera.position.set(
        Math.sin(azimuth) * Math.cos(elevation) * distance,
        Math.sin(elevation) * distance,
        Math.cos(azimuth) * Math.cos(elevation) * distance,
      );
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    viewer.current = {
      setWeapon(weapon, game) {
        if (gun) {
          scene.remove(gun);
          disposeObject(gun);
        }
        gun = createWeapon(weapon.id, game);
        scene.add(gun);
        const bounds = new THREE.Box3().setFromObject(gun);
        gun.position.sub(bounds.getCenter(new THREE.Vector3()));
        size = bounds.getSize(new THREE.Vector3()).length();
        renderer.domElement.setAttribute('aria-label', `Model 3D ${weapon[game]}`);
        render();
      },
    };
    const resize = new ResizeObserver(render);
    resize.observe(el);
    const down = (e) => {
      dragging = true;
      px = e.clientX;
      py = e.clientY;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e) => {
      if (!dragging) return;
      azimuth -= (e.clientX - px) * 0.008;
      elevation = Math.max(-0.8, Math.min(0.8, elevation + (e.clientY - py) * 0.006));
      px = e.clientX;
      py = e.clientY;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(render);
    };
    const up = () => {
      dragging = false;
    };
    const lost = (e) => {
      e.preventDefault();
      setFailed(true);
    };
    const restored = () => {
      setFailed(false);
      render();
    };
    renderer.domElement.addEventListener('webglcontextlost', lost);
    renderer.domElement.addEventListener('webglcontextrestored', restored);
    document.addEventListener('visibilitychange', render);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    return () => {
      viewer.current = null;
      cancelAnimationFrame(frame);
      resize.disconnect();
      document.removeEventListener('visibilitychange', render);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      renderer.domElement.removeEventListener('webglcontextlost', lost);
      renderer.domElement.removeEventListener('webglcontextrestored', restored);
      disposeObject(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, []);
  useEffect(() => {
    viewer.current?.setWeapon(weapon, game);
  }, [weapon.id, game]);
  return (
    <div className="weapon-preview" ref={host}>
      {failed ? <p>Không thể hiển thị vũ khí. Hãy tải lại trang.</p> : <span>Kéo để xoay</span>}
    </div>
  );
}
