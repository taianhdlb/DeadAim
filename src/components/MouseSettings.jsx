import React, { useEffect, useState } from 'react';
import { ArrowRightLeft, MousePointer2 } from 'lucide-react';
import { PROFILES, bounded, cm360, convertSensitivity } from '../game/config';
export function NumericField({ value, onChange, min, max, step = 1, ...props }) {
  const [draft, setDraft] = useState(String(value));
  useEffect(
    () =>
      setDraft((current) =>
        current !== '' && Number(current) === value ? current : String(value),
      ),
    [value],
  );
  const commit = () => {
    const next = bounded(draft, min, max, value);
    setDraft(String(next));
    onChange(next);
  };
  return (
    <input
      {...props}
      type="number"
      min={min}
      max={max}
      step={step}
      value={draft}
      onChange={(e) => {
        const text = e.target.value;
        setDraft(text);
        const next = Number(text);
        if (text !== '' && Number.isFinite(next) && next >= min && next <= max) onChange(next);
      }}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          commit();
          e.currentTarget.blur();
        }
      }}
    />
  );
}
export default function MouseSettings({ settings, update }) {
  const [targetDpi, setTargetDpi] = useState(1600);
  const distance = cm360(settings.dpi, settings.sensitivity, settings.game);
  const converted = convertSensitivity(
    settings.sensitivity,
    settings.game,
    settings.game,
    settings.dpi,
    targetDpi,
  );
  return (
    <section className="mouse-settings">
      <div className="section-heading">
        <div>
          <h3>
            <MousePointer2 size={19} /> Mouse lab
          </h3>
          <p>Nhập DPI của chuột và độ nhạy bạn dùng trong game.</p>
        </div>
        <span className="lab-badge">{PROFILES[settings.game].name}</span>
      </div>
      <div className="mouse-fields">
        <label>
          Mouse DPI
          <NumericField
            value={settings.dpi}
            onChange={(v) => update('dpi', Math.round(v))}
            min={100}
            max={32000}
            step={50}
          />
          <small>Nhập DPI thật trong phần mềm chuột.</small>
        </label>
        <label>
          Mouse sensitivity
          <NumericField
            value={settings.sensitivity}
            onChange={(v) => update('sensitivity', v)}
            min={0.001}
            max={20}
            step={0.001}
          />
          <small>Độ nhạy trong {PROFILES[settings.game].name}.</small>
        </label>
      </div>
      <div className="mouse-metrics">
        <div>
          <span>eDPI</span>
          <b>
            {(settings.dpi * settings.sensitivity).toLocaleString('en-US', {
              maximumFractionDigits: 2,
            })}
          </b>
          <small>DPI × sensitivity</small>
        </div>
        <div>
          <span>cm / 360°</span>
          <b>
            {distance.toFixed(2)}
            <i>cm</i>
          </b>
          <small>Ước tính theo game</small>
        </div>
      </div>
      <div className="dpi-converter">
        <div>
          <h4>
            <ArrowRightLeft size={15} /> Đổi DPI, giữ cm/360°
          </h4>
          <p>Sau khi áp dụng, hãy đổi DPI trên chuột cho khớp.</p>
        </div>
        <label>
          DPI mới
          <NumericField value={targetDpi} onChange={setTargetDpi} min={100} max={32000} step={50} />
        </label>
        <div className="converted-sens">
          <span>SENS MỚI</span>
          <strong>{converted.toFixed(5)}</strong>
        </div>
        <button
          className="btn-secondary"
          disabled={converted < 0.001 || converted > 20}
          onClick={() => {
            update('dpi', targetDpi);
            update('sensitivity', converted);
          }}
        >
          Áp dụng
        </button>
      </div>
      <details className="advanced-mouse">
        <summary>Thiết lập nâng cao</summary>
        <label className="switch-row">
          <span>
            Ưu tiên raw mouse input
            <small>Bỏ qua gia tốc chuột khi trình duyệt hỗ trợ.</small>
          </span>
          <input
            type="checkbox"
            checked={settings.rawInput}
            onChange={(e) => update('rawInput', e.target.checked)}
          />
        </label>
        <label className="switch-row">
          <span>
            Hệ số hiệu chỉnh
            <small>Mặc định: 1.</small>
          </span>
          <NumericField
            value={settings.calibration}
            onChange={(v) => update('calibration', v)}
            min={0.1}
            max={4}
            step={0.01}
          />
        </label>
        <label className="switch-row">
          <span>
            FOV ngang tại 16:9
            <small>Điều chỉnh góc nhìn trong sân tập.</small>
          </span>
          <NumericField
            value={settings.fov}
            onChange={(v) => update('fov', v)}
            min={70}
            max={120}
            step={0.1}
          />
        </label>
      </details>
    </section>
  );
}
