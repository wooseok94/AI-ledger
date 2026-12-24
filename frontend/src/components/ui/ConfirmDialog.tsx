import { useEffect, type ReactNode } from 'react';
import { AlertTriangle, Check } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  subtitle?: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'primary' | 'danger';
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  title,
  subtitle,
  description,
  confirmLabel = '확인',
  cancelLabel = '취소',
  variant = 'primary',
  busy = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !busy) {
        onCancel();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, busy, onCancel]);

  return (
    <div
      className={`confirm-overlay ${open ? 'open' : ''}`}
      aria-hidden={!open}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) {
          onCancel();
        }
      }}
    >
      <div
        className="confirm-modal"
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
      >
        {open && (
          <>
            <div className="confirm-modal-head">
              <span className={`confirm-modal-icon ${variant === 'danger' ? 'danger' : ''}`}>
                {variant === 'danger' ? <AlertTriangle size={20} /> : <Check size={20} />}
              </span>
              <div>
                <h3>{title}</h3>
                {subtitle && <p>{subtitle}</p>}
              </div>
            </div>

            {description && <div className="confirm-modal-note">{description}</div>}

            <div className="confirm-modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={busy}
                onClick={onCancel}
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                className={`btn ${variant === 'danger' ? 'btn-danger' : 'btn-primary'}`}
                disabled={busy}
                onClick={onConfirm}
              >
                <span>{busy ? '처리 중...' : confirmLabel}</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
