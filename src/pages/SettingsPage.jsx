import React from 'react';
import { RotateCcw } from 'lucide-react';
import MouseSettings from '../components/MouseSettings';
import CrosshairSettings from '../components/CrosshairSettings';
import { defaults, normalizeSettings } from '../game/config';
export default function SettingsPage({ settings, update, changeGame, setSettings }) {
  return (
    <>
      <div className="page-heading">
        <div className="eyebrow">CÀI ĐẶT</div>
        <h1>
          Thiết lập <em>sân tập.</em>
        </h1>
        <p>Cài đặt được lưu tự động trên trình duyệt.</p>
      </div>
      <div className="settings-panel general-settings">
        <h3>Game & sân tập</h3>
        <label>
          Game profile
          <select value={settings.game} onChange={(e) => changeGame(e.target.value)}>
            <option value="valorant">Valorant</option>
            <option value="cs2">Counter-Strike 2</option>
          </select>
        </label>
        <p>Đổi game tự chuyển sensitivity để giữ cm/360° và chọn FOV mặc định tương ứng.</p>
        <label>
          Kích thước mục tiêu <span>{Math.round((settings.size / 24) * 100)}%</span>
          <input
            type="range"
            min="12"
            max="40"
            value={settings.size}
            onChange={(e) => update('size', +e.target.value)}
          />
        </label>
        <label>
          Chế độ đạn
          <select value={settings.ammoMode} onChange={(e) => update('ammoMode', e.target.value)}>
            <option value="auto">Đạn giới hạn — tự động nạp</option>
            <option value="infinite">Vô hạn đạn — không cần nạp</option>
          </select>
        </label>
        <label>
          Độ giật & tản đạn
          <input
            type="checkbox"
            checked={settings.ballistics}
            onChange={(e) => update('ballistics', e.target.checked)}
          />
        </label>
        <label>
          Âm thanh súng & trúng đích
          <input
            type="checkbox"
            checked={settings.sound}
            onChange={(e) => update('sound', e.target.checked)}
          />
        </label>
      </div>
      <MouseSettings settings={settings} update={update} />
      <CrosshairSettings config={settings.crosshair} onChange={(c) => update('crosshair', c)} />
      <button
        className="btn-secondary reset-settings"
        onClick={() => setSettings(normalizeSettings(defaults))}
      >
        <RotateCcw size={16} /> Khôi phục mặc định
      </button>
    </>
  );
}
