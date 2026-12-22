import { useEffect, useRef, type FormEvent, type KeyboardEvent, type TouchEvent } from 'react';
import { ChevronDown, Loader2, RotateCcw, Send, Sparkles } from 'lucide-react';
import { ParsedDraftList } from './ParsedDraftList';
import type { ComposerDraftState, ParsedLedgerEntry } from '../types/ledger';

interface InputBottomSheetProps {
  open: boolean;
  draft: ComposerDraftState;
  parsing: boolean;
  saving: boolean;
  defaultPaymentMethod: string;
  onClose: () => void;
  onChangeDraft: (next: ComposerDraftState) => void;
  onParse: (message: string) => Promise<void>;
  onSaveDrafts: () => Promise<void>;
  onClearDraft: () => void;
}

const EXAMPLE_PROMPTS = [
  '오늘 점심 김치찌개 11,000원, 커피 4,500원 카드로 썼어',
  '어제 마트 장보기 4만3천원 현대카드 결제',
  '오늘 월급 300만원 입금, 통신비 55,000원 자동이체',
];

export function InputBottomSheet({
  open,
  draft,
  parsing,
  saving,
  defaultPaymentMethod,
  onClose,
  onChangeDraft,
  onParse,
  onSaveDrafts,
  onClearDraft,
}: InputBottomSheetProps) {
  const touchStartY = useRef<number | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!open) return;

    function handleEsc(e: globalThis.KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleEsc);

    const timer = window.setTimeout(() => {
      if (draft.entries === null) {
        textareaRef.current?.focus();
      }
    }, 180);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleEsc);
      window.clearTimeout(timer);
    };
  }, [open, onClose, draft.entries]);

  function handleHandleTouchStart(e: TouchEvent<HTMLDivElement>) {
    touchStartY.current = e.touches[0]?.clientY ?? null;
  }

  function handleHandleTouchEnd(e: TouchEvent<HTMLDivElement>) {
    if (touchStartY.current === null) return;
    const endY = e.changedTouches[0]?.clientY ?? touchStartY.current;
    if (endY - touchStartY.current > 48) {
      onClose();
    }
    touchStartY.current = null;
  }

  async function submitParse() {
    const trimmed = draft.message.trim();
    if (!trimmed || parsing) return;
    await onParse(trimmed);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void submitParse();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void submitParse();
    }
  }

  const hasContent = draft.message.trim().length > 0 || draft.entries !== null;

  return (
    <div
      className={`sheet-overlay ${open ? 'open' : ''}`}
      aria-hidden={!open}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={`bottom-sheet ${open ? 'open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="대화형 가계부 입력"
      >
        <div
          className="sheet-handle-area"
          onTouchStart={handleHandleTouchStart}
          onTouchEnd={handleHandleTouchEnd}
        >
          <span className="sheet-handle" />
        </div>

        <div className="sheet-header">
          <div className="sheet-title-wrap">
            <div className="card-title-row">
              <Sparkles className="icon-accent" size={18} />
              <h2>대화형 가계부 입력</h2>
            </div>
            <p className="sheet-sub">팝업을 내려도 작성 중인 내용이 그대로 유지됩니다</p>
          </div>

          <div className="sheet-header-actions">
            {hasContent && (
              <button
                type="button"
                className="icon-btn"
                onClick={onClearDraft}
                title="입력 내용 비우기"
                aria-label="입력 내용 비우기"
              >
                <RotateCcw size={16} />
              </button>
            )}
            <button
              type="button"
              className="icon-btn"
              onClick={onClose}
              title="팝업 내리기"
              aria-label="팝업 내리기"
            >
              <ChevronDown size={20} />
            </button>
          </div>
        </div>

        <div className="sheet-body">
          <form onSubmit={handleSubmit} className="chat-form">
            <textarea
              ref={textareaRef}
              className="chat-textarea"
              rows={3}
              value={draft.message}
              onChange={(e) =>
                onChangeDraft({
                  ...draft,
                  message: e.target.value,
                })
              }
              onKeyDown={handleKeyDown}
              placeholder="예: 오늘 점심 김치찌개 만천원, 커피 4500원 카드로 썼어"
              disabled={parsing}
              maxLength={500}
            />
            <div className="chat-actions">
              <span className="char-count">{draft.message.length}/500</span>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={parsing || draft.message.trim().length === 0}
              >
                {parsing ? (
                  <>
                    <Loader2 className="spin" size={16} />
                    <span>AI 분석 중...</span>
                  </>
                ) : (
                  <>
                    <Send size={15} />
                    <span>AI 분석하기</span>
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="example-row" aria-label="빠른 입력 예시">
            <span className="example-label">예시:</span>
            {EXAMPLE_PROMPTS.map((sample) => (
              <button
                key={sample}
                type="button"
                className="chip-btn"
                disabled={parsing}
                onClick={() =>
                  onChangeDraft({
                    ...draft,
                    message: sample,
                  })
                }
              >
                {sample}
              </button>
            ))}
          </div>

          {draft.entries !== null && (
            <div className="sheet-draft-wrap">
              <ParsedDraftList
                rawInput={draft.rawInput}
                drafts={draft.entries}
                saving={saving}
                defaultPaymentMethod={defaultPaymentMethod}
                onChange={(nextEntries: ParsedLedgerEntry[]) =>
                  onChangeDraft({
                    ...draft,
                    entries: nextEntries,
                  })
                }
                onSave={onSaveDrafts}
                onCancel={() =>
                  onChangeDraft({
                    ...draft,
                    rawInput: '',
                    entries: null,
                  })
                }
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
