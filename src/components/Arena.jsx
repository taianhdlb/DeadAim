import React, { useEffect, useRef, useState } from 'react';
import { Crosshair, Play, Timer, X } from 'lucide-react';
import { createArena } from '../game/engine';
import { weaponFor, cm360 } from '../game/config';
import { CrosshairView } from './CrosshairSettings';

export default function Arena({ mode, settings, onFinish, onExit }) {
  const canvas = useRef(null),
    engine = useRef(null),
    startButton = useRef(null),
    callbacks = useRef({ onFinish, onExit });
  callbacks.current = { onFinish, onExit };
  const [locked, setLocked] = useState(false),
    [error, setError] = useState(''),
    [fatal, setFatal] = useState(false);
  const [hud, setHud] = useState({
    left: settings.duration,
    score: 0,
    accuracy: 0,
    ammo: weaponFor(settings.weapon).rounds[settings.game],
    capacity: weaponFor(settings.weapon).rounds[settings.game],
    reload: 0,
    hit: false,
    elapsed: 0,
    rawLabel: 'Chưa khóa chuột',
  });
  const weapon = weaponFor(settings.weapon);
  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    try {
      engine.current = createArena(canvas.current, settings, mode, {
        onLock: setLocked,
        onError: setError,
        onHud: setHud,
        onFatal: (message) => {
          setError(message);
          setFatal(true);
        },
        onFinish: (r) => callbacks.current.onFinish(r),
      });
    } catch {
      setError(
        'Không thể mở sân tập 3D. Hãy bật tăng tốc phần cứng hoặc dùng Chrome/Edge trên máy tính.',
      );
      setFatal(true);
    }
    return () => {
      engine.current?.dispose();
      engine.current = null;
      document.body.style.overflow = overflow;
    };
  }, [settings, mode]);
  useEffect(() => {
    if (!locked) startButton.current?.focus();
  }, [locked]);
  const lock = async (regular) => {
    try {
      await engine.current?.lock(regular);
    } catch (e) {
      setError(e.message);
    }
  };
  return (
    <div
      className="arena arena-three"
      role="dialog"
      aria-modal="true"
      aria-label="Sân luyện aim 3D"
    >
      <canvas ref={canvas} aria-label="Sân tập 3D" />
      <div className="arena-top">
        <div>
          <Crosshair size={21} />
          <b>DEADAIM</b>
          <span>
            {mode === 'flick' ? 'Flick shot' : mode === 'tracking' ? 'Tracking' : 'Precision'}
          </span>
        </div>
        <div className="arena-stats">
          <span>
            <Timer size={16} />
            {hud.left}s
          </span>
          <span>{hud.score} điểm</span>
          <span>{hud.accuracy}%</span>
        </div>
        <button className="btn-secondary" onClick={onExit}>
          <X size={17} /> Thoát
        </button>
      </div>
      <CrosshairView config={settings.crosshair} hit={hud.hit} />
      {hud.hit && (
        <span className="hit-marker" aria-hidden="true">
          ×
        </span>
      )}
      <div className="arena-mouse-readout">
        {settings.dpi} DPI <span>/</span> {settings.sensitivity.toFixed(4)} SENS <span>/</span>{' '}
        {cm360(settings.dpi, settings.sensitivity, settings.game).toFixed(1)} cm/360°
        <small>{hud.rawLabel}</small>
      </div>
      <div className="weapon-hud">
        <small>{weapon.type}</small>
        <b>{weapon[settings.game]}</b>
        {mode === 'tracking' ? (
          <span className="tracking-label">TRACKING · KHÔNG CẦN BẮN</span>
        ) : (
          <>
            <div className="ammo">
              <strong>
                {settings.ammoMode === 'infinite' ? '∞' : String(hud.ammo).padStart(2, '0')}
              </strong>
              <span>
                {settings.ammoMode === 'infinite' ? 'ĐẠN VÔ HẠN' : `/ ${hud.capacity}`}
                <small>{settings.ammoMode === 'infinite' ? 'BẮN LIÊN TỤC' : 'TỰ ĐỘNG NẠP'}</small>
              </span>
            </div>
            <span className={hud.ammo === 0 ? 'reload-prompt' : ''}>
              {hud.reload > 0
                ? `Đang nạp đạn · ${hud.reload.toFixed(1)}s`
                : hud.ammo === 0
                  ? 'Đang tự động nạp đạn'
                  : weapon.auto
                    ? 'AUTO · Giữ chuột trái'
                    : 'SEMI · Bấm từng phát'}
            </span>
          </>
        )}
      </div>
      <div className="arena-bottom">
        {mode === 'tracking'
          ? 'Giữ tâm trên mục tiêu đang chuyển động'
          : `CHUỘT TRÁI — BẮN / ${settings.ammoMode === 'infinite' ? 'ĐẠN VÔ HẠN' : 'TỰ ĐỘNG NẠP ĐẠN'}`}
        <span>ESC — TẠM DỪNG</span>
      </div>
      {!locked && (
        <div className="arena-overlay">
          <div className="arena-instructions">
            <Crosshair size={38} />
            <div className="eyebrow">
              {settings.game.toUpperCase()} / {settings.duration} GIÂY
            </div>
            <h2>{hud.elapsed > 0 ? 'Sẵn sàng tiếp tục?' : 'Tập trung. Ngắm. Bắn.'}</h2>
            <div className="arena-loadout-name">
              {weapon[settings.game]}{' '}
              <span>
                {settings.ammoMode === 'infinite' ? '∞' : weapon.rounds[settings.game]} RDS
              </span>
            </div>
            <p>
              {mode === 'tracking'
                ? 'Giữ tâm ngắm trên mục tiêu đang di chuyển. Không cần bắn.'
                : `${weapon.auto ? 'Giữ chuột trái để bắn liên tục.' : 'Bấm chuột trái để bắn từng phát.'} ${settings.ammoMode === 'infinite' ? 'Đạn vô hạn, không cần nạp.' : 'Súng tự nạp khi hết băng.'}`}
            </p>
            <p>Di chuột để ngắm. Nhấn Esc để tạm dừng.</p>
            {mode !== 'tracking' && weapon.id === 'sidearm' && settings.game === 'valorant' && (
              <p>Chuột phải: bắn cụm 3 viên.</p>
            )}
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            {!fatal && (
              <>
                <button ref={startButton} className="btn-primary" onClick={() => lock(false)}>
                  <Play size={17} />
                  {hud.elapsed > 0 ? 'Tiếp tục' : 'Bắt đầu'}
                </button>
                {error && settings.rawInput && (
                  <button className="btn-text" onClick={() => lock(true)}>
                    Thử chế độ chuột thường
                  </button>
                )}
              </>
            )}
            <button className="btn-text" onClick={onExit}>
              Quay lại sân tập
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
