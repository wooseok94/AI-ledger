import { useState, type FormEvent } from 'react';
import { Check, CreditCard, Landmark, Pencil, Plus, Trash2, X } from 'lucide-react';
import { BottomSheet } from '../ui/BottomSheet';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { SubHeader } from '../ui/SubHeader';
import {
  ASSET_TYPE_LABELS,
  CARD_TYPE_LABELS,
  type AssetOverview,
  type CardItem,
  type CardType,
  type CreateCardPayload,
  type MoreSection,
  type UpdateCardPayload,
} from '../../types/ledger';

interface CardsManageSectionProps {
  cards: CardItem[];
  assetOverview: AssetOverview | null;
  onBack: () => void;
  onNavigateSection: (section: MoreSection) => void;
  onCreateCard: (payload: CreateCardPayload) => Promise<CardItem | null>;
  onUpdateCard: (id: number, payload: UpdateCardPayload) => Promise<CardItem | null>;
  onDeleteCards: (ids: number[]) => Promise<void>;
}

const CARD_TYPES: CardType[] = ['CREDIT', 'CHECK'];
const MONTH_OFFSET_LABELS: Record<number, string> = {
  [-2]: '전전월',
  [-1]: '전월',
  [0]: '당월',
};
const DAYS_1_TO_31 = Array.from({ length: 31 }, (_, i) => i + 1);

function formatBillingPeriodSummary(card: CardItem): string | null {
  if (card.type !== 'CREDIT') return null;
  const payDay = card.paymentDay ?? 14;
  const sOff = MONTH_OFFSET_LABELS[card.billingStartMonthOffset ?? -1] ?? '전월';
  const sDay = card.billingStartDay ?? 1;
  const eOff = MONTH_OFFSET_LABELS[card.billingEndMonthOffset ?? -1] ?? '전월';
  const eDay =
    card.billingEndDay === 0 || card.billingEndDay == null ? '말일' : `${card.billingEndDay}일`;
  return `매월 ${payDay}일 결제 · ${sOff} ${sDay}일 ~ ${eOff} ${eDay}`;
}

interface BillingFieldsProps {
  paymentDay: number;
  startOffset: number;
  startDay: number;
  endOffset: number;
  endDay: number;
  onChange: (next: {
    paymentDay: number;
    startOffset: number;
    startDay: number;
    endOffset: number;
    endDay: number;
  }) => void;
}

function CreditBillingFields({
  paymentDay,
  startOffset,
  startDay,
  endOffset,
  endDay,
  onChange,
}: BillingFieldsProps) {
  return (
    <div className="credit-billing-edit-box top-gap">
      <label className="field">
        <span>매월 결제일 (영업일 기준 자동 조정)</span>
        <select
          value={paymentDay}
          onChange={(e) =>
            onChange({
              paymentDay: Number(e.target.value),
              startOffset,
              startDay,
              endOffset,
              endDay,
            })
          }
        >
          {DAYS_1_TO_31.map((d) => (
            <option key={d} value={d}>
              매월 {d}일
            </option>
          ))}
        </select>
      </label>

      <div className="preset-row top-gap">
        <button
          type="button"
          className={`chip-btn ${
            startOffset === -1 && startDay === 1 && endOffset === -1 && endDay === 0 ? 'active' : ''
          }`}
          onClick={() =>
            onChange({ paymentDay, startOffset: -1, startDay: 1, endOffset: -1, endDay: 0 })
          }
        >
          전월 1일 ~ 말일
        </button>
        <button
          type="button"
          className={`chip-btn ${
            startOffset === -1 && startDay === 15 && endOffset === 0 && endDay === 14
              ? 'active'
              : ''
          }`}
          onClick={() =>
            onChange({ paymentDay, startOffset: -1, startDay: 15, endOffset: 0, endDay: 14 })
          }
        >
          전월 15일 ~ 당월 14일
        </button>
      </div>

      <div className="billing-range-grid top-gap">
        <label className="field">
          <span>청구 이용 시작</span>
          <div className="inline-select-pair">
            <select
              value={startOffset}
              onChange={(e) =>
                onChange({
                  paymentDay,
                  startOffset: Number(e.target.value),
                  startDay,
                  endOffset,
                  endDay,
                })
              }
            >
              <option value={-2}>전전월</option>
              <option value={-1}>전월</option>
            </select>
            <select
              value={startDay}
              onChange={(e) =>
                onChange({
                  paymentDay,
                  startOffset,
                  startDay: Number(e.target.value),
                  endOffset,
                  endDay,
                })
              }
            >
              {DAYS_1_TO_31.map((d) => (
                <option key={d} value={d}>
                  {d}일
                </option>
              ))}
            </select>
          </div>
        </label>

        <label className="field">
          <span>청구 이용 종료</span>
          <div className="inline-select-pair">
            <select
              value={endOffset}
              onChange={(e) =>
                onChange({
                  paymentDay,
                  startOffset,
                  startDay,
                  endOffset: Number(e.target.value),
                  endDay,
                })
              }
            >
              <option value={-1}>전월</option>
              <option value={0}>당월</option>
            </select>
            <select
              value={endDay}
              onChange={(e) =>
                onChange({
                  paymentDay,
                  startOffset,
                  startDay,
                  endOffset,
                  endDay: Number(e.target.value),
                })
              }
            >
              <option value={0}>말일</option>
              {DAYS_1_TO_31.map((d) => (
                <option key={d} value={d}>
                  {d}일
                </option>
              ))}
            </select>
          </div>
        </label>
      </div>
    </div>
  );
}

export function CardsManageSection({
  cards,
  assetOverview,
  onBack,
  onNavigateSection,
  onCreateCard,
  onUpdateCard,
  onDeleteCards,
}: CardsManageSectionProps) {
  const [addingCard, setAddingCard] = useState(false);
  const [cardType, setCardType] = useState<CardType>('CREDIT');
  const [cardName, setCardName] = useState('');
  const [cardLinkedAssetId, setCardLinkedAssetId] = useState('');
  const [cardPaymentDay, setCardPaymentDay] = useState(14);
  const [cardBillStartOffset, setCardBillStartOffset] = useState(-1);
  const [cardBillStartDay, setCardBillStartDay] = useState(1);
  const [cardBillEndOffset, setCardBillEndOffset] = useState(-1);
  const [cardBillEndDay, setCardBillEndDay] = useState(0);
  const [cardMemo, setCardMemo] = useState('');
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<UpdateCardPayload>({});
  const [editError, setEditError] = useState<string | null>(null);

  const [deletingMode, setDeletingMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const linkableAssets = (assetOverview?.assets ?? []).filter(
    (a) => a.type === 'DEPOSIT' || a.type === 'PAY'
  );
  const linkedPreview = cardName.trim()
    ? `${CARD_TYPE_LABELS[cardType]} - ${cardName.trim()}`
    : null;

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    const trimmed = cardName.trim();
    const assetIdNum = Number(cardLinkedAssetId);
    if (!trimmed || !assetIdNum) return;
    setSaving(true);
    const created = await onCreateCard({
      type: cardType,
      name: trimmed,
      linkedAssetId: assetIdNum,
      paymentDay: cardType === 'CREDIT' ? cardPaymentDay : null,
      billingStartMonthOffset: cardType === 'CREDIT' ? cardBillStartOffset : null,
      billingStartDay: cardType === 'CREDIT' ? cardBillStartDay : null,
      billingEndMonthOffset: cardType === 'CREDIT' ? cardBillEndOffset : null,
      billingEndDay: cardType === 'CREDIT' ? cardBillEndDay : null,
      memo: cardMemo.trim() || undefined,
    });
    setSaving(false);
    if (created) {
      setCardName('');
      setCardLinkedAssetId('');
      setCardPaymentDay(14);
      setCardBillStartOffset(-1);
      setCardBillStartDay(1);
      setCardBillEndOffset(-1);
      setCardBillEndDay(0);
      setCardMemo('');
      setAddingCard(false);
    }
  }

  function startEdit(card: CardItem) {
    setEditingId(card.id);
    setEditError(null);
    setEditForm({
      type: card.type,
      name: card.name,
      linkedAssetId: card.linkedAssetId ?? linkableAssets[0]?.id,
      paymentDay: card.paymentDay ?? 14,
      billingStartMonthOffset: card.billingStartMonthOffset ?? -1,
      billingStartDay: card.billingStartDay ?? 1,
      billingEndMonthOffset: card.billingEndMonthOffset ?? -1,
      billingEndDay: card.billingEndDay ?? 0,
      memo: card.memo ?? '',
    });
  }

  async function saveEdit(id: number) {
    if (!editForm.linkedAssetId) {
      setEditError('결제 계좌를 반드시 선택해 주세요.');
      return;
    }
    setEditError(null);
    setSaving(true);
    const isCredit = editForm.type === 'CREDIT';
    const updated = await onUpdateCard(id, {
      type: editForm.type,
      name: editForm.name,
      linkedAssetId: editForm.linkedAssetId,
      paymentDay: isCredit ? (editForm.paymentDay ?? 14) : null,
      billingStartMonthOffset: isCredit ? (editForm.billingStartMonthOffset ?? -1) : null,
      billingStartDay: isCredit ? (editForm.billingStartDay ?? 1) : null,
      billingEndMonthOffset: isCredit ? (editForm.billingEndMonthOffset ?? -1) : null,
      billingEndDay: isCredit ? (editForm.billingEndDay ?? 0) : null,
      memo: editForm.memo,
    });
    setSaving(false);
    if (updated) setEditingId(null);
  }

  return (
    <div className="settings-stack">
      <SubHeader title="카드 관리" onBack={onBack} />

      <section className="card">
        <div className="manage-toolbar">
          <h3>등록된 카드 ({cards.length})</h3>
          <div className="manage-toolbar-actions">
            {!deletingMode ? (
              <>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setAddingCard(true);
                    setEditingId(null);
                  }}
                >
                  <Plus size={14} />
                  <span>추가</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={cards.length === 0}
                  onClick={() => {
                    setAddingCard(false);
                    setEditingId(null);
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

        {cards.length === 0 ? (
          <div className="empty-compact">
            등록된 카드가 없습니다. 상단 <strong>추가</strong> 버튼을 눌러 신용카드·체크카드를
            등록해 보세요.
          </div>
        ) : (
          <ul className="manage-list">
            {cards.map((card) => {
              const isEditing = editingId === card.id;
              const checked = selectedIds.includes(card.id);

              if (isEditing) {
                return (
                  <li key={card.id} className="manage-list-item editing">
                    <div className="draft-grid">
                      <label className="field">
                        <span>카드 유형</span>
                        <select
                          value={editForm.type ?? card.type}
                          onChange={(e) =>
                            setEditForm({ ...editForm, type: e.target.value as CardType })
                          }
                        >
                          {CARD_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {CARD_TYPE_LABELS[t]}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="field">
                        <span>카드명</span>
                        <input
                          type="text"
                          value={editForm.name ?? ''}
                          onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        />
                      </label>
                      <label className="field">
                        <span>결제 계좌 (필수)</span>
                        <select
                          required
                          value={editForm.linkedAssetId ?? ''}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              linkedAssetId: e.target.value ? Number(e.target.value) : undefined,
                            })
                          }
                        >
                          <option value="" disabled>
                            계좌 선택
                          </option>
                          {linkableAssets.map((a) => (
                            <option key={a.id} value={a.id}>
                              [{ASSET_TYPE_LABELS[a.type]}] {a.name}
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

                    {(editForm.type ?? card.type) === 'CREDIT' && (
                      <CreditBillingFields
                        paymentDay={editForm.paymentDay ?? 14}
                        startOffset={editForm.billingStartMonthOffset ?? -1}
                        startDay={editForm.billingStartDay ?? 1}
                        endOffset={editForm.billingEndMonthOffset ?? -1}
                        endDay={editForm.billingEndDay ?? 0}
                        onChange={(next) =>
                          setEditForm({
                            ...editForm,
                            paymentDay: next.paymentDay,
                            billingStartMonthOffset: next.startOffset,
                            billingStartDay: next.startDay,
                            billingEndMonthOffset: next.endOffset,
                            billingEndDay: next.endDay,
                          })
                        }
                      />
                    )}

                    {editError && <small className="field-hint-error">{editError}</small>}

                    <div className="inline-edit-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setEditingId(null)}
                      >
                        취소
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={saving}
                        onClick={() => void saveEdit(card.id)}
                      >
                        <Check size={14} /> 저장
                      </button>
                    </div>
                  </li>
                );
              }

              return (
                <li key={card.id} className="manage-list-item">
                  <div className="manage-item-left">
                    {deletingMode && (
                      <input
                        type="checkbox"
                        className="item-checkbox"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedIds((prev) => [...prev, card.id]);
                          } else {
                            setSelectedIds((prev) => prev.filter((id) => id !== card.id));
                          }
                        }}
                      />
                    )}
                    <div>
                      <div className="entry-top">
                        <span className={`cat-badge ${card.type === 'CREDIT' ? 'credit-tag' : ''}`}>
                          {CARD_TYPE_LABELS[card.type]}
                        </span>
                        <strong className="manage-item-name">{card.name}</strong>
                      </div>
                      {card.linkedAssetName ? (
                        <p className="card-account-link">
                          <Landmark size={11} />
                          <span>결제 계좌 · {card.linkedAssetName}</span>
                        </p>
                      ) : (
                        <p className="card-account-missing">결제 계좌 미지정 (수정 필요)</p>
                      )}
                      {formatBillingPeriodSummary(card) && (
                        <p className="manage-item-memo">{formatBillingPeriodSummary(card)}</p>
                      )}
                      {card.memo && <p className="manage-item-memo">{card.memo}</p>}
                    </div>
                  </div>

                  {!deletingMode && (
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => startEdit(card)}
                      aria-label="카드 수정"
                      title="카드 수정"
                    >
                      <Pencil size={14} />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <BottomSheet
        open={addingCard}
        label="카드 등록"
        busy={saving}
        onClose={() => setAddingCard(false)}
      >
        <div className="card-header">
          <h2>새 카드 등록</h2>
          <button
            type="button"
            className="icon-btn"
            aria-label="닫기"
            onClick={() => setAddingCard(false)}
          >
            <X size={18} />
          </button>
        </div>

        {linkableAssets.length === 0 ? (
          <div className="empty-compact">
            카드를 등록하려면 먼저 결제 계좌(예금 또는 페이 계좌)를 1개 이상 등록해야 합니다.
            <div className="top-gap">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setAddingCard(false);
                  onNavigateSection('assets');
                }}
              >
                자산 관리로 이동
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void handleCreate(e)}>
            <div className="preset-row">
              {CARD_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`chip-btn ${cardType === t ? 'active' : ''}`}
                  onClick={() => setCardType(t)}
                >
                  {CARD_TYPE_LABELS[t]}
                </button>
              ))}
            </div>

            <div className="draft-grid top-gap">
              <label className="field">
                <span>카드명</span>
                <input
                  type="text"
                  required
                  maxLength={80}
                  placeholder="예: 현대카드, 카카오뱅크 체크"
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                />
              </label>
              <label className="field">
                <span>결제 계좌 (필수)</span>
                <select
                  required
                  value={cardLinkedAssetId}
                  onChange={(e) => setCardLinkedAssetId(e.target.value)}
                >
                  <option value="" disabled>
                    결제 계좌 선택
                  </option>
                  {linkableAssets.map((a) => (
                    <option key={a.id} value={a.id}>
                      [{ASSET_TYPE_LABELS[a.type]}] {a.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {cardType === 'CREDIT' && (
              <CreditBillingFields
                paymentDay={cardPaymentDay}
                startOffset={cardBillStartOffset}
                startDay={cardBillStartDay}
                endOffset={cardBillEndOffset}
                endDay={cardBillEndDay}
                onChange={(next) => {
                  setCardPaymentDay(next.paymentDay);
                  setCardBillStartOffset(next.startOffset);
                  setCardBillStartDay(next.startDay);
                  setCardBillEndOffset(next.endOffset);
                  setCardBillEndDay(next.endDay);
                }}
              />
            )}

            <label className="field top-gap">
              <span>메모 (선택)</span>
              <input
                type="text"
                maxLength={200}
                placeholder="예: 생활비 주력, 교통비 결제"
                value={cardMemo}
                onChange={(e) => setCardMemo(e.target.value)}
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
                onClick={() => setAddingCard(false)}
              >
                취소
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving || !cardLinkedAssetId}
              >
                <Check size={15} />
                <span>{saving ? '저장 중...' : '카드 등록'}</span>
              </button>
            </div>
          </form>
        )}
      </BottomSheet>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="선택한 카드 삭제"
        subtitle={`${selectedIds.length}개`}
        description="결제수단 목록에서 제외되지만, 기존 거래 내역의 카드 이름은 그대로 유지됩니다."
        confirmLabel="삭제"
        variant="danger"
        busy={saving}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={async () => {
          setSaving(true);
          await onDeleteCards(selectedIds);
          setSaving(false);
          setSelectedIds([]);
          setDeletingMode(false);
          setConfirmDeleteOpen(false);
        }}
      />
    </div>
  );
}
