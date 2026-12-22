import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type TouchEvent } from 'react';
import { Loader2, Send } from 'lucide-react';
import { ParsedDraftList } from './ParsedDraftList';
import type { ComposerDraftState, ParsedLedgerEntry, TransactionType } from '../types/ledger';

interface InputBottomSheetProps {
  open: boolean;
  draft: ComposerDraftState;
  parsing: boolean;
  saving: boolean;
  expenseCategories: string[];
  incomeCategories: string[];
  paymentMethods: string[];
  incomeAssetNames: string[];
  defaultPaymentMethod: string;
  onClose: () => void;
  onChangeDraft: (next: ComposerDraftState) => void;
  onAddCategory: (type: TransactionType, name: string) => void;
  onAddPaymentMethod: (name: string) => void;
  onParse: (message: string, append: boolean) => Promise<boolean>;
  onSaveDrafts: () => Promise<void>;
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
  expenseCategories,
  incomeCategories,
  paymentMethods,
  incomeAssetNames,
  defaultPaymentMethod,
  onClose,
  onChangeDraft,
  onAddCategory,
  onAddPaymentMethod,
  onParse,
  onSaveDrafts,
}: InputBottomSheetProps) {
  const touchStartY = useRef<number | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [appendMode, setAppendMode] = useState(false);

  const hasEntries = draft.entries !== null;
  const showChatInput = !hasEntries || appendMode;

  useEffect(() => {
    if (!hasEntries) {
      setAppendMode(false);
    }
  }, [hasEntries]);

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
      if (showChatInput) {
        textareaRef.current?.focus();
      }
    }, 180);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleEsc);
      window.clearTimeout(timer);
    };
  }, [open, onClose, showChatInput]);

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
    const ok = await onParse(trimmed, hasEntries && appendMode);
    if (ok) {
      setAppendMode(false);
    }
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
        aria-label="가계부 입력"
      >
        <div
          className="sheet-handle-area"
          onTouchStart={handleHandleTouchStart}
          onTouchEnd={handleHandleTouchEnd}
        >
          <span className="sheet-handle" />
        </div>

        <div className="sheet-body">
          {showChatInput ? (
            <>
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
                  <div className="chat-actions-right">
                    {appendMode && hasEntries && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={parsing}
                        onClick={() => setAppendMode(false)}
                      >
                        목록으로
                      </button>
                    )}
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={parsing || draft.message.trim().length === 0}
                    >
                      {parsing ? (
                        <>
                          <Loader2 className="spin" size={16} />
                          <span>분석 중...</span>
                        </>
                      ) : (
                        <>
                          <Send size={15} />
                          <span>입력</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>

              {!hasEntries && (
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
              )}
            </>
          ) : (
            <ParsedDraftList
              drafts={draft.entries ?? []}
              saving={saving}
              expenseCategories={expenseCategories}
              incomeCategories={incomeCategories}
              paymentMethods={paymentMethods}
              incomeAssetNames={incomeAssetNames}
              defaultPaymentMethod={defaultPaymentMethod}
              onChange={(nextEntries: ParsedLedgerEntry[]) =>
                onChangeDraft({
                  ...draft,
                  entries: nextEntries,
                })
              }
              onAddCategory={onAddCategory}
              onAddPaymentMethod={onAddPaymentMethod}
              onOpenChatAppend={() => {
                onChangeDraft({
                  ...draft,
                  message: '',
                });
                setAppendMode(true);
              }}
              onSave={onSaveDrafts}
            />
          )}
        </div>
      </div>
    </div>
  );
}
