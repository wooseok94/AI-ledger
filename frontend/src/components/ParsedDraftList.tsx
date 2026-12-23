import { Check, MessageSquarePlus, Plus, Trash2 } from 'lucide-react';
import { CreatableSelect } from './CreatableSelect';
import type { ParsedLedgerEntry, TransactionType } from '../types/ledger';
import {
  formatNumberInput,
  formatWon,
  getTodayIso,
  parseNumberInput,
} from '../utils/format';

interface ParsedDraftListProps {
  drafts: ParsedLedgerEntry[];
  saving: boolean;
  expenseCategories: string[];
  incomeCategories: string[];
  paymentMethods: string[];
  incomeAssetNames: string[];
  defaultPaymentMethod: string;
  onChange: (next: ParsedLedgerEntry[]) => void;
  onAddCategory: (type: TransactionType, name: string) => void;
  onOpenChatAppend: () => void;
  onSave: () => Promise<void>;
}

export function ParsedDraftList({
  drafts,
  saving,
  expenseCategories,
  incomeCategories,
  paymentMethods,
  incomeAssetNames,
  defaultPaymentMethod,
  onChange,
  onAddCategory,
  onOpenChatAppend,
  onSave,
}: ParsedDraftListProps) {
  const incomeOptions = incomeAssetNames.length > 0 ? incomeAssetNames : ['현금'];

  function updateItem<K extends keyof ParsedLedgerEntry>(
    index: number,
    field: K,
    value: ParsedLedgerEntry[K]
  ) {
    const next = drafts.map((entry, i) => {
      if (i !== index) return entry;
      const updated = { ...entry, [field]: value };
      if (field === 'type') {
        const categories = value === 'INCOME' ? incomeCategories : expenseCategories;
        if (!categories.includes(updated.category)) {
          updated.category = categories[0] ?? '기타';
        }
        if (value === 'INCOME' && !incomeOptions.includes(updated.paymentMethod)) {
          updated.paymentMethod = incomeOptions[0];
        } else if (value === 'EXPENSE' && !paymentMethods.includes(updated.paymentMethod)) {
          updated.paymentMethod = defaultPaymentMethod;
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
        category: expenseCategories[0] ?? '식비',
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

  const totalDraftIncome = drafts
    .filter((d) => d.type === 'INCOME')
    .reduce((sum, d) => sum + (Number.isFinite(d.amount) ? d.amount : 0), 0);

  return (
    <div className="draft-container">
      {drafts.length === 0 ? (
        <div className="empty-inline">
          추출된 내역이 없습니다. 아래에서 대화 입력 또는 수동 입력으로 항목을 추가해 주세요.
        </div>
      ) : (
        <div className="draft-list">
          {drafts.map((entry, idx) => {
            const isIncome = entry.type === 'INCOME';
            const categories = isIncome ? incomeCategories : expenseCategories;
            const baseMethodOptions = isIncome ? incomeOptions : paymentMethods;
            const methodOptions =
              entry.paymentMethod && !baseMethodOptions.includes(entry.paymentMethod)
                ? [entry.paymentMethod, ...baseMethodOptions]
                : baseMethodOptions;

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
                    <CreatableSelect
                      value={entry.category}
                      options={categories}
                      addLabel="카테고리 추가"
                      placeholder="새 카테고리명"
                      onChange={(val) => updateItem(idx, 'category', val)}
                      onAddOption={(name) => onAddCategory(entry.type, name)}
                    />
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
                      type="text"
                      inputMode="numeric"
                      placeholder="0"
                      value={entry.amount > 0 ? formatNumberInput(entry.amount) : ''}
                      onChange={(e) => updateItem(idx, 'amount', parseNumberInput(e.target.value))}
                    />
                  </label>

                  <label className="field">
                    <span>{isIncome ? '입금 자산' : '결제수단'}</span>
                    <select
                      value={entry.paymentMethod}
                      onChange={(e) => updateItem(idx, 'paymentMethod', e.target.value)}
                    >
                      {methodOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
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

      <div className="draft-add-row">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onOpenChatAppend}
          disabled={saving}
        >
          <MessageSquarePlus size={14} />
          <span>대화 입력</span>
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={addManualItem}
          disabled={saving}
        >
          <Plus size={14} />
          <span>수동 입력</span>
        </button>
      </div>

      <div className="draft-footer">
        <div className="draft-totals">
          {totalDraftExpense > 0 && (
            <span className="draft-total expense">지출 {formatWon(totalDraftExpense)}</span>
          )}
          {totalDraftIncome > 0 && (
            <span className="draft-total income">수입 {formatWon(totalDraftIncome)}</span>
          )}
        </div>

        <button
          type="button"
          className="btn btn-primary"
          disabled={!canSave || saving}
          onClick={() => void onSave()}
        >
          <Check size={16} />
          <span>{saving ? '저장 중...' : `저장 (${drafts.length}건)`}</span>
        </button>
      </div>
    </div>
  );
}
