import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Landmark,
  ListChecks,
  SlidersHorizontal,
} from 'lucide-react';
import { ledgerApi } from '../api/ledgerApi';
import {
  ASSET_TYPE_LABELS,
  type AssetBalanceHistory,
  type AssetOverview,
  type AssetTimeline,
  type AssetType,
  type CreditCardBill,
  type LedgerEntry,
} from '../types/ledger';
import {
  formatKoreanDate,
  formatNumberInput,
  formatWon,
  getTodayIso,
  parseNumberInput,
} from '../utils/format';

interface AssetsViewProps {
  assetOverview: AssetOverview | null;
  creditCardBills: CreditCardBill[];
  onSaveSelectedAssets: (selectedIds: number[]) => Promise<void>;
  onPayCreditCardBill: (
    cardId: number,
    billingMonth: string,
    paidAmount: number
  ) => Promise<boolean>;
  onOpenAssetManage: () => void;
}

type AssetTab = 'ALL' | 'DEPOSIT' | 'SAVINGS' | 'CASH' | 'PRIMARY';
type TimelineFilter = 'ALL' | 'TRANSACTIONS' | 'ADJUSTMENTS';

const ASSET_TABS: { value: AssetTab; label: string }[] = [
  { value: 'ALL', label: '총' },
  { value: 'DEPOSIT', label: '예금' },
  { value: 'SAVINGS', label: '적금' },
  { value: 'CASH', label: '현금' },
  { value: 'PRIMARY', label: '주요' },
];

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

function toLocalIsoDate(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return isoTimestamp.slice(0, 10);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function AssetsView({
  assetOverview,
  creditCardBills,
  onSaveSelectedAssets,
  onPayCreditCardBill,
  onOpenAssetManage,
}: AssetsViewProps) {
  const [activeTab, setActiveTab] = useState<AssetTab>('ALL');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [draftSelectedIds, setDraftSelectedIds] = useState<number[]>([]);
  const [savingSelection, setSavingSelection] = useState(false);

  // Editable actual payment amounts per credit card bill (supports card discounts/cashback)
  const [billPayInputs, setBillPayInputs] = useState<Record<string, string>>({});
  const lastBilledRef = useRef<Record<string, number>>({});
  const timelineReqIdRef = useRef(0);
  const [payingBillKey, setPayingBillKey] = useState<string | null>(null);
  const [confirmPayTarget, setConfirmPayTarget] = useState<{
    bill: CreditCardBill;
    amount: number;
  } | null>(null);

  useEffect(() => {
    setBillPayInputs((prev) => {
      const next = { ...prev };
      for (const bill of creditCardBills) {
        const key = `${bill.cardId}:${bill.billingMonth}`;
        const prevBilled = lastBilledRef.current[key];
        if (next[key] === undefined || prevBilled !== bill.billedAmount) {
          next[key] = formatNumberInput(bill.billedAmount);
          lastBilledRef.current[key] = bill.billedAmount;
        }
      }
      return next;
    });
  }, [creditCardBills]);

  // Detail state
  const [selectedAssetId, setSelectedAssetId] = useState<number | null>(null);
  const [timeline, setTimeline] = useState<AssetTimeline | null>(null);
  const [loadingTimeline, setLoadingTimeline] = useState(false);
  const [timelineFilter, setTimelineFilter] = useState<TimelineFilter>('ALL');

  const assets = assetOverview?.assets ?? [];

  const loadTimeline = useCallback(async (id: number) => {
    const reqId = ++timelineReqIdRef.current;
    setLoadingTimeline(true);
    try {
      const data = await ledgerApi.getAssetTimeline(id);
      if (reqId !== timelineReqIdRef.current) return;
      setTimeline(data);
    } catch {
      if (reqId !== timelineReqIdRef.current) return;
      setTimeline(null);
    } finally {
      if (reqId === timelineReqIdRef.current) {
        setLoadingTimeline(false);
      }
    }
  }, []);

  useEffect(() => {
    if (selectedAssetId !== null) {
      void loadTimeline(selectedAssetId);
    }
  }, [selectedAssetId, loadTimeline]);

  useEffect(() => {
    if (!pickerOpen) return;
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setPickerOpen(false);
      }
    }
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleEsc);
    };
  }, [pickerOpen]);

  function openSelectionPicker() {
    setDraftSelectedIds(assets.filter((a) => a.includedInTotal).map((a) => a.id));
    setPickerOpen(true);
  }

  async function handleConfirmSelection() {
    setSavingSelection(true);
    try {
      await onSaveSelectedAssets(draftSelectedIds);
      setPickerOpen(false);
    } finally {
      setSavingSelection(false);
    }
  }

  // ==================== ASSET DETAIL SCREEN ====================
  if (selectedAssetId !== null) {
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
          <button
            type="button"
            className="back-btn"
            onClick={() => {
              setSelectedAssetId(null);
              setTimeline(null);
            }}
          >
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
                const isInitial = adj.reason === '처음 금액 입력' && adj.previousBalance === 0;
                return (
                  <li key={`adj-${adj.id}`} className="timeline-item adjustment">
                    <div className="entry-main">
                      <div className="entry-top">
                        <span className={`adj-badge ${isInitial ? 'initial' : ''}`}>
                          <SlidersHorizontal size={11} />
                          <span>{isInitial ? '처음 금액 입력' : '잔액 수정'}</span>
                        </span>
                        <span className="adj-flow">
                          {isInitial ? (
                            <strong>{formatWon(adj.newBalance)}</strong>
                          ) : (
                            <>
                              {formatWon(adj.previousBalance)}
                              <ArrowRight size={12} />
                              <strong>{formatWon(adj.newBalance)}</strong>
                            </>
                          )}
                        </span>
                      </div>
                      <div className="entry-sub">
                        <span>{formatTimestamp(adj.createdAt)}</span>
                        {!isInitial && adj.reason && (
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

  // ==================== ASSET OVERVIEW (5 TABS) ====================
  const visibleAssets =
    activeTab === 'ALL'
      ? assets
      : activeTab === 'DEPOSIT'
        ? assets.filter((a) => a.type === 'DEPOSIT')
        : activeTab === 'SAVINGS'
          ? assets.filter((a) => a.type === 'SAVINGS')
          : activeTab === 'CASH'
            ? assets.filter((a) => a.type === 'CASH')
            : assets.filter((a) => a.includedInTotal);

  const visibleTotal = visibleAssets.reduce((sum, a) => sum + a.balance, 0);

  // Show credit card bills ONLY when:
  // 1) The card's linked account belongs to the currently visible assets of this tab
  // 2) Today >= business-day-adjusted payment date
  // 3) If already paid, hide starting the day after payment (today > paidDate)
  const todayIso = getTodayIso();
  const visibleAssetIds = new Set(visibleAssets.map((a) => a.id));
  const visibleCreditBills = creditCardBills.filter((bill) => {
    if (!bill.linkedAssetId || !visibleAssetIds.has(bill.linkedAssetId)) {
      return false;
    }
    if (todayIso < bill.adjustedPaymentDate) {
      return false;
    }
    if (bill.paid && bill.paidAt) {
      const paidDateIso = toLocalIsoDate(bill.paidAt);
      if (todayIso > paidDateIso) {
        return false;
      }
    }
    return true;
  });

  const heroLabel =
    activeTab === 'ALL'
      ? `총 보유 자산 (${visibleAssets.length}개)`
      : activeTab === 'DEPOSIT'
        ? `예금 합계 (${visibleAssets.length}개)`
        : activeTab === 'SAVINGS'
          ? `적금 합계 (${visibleAssets.length}개)`
          : activeTab === 'CASH'
            ? `현금 합계 (${visibleAssets.length}개)`
            : `주요 자산 (${visibleAssets.length}/${assets.length}개)`;

  const byType =
    activeTab === 'ALL' || activeTab === 'PRIMARY'
      ? ASSET_TYPES.map((type) => ({
          type,
          label: ASSET_TYPE_LABELS[type],
          total: visibleAssets.filter((a) => a.type === type).reduce((sum, a) => sum + a.balance, 0),
        })).filter((g) => g.total > 0)
      : [];

  return (
    <div className="settings-stack">
      <section className="card period-card" aria-label="자산 보기 선택">
        <div className="segmented-control five-col" role="tablist">
          {ASSET_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.value}
              className={`seg-btn ${activeTab === tab.value ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      <section className="asset-hero" aria-label={heroLabel}>
        <div className="asset-hero-header">
          <span className="asset-hero-label">{heroLabel}</span>
          {activeTab === 'PRIMARY' && (
            <button
              type="button"
              className="hero-select-btn"
              onClick={openSelectionPicker}
            >
              <ListChecks size={14} />
              <span>자산 선택</span>
            </button>
          )}
        </div>

        <strong className="asset-hero-value">{formatWon(visibleTotal)}</strong>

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
          <h2>자산 목록</h2>
          <span className="hint-text">터치 시 수입·지출 및 수정 기록</span>
        </div>

        {visibleAssets.length === 0 ? (
          <div className="empty-compact">
            {assets.length === 0 ? (
              <>
                등록된 자산이 없습니다.{' '}
                <button type="button" className="text-btn" onClick={onOpenAssetManage}>
                  더보기 &gt; 자산 관리
                </button>
                에서 자산을 등록해 보세요.
              </>
            ) : activeTab === 'PRIMARY' ? (
              '선택된 주요 자산이 없습니다. 상단의 "자산 선택" 버튼을 눌러 골라 보세요.'
            ) : (
              '해당 유형에 등록된 자산이 없습니다.'
            )}
          </div>
        ) : (
          <ul className="manage-list">
            {visibleAssets.map((asset) => (
              <li key={asset.id} className="manage-list-item asset-overview-row">
                <button
                  type="button"
                  className="asset-row-btn"
                  onClick={() => {
                    setSelectedAssetId(asset.id);
                    setTimelineFilter('ALL');
                  }}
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

      {/* Credit Card Bills Section */}
      {visibleCreditBills.length > 0 && (
        <section className="card" aria-label="신용카드 결제 예정">
          <div className="card-header">
            <div className="card-title-row">
              <CreditCard className="icon-accent" size={17} />
              <h2>신용카드 결제 예정</h2>
            </div>
            <span className="hint-text">영업일 기준 자동 계산</span>
          </div>

          <ul className="credit-bill-list">
            {visibleCreditBills.map((bill) => {
              const key = `${bill.cardId}:${bill.billingMonth}`;
              const rawVal = billPayInputs[key] ?? formatNumberInput(bill.billedAmount);
              const numericPaid = parseNumberInput(rawVal);
              const diff = bill.billedAmount - numericPaid;
              const isPaying = payingBillKey === key;

              return (
                <li key={key} className={`credit-bill-card ${bill.paid ? 'is-paid' : ''}`}>
                  <div className="credit-bill-top">
                    <div>
                      <strong className="credit-bill-name">{bill.cardName}</strong>
                      <p className="credit-bill-sub">
                        <Landmark size={11} />
                        <span>
                          {bill.linkedAssetName
                            ? `결제 계좌 · ${bill.linkedAssetName}`
                            : '결제 계좌 미지정'}
                        </span>
                      </p>
                    </div>

                    <div className="credit-bill-date-col">
                      <span className="credit-bill-date">
                        <Calendar size={11} />
                        <span>{formatKoreanDate(bill.adjustedPaymentDate)}</span>
                      </span>
                      {bill.shiftedToBusinessDay && (
                        <small className="credit-bill-shifted">
                          원래 {Number(bill.nominalPaymentDate.slice(8))}일 → 영업일
                        </small>
                      )}
                    </div>
                  </div>

                  <div className="credit-bill-meta">
                    <span>
                      이용기간 {bill.usageStartDate.slice(5).replace('-', '.')} ~{' '}
                      {bill.usageEndDate.slice(5).replace('-', '.')}
                    </span>
                    <strong>청구 집계 {formatWon(bill.billedAmount)}</strong>
                  </div>

                  {bill.paid ? (
                    <div className="credit-bill-paid-bar">
                      <span className="paid-status-pill">
                        <CheckCircle2 size={14} />
                        <span>납부 완료</span>
                      </span>
                      <strong>{formatWon(bill.paidAmount ?? 0)} 출금됨</strong>
                    </div>
                  ) : (
                    <div className="credit-bill-pay-box">
                      <div className="field credit-bill-input-field">
                        <span>실제 납부 금액 (할인·혜택 반영 수정 가능)</span>
                        <div className="credit-bill-action-row">
                          <input
                            type="text"
                            inputMode="numeric"
                            placeholder="0"
                            value={rawVal}
                            onChange={(e) =>
                              setBillPayInputs((prev) => ({
                                ...prev,
                                [key]: formatNumberInput(e.target.value),
                              }))
                            }
                          />
                          <button
                            type="button"
                            className="btn btn-primary btn-sm credit-pay-btn"
                            disabled={isPaying || !bill.linkedAssetId}
                            onClick={() =>
                              setConfirmPayTarget({
                                bill,
                                amount: numericPaid,
                              })
                            }
                          >
                            <Check size={14} />
                            <span>{isPaying ? '처리 중' : '납부'}</span>
                          </button>
                        </div>
                      </div>
                      {diff !== 0 && (
                        <p className={`credit-bill-diff ${diff > 0 ? 'discount' : 'extra'}`}>
                          {diff > 0
                            ? `청구 금액 대비 ${formatWon(diff)} 할인·절감 적용`
                            : `청구 금액 대비 +${formatWon(Math.abs(diff))} 추가 조정`}
                        </p>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* In-App Confirm Dialog for Credit Card Bill Payment */}
      <div
        className={`confirm-overlay ${confirmPayTarget ? 'open' : ''}`}
        aria-hidden={!confirmPayTarget}
        onClick={(e) => {
          if (e.target === e.currentTarget && !payingBillKey) {
            setConfirmPayTarget(null);
          }
        }}
      >
        {confirmPayTarget && (
          <div
            className="confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-label="카드대금 납부 확인"
          >
            <div className="confirm-modal-head">
              <span className="confirm-modal-icon">
                <CreditCard size={18} />
              </span>
              <div>
                <h3>카드대금 납부 확인</h3>
                <p>
                  {confirmPayTarget.bill.cardName} · {confirmPayTarget.bill.billingMonth} 청구분
                </p>
              </div>
            </div>

            <dl className="confirm-modal-dl">
              <div>
                <dt>출금 계좌</dt>
                <dd>{confirmPayTarget.bill.linkedAssetName ?? '-'}</dd>
              </div>
              <div>
                <dt>집계 금액</dt>
                <dd>{formatWon(confirmPayTarget.bill.billedAmount)}</dd>
              </div>
              <div>
                <dt>실제 납부 금액</dt>
                <dd className="highlight">{formatWon(confirmPayTarget.amount)}</dd>
              </div>
              {confirmPayTarget.bill.billedAmount !== confirmPayTarget.amount && (
                <div>
                  <dt>할인 · 조정</dt>
                  <dd
                    className={
                      confirmPayTarget.bill.billedAmount > confirmPayTarget.amount
                        ? 'income'
                        : 'expense'
                    }
                  >
                    {confirmPayTarget.bill.billedAmount > confirmPayTarget.amount
                      ? `-${formatWon(
                          confirmPayTarget.bill.billedAmount - confirmPayTarget.amount
                        )}`
                      : `+${formatWon(
                          confirmPayTarget.amount - confirmPayTarget.bill.billedAmount
                        )}`}
                  </dd>
                </div>
              )}
            </dl>

            <p className="confirm-modal-note">
              납부 확정 시 연결된 계좌 잔액에서 위 금액이 차감되며, 완료 후 다음 날부터 목록에서
              자동으로 숨겨집니다.
            </p>

            <div className="confirm-modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={Boolean(payingBillKey)}
                onClick={() => setConfirmPayTarget(null)}
              >
                취소
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={Boolean(payingBillKey)}
                onClick={async () => {
                  const { bill, amount } = confirmPayTarget;
                  const key = `${bill.cardId}:${bill.billingMonth}`;
                  setPayingBillKey(key);
                  const ok = await onPayCreditCardBill(bill.cardId, bill.billingMonth, amount);
                  setPayingBillKey(null);
                  if (ok) {
                    setConfirmPayTarget(null);
                  }
                }}
              >
                <Check size={15} />
                <span>{payingBillKey ? '처리 중...' : '납부 확정'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Sheet Popup for Primary Asset Selection */}
      <div
        className={`sheet-overlay ${pickerOpen ? 'open' : ''}`}
        aria-hidden={!pickerOpen}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            setPickerOpen(false);
          }
        }}
      >
        <div
          className={`bottom-sheet ${pickerOpen ? 'open' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-label="주요 자산 선택"
        >
          <div className="sheet-handle-area" onClick={() => setPickerOpen(false)}>
            <span className="sheet-handle" />
          </div>

          <div className="sheet-body">
            <div className="card-header">
              <h2>주요 자산 선택</h2>
              <span className="hint-text">{draftSelectedIds.length}개 선택됨</span>
            </div>

            {assets.length === 0 ? (
              <div className="empty-compact">등록된 자산이 없습니다.</div>
            ) : (
              <ul className="manage-list">
                {assets.map((asset) => {
                  const checked = draftSelectedIds.includes(asset.id);
                  return (
                    <li key={asset.id} className="manage-list-item">
                      <label className="select-check-row">
                        <input
                          type="checkbox"
                          className="asset-include-checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setDraftSelectedIds((prev) => [...prev, asset.id]);
                            } else {
                              setDraftSelectedIds((prev) => prev.filter((id) => id !== asset.id));
                            }
                          }}
                        />
                        <div className="entry-top">
                          <span className="cat-badge">{ASSET_TYPE_LABELS[asset.type]}</span>
                          <strong className="manage-item-name">{asset.name}</strong>
                        </div>
                      </label>
                      <strong className="asset-balance-text">{formatWon(asset.balance)}</strong>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="inline-edit-actions top-gap">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={savingSelection}
                onClick={() => setPickerOpen(false)}
              >
                취소
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={savingSelection}
                onClick={() => void handleConfirmSelection()}
              >
                <Check size={15} />
                <span>{savingSelection ? '저장 중...' : '선택 저장'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
