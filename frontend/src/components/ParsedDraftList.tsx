import { Check, Plus, Trash2, X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type ParsedLedgerEntry,
  type TransactionType,
} from '../types/ledger';
import { formatWon, getTodayIso } from '../utils/format';

interface ParsedDraftListProps {
  rawInput: string;
  drafts: ParsedLedgerEntry[];
  saving: boolean;
  defaultPaymentMethod?: string;
  onChange: (next: ParsedLedgerEntry[]) => void;
  onSave: () => Promise<void>;
  onCancel: () => void;
}

export function ParsedDraftList({
  rawInput,
  drafts,
  saving,
  defaultPaymentMethod = '카드',
  onChange,
  onSave,
  onCancel,
}: ParsedDraftListProps) {
  function updateItem<K extends keyof ParsedLedgerEntry>(
    index: number,
    field: K,
    value: ParsedLedgerEntry[K]
  ) {
    const next = drafts.map((entry, i) => {
      if (i !== index) return entry;
      const updated = { ...entry, [field]: value };
      if (field === 'type') {
        const categories = value === 'INCOME' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
        if (!(categories as readonly string[]).includes(updated.category)) {
          updated.category = categories[0];
        }
      }
      return updated;
    });
    onChange(next);
  }

  function removeItem(index: number) {
    onChange(drafts.filter((_, i) => i !== index));
  }

  function addManualItem() {
    onChange([
      ...drafts,
      {
        transactionDate: getTodayIso(),
        type: 'EXPENSE',
        category: '식비',
        item: '',
        amount: 0,
        paymentMethod: defaultPaymentMethod,
        memo: null,
      },
    ]);
  }

  const canSave =
    drafts.length > 0 &&
    drafts.every(
      (d) => d.item.trim().length > 0 && d.amount > 0 && d.transactionDate.length > 0
    );

  const totalDraftExpense = drafts
    .filter((d) => d.type === 'EXPENSE')
    .reduce((sum, d) => sum + (Number.isFinite(d.amount) ? d.amount : 0), 0);

  return (
    <section className="card draft-card" aria-label="AI 분석 결과 확인">
      <div className="card-header">
        <div>
          <h2>확인 후 저장 ({drafts.length}건)</h2>
          {rawInput && <p className="raw-quote">“{rawInput}”</p>}
        </div>
        <button type="button" className="icon-btn" onClick={onCancel} aria-label="닫기" title="취소">
          <X size={18} />
        </button>
      </div>

      {drafts.length === 0 ? (
        <div className="empty-inline">
          추출된 거래 내역이 없습니다. 항목을 직접 추가하거나 문장을 다시 입력해 주세요.
        </div>
      ) : (
        <div className="draft-list">
          {drafts.map((entry, idx) => {
            const categories =
              entry.type === 'INCOME' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
            const categoryList = (categories as readonly string[]).includes(entry.category)
              ? [...categories]
              : [entry.category, ...categories];

            return (
              <div key={idx} className="draft-row">
                <div className="draft-row-top">
                  <div className="type-toggle" role="group" aria-label="유형 선택">
                    {(['EXPENSE', 'INCOME'] as TransactionType[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        className={`type-pill ${entry.type === t ? `active ${t.toLowerCase()}` : ''}`}
                        onClick={() => updateItem(idx, 'type', t)}
                      >
                        {t === 'EXPENSE' ? '지출' : '수입'}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="icon-btn danger"
                    onClick={() => removeItem(idx)}
                    aria-label="항목 삭제"
                    title="이 항목 제외"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                <div className="draft-grid">
                  <label className="field">
                    <span>날짜</span>
                    <input
                      type="date"
                      value={entry.transactionDate}
                      onChange={(e) => updateItem(idx, 'transactionDate', e.target.value)}
                    />
                  </label>

                  <label className="field">
                    <span>카테고리</span>
                    <select
                      value={entry.category}
                      onChange={(e) => updateItem(idx, 'category', e.target.value)}
                    >
                      {categoryList.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="field">
                    <span>항목명</span>
                    <input
                      type="text"
                      value={entry.item}
                      placeholder="예: 김치찌개"
                      onChange={(e) => updateItem(idx, 'item', e.target.value)}
                    />
                  </label>

                  <label className="field">
                    <span>금액 (원)</span>
                    <input
                      type="number"
                      min={1}
                      step={100}
                      value={entry.amount || ''}
                      onChange={(e) => updateItem(idx, 'amount', Number(e.target.value))}
                    />
                  </label>

                  <label className="field">
                    <span>결제수단</span>
                    <input
                      type="text"
                      value={entry.paymentMethod}
                      placeholder="카드"
                      onChange={(e) => updateItem(idx, 'paymentMethod', e.target.value)}
                    />
                  </label>

                  <label className="field">
                    <span>메모 (선택)</span>
                    <input
                      type="text"
                      value={entry.memo ?? ''}
                      placeholder="메모"
                      onChange={(e) => updateItem(idx, 'memo', e.target.value || null)}
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="draft-footer">
        <button type="button" className="btn btn-secondary" onClick={addManualItem} disabled={saving}>
          <Plus size={15} />
          <span>항목 추가</span>
        </button>

        <div className="draft-footer-right">
          {totalDraftExpense > 0 && (
            <span className="draft-total">지출 합계 {formatWon(totalDraftExpense)}</span>
          )}
          <button
            type="button"
            className="btn btn-primary"
            disabled={!canSave || saving}
            onClick={() => void onSave()}
          >
            <Check size={16} />
            <span>{saving ? '저장 중...' : `가계부에 저장 (${drafts.length}건)`}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
