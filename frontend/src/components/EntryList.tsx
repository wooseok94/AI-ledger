import { useState } from 'react';
import { Check, Filter, Pencil, Trash2, X } from 'lucide-react';
import { CreatableSelect } from './CreatableSelect';
import { ConfirmDialog } from './ui/ConfirmDialog';
import type { LedgerEntry, TransactionType, UpdateLedgerEntryPayload } from '../types/ledger';
import {
  formatKoreanDate,
  formatNumberInput,
  formatWon,
  parseNumberInput,
} from '../utils/format';

export type EntryTypeFilter = 'ALL' | TransactionType;

interface EntryListProps {
  entries: LedgerEntry[];
  loading: boolean;
  showAuthorBadge?: boolean;
  typeFilter: EntryTypeFilter;
  categoryFilter: string | null;
  expenseCategories: string[];
  incomeCategories: string[];
  paymentMethods: string[];
  incomeAssetNames: string[];
  onChangeTypeFilter: (next: EntryTypeFilter) => void;
  onChangeCategoryFilter: (next: string | null) => void;
  onAddCategory: (type: TransactionType, name: string) => void;
  onUpdate: (id: number, payload: UpdateLedgerEntryPayload) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export function EntryList({
  entries,
  loading,
  showAuthorBadge = false,
  typeFilter,
  categoryFilter,
  expenseCategories,
  incomeCategories,
  paymentMethods,
  incomeAssetNames,
  onChangeTypeFilter,
  onChangeCategoryFilter,
  onAddCategory,
  onUpdate,
  onDelete,
}: EntryListProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<UpdateLedgerEntryPayload>({});
  const [busyId, setBusyId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LedgerEntry | null>(null);
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);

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

  async function confirmDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setBusyId(target.id);
    try {
      await onDelete(target.id);
      setDeleteTarget(null);
    } finally {
      setBusyId(null);
    }
  }

  const availableCategories = Array.from(
    new Set(
      entries
        .filter((e) => typeFilter === 'ALL' || e.type === typeFilter)
        .map((e) => e.category)
    )
  );

  const filteredEntries = entries.filter((entry) => {
    const matchType = typeFilter === 'ALL' || entry.type === typeFilter;
    const matchCat = !categoryFilter || entry.category === categoryFilter;
    return matchType && matchCat;
  });

  const activeFilterCount = (typeFilter !== 'ALL' ? 1 : 0) + (categoryFilter ? 1 : 0);

  const grouped = filteredEntries.reduce<Map<string, LedgerEntry[]>>((acc, entry) => {
    const list = acc.get(entry.transactionDate) ?? [];
    list.push(entry);
    acc.set(entry.transactionDate, list);
    return acc;
  }, new Map());

  const incomeOptions = incomeAssetNames.length > 0 ? incomeAssetNames : ['현금'];

  return (
    <section className="card entries-card" aria-label="거래 내역 목록">
      <div className="card-header">
        <div className="card-title-row">
          <h2>거래 내역</h2>
          <span className="entry-count-badge">{filteredEntries.length}건</span>
        </div>

        <button
          type="button"
          className={`filter-toggle-btn ${activeFilterCount > 0 || filterPanelOpen ? 'active' : ''}`}
          onClick={() => setFilterPanelOpen((prev) => !prev)}
        >
          <Filter size={13} />
          <span>필터{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
        </button>
      </div>

      {(filterPanelOpen || activeFilterCount > 0) && (
        <div className="entry-filter-bar">
          <div className="filter-row">
            {(['ALL', 'EXPENSE', 'INCOME'] as EntryTypeFilter[]).map((t) => (
              <button
                key={t}
                type="button"
                className={`chip-btn ${typeFilter === t ? 'active' : ''}`}
                onClick={() => onChangeTypeFilter(t)}
              >
                {t === 'ALL' ? '전체' : t === 'EXPENSE' ? '지출' : '수입'}
              </button>
            ))}

            {activeFilterCount > 0 && (
              <button
                type="button"
                className="text-btn danger"
                onClick={() => {
                  onChangeTypeFilter('ALL');
                  onChangeCategoryFilter(null);
                }}
              >
                초기화
              </button>
            )}
          </div>

          {availableCategories.length > 0 && (
            <div className="filter-row">
              <button
                type="button"
                className={`chip-btn ${categoryFilter === null ? 'active' : ''}`}
                onClick={() => onChangeCategoryFilter(null)}
              >
                전체 분류
              </button>
              {availableCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`chip-btn ${categoryFilter === cat ? 'active' : ''}`}
                  onClick={() =>
                    onChangeCategoryFilter(categoryFilter === cat ? null : cat)
                  }
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {loading ? (
        <div className="empty-state">내역을 불러오는 중...</div>
      ) : filteredEntries.length === 0 ? (
        <div className="empty-state">
          {entries.length === 0
            ? '아직 기록된 내역이 없습니다. 하단 + 버튼을 눌러 대화하듯 입력해 보세요!'
            : '선택한 필터 조건에 맞는 거래 내역이 없습니다.'}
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
                      const editType = editForm.type ?? entry.type;
                      const isIncome = editType === 'INCOME';
                      const cats = isIncome ? incomeCategories : expenseCategories;
                      const baseMethodOptions = isIncome ? incomeOptions : paymentMethods;
                      const currentMethod = editForm.paymentMethod ?? entry.paymentMethod;
                      const methodOptions =
                        currentMethod && !baseMethodOptions.includes(currentMethod)
                          ? [currentMethod, ...baseMethodOptions]
                          : baseMethodOptions;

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
                              <CreatableSelect
                                value={editForm.category ?? ''}
                                options={cats}
                                addLabel="카테고리 추가"
                                placeholder="새 카테고리명"
                                onChange={(val) => setEditForm({ ...editForm, category: val })}
                                onAddOption={(name) => onAddCategory(editType, name)}
                              />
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
                                type="text"
                                inputMode="numeric"
                                value={
                                  editForm.amount && editForm.amount > 0
                                    ? formatNumberInput(editForm.amount)
                                    : ''
                                }
                                onChange={(e) =>
                                  setEditForm({
                                    ...editForm,
                                    amount: parseNumberInput(e.target.value),
                                  })
                                }
                              />
                            </label>
                            <label className="field">
                              <span>{isIncome ? '입금 자산' : '결제수단'}</span>
                              <select
                                value={currentMethod}
                                onChange={(e) =>
                                  setEditForm({ ...editForm, paymentMethod: e.target.value })
                                }
                              >
                                {methodOptions.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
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
                            {showAuthorBadge && entry.createdByName && (
                              <span className="author-pill">{entry.createdByName}</span>
                            )}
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
                              onClick={() => setDeleteTarget(entry)}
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

      <ConfirmDialog
        open={deleteTarget !== null}
        title="거래 내역 삭제"
        subtitle={
          deleteTarget ? `${deleteTarget.item} · ${formatWon(deleteTarget.amount)}` : undefined
        }
        description="삭제된 거래 내역은 복구할 수 없으며, 연동된 계좌 잔액은 자동으로 원복됩니다."
        confirmLabel="삭제"
        variant="danger"
        busy={deleteTarget !== null && busyId === deleteTarget.id}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </section>
  );
}
