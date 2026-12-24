import { useEffect, type ReactNode } from 'react';

interface BottomSheetProps {
  open: boolean;
  label: string;
  busy?: boolean;
  onClose: () => void;
  children: ReactNode;
}

export function BottomSheet({
  open,
  label,
  busy = false,
  onClose,
  children,
}: BottomSheetProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !busy) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, busy, onClose]);

  return (
    <div
      className={`sheet-overlay ${open ? 'open' : ''}`}
      aria-hidden={!open}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) {
          onClose();
        }
      }}
    >
      <div
        className={`bottom-sheet ${open ? 'open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={label}
      >
        <div className="sheet-handle-area" onClick={() => !busy && onClose()}>
          <span className="sheet-handle" />
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}
