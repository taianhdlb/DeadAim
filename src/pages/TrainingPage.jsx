import React from 'react';
import {
  Crosshair,
  Target,
  Trophy,
  Timer,
  MousePointer2,
  ArrowUpRight,
  ArrowRight,
  Check,
  Settings2,
  Volume2,
  VolumeX,
  Play,
} from 'lucide-react';
import Loadout from '../components/Loadout';
import { NumericField } from '../components/MouseSettings';
import { MODES } from '../game/modes';
export default function TrainingPage({
  settings,
  history,
  playing,
  mode,
  setMode,
  update,
  changeGame,
  start,
  setPage,
}) {
  const best = history.length ? Math.max(...history.map((r) => r.score)) : 0;
  const avg = history.length
    ? Math.round(history.reduce((sum, r) => sum + r.accuracy, 0) / history.length)
    : 0;
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">VALORANT / CS2</div>
          <h1>
            Luyện <em>aim.</em>
          </h1>
          <p>Chọn súng, bài tập và thời gian luyện.</p>
        </div>
        <span className="keyboard-note">
          <MousePointer2 size={16} /> Tối ưu cho chuột & bàn phím
        </span>
      </div>
      <section className="hero">
        <div className="hero-copy">
          <div className="pill">
            <span className="status-dot" /> PRECISION · FLICK · TRACKING
          </div>
          <h2 className="hero-title">
            Chọn bài tập.
            <br />
            <span>Bắt đầu luyện.</span>
          </h2>
          <p>
            Luyện bắn chính xác, chuyển tâm hoặc bám mục tiêu.
            <br />
            Đặt độ nhạy theo game bạn đang chơi.
          </p>
          <button className="btn-primary" onClick={start}>
            Vào sân tập <ArrowUpRight size={19} />
          </button>
          <div className="hero-foot">
            <span>01 —</span> CHUỘT TRÁI ĐỂ BẮN · ESC ĐỂ TẠM DỪNG
          </div>
        </div>
        <div className="target-art" aria-hidden="true">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="orbit orbit-three" />
          <div className="scope-line horizontal" />
          <div className="scope-line vertical" />
          <div className="aim-orb" />
          <span className="target-coordinate">
            MỤC TIÊU
            <br />
            <b>TÂM NGẮM</b>
          </span>
          <div className="art-cross one">+</div>
          <div className="art-cross two">+</div>
        </div>
      </section>
      <section className="stats-strip">
        {[
          [Crosshair, 'Tổng buổi tập', history.length, 'buổi'],
          [Target, 'Độ chính xác TB', avg + '%', 'chính xác'],
          [Trophy, 'Điểm cao nhất', best.toLocaleString(), 'điểm'],
          [
            Timer,
            'Thời gian luyện',
            Math.round(history.reduce((a, r) => a + r.duration, 0) / 60),
            'phút',
          ],
        ].map(([Icon, label, value, unit]) => (
          <div className="stat" key={label}>
            <div className="stat-icon">
              <Icon size={20} />
            </div>
            <div>
              <span>{label}</span>
              <div className="stat-value">
                {value}
                <small>{unit}</small>
              </div>
            </div>
          </div>
        ))}
      </section>
      <div className="section-heading">
        <div>
          <h3>
            Chọn bài tập <span>03</span>
          </h3>
          <p>Chọn kỹ năng bạn muốn luyện trong buổi này.</p>
        </div>
        <span className="section-note">
          3 BÀI TẬP <ArrowRight size={16} />
        </span>
      </div>
      <section className="mode-grid">
        {MODES.map((m, i) => (
          <button
            key={m.id}
            style={{ '--mode-color': m.color }}
            onClick={() => setMode(m.id)}
            className={'mode-card ' + (mode === m.id ? 'selected' : '')}
            aria-pressed={mode === m.id}
          >
            <div className="mode-top">
              <span>
                0{i + 1} / {m.label}
              </span>
              <span className="selection">
                {mode === m.id ? <Check size={13} /> : <ArrowUpRight size={15} />}
              </span>
            </div>
            <div className={'mode-illustration ' + m.id}>
              {m.id === 'tracking' ? (
                <>
                  <svg viewBox="0 0 300 90">
                    <path d="M20 66C70 -25 120 115 173 39S235 6 282 41" />
                  </svg>
                  <i />
                </>
              ) : (
                <>
                  <i />
                  <i />
                  <i />
                  {m.id === 'flick' && <div className="flick-line" />}
                </>
              )}
            </div>
            <h4>
              <m.icon size={19} />
              {m.name}
            </h4>
            <p>{m.desc}</p>
            <div className="tags">
              {m.tags.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
          </button>
        ))}
      </section>
      {!playing && <Loadout settings={settings} update={update} />}
      <section className="launch-bar">
        <div className="launch-icon">
          <Settings2 size={21} />
        </div>
        <div className="launch-game">
          <label>GAME PROFILE</label>
          <div className="game-toggle">
            <button
              className={settings.game === 'valorant' ? 'chosen' : ''}
              onClick={() => changeGame('valorant')}
            >
              VALORANT
            </button>
            <button
              className={settings.game === 'cs2' ? 'chosen' : ''}
              onClick={() => changeGame('cs2')}
            >
              CS2
            </button>
          </div>
        </div>
        <div className="duration-control">
          <label htmlFor="duration">THỜI GIAN</label>
          <select
            id="duration"
            value={settings.duration}
            onChange={(e) => update('duration', +e.target.value)}
          >
            {[15, 30, 60, 90].map((n) => (
              <option key={n} value={n}>
                {n} giây
              </option>
            ))}
          </select>
        </div>
        <div className="sensitivity-control">
          <label htmlFor="sensitivity">ĐỘ NHẠY</label>
          <NumericField
            id="sensitivity"
            min={0.001}
            max={20}
            step={0.001}
            value={settings.sensitivity}
            onChange={(v) => update('sensitivity', v)}
          />
        </div>
        <button
          className="sound-button"
          aria-label={settings.sound ? 'Tắt âm thanh' : 'Bật âm thanh'}
          onClick={() => update('sound', !settings.sound)}
        >
          {settings.sound ? <Volume2 size={19} /> : <VolumeX size={19} />}
        </button>
        <button className="btn-primary launch" onClick={start}>
          <Play size={16} fill="currentColor" /> Bắt đầu luyện tập{' '}
        </button>
      </section>
      <button className="btn-text mouse-shortcut" onClick={() => setPage('settings')}>
        Mouse lab & tâm ngắm · {settings.dpi} DPI <ArrowRight size={15} />
      </button>
      <div className="tip">
        <span>✧</span> <b>MẸO NHỎ</b> Nếu bắn trượt nhiều, giảm tốc độ chuyển tâm trước khi tăng
        nhịp bắn.
      </div>
    </>
  );
}
