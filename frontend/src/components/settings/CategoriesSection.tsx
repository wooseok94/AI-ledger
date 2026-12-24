import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { SubHeader } from '../ui/SubHeader';
import type { AppSettings, TransactionType } from '../../types/ledger';

interface CategoriesSectionProps {
  settings: AppSettings;
  onBack: () => void;
  onAddCategory: (type: TransactionType, name: string) => void;
  onRemoveCategories: (type: TransactionType, names: string[]) => void;
}

export function CategoriesSection({
  settings,
  onBack,
  onAddCategory,
  onRemoveCategories,
}: CategoriesSectionProps) {
  const [catTab, setCatTab] = useState<TransactionType>('EXPENSE');
  const [adding, setAdding] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [deletingMode, setDeletingMode] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [limitError, setLimitError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const activeCategories =
    catTab === 'EXPENSE' ? settings.expenseCategories : settings.incomeCategories;

  function switchTab(nextTab: TransactionType) {
    setCatTab(nextTab);
    setAdding(false);
    setDeletingMode(false);
    setSelected([]);
    setLimitError(null);
  }

  function handleAddSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = newCategory.trim();
    if (!trimmed) return;
    onAddCategory(catTab, trimmed);
    setNewCategory('');
    setAdding(false);
  }

  function requestDelete() {
    if (selected.length === 0) return;
    if (selected.length >= activeCategories.length) {
      setLimitError('최소 1개의 카테고리는 남겨두어야 합니다.');
      return;
    }
    setLimitError(null);
    setConfirmOpen(true);
  }

  return (
    <div className="settings-stack">
      <SubHeader title="카테고리 관리" onBack={onBack} />

      <section className="card">
        <div className="segmented-control two-col" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={catTab === 'EXPENSE'}
            className={`seg-btn ${catTab === 'EXPENSE' ? 'active' : ''}`}
            onClick={() => switchTab('EXPENSE')}
          >
            지출 ({settings.expenseCategories.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={catTab === 'INCOME'}
            className={`seg-btn ${catTab === 'INCOME' ? 'active' : ''}`}
            onClick={() => switchTab('INCOME')}
          >
            수입 ({settings.incomeCategories.length})
          </button>
        </div>

        <div className="manage-toolbar top-gap">
          <h3>{catTab === 'EXPENSE' ? '지출 카테고리' : '수입 카테고리'}</h3>
          <div className="manage-toolbar-actions">
            {!deletingMode ? (
              <>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setAdding((prev) => !prev)}
                >
                  <Plus size={14} />
                  <span>추가</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={activeCategories.length <= 1}
                  onClick={() => {
                    setAdding(false);
                    setDeletingMode(true);
                    setSelected([]);
                    setLimitError(null);
                  }}
                >
                  <Trash2 size={14} />
                  <span>삭제</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={selected.length === 0}
                  onClick={requestDelete}
                >
                  선택 삭제 ({selected.length})
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setDeletingMode(false);
                    setSelected([]);
                    setLimitError(null);
                  }}
                >
                  완료
                </button>
              </>
            )}
          </div>
        </div>

        {limitError && <small className="field-hint-error">{limitError}</small>}

        {adding && (
          <form onSubmit={handleAddSubmit} className="add-panel">
            <div className="setting-input-row">
              <input
                type="text"
                autoFocus
                maxLength={25}
                placeholder={
                  catTab === 'EXPENSE'
                    ? '새 지출 카테고리 (예: 반려동물, 구독)'
                    : '새 수입 카테고리 (예: 배당금, 중고판매)'
                }
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
              />
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={!newCategory.trim()}
              >
                저장
              </button>
            </div>
          </form>
        )}

        <ul className="manage-list">
          {activeCategories.map((cat) => {
            const checked = selected.includes(cat);
            return (
              <li key={cat} className="manage-list-item">
                <div className="manage-item-left">
                  {deletingMode && (
                    <input
                      type="checkbox"
                      className="item-checkbox"
                      checked={checked}
                      onChange={(e) => {
                        setLimitError(null);
                        if (e.target.checked) {
                          setSelected((prev) => [...prev, cat]);
                        } else {
                          setSelected((prev) => prev.filter((c) => c !== cat));
                        }
                      }}
                    />
                  )}
                  <strong className="manage-item-name">{cat}</strong>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title="카테고리 삭제"
        subtitle={`${selected.length}개 선택됨`}
        description="카테고리 목록에서만 제거되며, 이미 기록된 기존 거래 내역은 그대로 유지됩니다."
        confirmLabel="삭제"
        variant="danger"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          onRemoveCategories(catTab, selected);
          setSelected([]);
          setDeletingMode(false);
          setConfirmOpen(false);
        }}
      />
    </div>
  );
}
