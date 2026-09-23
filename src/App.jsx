import TrainingPage from './pages/TrainingPage';
import HistoryPage from './pages/HistoryPage';
import SettingsPage from './pages/SettingsPage';
import SessionResult from './components/SessionResult';
import React, { useState, useEffect } from 'react';
import {
  Crosshair,
  LayoutDashboard,
  ChartNoAxesCombined,
  Settings2,
  ChevronRight,
} from 'lucide-react';
import Arena from './components/Arena';
import { normalizeSettings, PROFILES, convertSensitivity } from './game/config';
import { read, save, SETTINGS_KEY, HISTORY_KEY } from './game/storage';
import talonnLogo from './assets/talonn-logo.webp';

export default function App() {
  const [settings, setSettings] = useState(() => normalizeSettings(read(SETTINGS_KEY, {})));
  const [history, setHistory] = useState(() => {
    const h = read(HISTORY_KEY, []);
    return Array.isArray(h)
      ? h
          .filter(
            (r) =>
              r &&
              Number.isFinite(r.score) &&
              Number.isFinite(r.accuracy) &&
              Number.isFinite(r.duration) &&
              typeof r.game === 'string',
          )
          .slice(0, 100)
      : [];
  });
  const [storageError, setStorageError] = useState(false);
  const [page, setPage] = useState('train');
  const [mode, setMode] = useState('precision');
  const [playing, setPlaying] = useState(false);
  const [result, setResult] = useState(null);
  useEffect(() => {
    setStorageError(!save(SETTINGS_KEY, settings));
  }, [settings]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [page]);
  useEffect(() => {
    if (!save(HISTORY_KEY, history)) setStorageError(true);
  }, [history]);
  const update = (key, value) => setSettings((s) => ({ ...s, [key]: value }));
  const changeGame = (game) => {
    setSettings((current) => {
      if (current.game === game) return current;
      return {
        ...current,
        game,
        fov: PROFILES[game].fov,
        sensitivity: convertSensitivity(
          current.sensitivity,
          current.game,
          game,
          current.dpi,
          current.dpi,
        ),
      };
    });
  };
  const finish = (r) => {
    setPlaying(false);
    setResult(r);
    setHistory((h) => [r, ...h].slice(0, 100));
  };
  const start = () => {
    setResult(null);
    setPlaying(true);
  };
  return (
    <div className="app">
      <aside className="sidebar" inert={playing || !!result}>
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setPage('train');
          }}
        >
          <span className="brand-icon">
            D<span>•</span>
          </span>
          dead<span className="brand-light">aim</span>
        </a>
        <div className="workspace-label">LUYỆN AIM</div>
        <nav aria-label="Điều hướng chính">
          {[
            ['train', LayoutDashboard, 'Sân tập'],
            ['stats', ChartNoAxesCombined, 'Thành tích'],
            ['settings', Settings2, 'Cài đặt'],
          ].map(([id, Icon, label]) => (
            <button
              key={id}
              className={page === id ? 'nav-link active' : 'nav-link'}
              onClick={() => setPage(id)}
            >
              <Icon size={19} />
              {label}
              {id === 'train' && <span className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="small-target">
            <Crosshair size={23} />
          </div>
          <h4>Luyện đều mỗi ngày</h4>
          <p>
            15 phút mỗi ngày.
            <br />
            Chọn một kỹ năng để tập trung.
          </p>
          <div className="version">
            <span className="status-dot" /> LƯU TRÊN THIẾT BỊ <span>v1.1</span>
          </div>
        </div>
      </aside>
      <main inert={playing || !!result}>
        <header>
          <div className="breadcrumb">
            DeadAim <ChevronRight size={14} />
            <span>
              {page === 'train' ? 'Sân tập' : page === 'stats' ? 'Thành tích' : 'Cài đặt'}
            </span>
          </div>
          <div className="header-right">
            <span className="creator-label">Create by TalonN</span>
            <img
              className="creator-logo"
              src={talonnLogo}
              alt="Logo TalonN"
              width="32"
              height="32"
              decoding="async"
            />
          </div>
        </header>
        <div className="content">
          {page === 'train' && (
            <TrainingPage
              settings={settings}
              history={history}
              playing={playing}
              mode={mode}
              setMode={setMode}
              update={update}
              changeGame={changeGame}
              start={start}
              setPage={setPage}
            />
          )}
          {page === 'stats' && <HistoryPage history={history} setPage={setPage} />}
          {page === 'settings' && (
            <SettingsPage
              settings={settings}
              update={update}
              changeGame={changeGame}
              setSettings={setSettings}
            />
          )}
          {storageError && (
            <div className="storage-status failed" role="status">
              Trình duyệt đang chặn lưu dữ liệu. Cài đặt chỉ tồn tại trong phiên này.
            </div>
          )}
          <footer>
            <span>© {new Date().getFullYear()} DeadAim</span>
            <span>
              Không liên kết với Riot Games hoặc Valve. <span className="footer-dot">✳</span>
            </span>
          </footer>
        </div>
      </main>
      {playing && (
        <Arena mode={mode} settings={settings} onFinish={finish} onExit={() => setPlaying(false)} />
      )}
      {result && (
        <SessionResult
          result={result}
          start={start}
          onClose={() => setResult(null)}
          onHistory={() => {
            setResult(null);
            setPage('stats');
          }}
        />
      )}
    </div>
  );
}
