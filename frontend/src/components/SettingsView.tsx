import { useState, type FormEvent } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  ExternalLink,
  History,
  Landmark,
  Moon,
  Pencil,
  Plus,
  RefreshCw,
  Server,
  Sun,
  Tag,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import {
  ASSET_TYPE_LABELS,
  type AppSettings,
  type Asset,
  type AssetOverview,
  type AssetType,
  type CreateAssetPayload,
  type HealthStatus,
  type InputHistoryItem,
  type MoreSection,
  type TransactionType,
  type UpdateAssetPayload,
} from '../types/ledger';
import { formatWon } from '../utils/format';

interface SettingsViewProps {
  section: MoreSection;
  settings: AppSettings;
  health: HealthStatus | null;
  checkingHealth: boolean;
  hasDraft: boolean;
  inputHistory: InputHistoryItem[];
  assetOverview: AssetOverview | null;
  currentMonthExpense: number;
  onChangeSection: (section: MoreSection) => void;
  onSaveSettings: (next: AppSettings) => void;
  onAddCategory: (type: TransactionType, name: string) => void;
  onRemoveCategories: (type: TransactionType, names: string[]) => void;
  onAddPaymentMethod: (name: string) => void;
  onRemovePaymentMethods: (names: string[]) => void;
  onCreateAsset: (payload: CreateAssetPayload) => Promise<boolean>;
  onUpdateAsset: (id: number, payload: UpdateAssetPayload) => Promise<boolean>;
  onDeleteAssets: (ids: number[]) => Promise<void>;
  onRefreshHealth: () => void;
  onClearDraft: () => void;
  onReuseHistory: (rawInput: string) => void;
  onDeleteHistoryItem: (id: string) => void;
  onClearHistory: () => void;
}

const BUDGET_PRESETS = [1_000_000, 1_500_000, 2_000_000, 3_000_000];
const ASSET_TYPES: AssetType[] = ['BANK', 'CASH', 'PAY', 'SAVINGS', 'OTHER'];

function formatHistoryTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${m}/${d} ${hh}:${mm}`;
}

export function SettingsView({
  section,
  settings,
  health,
  checkingHealth,
  hasDraft,
  inputHistory,
  assetOverview,
  currentMonthExpense,
  onChangeSection,
  onSaveSettings,
  onAddCategory,
  onRemoveCategories,
  onAddPaymentMethod,
  onRemovePaymentMethods,
  onCreateAsset,
  onUpdateAsset,
  onDeleteAssets,
  onRefreshHealth,
  onClearDraft,
  onReuseHistory,
  onDeleteHistoryItem,
  onClearHistory,
}: SettingsViewProps) {
  // Budget state
  const [budgetInput, setBudgetInput] = useState(
    settings.monthlyBudget > 0 ? String(settings.monthlyBudget) : ''
  );

  // Payment manage state
  const [addingPayment, setAddingPayment] = useState(false);
  const [newPayment, setNewPayment] = useState('');
  const [deletingPayments, setDeletingPayments] = useState(false);
  const [selectedPayments, setSelectedPayments] = useState<string[]>([]);

  // Category manage state
  const [catTab, setCatTab] = useState<TransactionType>('EXPENSE');
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [deletingCategories, setDeletingCategories] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  // Asset manage state
  const [addingAsset, setAddingAsset] = useState(false);
  const [assetType, setAssetType] = useState<AssetType>('BANK');
  const [assetName, setAssetName] = useState('');
  const [assetBalance, setAssetBalance] = useState('');
  const [assetMemo, setAssetMemo] = useState('');
  const [savingAsset, setSavingAsset] = useState(false);
  const [editingAssetId, setEditingAssetId] = useState<number | null>(null);
  const [editAssetForm, setEditAssetForm] = useState<UpdateAssetPayload>({});
  const [deletingAssets, setDeletingAssets] = useState(false);
  const [selectedAssetIds, setSelectedAssetIds] = useState<number[]>([]);

  function goBackToMenu() {
    setAddingPayment(false);
    setDeletingPayments(false);
    setSelectedPayments([]);
    setAddingCategory(false);
    setDeletingCategories(false);
    setSelectedCategories([]);
    setAddingAsset(false);
    setEditingAssetId(null);
    setDeletingAssets(false);
    setSelectedAssetIds([]);
    onChangeSection('menu');
  }

  function SubHeader({ title }: { title: string }) {
    return (
      <div className="sub-header">
        <button type="button" className="back-btn" onClick={goBackToMenu}>
          <ChevronLeft size={18} />
          <span>더보기</span>
        </button>
        <h2>{title}</h2>
        <div className="sub-header-spacer" />
      </div>
    );
  }

  // ==================== 1. ASSETS SUB-SCREEN ====================
  if (section === 'assets') {
    const assets = assetOverview?.assets ?? [];
    const totalBalance = assetOverview?.totalBalance ?? 0;

    const byType = ASSET_TYPES.map((type) => ({
      type,
      label: ASSET_TYPE_LABELS[type],
      total: assets.filter((a) => a.type === type).reduce((sum, a) => sum + a.balance, 0),
    })).filter((g) => g.total > 0);

    async function handleCreateAsset(e: FormEvent) {
      e.preventDefault();
      const trimmedName = assetName.trim();
      const numericBalance = Number(assetBalance.replace(/[^\d]/g, ''));
      if (!trimmedName || Number.isNaN(numericBalance) || numericBalance < 0) return;

      setSavingAsset(true);
      const ok = await onCreateAsset({
        type: assetType,
        name: trimmedName,
        balance: numericBalance,
        memo: assetMemo.trim() || undefined,
      });
      setSavingAsset(false);
      if (ok) {
        setAssetName('');
        setAssetBalance('');
        setAssetMemo('');
        setAddingAsset(false);
      }
    }

    function startEditAsset(asset: Asset) {
      setEditingAssetId(asset.id);
      setEditAssetForm({
        type: asset.type,
        name: asset.name,
        balance: asset.balance,
        memo: asset.memo ?? '',
      });
    }

    async function saveEditAsset(id: number) {
      setSavingAsset(true);
      const ok = await onUpdateAsset(id, editAssetForm);
      setSavingAsset(false);
      if (ok) {
        setEditingAssetId(null);
      }
    }

    async function confirmDeleteAssets() {
      if (selectedAssetIds.length === 0) return;
      if (!window.confirm(`선택한 자산 ${selectedAssetIds.length}건을 삭제할까요?`)) return;
      await onDeleteAssets(selectedAssetIds);
      setSelectedAssetIds([]);
      setDeletingAssets(false);
    }

    return (
      <div className="settings-stack">
        <SubHeader title="자산 관리" />

        <section className="asset-hero">
          <span className="asset-hero-label">총 보유 자산 ({assets.length}개)</span>
          <strong className="asset-hero-value">{formatWon(totalBalance)}</strong>
          {byType.length > 0 && (
            <div className="asset-type-summary">
              {byType.map((g) => (
                <div key={g.type} className="asset-type-pill">
                  <span>{g.label}</span>
                  <strong>{formatWon(g.total)}</strong>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card">
          <div className="manage-toolbar">
            <h3>보유 자산 목록</h3>
            <div className="manage-toolbar-actions">
              {!deletingAssets ? (
                <>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      setAddingAsset((prev) => !prev);
                      setEditingAssetId(null);
                    }}
                  >
                    <Plus size={14} />
                    <span>추가</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={assets.length === 0}
                    onClick={() => {
                      setAddingAsset(false);
                      setEditingAssetId(null);
                      setDeletingAssets(true);
                      setSelectedAssetIds([]);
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
                    disabled={selectedAssetIds.length === 0}
                    onClick={() => void confirmDeleteAssets()}
                  >
                    선택 삭제 ({selectedAssetIds.length})
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setDeletingAssets(false);
                      setSelectedAssetIds([]);
                    }}
                  >
                    완료
                  </button>
                </>
              )}
            </div>
          </div>

          {addingAsset && (
            <form onSubmit={(e) => void handleCreateAsset(e)} className="add-panel">
              <div className="preset-row">
                {ASSET_TYPES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`chip-btn ${assetType === t ? 'active' : ''}`}
                    onClick={() => setAssetType(t)}
                  >
                    {ASSET_TYPE_LABELS[t]}
                  </button>
                ))}
              </div>
              <div className="draft-grid top-gap">
                <label className="field">
                  <span>자산명</span>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    placeholder="예: 카카오뱅크, 지갑 현금, 카카오페이"
                    value={assetName}
                    onChange={(e) => setAssetName(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>현재 잔액 (원)</span>
                  <input
                    type="number"
                    required
                    min={0}
                    step={1000}
                    placeholder="예: 1500000"
                    value={assetBalance}
                    onChange={(e) => setAssetBalance(e.target.value)}
                  />
                </label>
              </div>
              <label className="field top-gap">
                <span>메모 (선택)</span>
                <input
                  type="text"
                  maxLength={200}
                  placeholder="예: 비상금, 생활비 통장"
                  value={assetMemo}
                  onChange={(e) => setAssetMemo(e.target.value)}
                />
              </label>
              <div className="inline-edit-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setAddingAsset(false)}
                >
                  취소
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={savingAsset}>
                  <Check size={14} />
                  <span>{savingAsset ? '저장 중...' : '자산 등록'}</span>
                </button>
              </div>
            </form>
          )}

          {assets.length === 0 ? (
            <div className="empty-compact">
              등록된 자산이 없습니다. 상단 <strong>추가</strong> 버튼을 눌러 계좌, 현금, 카카오페이
              등을 등록해 보세요.
            </div>
          ) : (
            <ul className="manage-list">
              {assets.map((asset) => {
                const isEditing = editingAssetId === asset.id;
                const checked = selectedAssetIds.includes(asset.id);

                if (isEditing) {
                  return (
                    <li key={asset.id} className="manage-list-item editing">
                      <div className="draft-grid">
                        <label className="field">
                          <span>유형</span>
                          <select
                            value={editAssetForm.type ?? asset.type}
                            onChange={(e) =>
                              setEditAssetForm({
                                ...editAssetForm,
                                type: e.target.value as AssetType,
                              })
                            }
                          >
                            {ASSET_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {ASSET_TYPE_LABELS[t]}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="field">
                          <span>자산명</span>
                          <input
                            type="text"
                            value={editAssetForm.name ?? ''}
                            onChange={(e) =>
                              setEditAssetForm({ ...editAssetForm, name: e.target.value })
                            }
                          />
                        </label>
                        <label className="field">
                          <span>잔액 (원)</span>
                          <input
                            type="number"
                            min={0}
                            value={editAssetForm.balance ?? 0}
                            onChange={(e) =>
                              setEditAssetForm({
                                ...editAssetForm,
                                balance: Number(e.target.value),
                              })
                            }
                          />
                        </label>
                        <label className="field">
                          <span>메모</span>
                          <input
                            type="text"
                            value={editAssetForm.memo ?? ''}
                            onChange={(e) =>
                              setEditAssetForm({ ...editAssetForm, memo: e.target.value })
                            }
                          />
                        </label>
                      </div>
                      <div className="inline-edit-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setEditingAssetId(null)}
                        >
                          취소
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={savingAsset}
                          onClick={() => void saveEditAsset(asset.id)}
                        >
                          <Check size={14} /> 저장
                        </button>
                      </div>
                    </li>
                  );
                }

                return (
                  <li key={asset.id} className="manage-list-item">
                    <div className="manage-item-left">
                      {deletingAssets && (
                        <input
                          type="checkbox"
                          className="item-checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedAssetIds((prev) => [...prev, asset.id]);
                            } else {
                              setSelectedAssetIds((prev) => prev.filter((id) => id !== asset.id));
                            }
                          }}
                        />
                      )}
                      <div>
                        <div className="entry-top">
                          <span className="cat-badge">{ASSET_TYPE_LABELS[asset.type]}</span>
                          <strong className="manage-item-name">{asset.name}</strong>
                        </div>
                        {asset.memo && <p className="manage-item-memo">{asset.memo}</p>}
                      </div>
                    </div>

                    <div className="manage-item-right">
                      <strong className="asset-balance-text">{formatWon(asset.balance)}</strong>
                      {!deletingAssets && (
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => startEditAsset(asset)}
                          aria-label="자산 수정"
                          title="잔액/정보 수정"
                        >
                          <Pencil size={14} />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    );
  }

  // ==================== 2. BUDGET SUB-SCREEN ====================
  if (section === 'budget') {
    const budgetUsagePct =
      settings.monthlyBudget > 0
        ? Math.round((currentMonthExpense / settings.monthlyBudget) * 100)
        : null;
    const remaining = settings.monthlyBudget - currentMonthExpense;

    function handleBudgetSubmit(e: FormEvent) {
      e.preventDefault();
      const numeric = Number(budgetInput.replace(/[^\d]/g, '')) || 0;
      onSaveSettings({
        ...settings,
        monthlyBudget: numeric,
      });
    }

    return (
      <div className="settings-stack">
        <SubHeader title="예산 관리" />

        <section className="card">
          <div className="card-header">
            <div className="card-title-row">
              <Wallet className="icon-accent" size={18} />
              <h2>월 목표 예산</h2>
            </div>
            {settings.monthlyBudget > 0 && (
              <span className="badge-pill">{formatWon(settings.monthlyBudget)}</span>
            )}
          </div>

          <form onSubmit={handleBudgetSubmit} className="setting-form">
            <div className="setting-input-row">
              <input
                type="number"
                min={0}
                step={10000}
                placeholder="예: 1500000 (0이면 미설정)"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
              />
              <button type="submit" className="btn btn-primary btn-sm">
                <Check size={14} />
                <span>저장</span>
              </button>
            </div>
            <div className="preset-row">
              {BUDGET_PRESETS.map((val) => (
                <button
                  key={val}
                  type="button"
                  className={`chip-btn ${settings.monthlyBudget === val ? 'active' : ''}`}
                  onClick={() => {
                    setBudgetInput(String(val));
                    onSaveSettings({ ...settings, monthlyBudget: val });
                  }}
                >
                  {val / 10_000}만원
                </button>
              ))}
              {settings.monthlyBudget > 0 && (
                <button
                  type="button"
                  className="chip-btn"
                  onClick={() => {
                    setBudgetInput('');
                    onSaveSettings({ ...settings, monthlyBudget: 0 });
                  }}
                >
                  예산 해제
                </button>
              )}
            </div>
          </form>
        </section>

        {budgetUsagePct !== null && (
          <section className="card">
            <div className="card-header">
              <h2>이번 달 예산 현황</h2>
              <strong className={budgetUsagePct > 100 ? 'expense' : 'income'}>
                {budgetUsagePct}% 사용
              </strong>
            </div>
            <div className="bar-track">
              <div
                className="bar-fill"
                style={{
                  width: `${Math.min(budgetUsagePct, 100)}%`,
                  background: budgetUsagePct > 100 ? 'var(--expense)' : undefined,
                }}
              />
            </div>
            <dl className="status-dl top-gap">
              <div>
                <dt>월 목표 예산</dt>
                <dd>{formatWon(settings.monthlyBudget)}</dd>
              </div>
              <div>
                <dt>이번 달 지출</dt>
                <dd className="expense">{formatWon(currentMonthExpense)}</dd>
              </div>
              <div>
                <dt>{remaining >= 0 ? '남은 예산' : '초과 금액'}</dt>
                <dd className={remaining >= 0 ? 'income' : 'expense'}>
                  {formatWon(Math.abs(remaining))}
                </dd>
              </div>
            </dl>
          </section>
        )}
      </div>
    );
  }

  // ==================== 3. PAYMENT METHODS SUB-SCREEN ====================
  if (section === 'payments') {
    function handleAddPaymentSubmit(e: FormEvent) {
      e.preventDefault();
      const trimmed = newPayment.trim();
      if (!trimmed) return;
      onAddPaymentMethod(trimmed);
      setNewPayment('');
      setAddingPayment(false);
    }

    function confirmDeletePayments() {
      if (selectedPayments.length === 0) return;
      if (selectedPayments.length >= settings.paymentMethods.length) {
        window.alert('최소 1개의 결제수단은 남겨두어야 합니다.');
        return;
      }
      if (!window.confirm(`선택한 결제수단 ${selectedPayments.length}개를 삭제할까요?`)) return;
      onRemovePaymentMethods(selectedPayments);
      setSelectedPayments([]);
      setDeletingPayments(false);
    }

    return (
      <div className="settings-stack">
        <SubHeader title="결제수단 관리" />

        {/* Dedicated Default Payment Selector */}
        <section className="card">
          <div className="card-header">
            <h2>기본 결제수단</h2>
            <span className="hint-text">입력 시 기본으로 선택됨</span>
          </div>
          <label className="field">
            <select
              value={settings.defaultPaymentMethod}
              onChange={(e) =>
                onSaveSettings({ ...settings, defaultPaymentMethod: e.target.value })
              }
            >
              {settings.paymentMethods.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </label>
        </section>

        {/* Payment Method List with Separate Add & Delete Buttons */}
        <section className="card">
          <div className="manage-toolbar">
            <h3>결제수단 목록 ({settings.paymentMethods.length})</h3>
            <div className="manage-toolbar-actions">
              {!deletingPayments ? (
                <>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setAddingPayment((prev) => !prev)}
                  >
                    <Plus size={14} />
                    <span>추가</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={settings.paymentMethods.length <= 1}
                    onClick={() => {
                      setAddingPayment(false);
                      setDeletingPayments(true);
                      setSelectedPayments([]);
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
                    disabled={selectedPayments.length === 0}
                    onClick={confirmDeletePayments}
                  >
                    선택 삭제 ({selectedPayments.length})
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setDeletingPayments(false);
                      setSelectedPayments([]);
                    }}
                  >
                    완료
                  </button>
                </>
              )}
            </div>
          </div>

          {addingPayment && (
            <form onSubmit={handleAddPaymentSubmit} className="add-panel">
              <div className="setting-input-row">
                <input
                  type="text"
                  autoFocus
                  maxLength={25}
                  placeholder="새 결제수단 (예: 현대카드, 카카오페이)"
                  value={newPayment}
                  onChange={(e) => setNewPayment(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm" disabled={!newPayment.trim()}>
                  저장
                </button>
              </div>
            </form>
          )}

          <ul className="manage-list">
            {settings.paymentMethods.map((method) => {
              const isDefault = settings.defaultPaymentMethod === method;
              const checked = selectedPayments.includes(method);
              return (
                <li key={method} className="manage-list-item">
                  <div className="manage-item-left">
                    {deletingPayments && (
                      <input
                        type="checkbox"
                        className="item-checkbox"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedPayments((prev) => [...prev, method]);
                          } else {
                            setSelectedPayments((prev) => prev.filter((m) => m !== method));
                          }
                        }}
                      />
                    )}
                    <strong className="manage-item-name">{method}</strong>
                  </div>
                  {isDefault && <span className="badge-pill">기본</span>}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    );
  }

  // ==================== 4. CATEGORIES SUB-SCREEN ====================
  if (section === 'categories') {
    const activeCategories =
      catTab === 'EXPENSE' ? settings.expenseCategories : settings.incomeCategories;

    function switchCatTab(nextTab: TransactionType) {
      setCatTab(nextTab);
      setAddingCategory(false);
      setDeletingCategories(false);
      setSelectedCategories([]);
    }

    function handleAddCategorySubmit(e: FormEvent) {
      e.preventDefault();
      const trimmed = newCategory.trim();
      if (!trimmed) return;
      onAddCategory(catTab, trimmed);
      setNewCategory('');
      setAddingCategory(false);
    }

    function confirmDeleteCategories() {
      if (selectedCategories.length === 0) return;
      if (selectedCategories.length >= activeCategories.length) {
        window.alert('최소 1개의 카테고리는 남겨두어야 합니다.');
        return;
      }
      if (!window.confirm(`선택한 카테고리 ${selectedCategories.length}개를 삭제할까요?`)) return;
      onRemoveCategories(catTab, selectedCategories);
      setSelectedCategories([]);
      setDeletingCategories(false);
    }

    return (
      <div className="settings-stack">
        <SubHeader title="카테고리 관리" />

        <section className="card">
          <div className="segmented-control two-col">
            <button
              type="button"
              className={`seg-btn ${catTab === 'EXPENSE' ? 'active' : ''}`}
              onClick={() => switchCatTab('EXPENSE')}
            >
              지출 ({settings.expenseCategories.length})
            </button>
            <button
              type="button"
              className={`seg-btn ${catTab === 'INCOME' ? 'active' : ''}`}
              onClick={() => switchCatTab('INCOME')}
            >
              수입 ({settings.incomeCategories.length})
            </button>
          </div>

          <div className="manage-toolbar top-gap">
            <h3>{catTab === 'EXPENSE' ? '지출 카테고리' : '수입 카테고리'}</h3>
            <div className="manage-toolbar-actions">
              {!deletingCategories ? (
                <>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setAddingCategory((prev) => !prev)}
                  >
                    <Plus size={14} />
                    <span>추가</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={activeCategories.length <= 1}
                    onClick={() => {
                      setAddingCategory(false);
                      setDeletingCategories(true);
                      setSelectedCategories([]);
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
                    disabled={selectedCategories.length === 0}
                    onClick={confirmDeleteCategories}
                  >
                    선택 삭제 ({selectedCategories.length})
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setDeletingCategories(false);
                      setSelectedCategories([]);
                    }}
                  >
                    완료
                  </button>
                </>
              )}
            </div>
          </div>

          {addingCategory && (
            <form onSubmit={handleAddCategorySubmit} className="add-panel">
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
              const checked = selectedCategories.includes(cat);
              return (
                <li key={cat} className="manage-list-item">
                  <div className="manage-item-left">
                    {deletingCategories && (
                      <input
                        type="checkbox"
                        className="item-checkbox"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedCategories((prev) => [...prev, cat]);
                          } else {
                            setSelectedCategories((prev) => prev.filter((c) => c !== cat));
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
      </div>
    );
  }

  // ==================== 5. INPUT HISTORY SUB-SCREEN ====================
  if (section === 'history') {
    return (
      <div className="settings-stack">
        <SubHeader title="입력 기록" />

        <section className="card">
          <div className="card-header">
            <h2>대화 입력 기록 ({inputHistory.length})</h2>
            {inputHistory.length > 0 && (
              <button type="button" className="text-btn danger" onClick={onClearHistory}>
                전체 삭제
              </button>
            )}
          </div>

          {inputHistory.length === 0 ? (
            <div className="empty-compact">아직 저장된 대화 입력 기록이 없습니다.</div>
          ) : (
            <ul className="history-list full">
              {inputHistory.map((item) => (
                <li key={item.id} className="history-item">
                  <div className="history-top">
                    <span className="history-time">{formatHistoryTime(item.createdAt)}</span>
                    <div className="history-amounts">
                      {item.totalIncome > 0 && (
                        <span className="income">+{formatWon(item.totalIncome)}</span>
                      )}
                      {item.totalExpense > 0 && (
                        <span className="expense">-{formatWon(item.totalExpense)}</span>
                      )}
                    </div>
                  </div>
                  <p className="history-raw">“{item.rawInput}”</p>
                  <div className="history-bottom">
                    <div className="history-tags">
                      {item.itemsSummary.slice(0, 4).map((label, i) => (
                        <span key={i} className="history-chip">
                          {label}
                        </span>
                      ))}
                      {item.itemsSummary.length > 4 && (
                        <span className="history-chip">+{item.itemsSummary.length - 4}</span>
                      )}
                    </div>
                    <div className="history-actions">
                      <button
                        type="button"
                        className="text-btn"
                        onClick={() => onReuseHistory(item.rawInput)}
                      >
                        다시 입력
                      </button>
                      <button
                        type="button"
                        className="icon-btn danger"
                        onClick={() => onDeleteHistoryItem(item.id)}
                        aria-label="기록 삭제"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    );
  }

  // ==================== 0. MORE MAIN MENU ====================
  return (
    <div className="settings-stack">
      <header className="section-title-block">
        <h2>더보기</h2>
        <p>자산·예산·분류 설정과 입력 기록을 관리합니다.</p>
      </header>

      {/* Finance Menu Group */}
      <section className="card menu-card">
        <button
          type="button"
          className="menu-row"
          onClick={() => onChangeSection('assets')}
        >
          <div className="menu-row-left">
            <span className="menu-icon blue">
              <Landmark size={18} />
            </span>
            <div className="menu-text">
              <strong>자산</strong>
              <span>계좌, 현금, 카카오페이 등 보유 현금성 자산</span>
            </div>
          </div>
          <div className="menu-row-right">
            <span className="menu-value">
              {assetOverview && assetOverview.assetCount > 0
                ? formatWon(assetOverview.totalBalance)
                : '등록'}
            </span>
            <ChevronRight size={17} />
          </div>
        </button>

        <div className="menu-divider" />

        <button
          type="button"
          className="menu-row"
          onClick={() => onChangeSection('budget')}
        >
          <div className="menu-row-left">
            <span className="menu-icon green">
              <Wallet size={18} />
            </span>
            <div className="menu-text">
              <strong>예산</strong>
              <span>월 목표 지출 예산 설정 및 현황</span>
            </div>
          </div>
          <div className="menu-row-right">
            <span className="menu-value">
              {settings.monthlyBudget > 0 ? formatWon(settings.monthlyBudget) : '미설정'}
            </span>
            <ChevronRight size={17} />
          </div>
        </button>
      </section>

      {/* Classification & History Menu Group */}
      <section className="card menu-card">
        <button
          type="button"
          className="menu-row"
          onClick={() => onChangeSection('payments')}
        >
          <div className="menu-row-left">
            <span className="menu-icon slate">
              <CreditCard size={18} />
            </span>
            <div className="menu-text">
              <strong>결제수단 관리</strong>
              <span>기본 결제수단 지정 · 추가 · 삭제</span>
            </div>
          </div>
          <div className="menu-row-right">
            <span className="menu-value">{settings.defaultPaymentMethod}</span>
            <ChevronRight size={17} />
          </div>
        </button>

        <div className="menu-divider" />

        <button
          type="button"
          className="menu-row"
          onClick={() => onChangeSection('categories')}
        >
          <div className="menu-row-left">
            <span className="menu-icon purple">
              <Tag size={18} />
            </span>
            <div className="menu-text">
              <strong>카테고리 관리</strong>
              <span>지출 / 수입 분류 추가 · 삭제</span>
            </div>
          </div>
          <div className="menu-row-right">
            <span className="menu-value">
              {settings.expenseCategories.length + settings.incomeCategories.length}개
            </span>
            <ChevronRight size={17} />
          </div>
        </button>

        <div className="menu-divider" />

        <button
          type="button"
          className="menu-row"
          onClick={() => onChangeSection('history')}
        >
          <div className="menu-row-left">
            <span className="menu-icon amber">
              <History size={18} />
            </span>
            <div className="menu-text">
              <strong>입력 기록</strong>
              <span>대화형으로 입력한 원문 및 저장 이력</span>
            </div>
          </div>
          <div className="menu-row-right">
            <span className="menu-value">{inputHistory.length}건</span>
            <ChevronRight size={17} />
          </div>
        </button>
      </section>

      {/* Display & Draft */}
      <section className="card">
        <div className="setting-row">
          <div className="setting-row-info">
            <div className="card-title-row">
              {settings.darkMode ? <Moon size={17} /> : <Sun size={17} />}
              <strong>다크 모드</strong>
            </div>
            <span>어두운 화면 테마를 사용합니다</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.darkMode}
            className={`toggle-switch ${settings.darkMode ? 'on' : ''}`}
            onClick={() => onSaveSettings({ ...settings, darkMode: !settings.darkMode })}
          >
            <span className="toggle-knob" />
          </button>
        </div>

        <div className="setting-divider" />

        <div className="setting-row">
          <div className="setting-row-info">
            <strong>임시 저장된 입력 내용</strong>
            <span>
              {hasDraft
                ? '팝업에 작성 중인 입력 초안이 저장되어 있습니다'
                : '임시 저장된 입력 내용이 없습니다'}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={!hasDraft}
            onClick={onClearDraft}
          >
            <Trash2 size={14} />
            <span>비우기</span>
          </button>
        </div>
      </section>

      {/* Server & AI Usage Status */}
      <section className="card">
        <div className="card-header">
          <div className="card-title-row">
            <Server className="icon-accent" size={17} />
            <h2>서버 &amp; AI 사용량</h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onRefreshHealth}
            disabled={checkingHealth}
            aria-label="연결 상태 새로고침"
          >
            <RefreshCw size={15} className={checkingHealth ? 'spin' : ''} />
          </button>
        </div>

        <dl className="status-dl">
          <div>
            <dt>백엔드 상태</dt>
            <dd className={health?.status === 'UP' ? 'income' : 'expense'}>
              {health?.status === 'UP' ? '정상 연결 (UP)' : '연결 안 됨'}
            </dd>
          </div>
          <div>
            <dt>사용 중인 모델</dt>
            <dd>{health?.geminiModel ?? '-'}</dd>
          </div>
          <div>
            <dt>오늘 사용량 (앱 기준)</dt>
            <dd>
              {health
                ? `${health.dailyUsed}회 사용 · 남은 추정 ${health.dailyRemaining.toLocaleString('ko-KR')}/${health.dailyLimit.toLocaleString('ko-KR')}`
                : '-'}
            </dd>
          </div>
          <div>
            <dt>오늘 누적 토큰 (Google 응답)</dt>
            <dd>{health ? `${health.dailyTokens.toLocaleString('ko-KR')} tokens` : '-'}</dd>
          </div>
        </dl>
      </section>

      {/* App Info */}
      <section className="card app-info-card">
        <div className="setting-row">
          <div className="setting-row-info">
            <strong>AI-ledger</strong>
            <span>v0.6.0 · LLM 대화형 가계부</span>
          </div>
          <a
            href="https://github.com/wooseok94/AI-ledger"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary btn-sm"
          >
            <span>GitHub</span>
            <ExternalLink size={13} />
          </a>
        </div>
      </section>
    </div>
  );
}
