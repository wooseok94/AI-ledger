import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="auth-shell">
          <div className="auth-card auth-pending-card">
            <div className="confirm-modal-icon danger">
              <AlertCircle size={24} />
            </div>
            <h2>화면을 표시하는 중 문제가 발생했습니다</h2>
            <p className="auth-pending-sub">
              일시적인 렌더링 오류입니다. 새로고침하면 안전하게 복구됩니다.
            </p>
            <button
              type="button"
              className="btn btn-primary auth-submit-btn"
              onClick={() => window.location.reload()}
            >
              <RefreshCw size={15} />
              <span>새로고침</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
