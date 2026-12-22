import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Pencil,
  Plus,
  Settings,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { ledgerApi } from '../api/ledgerApi';
import {
  ASSET_TYPE_LABELS,
  type Asset,
  type AssetBalanceHistory,
  type AssetOverview,
  type AssetTimeline,
  type AssetType,
  type CreateAssetPayload,
  type LedgerEntry,
  type UpdateAssetPayload,
} from '../types/ledger';
import { formatKoreanDate, formatWon } from '../utils/format';

interface AssetsViewProps {
  assetOverview: AssetOverview | null;
  onCreateAsset: (payload: CreateAssetPayload) => Promise<Asset | null>;
  onUpdateAsset: (id: number, payload: UpdateAssetPayload) => Promise<Asset | null>;
  onDeleteAssets: (ids: number[]) => Promise<void>;
}

type AssetViewMode = 'overview' | 'detail' | 'manage';
type TimelineFilter = 'ALL' | 'TRANSACTIONS' | 'ADJUSTMENTS';

const ASSET_TYPES: AssetType[] = ['DEPOSIT', 'SAVINGS', 'CASH', 'PAY', 'OTHER'];

type TimelineRow =
  | { kind: 'TX'; sortKey: string; tx: LedgerEntry }
  | { kind: 'ADJ'; sortKey: string; adj: AssetBalanceHistory };

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${m}월 ${d}일 ${hh}:${mm}`;
}

function previewLinkedPayment(type: AssetType, name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return null;
  if (type === 'DEPOSIT') return `계좌이체 - ${trimmed}`;
  if (type === 'PAY') return `페이결제(이체) - ${trimmed}`;
  return null;
}

export function AssetsView({
  assetOverview,
  onCreateAsset,
  onUpdateAsset,
  onDeleteAssets,
}: AssetsViewProps) {
  const [mode, setMode] = useState<AssetViewMode>('overview');
  const [togglingId, setTogglingId] = useState<number | null>(null);

  // Detail state
  const [selectedAssetId, setSelectedAssetId] = useState<number | null>(null);
  const [timeline, setTimeline] = useState<AssetTimeline | null>(null);
  const [loadingTimeline, setLoadingTimeline] = useState(false);
  const [timelineFilter, setTimelineFilter] = useState<TimelineFilter>('ALL');

  // Manage state
  const [addingAsset, setAddingAsset] = useState(false);
  const [assetType, setAssetType] = useState<AssetType>('DEPOSIT');
  const [assetName, setAssetName] = useState('');
  const [assetBalance, setAssetBalance] = useState('');
  const [assetMemo, setAssetMemo] = useState('');
  const [savingAsset, setSavingAsset] = useState(false);
  const [editingAssetId, setEditingAssetId] = useState<number | null>(null);
  const [editingOriginalBalance, setEditingOriginalBalance] = useState<number>(0);
  const [editAssetForm, setEditAssetForm] = useState<UpdateAssetPayload>({});
  const [deletingAssets, setDeletingAssets] = useState(false);
  const [selectedAssetIds, setSelectedAssetIds] = useState<number[]>([]);

  const assets = assetOverview?.assets ?? [];
  const totalBalance = assetOverview?.totalBalance ?? 0;
  const includedCount = assetOverview?.includedCount ?? 0;

  const loadTimeline = useCallback(async (id: number) => {
    setLoadingTimeline(true);
    try {
      const data = await ledgerApi.getAssetTimeline(id);
      setTimeline(data);
    } catch {
      setTimeline(null);
    } finally {
      setLoadingTimeline(false);
    }
  }, []);

  useEffect(() => {
    if (mode === 'detail' && selectedAssetId !== null) {
      void loadTimeline(selectedAssetId);
    }
  }, [mode, selectedAssetId, loadTimeline]);

  async function handleToggleInclude(asset: Asset) {
    if (togglingId === asset.id) return;
    setTogglingId(asset.id);
    try {
      await onUpdateAsset(asset.id, { includedInTotal: !asset.includedInTotal });
    } finally {
      setTogglingId(null);
    }
  }

  function openDetail(assetId: number) {
    setSelectedAssetId(assetId);
    setTimelineFilter('ALL');
    setMode('detail');
  }

  function openManage() {
    setAddingAsset(false);
    setEditingAssetId(null);
    setDeletingAssets(false);
    setSelectedAssetIds([]);
    setMode('manage');
  }

  // ==================== STEP 2: ASSET DETAIL SCREEN ====================
  if (mode === 'detail') {
    const activeAsset =
      timeline?.asset ?? assets.find((a) => a.id === selectedAssetId) ?? null;

    const txRows: TimelineRow[] = (timeline?.transactions ?? []).map((tx) => ({
      kind: 'TX',
      sortKey: `${tx.transactionDate}T${tx.createdAt.split('T')[1] ?? '00:00:00'}`,
      tx,
    }));

    const adjRows: TimelineRow[] = (timeline?.balanceHistories ?? []).map((adj) => ({
      kind: 'ADJ',
      sortKey: adj.createdAt,
      adj,
    }));

    const mergedRows: TimelineRow[] =
      timelineFilter === 'TRANSACTIONS'
        ? txRows
        : timelineFilter === 'ADJUSTMENTS'
          ? adjRows
          : [...txRows, ...adjRows].sort((a, b) => b.sortKey.localeCompare(a.sortKey));

    return (
      <div className="settings-stack">
        <div className="sub-header">
          <button type="button" className="back-btn" onClick={() => setMode('overview')}>
            <ChevronLeft size={18} />
            <span>자산</span>
          </button>
          <h2>{activeAsset?.name ?? '자산 상세'}</h2>
          <div className="sub-header-spacer" />
        </div>

        {activeAsset && (
          <section className="asset-hero">
            <div className="finance-hero-top">
              <span className="hero-kicker">{ASSET_TYPE_LABELS[activeAsset.type]}</span>
              {activeAsset.linkedPaymentMethod && (
                <span className="hero-count">{activeAsset.linkedPaymentMethod}</span>
              )}
            </div>
            <strong className="asset-hero-value">{formatWon(activeAsset.balance)}</strong>
            {activeAsset.memo && <p className="asset-hero-memo">{activeAsset.memo}</p>}

            <div className="hero-split top-gap">
              <div className="hero-metric">
                <span className="hero-metric-label">연동 수입</span>
                <strong>{formatWon(timeline?.totalIncome ?? 0)}</strong>
              </div>
              <div className="hero-divider" />
              <div className="hero-metric">
                <span className="hero-metric-label">연동 지출</span>
                <strong>{formatWon(timeline?.totalExpense ?? 0)}</strong>
              </div>
            </div>
          </section>
        )}

        <section className="card">
          <div className="segmented-control" role="tablist" aria-label="자산 내역 필터">
            <button
              type="button"
              className={`seg-btn ${timelineFilter === 'ALL' ? 'active' : ''}`}
              onClick={() => setTimelineFilter('ALL')}
            >
              전체 ({txRows.length + adjRows.length})
            </button>
            <button
              type="button"
              className={`seg-btn ${timelineFilter === 'TRANSACTIONS' ? 'active' : ''}`}
              onClick={() => setTimelineFilter('TRANSACTIONS')}
            >
              수입·지출 ({txRows.length})
            </button>
            <button
              type="button"
              className={`seg-btn ${timelineFilter === 'ADJUSTMENTS' ? 'active' : ''}`}
              onClick={() => setTimelineFilter('ADJUSTMENTS')}
            >
              잔액 수정 ({adjRows.length})
            </button>
          </div>

          {loadingTimeline ? (
            <div className="empty-compact">내역을 불러오는 중...</div>
          ) : mergedRows.length === 0 ? (
            <div className="empty-compact">
              {timelineFilter === 'ADJUSTMENTS'
                ? '잔액 수정 기록이 없습니다.'
                : '연결된 수입·지출 내역이 없습니다.'}
            </div>
          ) : (
            <ul className="timeline-list top-gap">
              {mergedRows.map((row) => {
                if (row.kind === 'TX') {
                  const tx = row.tx;
                  return (
                    <li key={`tx-${tx.id}`} className="timeline-item">
                      <div className="entry-main">
                        <div className="entry-top">
                          <span className="cat-badge">{tx.category}</span>
                          <strong className="entry-title">{tx.item}</strong>
                        </div>
                        <div className="entry-sub">
                          <span>{formatKoreanDate(tx.transactionDate)}</span>
                          <span>&middot;</span>
                          <span>{tx.paymentMethod}</span>
                        </div>
                      </div>
                      <strong
                        className={`entry-amount ${tx.type === 'INCOME' ? 'income' : 'expense'}`}
                      >
                        {tx.type === 'INCOME' ? '+' : '-'}
                        {formatWon(tx.amount)}
                      </strong>
                    </li>
                  );
                }

                const adj = row.adj;
                const isUp = adj.diffAmount >= 0;
                return (
                  <li key={`adj-${adj.id}`} className="timeline-item adjustment">
                    <div className="entry-main">
                      <div className="entry-top">
                        <span className="adj-badge">
                          <SlidersHorizontal size={11} />
                          <span>잔액 수정</span>
                        </span>
                        <span className="adj-flow">
                          {formatWon(adj.previousBalance)}
                          <ArrowRight size={12} />
                          <strong>{formatWon(adj.newBalance)}</strong>
                        </span>
                      </div>
                      <div className="entry-sub">
                        <span>{formatTimestamp(adj.createdAt)}</span>
                        {adj.reason && (
                          <>
                            <span>&middot;</span>
                            <span>{adj.reason}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <strong className={`entry-amount ${isUp ? 'income' : 'expense'}`}>
                      {isUp ? '+' : ''}
                      {formatWon(adj.diffAmount)}
                    </strong>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    );
  }

  // ==================== STEP 3: ASSET MANAGE SCREEN ====================
  if (mode === 'manage') {
    const linkedPreview = previewLinkedPayment(assetType, assetName);

    async function handleCreateAsset(e: FormEvent) {
      e.preventDefault();
      const trimmedName = assetName.trim();
      const numericBalance = Number(assetBalance.replace(/[^\d]/g, ''));
      if (!trimmedName || Number.isNaN(numericBalance) || numericBalance < 0) return;

      setSavingAsset(true);
      const created = await onCreateAsset({
        type: assetType,
        name: trimmedName,
        balance: numericBalance,
        includedInTotal: true,
        memo: assetMemo.trim() || undefined,
      });
      setSavingAsset(false);
      if (created) {
        setAssetName('');
        setAssetBalance('');
        setAssetMemo('');
        setAddingAsset(false);
      }
    }

    function startEditAsset(asset: Asset) {
      setEditingAssetId(asset.id);
      setEditingOriginalBalance(asset.balance);
      setEditAssetForm({
        type: asset.type,
        name: asset.name,
        balance: asset.balance,
        memo: asset.memo ?? '',
        adjustmentReason: '',
      });
    }

    async function saveEditAsset(id: number) {
      setSavingAsset(true);
      const updated = await onUpdateAsset(id, editAssetForm);
      setSavingAsset(false);
      if (updated) {
        setEditingAssetId(null);
      }
    }

    async function confirmDeleteAssets() {
      if (selectedAssetIds.length === 0) return;
      if (
        !window.confirm(
          `선택한 자산 ${selectedAssetIds.length}건을 삭제할까요?\n(기존 가계부 거래 내역과 결제수단은 그대로 유지됩니다.)`
        )
      ) {
        return;
      }
      await onDeleteAssets(selectedAssetIds);
      setSelectedAssetIds([]);
      setDeletingAssets(false);
    }

    return (
      <div className="settings-stack">
        <div className="sub-header">
          <button type="button" className="back-btn" onClick={() => setMode('overview')}>
            <ChevronLeft size={18} />
            <span>자산</span>
          </button>
          <h2>자산 관리</h2>
          <div className="sub-header-spacer" />
        </div>

        <section className="card">
          <div className="manage-toolbar">
            <h3>보유 자산 ({assets.length})</h3>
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
                    placeholder="예: 카카오뱅크, 카카오페이, 지갑 현금"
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
                  placeholder="예: 생활비 계좌, 비상금"
                  value={assetMemo}
                  onChange={(e) => setAssetMemo(e.target.value)}
                />
              </label>

              {linkedPreview && (
                <p className="linked-hint">
                  <CreditCard size={13} />
                  <span>
                    등록 시 결제수단에 <strong>{linkedPreview}</strong> 자동 추가
                  </span>
                </p>
              )}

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
              등록된 자산이 없습니다. 상단 <strong>추가</strong> 버튼을 눌러 예금, 적금, 현금, 페이
              계좌 등을 등록해 보세요.
            </div>
          ) : (
            <ul className="manage-list">
              {assets.map((asset) => {
                const isEditing = editingAssetId === asset.id;
                const checked = selectedAssetIds.includes(asset.id);

                if (isEditing) {
                  const balanceChanged =
                    editAssetForm.balance !== undefined &&
                    editAssetForm.balance !== editingOriginalBalance;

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

                      {balanceChanged && (
                        <label className="field top-gap">
                          <span>잔액 수정 사유 (선택 · 상세 내역에 기록됨)</span>
                          <input
                            type="text"
                            maxLength={200}
                            placeholder="예: 실제 통장 잔액 맞춤, 이자 입금 반영"
                            value={editAssetForm.adjustmentReason ?? ''}
                            onChange={(e) =>
                              setEditAssetForm({
                                ...editAssetForm,
                                adjustmentReason: e.target.value,
                              })
                            }
                          />
                        </label>
                      )}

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

  // ==================== STEP 1: ASSET OVERVIEW SCREEN ====================
  const includedAssets = assets.filter((a) => a.includedInTotal);
  const byType = ASSET_TYPES.map((type) => ({
    type,
    label: ASSET_TYPE_LABELS[type],
    total: includedAssets.filter((a) => a.type === type).reduce((sum, a) => sum + a.balance, 0),
  })).filter((g) => g.total > 0);

  return (
    <div className="settings-stack">
      <section className="asset-hero" aria-label="총 보유 자산">
        <div className="asset-hero-header">
          <span className="asset-hero-label">
            총 보유 자산 ({includedCount}/{assets.length}개 선택)
          </span>
          <button
            type="button"
            className="hero-settings-btn"
            onClick={openManage}
            aria-label="자산 관리 설정"
            title="자산 추가 · 수정 · 삭제"
          >
            <Settings size={17} />
          </button>
        </div>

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
        <div className="card-header">
          <h2>보유 자산 목록</h2>
          <span className="hint-text">체크한 항목만 합산 · 터치 시 내역</span>
        </div>

        {assets.length === 0 ? (
          <div className="empty-compact">
            등록된 자산이 없습니다. 상단 <strong>⚙️</strong> 버튼을 눌러 자산을 등록해 보세요.
          </div>
        ) : (
          <ul className="manage-list">
            {assets.map((asset) => (
              <li
                key={asset.id}
                className={`manage-list-item asset-overview-row ${
                  asset.includedInTotal ? '' : 'excluded'
                }`}
              >
                <input
                  type="checkbox"
                  className="asset-include-checkbox"
                  checked={asset.includedInTotal}
                  disabled={togglingId === asset.id}
                  aria-label={`${asset.name} 보유 자산 합산 포함`}
                  onChange={() => void handleToggleInclude(asset)}
                />

                <button
                  type="button"
                  className="asset-row-btn"
                  onClick={() => openDetail(asset.id)}
                >
                  <div className="asset-row-info">
                    <div className="entry-top">
                      <span className="cat-badge">{ASSET_TYPE_LABELS[asset.type]}</span>
                      <strong className="manage-item-name">{asset.name}</strong>
                    </div>
                    {asset.memo && <p className="manage-item-memo">{asset.memo}</p>}
                  </div>

                  <div className="asset-row-right">
                    <strong className="asset-balance-text">{formatWon(asset.balance)}</strong>
                    <ChevronRight size={15} className="row-chevron" />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
