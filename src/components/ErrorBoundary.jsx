import React from 'react';

export default class ErrorBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <div className="app-error" role="alert">
          <h1>Sân tập cần khởi động lại.</h1>
          <p>
            Đã có lỗi khi hiển thị. Hãy tải lại trang; cấu hình đã lưu của bạn vẫn được giữ nguyên.
          </p>
          <button className="btn-primary" onClick={() => window.location.reload()}>
            Tải lại trang
          </button>
        </div>
      );
    return this.props.children;
  }
}
