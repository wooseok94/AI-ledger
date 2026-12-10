import { useState } from 'react';
import { Check, Pencil, Trash2, X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type LedgerEntry,
  type UpdateLedgerEntryPayload,
} from '../types/ledger';
import { formatKoreanDate, formatWon } from '../utils/format';

interface EntryListProps {
  entries: LedgerEntry[];
  loading: boolean;
  onUpdate: (id: number, payload: UpdateLedgerEntryPayload) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export function EntryList({ entries, loading, onUpdate, onDelete }: EntryListProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<UpdateLedgerEntryPayload>({});
  const [busyId, setBusyId] = useState<number | null>(null);

  function startEdit(entry: LedgerEntry) {
    setEditingId(entry.id);
    setEditForm({
      transactionDate: entry.transactionDate,
      type: entry.type,
      category: entry.category,
      item: entry.item,
      amount: entry.amount,
      paymentMethod: entry.paymentMethod,
      memo: entry.memo ?? '',
    });
  }

  async function saveEdit(id: number) {
    setBusyId(id);
    try {
      await onUpdate(id, editForm);
      setEditingId(null);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(entry: LedgerEntry) {
    if (!window.confirm(`"${entry.item}" (${formatWon(entry.amount)}) 내역을 삭제할까요?`)) {
      return;
    }
    setBusyId(entry.id);
    try {
      await onDelete(entry.id);
    } finally {
      setBusyId(null);
    }
  }

  const grouped = entries.reduce<Map<string, LedgerEntry[]>>((acc, entry) => {
    const list = acc.get(entry.transactionDate) ?? [];
    list.push(entry);
    acc.set(entry.transactionDate, list);
    return acc;
  }, new Map());

  return (
    <section className="card entries-card" aria-label="거래 내역 목록">
      <div className="card-header">
        <h2>거래 내역</h2>
        <span className="hint-text">최신 날짜순</span>
      </div>

      {loading ? (
        <div className="empty-state">내역을 불러오는 중...</div>
      ) : entries.length === 0 ? (
        <div className="empty-state">
          아직 이 달에 기록된 내역이 없습니다. 위 입력창에 채팅하듯 지출을 입력해 보세요!
        </div>
      ) : (
        <div className="date-groups">
          {Array.from(grouped.entries()).map(([date, dayEntries]) => {
            const dayExpense = dayEntries
              .filter((e) => e.type === 'EXPENSE')
              .reduce((sum, e) => sum + e.amount, 0);
            const dayIncome = dayEntries
              .filter((e) => e.type === 'INCOME')
              .reduce((sum, e) => sum + e.amount, 0);

            return (
              <div key={date} className="date-group">
                <div className="date-group-header">
                  <span className="date-title">{formatKoreanDate(date)}</span>
                  <div className="day-totals">
                    {dayIncome > 0 && <span className="income">+{formatWon(dayIncome)}</span>}
                    {dayExpense > 0 && <span className="expense">-{formatWon(dayExpense)}</span>}
                  </div>
                </div>

                <ul className="entry-items">
                  {dayEntries.map((entry) => {
                    const isEditing = editingId === entry.id;
                    const isBusy = busyId === entry.id;

                    if (isEditing) {
                      const cats =
                        editForm.type === 'INCOME' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
                      const catOptions =
                        editForm.category && !(cats as readonly string[]).includes(editForm.category)
                          ? [editForm.category, ...cats]
                          : [...cats];

                      return (
                        <li key={entry.id} className="entry-item editing">
                          <div className="draft-grid">
                            <label className="field">
                              <span>날짜</span>
                              <input
                                type="date"
                                value={editForm.transactionDate ?? ''}
                                onChange={(e) =>
                                  setEditForm({ ...editForm, transactionDate: e.target.value })
                                }
                              />
                            </label>
                            <label className="field">
                              <span>카테고리</span>
                              <select
                                value={editForm.category ?? ''}
                                onChange={(e) =>
                                  setEditForm({ ...editForm, category: e.target.value })
                                }
                              >
                                {catOptions.map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                              </select>
                            </label>
                            <label className="field">
                              <span>항목</span>
                              <input
                                type="text"
                                value={editForm.item ?? ''}
                                onChange={(e) => setEditForm({ ...editForm, item: e.target.value })}
                              />
                            </label>
                            <label className="field">
                              <span>금액</span>
                              <input
                                type="number"
                                min={1}
                                value={editForm.amount ?? ''}
                                onChange={(e) =>
                                  setEditForm({ ...editForm, amount: Number(e.target.value) })
                                }
                              />
                            </label>
                            <label className="field">
                              <span>결제수단</span>
                              <input
                                type="text"
                                value={editForm.paymentMethod ?? ''}
                                onChange={(e) =>
                                  setEditForm({ ...editForm, paymentMethod: e.target.value })
                                }
                              />
                            </label>
                            <label className="field">
                              <span>메모</span>
                              <input
                                type="text"
                                value={editForm.memo ?? ''}
                                onChange={(e) => setEditForm({ ...editForm, memo: e.target.value })}
                              />
                            </label>
                          </div>
                          <div className="inline-edit-actions">
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setEditingId(null)}
                              disabled={isBusy}
                            >
                              <X size={14} /> 취소
                            </button>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => void saveEdit(entry.id)}
                              disabled={isBusy}
                            >
                              <Check size={14} /> 저장
                            </button>
                          </div>
                        </li>
                      );
                    }

                    return (
                      <li key={entry.id} className="entry-item">
                        <div className="entry-main">
                          <div className="entry-top">
                            <span className="cat-badge">{entry.category}</span>
                            <strong className="entry-title">{entry.item}</strong>
                          </div>
                          <div className="entry-sub">
                            <span>{entry.paymentMethod}</span>
                            {entry.memo && (
                              <>
                                <span>&middot;</span>
                                <span>{entry.memo}</span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="entry-right">
                          <strong
                            className={`entry-amount ${
                              entry.type === 'INCOME' ? 'income' : 'expense'
                            }`}
                          >
                            {entry.type === 'INCOME' ? '+' : '-'}
                            {formatWon(entry.amount)}
                          </strong>
                          <div className="entry-actions">
                            <button
                              type="button"
                              className="icon-btn"
                              onClick={() => startEdit(entry)}
                              disabled={isBusy}
                              aria-label="수정"
                              title="수정"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn danger"
                              onClick={() => void handleDelete(entry)}
                              disabled={isBusy}
                              aria-label="삭제"
                              title="삭제"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
