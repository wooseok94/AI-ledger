import { useState, type FormEvent } from 'react';
import { Check, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  ASSET_TYPE_LABELS,
  type Asset,
  type AssetOverview,
  type AssetType,
  type CreateAssetPayload,
  type UpdateAssetPayload,
} from '../types/ledger';
import { formatWon } from '../utils/format';

interface AssetsViewProps {
  assetOverview: AssetOverview | null;
  onCreateAsset: (payload: CreateAssetPayload) => Promise<boolean>;
  onUpdateAsset: (id: number, payload: UpdateAssetPayload) => Promise<boolean>;
  onDeleteAssets: (ids: number[]) => Promise<void>;
}

const ASSET_TYPES: AssetType[] = ['BANK', 'CASH', 'PAY', 'SAVINGS', 'OTHER'];

export function AssetsView({
  assetOverview,
  onCreateAsset,
  onUpdateAsset,
  onDeleteAssets,
}: AssetsViewProps) {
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
      <section className="asset-hero" aria-label="총 보유 자산">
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
