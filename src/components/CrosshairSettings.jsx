import React from 'react';
import { CROSSHAIRS } from '../game/config';

export function CrosshairView({ config, hit = false }) {
  return (
    <div
      className={
        'player-crosshair ' + (hit ? 'confirmed ' : '') + (config.outline ? 'outlined' : '')
      }
      style={{
        '--cross-color': config.color,
        '--cross-length': config.length + 'px',
        '--cross-gap': config.gap + 'px',
        '--cross-thickness': config.thickness + 'px',
      }}
      aria-hidden="true"
    >
      {config.length > 0 && (
        <>
          <i className="cross-left" />
          <i className="cross-right" />
          <i className="cross-top" />
          <i className="cross-bottom" />
        </>
      )}
      {config.dot && <b />}
    </div>
  );
}
export default function CrosshairSettings({ config, onChange }) {
  const change = (key, value) => onChange({ ...config, [key]: value, style: 'custom' });
  return (
    <section className="crosshair-settings">
      <div className="section-heading">
        <div>
          <h3>Tâm ngắm của bạn</h3>
          <p>Tùy chỉnh tâm ngắm theo cách bạn chơi.</p>
        </div>
        <span className="lab-badge">XEM TRƯỚC</span>
      </div>
      <div className="crosshair-editor">
        <div className="crosshair-preview">
          <CrosshairView config={config} />
          <span>KÍCH THƯỚC TRONG SÂN TẬP</span>
        </div>
        <div className="crosshair-controls">
          <div className="crosshair-presets">
            {Object.entries(CROSSHAIRS).map(([id, preset]) => (
              <button
                key={id}
                className={'btn-secondary ' + (config.style === id ? 'chosen' : '')}
                aria-pressed={config.style === id}
                onClick={() => onChange({ ...preset })}
              >
                {id === 'classic' ? 'Classic' : id === 'compact' ? 'Compact' : 'Dot'}
              </button>
            ))}
          </div>
          <label>
            Màu tâm ngắm
            <input
              type="color"
              value={config.color}
              onChange={(e) => change('color', e.target.value)}
            />
          </label>
          {[
            ['length', 'Độ dài', 0, 20],
            ['gap', 'Khoảng hở', 0, 16],
            ['thickness', 'Độ dày', 1, 6],
          ].map(([key, label, min, max]) => (
            <label key={key}>
              {label}
              <input
                type="range"
                min={min}
                max={max}
                value={config[key]}
                onChange={(e) => change(key, +e.target.value)}
              />
              <span>{config[key]}px</span>
            </label>
          ))}
          <div className="crosshair-checks">
            <label>
              Chấm giữa
              <input
                type="checkbox"
                checked={config.dot}
                onChange={(e) => change('dot', e.target.checked)}
              />
            </label>
            <label>
              Viền đen
              <input
                type="checkbox"
                checked={config.outline}
                onChange={(e) => change('outline', e.target.checked)}
              />
            </label>
          </div>
        </div>
      </div>
    </section>
  );
}
