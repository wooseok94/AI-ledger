import { useState, type FormEvent } from 'react';
import { Check, CreditCard, Pencil, Plus, Trash2, X } from 'lucide-react';
import { BottomSheet } from '../ui/BottomSheet';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { SubHeader } from '../ui/SubHeader';
import {
  ASSET_TYPE_LABELS,
  type Asset,
  type AssetOverview,
  type AssetType,
  type CreateAssetPayload,
  type UpdateAssetPayload,
} from '../../types/ledger';
import { formatNumberInput, formatWon, parseNumberInput } from '../../utils/format';

interface AssetsManageSectionProps {
  assetOverview: AssetOverview | null;
  onBack: () => void;
  onCreateAsset: (payload: CreateAssetPayload) => Promise<Asset | null>;
  onUpdateAsset: (id: number, payload: UpdateAssetPayload) => Promise<Asset | null>;
  onDeleteAssets: (ids: number[]) => Promise<void>;
}

const ASSET_TYPES: AssetType[] = ['DEPOSIT', 'SAVINGS', 'CASH', 'PAY', 'OTHER'];

function previewLinkedAssetPayment(type: AssetType, name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return null;
  if (type === 'DEPOSIT') return `계좌이체 - ${trimmed}`;
  if (type === 'PAY') return `페이결제(이체) - ${trimmed}`;
  return null;
}

export function AssetsManageSection({
  assetOverview,
  onBack,
  onCreateAsset,
  onUpdateAsset,
  onDeleteAssets,
}: AssetsManageSectionProps) {
  const [addingAsset, setAddingAsset] = useState(false);
  const [assetType, setAssetType] = useState<AssetType>('DEPOSIT');
  const [assetName, setAssetName] = useState('');
  const [assetBalance, setAssetBalance] = useState('');
  const [assetMemo, setAssetMemo] = useState('');
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [balanceEditable, setBalanceEditable] = useState(false);
  const [editForm, setEditForm] = useState<UpdateAssetPayload>({});

  const [deletingMode, setDeletingMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const assets = assetOverview?.assets ?? [];
  const linkedPreview = previewLinkedAssetPayment(assetType, assetName);
  const deletableAssets = assets.filter((a) => !(a.type === 'CASH' && a.name === '현금'));

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    const trimmedName = assetName.trim();
    const numericBalance = parseNumberInput(assetBalance);
    if (!trimmedName || numericBalance < 0) return;

    setSaving(true);
    const created = await onCreateAsset({
      type: assetType,
      name: trimmedName,
      balance: numericBalance,
      includedInTotal: true,
      memo: assetMemo.trim() || undefined,
    });
    setSaving(false);
    if (created) {
      setAssetName('');
      setAssetBalance('');
      setAssetMemo('');
      setAddingAsset(false);
    }
  }

  function startEdit(asset: Asset) {
    setEditingId(asset.id);
    setBalanceEditable(false);
    setEditForm({
      type: asset.type,
      name: asset.name,
      balance: asset.balance,
      memo: asset.memo ?? '',
      adjustmentReason: '',
    });
  }

  async function saveEdit(asset: Asset) {
    setSaving(true);
    const payload: UpdateAssetPayload = {
      type: editForm.type,
      name: editForm.name,
      memo: editForm.memo,
    };
    if (balanceEditable) {
      payload.balance = editForm.balance;
      payload.adjustmentReason = editForm.adjustmentReason;
    }
    const updated = await onUpdateAsset(asset.id, payload);
    setSaving(false);
    if (updated) {
      setEditingId(null);
      setBalanceEditable(false);
    }
  }

  return (
    <div className="settings-stack">
      <SubHeader title="자산 관리" onBack={onBack} />

      <section className="card">
        <div className="manage-toolbar">
          <h3>보유 자산 ({assets.length})</h3>
          <div className="manage-toolbar-actions">
            {!deletingMode ? (
              <>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setAddingAsset(true);
                    setEditingId(null);
                    setBalanceEditable(false);
                  }}
                >
                  <Plus size={14} />
                  <span>추가</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={deletableAssets.length === 0}
                  onClick={() => {
                    setAddingAsset(false);
                    setEditingId(null);
                    setBalanceEditable(false);
                    setDeletingMode(true);
                    setSelectedIds([]);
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
                  disabled={selectedIds.length === 0}
                  onClick={() => setConfirmDeleteOpen(true)}
                >
                  선택 삭제 ({selectedIds.length})
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setDeletingMode(false);
                    setSelectedIds([]);
                  }}
                >
                  완료
                </button>
              </>
            )}
          </div>
        </div>

        {assets.length === 0 ? (
          <div className="empty-compact">
            등록된 자산이 없습니다. 상단 <strong>추가</strong> 버튼을 눌러 등록해 보세요.
          </div>
        ) : (
          <ul className="manage-list">
            {assets.map((asset) => {
              const isEditing = editingId === asset.id;
              const isDefaultCash = asset.type === 'CASH' && asset.name === '현금';
              const checked = selectedIds.includes(asset.id);

              if (isEditing) {
                return (
                  <li key={asset.id} className="manage-list-item editing">
                    <div className="draft-grid">
                      <label className="field">
                        <span>유형</span>
                        <select
                          value={editForm.type ?? asset.type}
                          disabled={isDefaultCash}
                          onChange={(e) =>
                            setEditForm({ ...editForm, type: e.target.value as AssetType })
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
                          disabled={isDefaultCash}
                          value={editForm.name ?? ''}
                          onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        />
                      </label>

                      <div className="field">
                        <span>잔액 (원)</span>
                        <div className="input-with-inner-btn">
                          <input
                            type="text"
                            inputMode="numeric"
                            disabled={!balanceEditable}
                            value={
                              editForm.balance !== undefined
                                ? formatNumberInput(editForm.balance)
                                : ''
                            }
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                balance: parseNumberInput(e.target.value),
                              })
                            }
                          />
                          <button
                            type="button"
                            className={`inner-edit-btn ${balanceEditable ? 'active' : ''}`}
                            onClick={() => {
                              if (balanceEditable) {
                                setBalanceEditable(false);
                                setEditForm((prev) => ({
                                  ...prev,
                                  balance: asset.balance,
                                  adjustmentReason: '',
                                }));
                              } else {
                                setBalanceEditable(true);
                              }
                            }}
                            title={balanceEditable ? '잔액 수정 취소' : '잔액 수정하기'}
                            aria-label={balanceEditable ? '잔액 수정 취소' : '잔액 수정하기'}
                          >
                            <Pencil size={13} />
                          </button>
                        </div>
                      </div>

                      <label className="field">
                        <span>메모</span>
                        <input
                          type="text"
                          value={editForm.memo ?? ''}
                          onChange={(e) => setEditForm({ ...editForm, memo: e.target.value })}
                        />
                      </label>
                    </div>

                    {balanceEditable && (
                      <label className="field top-gap">
                        <span>잔액 수정 사유 (선택 · 자산 상세에 기록됨)</span>
                        <input
                          type="text"
                          maxLength={200}
                          placeholder="예: 실제 통장 잔액 맞춤, 이자 입금 반영"
                          value={editForm.adjustmentReason ?? ''}
                          onChange={(e) =>
                            setEditForm({ ...editForm, adjustmentReason: e.target.value })
                          }
                        />
                      </label>
                    )}

                    <div className="inline-edit-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setEditingId(null);
                          setBalanceEditable(false);
                        }}
                      >
                        취소
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={saving}
                        onClick={() => void saveEdit(asset)}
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
                    {deletingMode && !isDefaultCash && (
                      <input
                        type="checkbox"
                        className="item-checkbox"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedIds((prev) => [...prev, asset.id]);
                          } else {
                            setSelectedIds((prev) => prev.filter((id) => id !== asset.id));
                          }
                        }}
                      />
                    )}
                    <div>
                      <div className="entry-top">
                        <span className="cat-badge">{ASSET_TYPE_LABELS[asset.type]}</span>
                        <strong className="manage-item-name">{asset.name}</strong>
                        {isDefaultCash && <span className="badge-pill">기본</span>}
                      </div>
                      {asset.memo && <p className="manage-item-memo">{asset.memo}</p>}
                    </div>
                  </div>

                  <div className="manage-item-right">
                    <strong className="asset-balance-text">{formatWon(asset.balance)}</strong>
                    {!deletingMode && (
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => startEdit(asset)}
                        aria-label="자산 수정"
                        title="자산 수정"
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

      <BottomSheet
        open={addingAsset}
        label="자산 등록"
        busy={saving}
        onClose={() => setAddingAsset(false)}
      >
        <div className="card-header">
          <h2>새 자산 등록</h2>
          <button
            type="button"
            className="icon-btn"
            aria-label="닫기"
            onClick={() => setAddingAsset(false)}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={(e) => void handleCreate(e)}>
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
                placeholder="예: 카카오뱅크, 카카오페이"
                value={assetName}
                onChange={(e) => setAssetName(e.target.value)}
              />
            </label>
            <label className="field">
              <span>현재 잔액 (원)</span>
              <input
                type="text"
                inputMode="numeric"
                required
                placeholder="예: 1,500,000"
                value={assetBalance}
                onChange={(e) => setAssetBalance(formatNumberInput(e.target.value))}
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
            <p className="linked-hint top-gap">
              <CreditCard size={13} />
              <span>
                결제수단에 <strong>{linkedPreview}</strong> 자동 연동
              </span>
            </p>
          )}

          <div className="inline-edit-actions top-gap">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={saving}
              onClick={() => setAddingAsset(false)}
            >
              취소
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Check size={15} />
              <span>{saving ? '저장 중...' : '자산 등록'}</span>
            </button>
          </div>
        </form>
      </BottomSheet>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="선택한 자산 삭제"
        subtitle={`${selectedIds.length}건`}
        description="결제수단 목록에서 제외되지만, 기존 거래 내역의 결제 기록은 그대로 유지됩니다."
        confirmLabel="삭제"
        variant="danger"
        busy={saving}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={async () => {
          setSaving(true);
          await onDeleteAssets(selectedIds);
          setSaving(false);
          setSelectedIds([]);
          setDeletingMode(false);
          setConfirmDeleteOpen(false);
        }}
      />
    </div>
  );
}
