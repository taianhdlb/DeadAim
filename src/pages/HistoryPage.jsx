import React from 'react';
import { Trophy, ArrowRight } from 'lucide-react';
import { MODES } from '../game/modes';
export default function HistoryPage({ history, setPage }) {
  return (
    <>
      <div className="page-heading">
        <div className="eyebrow">LỊCH SỬ BUỔI TẬP</div>
        <h1>
          Thành tích <em>của bạn.</em>
        </h1>
        <p>
          Lịch sử được lưu trên trình duyệt này. Điểm Tracking tính theo thời gian bám mục tiêu.
        </p>
      </div>
      <div className="history-panel">
        {!history.length ? (
          <div className="empty-state">
            <Trophy size={48} />
            <h2>Chưa có buổi tập nào</h2>
            <p>Hoàn thành bài tập đầu tiên để ghi lại thành tích.</p>
            <button className="btn-primary" onClick={() => setPage('train')}>
              Chọn bài tập <ArrowRight size={17} />
            </button>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Bài tập</th>
                  <th>Game / Vũ khí</th>
                  <th>Điểm</th>
                  <th>Chính xác</th>
                  <th>Thời gian</th>
                  <th>Ngày tập</th>
                </tr>
              </thead>
              <tbody>
                {history.map((r) => (
                  <tr key={r.id}>
                    <td>{MODES.find((m) => m.id === r.mode)?.name}</td>
                    <td>
                      {r.game.toUpperCase()}
                      <small className="history-weapon">{r.weapon || '—'}</small>
                    </td>
                    <td className="accent">{r.score}</td>
                    <td>{r.accuracy}%</td>
                    <td>{r.duration}s</td>
                    <td>{new Date(r.id).toLocaleString('vi-VN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
