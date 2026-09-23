import React from 'react';
import { X, Trophy, RotateCcw, ArrowRight } from 'lucide-react';
import { MODES } from '../game/modes';
export default function SessionResult({ result, start, onClose, onHistory }) {
  return (
    <div className="modal-backdrop">
      <div className="result-modal" role="dialog" aria-modal="true" aria-label="Kết quả buổi tập">
        <button className="btn-close" aria-label="Đóng kết quả" onClick={onClose}>
          <X />
        </button>
        <div className="result-icon">
          <Trophy size={32} />
        </div>
        <div className="eyebrow">ĐÃ HOÀN THÀNH</div>
        <h2>Kết quả buổi tập</h2>
        <p>
          {MODES.find((m) => m.id === result.mode).name} · {result.duration} giây ·{' '}
          {result.game.toUpperCase()} · {result.weapon}
        </p>
        <div className="result-score">
          {result.score.toLocaleString()}
          <span>ĐIỂM</span>
        </div>
        <div className="result-metrics">
          <div>
            <b>{result.accuracy}%</b>
            <span>{result.mode === 'tracking' ? 'Thời gian bám' : 'Chính xác'}</span>
          </div>
          <div>
            <b>{result.mode === 'tracking' ? result.onTarget + 's' : result.hits}</b>
            <span>{result.mode === 'tracking' ? 'Bám mục tiêu' : 'Trúng đích'}</span>
          </div>
          <div>
            <b>{result.mode === 'tracking' ? '—' : result.shots}</b>
            <span>Phát bắn</span>
          </div>
        </div>
        <button className="btn-primary" onClick={start}>
          <RotateCcw size={17} /> Luyện lại
        </button>
        <button className="btn-text" onClick={onHistory}>
          Xem thành tích <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}
