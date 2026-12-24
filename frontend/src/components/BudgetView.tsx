import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  PieChart,
  RotateCcw,
  SlidersHorizontal,
  Wallet,
  X,
} from 'lucide-react';
import { ledgerApi } from '../api/ledgerApi';
import type {
  BudgetMode,
  BudgetUpsertPayload,
  CategoryBreakdown,
  CategoryBudgetUpsertPayload,
  RoundingUnit,
} from '../types/ledger';
import {
  buildMonthCalendarWeeks,
  formatYearMonthKey,
  getBudgetAmount,
  getCategoryBudgetsForPeriod,
  getWeekDateKeys,
  roundByUnit,
  type BudgetMap,
  type CategoryBudgetMap,
} from '../utils/budget';
import {
  formatCompactWon,
  formatNumberInput,
  formatWeekRange,
  formatWon,
  getTodayIso,
  getWeekBounds,
  parseNumberInput,
} from '../utils/format';

interface BudgetViewProps {
  budgetMode: BudgetMode;
  budgetMap: BudgetMap;
  categoryBudgetMap: CategoryBudgetMap;
  expenseCategories: string[];
  onSaveBudgetsAndCategories: (
    budgetPayloads: BudgetUpsertPayload[],
    categoryPayloads: CategoryBudgetUpsertPayload[],
    toastMsg?: string
  ) => Promise<boolean>;
}

const PRESETS_BY_MODE: Record<BudgetMode, number[]> = {
  WEEKLY: [100_000, 200_000, 300_000, 500_000],
  MONTHLY: [1_000_000, 1_500_000, 2_000_000, 3_000_000],
};

const ROUNDING_OPTIONS: { unit: RoundingUnit; label: string }[] = [
  { unit: 1, label: '원' },
  { unit: 10, label: '10원' },
  { unit: 100, label: '100원' },
  { unit: 1000, label: '1,000원' },
];

const WEEKDAY_HEADERS = ['월', '화', '수', '목', '금', '토', '일'];
const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

function formatPreset(amount: number): string {
  if (amount >= 10_000) {
    return `${(amount / 10_000).toLocaleString('ko-KR')}만원`;
  }
  return formatWon(amount);
}

export function BudgetView({
  budgetMode,
  budgetMap,
  categoryBudgetMap,
  expenseCategories,
  onSaveBudgetsAndCategories,
}: BudgetViewProps) {
  const todayIso = getTodayIso();
  const [todayYear, todayMonth] = todayIso.split('-').map(Number);

  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [viewYear, setViewYear] = useState(todayYear);
  const [viewMonth, setViewMonth] = useState(todayMonth);

  const [periodExpense, setPeriodExpense] = useState(0);
  const [categoryExpenses, setCategoryExpenses] = useState<CategoryBreakdown[]>([]);
  const [loadingExpense, setLoadingExpense] = useState(false);
  const [saving, setSaving] = useState(false);

  // Unified Goal Budget Edit Modal state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editAmountInput, setEditAmountInput] = useState('');
  const [splitDaily, setSplitDaily] = useState(true);
  const [roundingUnit, setRoundingUnit] = useState<RoundingUnit>(100);

  // Category Budget Allocation Modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [draftCatAmounts, setDraftCatAmounts] = useState<Record<string, number>>({});

  const activePeriodKey = useMemo(() => {
    if (budgetMode === 'WEEKLY') return getWeekBounds(selectedDate).start;
    return formatYearMonthKey(viewYear, viewMonth);
  }, [budgetMode, selectedDate, viewYear, viewMonth]);

  const currentBudget = getBudgetAmount(budgetMap, budgetMode, activePeriodKey);
  const currentCatBudgets = useMemo(
    () => getCategoryBudgetsForPeriod(categoryBudgetMap, budgetMode, activePeriodKey),
    [categoryBudgetMap, budgetMode, activePeriodKey]
  );

  // Fetch actual expenses (total + per-category) for the active week or month
  useEffect(() => {
    let cancelled = false;
    setLoadingExpense(true);

    const query =
      budgetMode === 'WEEKLY'
        ? { period: 'WEEKLY' as const, date: activePeriodKey }
        : (() => {
            const [y, m] = activePeriodKey.split('-').map(Number);
            return { period: 'MONTHLY' as const, year: y, month: m };
          })();

    ledgerApi
      .getSummary(query)
      .then((res) => {
        if (!cancelled) {
          setPeriodExpense(res.totalExpense);
          setCategoryExpenses(res.expenseByCategory ?? []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPeriodExpense(0);
          setCategoryExpenses([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingExpense(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [budgetMode, activePeriodKey]);

  const goalTitle = budgetMode === 'WEEKLY' ? '주 목표 예산' : '월 목표 예산';
  const presets = PRESETS_BY_MODE[budgetMode];
  const calendarWeeks = useMemo(
    () => buildMonthCalendarWeeks(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const selectedWeekMonday = getWeekBounds(selectedDate).start;
  const selectedPeriodLabel =
    budgetMode === 'WEEKLY' ? formatWeekRange(selectedDate) : `${viewYear}년 ${viewMonth}월`;

  const budgetUsagePct =
    currentBudget > 0 ? Math.round((periodExpense / currentBudget) * 100) : null;
  const remaining = currentBudget - periodExpense;

  const expenseByCategoryMap = useMemo(() => {
    const m: Record<string, number> = {};
    for (const item of categoryExpenses) {
      m[item.category] = item.totalAmount;
    }
    return m;
  }, [categoryExpenses]);

  const allDisplayCategories = useMemo(() => {
    const set = new Set<string>(expenseCategories);
    Object.keys(currentCatBudgets).forEach((c) => set.add(c));
    categoryExpenses.forEach((c) => set.add(c.category));
    return Array.from(set);
  }, [expenseCategories, currentCatBudgets, categoryExpenses]);

  const allocatedTotal = useMemo(
    () => Object.values(currentCatBudgets).reduce((sum, v) => sum + v, 0),
    [currentCatBudgets]
  );

  const allocatedPct =
    currentBudget > 0 ? Math.round((allocatedTotal / currentBudget) * 100) : 0;

  const visibleCategoryRows = useMemo(() => {
    return allDisplayCategories
      .map((cat) => {
        const allocated = currentCatBudgets[cat] ?? 0;
        const spent = expenseByCategoryMap[cat] ?? 0;
        const weightPct = currentBudget > 0 ? Math.round((allocated / currentBudget) * 100) : 0;
        const usagePct = allocated > 0 ? Math.round((spent / allocated) * 100) : null;
        return { category: cat, allocated, spent, weightPct, usagePct };
      })
      .filter((row) => row.allocated > 0 || row.spent > 0)
      .sort((a, b) => b.allocated - a.allocated || b.spent - a.spent);
  }, [allDisplayCategories, currentCatBudgets, expenseByCategoryMap, currentBudget]);

  function shiftCalendarMonth(delta: number) {
    let nextM = viewMonth + delta;
    let nextY = viewYear;
    if (nextM < 1) {
      nextM = 12;
      nextY -= 1;
    } else if (nextM > 12) {
      nextM = 1;
      nextY += 1;
    }
    setViewYear(nextY);
    setViewMonth(nextM);
  }

  function resetToToday() {
    setSelectedDate(todayIso);
    setViewYear(todayYear);
    setViewMonth(todayMonth);
  }

  function openEditModal() {
    setEditAmountInput(currentBudget > 0 ? formatNumberInput(currentBudget) : '');
    setSplitDaily(true);
    setEditModalOpen(true);
  }

  function openCategoryModal() {
    const initial: Record<string, number> = {};
    for (const cat of allDisplayCategories) {
      initial[cat] = currentCatBudgets[cat] ?? 0;
    }
    setDraftCatAmounts(initial);
    setCatModalOpen(true);
  }

  const numericEditAmount = parseNumberInput(editAmountInput);
  const weeklyDailyAmount =
    budgetMode === 'WEEKLY' && numericEditAmount > 0
      ? roundByUnit(numericEditAmount / 7, roundingUnit)
      : 0;

  async function handleSubmitEditModal(e: FormEvent) {
    e.preventDefault();
    const amount = numericEditAmount;
    const budgetPayloads: BudgetUpsertPayload[] = [
      { period: budgetMode, periodKey: activePeriodKey, amount },
    ];
    const catPayloads: CategoryBudgetUpsertPayload[] = [];
    const summaryParts: string[] = [];

    if (amount <= 0) {
      for (const cat of Object.keys(currentCatBudgets)) {
        catPayloads.push({
          period: budgetMode,
          periodKey: activePeriodKey,
          category: cat,
          amount: 0,
        });
      }
      if (budgetMode === 'WEEKLY') {
        for (const dk of getWeekDateKeys(selectedWeekMonday)) {
          budgetPayloads.push({ period: 'DAILY', periodKey: dk, amount: 0 });
        }
      }
      setSaving(true);
      const ok = await onSaveBudgetsAndCategories(
        budgetPayloads,
        catPayloads,
        `${selectedPeriodLabel} 예산을 해제했습니다.`
      );
      setSaving(false);
      if (ok) setEditModalOpen(false);
      return;
    }

    // Preserve existing category ratios within the same period when total budget changes
    if (currentBudget > 0 && Object.keys(currentCatBudgets).length > 0) {
      for (const [cat, oldAmt] of Object.entries(currentCatBudgets)) {
        const ratio = oldAmt / currentBudget;
        catPayloads.push({
          period: budgetMode,
          periodKey: activePeriodKey,
          category: cat,
          amount: roundByUnit(amount * ratio, roundingUnit),
        });
      }
    }

    if (budgetMode === 'WEEKLY' && splitDaily) {
      const dayKeys = getWeekDateKeys(selectedWeekMonday);
      for (const dk of dayKeys) {
        budgetPayloads.push({
          period: 'DAILY',
          periodKey: dk,
          amount: weeklyDailyAmount,
        });
      }
      summaryParts.push(`일별 ${formatWon(weeklyDailyAmount)} × 7일`);
    }

    setSaving(true);
    const ok = await onSaveBudgetsAndCategories(
      budgetPayloads,
      catPayloads,
      summaryParts.length > 0
        ? `${selectedPeriodLabel} 예산 저장 · ${summaryParts.join(', ')}`
        : `${selectedPeriodLabel} 예산이 저장되었습니다.`
    );
    setSaving(false);
    if (ok) {
      setEditModalOpen(false);
    }
  }

  const draftCatSum = useMemo(
    () => Object.values(draftCatAmounts).reduce((sum, v) => sum + (v || 0), 0),
    [draftCatAmounts]
  );
  const draftCatPct = currentBudget > 0 ? Math.round((draftCatSum / currentBudget) * 100) : 0;

  async function handleSaveCategoryBudgets(e: FormEvent) {
    e.preventDefault();
    if (currentBudget <= 0) return;

    const payloads: CategoryBudgetUpsertPayload[] = allDisplayCategories.map((cat) => ({
      period: budgetMode,
      periodKey: activePeriodKey,
      category: cat,
      amount: Math.max(0, Math.round(draftCatAmounts[cat] ?? 0)),
    }));

    setSaving(true);
    const ok = await onSaveBudgetsAndCategories([], payloads, '카테고리별 예산이 저장되었습니다.');
    setSaving(false);
    if (ok) {
      setCatModalOpen(false);
    }
  }

  return (
    <div className="settings-stack">
      {/* 1. Interactive Calendar for Active Budget Mode */}
      <section className="card calendar-card" aria-label="예산 달력">
        {budgetMode === 'WEEKLY' && (
          <>
            <div className="calendar-nav">
              <button
                type="button"
                className="icon-btn"
                aria-label="이전 달"
                onClick={() => shiftCalendarMonth(-1)}
              >
                <ChevronLeft size={18} />
              </button>
              <div className="period-center">
                <Calendar size={15} className="icon-accent" />
                <strong className="period-title">
                  {viewYear}년 {viewMonth}월
                </strong>
                {(viewYear !== todayYear || viewMonth !== todayMonth) && (
                  <button type="button" className="today-pill" onClick={resetToToday}>
                    <RotateCcw size={11} />
                    <span>이번주</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                className="icon-btn"
                aria-label="다음 달"
                onClick={() => shiftCalendarMonth(1)}
              >
                <ChevronRight size={18} />
              </button>
            </div>

            <div className="cal-weekdays">
              {WEEKDAY_HEADERS.map((wd, idx) => (
                <span key={wd} className={idx === 5 ? 'sat' : idx === 6 ? 'sun' : undefined}>
                  {wd}
                </span>
              ))}
            </div>

            <div className="cal-weeks">
              {calendarWeeks.map((week) => {
                const weekMonday = week[0].weekMondayIso;
                const isSelectedWeek = weekMonday === selectedWeekMonday;
                const weekBudgetAmt = getBudgetAmount(budgetMap, 'WEEKLY', weekMonday);

                return (
                  <div
                    key={weekMonday}
                    className={`cal-week-row weekly-mode ${isSelectedWeek ? 'week-selected' : ''}`}
                  >
                    {week.map((cell) => {
                      const isToday = cell.iso === todayIso;
                      const dayBudgetAmt = getBudgetAmount(budgetMap, 'DAILY', cell.iso);

                      return (
                        <button
                          key={cell.iso}
                          type="button"
                          className={`cal-day-btn ${!cell.inMonth ? 'outside' : ''} ${
                            isToday ? 'today' : ''
                          }`}
                          onClick={() => setSelectedDate(cell.iso)}
                        >
                          <span className="cal-day-num">{cell.day}</span>
                          {dayBudgetAmt > 0 && (
                            <span className="cal-mini-amt">{formatCompactWon(dayBudgetAmt)}</span>
                          )}
                        </button>
                      );
                    })}
                    {weekBudgetAmt > 0 && (
                      <span
                        className="cal-week-badge"
                        title={`주 예산 ${formatWon(weekBudgetAmt)}`}
                      >
                        주 {formatCompactWon(weekBudgetAmt)}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {budgetMode === 'MONTHLY' && (
          <>
            <div className="calendar-nav">
              <button
                type="button"
                className="icon-btn"
                aria-label="이전 연도"
                onClick={() => setViewYear((y) => y - 1)}
              >
                <ChevronLeft size={18} />
              </button>
              <div className="period-center">
                <Calendar size={15} className="icon-accent" />
                <strong className="period-title">{viewYear}년</strong>
                {(viewYear !== todayYear || viewMonth !== todayMonth) && (
                  <button type="button" className="today-pill" onClick={resetToToday}>
                    <RotateCcw size={11} />
                    <span>이번달</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                className="icon-btn"
                aria-label="다음 연도"
                onClick={() => setViewYear((y) => y + 1)}
              >
                <ChevronRight size={18} />
              </button>
            </div>

            <div className="cal-month-grid">
              {MONTHS.map((m) => {
                const key = formatYearMonthKey(viewYear, m);
                const amt = getBudgetAmount(budgetMap, 'MONTHLY', key);
                const isSelected = m === viewMonth;
                const isThisMonth = viewYear === todayYear && m === todayMonth;
                return (
                  <button
                    key={m}
                    type="button"
                    className={`cal-month-btn ${isSelected ? 'selected' : ''} ${
                      isThisMonth ? 'today' : ''
                    }`}
                    onClick={() => setViewMonth(m)}
                  >
                    <strong>{m}월</strong>
                    <span className="cal-month-amt">{amt > 0 ? formatCompactWon(amt) : '-'}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* 2. Goal Budget Display Card */}
      <section className="card budget-goal-card">
        <div className="budget-goal-row">
          <div className="budget-goal-info">
            <div className="card-title-row">
              <Wallet className="icon-accent" size={17} />
              <span className="budget-goal-label">
                {goalTitle} · {selectedPeriodLabel}
              </span>
            </div>
            <strong className="budget-goal-amount">
              {currentBudget > 0 ? formatWon(currentBudget) : '미설정'}
            </strong>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={openEditModal}>
            <Pencil size={13} />
            <span>{currentBudget > 0 ? '수정' : '설정'}</span>
          </button>
        </div>
      </section>

      {/* 3. Progress Status Card */}
      {budgetUsagePct !== null ? (
        <section className={`card ${loadingExpense ? 'is-loading' : ''}`}>
          <div className="card-header">
            <h2>{selectedPeriodLabel} 현황</h2>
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
              <dt>{goalTitle}</dt>
              <dd>{formatWon(currentBudget)}</dd>
            </div>
            <div>
              <dt>기간 지출</dt>
              <dd className="expense">{formatWon(periodExpense)}</dd>
            </div>
            <div>
              <dt>{remaining >= 0 ? '남은 예산' : '초과 금액'}</dt>
              <dd className={remaining >= 0 ? 'income' : 'expense'}>
                {formatWon(Math.abs(remaining))}
              </dd>
            </div>
          </dl>
        </section>
      ) : (
        <section className="card">
          <div className="empty-compact">
            <strong>{selectedPeriodLabel}</strong>의 {goalTitle}을 설정하면 지출 진행률과 카테고리별
            예산을 함께 관리할 수 있어요.
          </div>
        </section>
      )}

      {/* 4. Category Budgets Section */}
      <section className="card" aria-label="카테고리별 예산">
        <div className="card-header">
          <div className="card-title-row">
            <PieChart className="icon-accent" size={17} />
            <h2>카테고리별 예산</h2>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={currentBudget <= 0}
            onClick={openCategoryModal}
          >
            <SlidersHorizontal size={13} />
            <span>비중 설정</span>
          </button>
        </div>

        {currentBudget <= 0 ? (
          <div className="empty-compact">
            먼저 위에서 <strong>{goalTitle}</strong>을 설정하면 카테고리별 예산 비중을 나눌 수
            있습니다.
          </div>
        ) : (
          <>
            <div className="cat-alloc-summary">
              <div className="cat-alloc-meta">
                <span>
                  배정 합계{' '}
                  <strong className={allocatedPct > 100 ? 'expense' : ''}>
                    {formatWon(allocatedTotal)} ({allocatedPct}%)
                  </strong>
                </span>
                <span className="hint-text">
                  {currentBudget - allocatedTotal >= 0
                    ? `미배정 ${formatWon(currentBudget - allocatedTotal)}`
                    : `${formatWon(allocatedTotal - currentBudget)} 초과`}
                </span>
              </div>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{
                    width: `${Math.min(allocatedPct, 100)}%`,
                    background: allocatedPct > 100 ? 'var(--expense)' : 'var(--primary)',
                  }}
                />
              </div>
            </div>

            {visibleCategoryRows.length === 0 ? (
              <div className="empty-compact top-gap">
                아직 배정된 카테고리 예산이 없습니다. <strong>비중 설정</strong> 버튼으로 전체 예산
                대비 카테고리 비중을 정해 보세요.
              </div>
            ) : (
              <div className="cat-budget-list top-gap">
                {visibleCategoryRows.map((row) => {
                  const isOver = row.usagePct !== null && row.usagePct > 100;
                  return (
                    <button
                      key={row.category}
                      type="button"
                      className="cat-budget-row"
                      onClick={openCategoryModal}
                    >
                      <div className="cat-budget-top">
                        <div className="cat-budget-name-group">
                          <strong>{row.category}</strong>
                          {row.allocated > 0 && (
                            <span className="cat-weight-pill">비중 {row.weightPct}%</span>
                          )}
                        </div>
                        <div className="cat-budget-numbers">
                          <span className={isOver ? 'expense' : ''}>{formatWon(row.spent)}</span>
                          <span className="hint-text">
                            / {row.allocated > 0 ? formatWon(row.allocated) : '미설정'}
                          </span>
                        </div>
                      </div>
                      <div className="bar-track">
                        <div
                          className="bar-fill"
                          style={{
                            width: `${
                              row.usagePct !== null
                                ? Math.min(Math.max(row.usagePct, row.spent > 0 ? 3 : 0), 100)
                                : 0
                            }%`,
                            background: isOver ? 'var(--expense)' : undefined,
                          }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>

      {/* 5. Unified Goal Budget Edit Bottom-Sheet Popup */}
      <div
        className={`sheet-overlay ${editModalOpen ? 'open' : ''}`}
        aria-hidden={!editModalOpen}
        onClick={(e) => {
          if (e.target === e.currentTarget && !saving) {
            setEditModalOpen(false);
          }
        }}
      >
        <div
          className={`bottom-sheet ${editModalOpen ? 'open' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-label="목표 예산 수정"
        >
          <div className="sheet-handle-area" onClick={() => !saving && setEditModalOpen(false)}>
            <span className="sheet-handle" />
          </div>

          <div className="sheet-body">
            <div className="card-header">
              <div>
                <h2>{goalTitle} 수정</h2>
                <p className="budget-period-sub">{selectedPeriodLabel}</p>
              </div>
              <button
                type="button"
                className="icon-btn"
                aria-label="닫기"
                onClick={() => !saving && setEditModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmitEditModal(e)}>
              <label className="field">
                <span>목표 금액 (원)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="금액 입력 (0이면 예산 해제)"
                  value={editAmountInput}
                  onChange={(e) => setEditAmountInput(formatNumberInput(e.target.value))}
                />
              </label>

              <div className="preset-row top-gap">
                {presets.map((val) => (
                  <button
                    key={val}
                    type="button"
                    className={`chip-btn ${numericEditAmount === val ? 'active' : ''}`}
                    onClick={() => setEditAmountInput(formatNumberInput(val))}
                  >
                    {formatPreset(val)}
                  </button>
                ))}
                {numericEditAmount > 0 && (
                  <button
                    type="button"
                    className="chip-btn"
                    onClick={() => setEditAmountInput('')}
                  >
                    예산 해제
                  </button>
                )}
              </div>

              {budgetMode === 'WEEKLY' && numericEditAmount > 0 && (
                <div className="modal-split-section">
                  <div className="split-rounding-block">
                    <span className="split-block-label">일별 분배 반올림 단위</span>
                    <div className="segmented-control four-col">
                      {ROUNDING_OPTIONS.map((opt) => (
                        <button
                          key={opt.unit}
                          type="button"
                          className={`seg-btn ${roundingUnit === opt.unit ? 'active' : ''}`}
                          onClick={() => setRoundingUnit(opt.unit)}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <ul className="manage-list top-gap">
                    <li className="manage-list-item">
                      <label className="select-check-row">
                        <input
                          type="checkbox"
                          className="asset-include-checkbox"
                          checked={splitDaily}
                          onChange={(e) => setSplitDaily(e.target.checked)}
                        />
                        <div>
                          <strong className="manage-item-name">일별 예산으로 분배 (7일)</strong>
                          <p className="manage-item-memo">
                            달력 각 날짜에 {formatWon(weeklyDailyAmount)} 표시
                          </p>
                        </div>
                      </label>
                      <strong className="asset-balance-text">{formatWon(weeklyDailyAmount)}</strong>
                    </li>
                  </ul>
                </div>
              )}

              <div className="inline-edit-actions top-gap">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={saving}
                  onClick={() => setEditModalOpen(false)}
                >
                  취소
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  <Check size={15} />
                  <span>{saving ? '저장 중...' : '저장'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* 6. Category Budget Allocation Bottom-Sheet Popup */}
      <div
        className={`sheet-overlay ${catModalOpen ? 'open' : ''}`}
        aria-hidden={!catModalOpen}
        onClick={(e) => {
          if (e.target === e.currentTarget && !saving) {
            setCatModalOpen(false);
          }
        }}
      >
        <div
          className={`bottom-sheet ${catModalOpen ? 'open' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-label="카테고리별 예산 비중 설정"
        >
          <div className="sheet-handle-area" onClick={() => !saving && setCatModalOpen(false)}>
            <span className="sheet-handle" />
          </div>

          <div className="sheet-body">
            <div className="card-header">
              <div>
                <h2>카테고리별 예산 설정</h2>
                <p className="budget-period-sub">
                  {selectedPeriodLabel} · 전체 {formatWon(currentBudget)}
                </p>
              </div>
              <button
                type="button"
                className="icon-btn"
                aria-label="닫기"
                onClick={() => !saving && setCatModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="cat-alloc-summary">
              <div className="cat-alloc-meta">
                <span>
                  배정 합계{' '}
                  <strong className={draftCatPct > 100 ? 'expense' : ''}>
                    {formatWon(draftCatSum)} ({draftCatPct}%)
                  </strong>
                </span>
                <span className="hint-text">
                  {currentBudget - draftCatSum >= 0
                    ? `남은 금액 ${formatWon(currentBudget - draftCatSum)}`
                    : `${formatWon(draftCatSum - currentBudget)} 초과`}
                </span>
              </div>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{
                    width: `${Math.min(draftCatPct, 100)}%`,
                    background: draftCatPct > 100 ? 'var(--expense)' : 'var(--primary)',
                  }}
                />
              </div>
            </div>

            <form onSubmit={(e) => void handleSaveCategoryBudgets(e)}>
              <div className="cat-slider-list top-gap">
                {allDisplayCategories.map((cat) => {
                  const amt = draftCatAmounts[cat] ?? 0;
                  const pct = currentBudget > 0 ? Math.round((amt / currentBudget) * 100) : 0;

                  return (
                    <div key={cat} className="cat-slider-item">
                      <div className="cat-slider-head">
                        <div className="cat-budget-name-group">
                          <strong>{cat}</strong>
                          <span className="cat-weight-pill">{pct}%</span>
                        </div>
                        <div className="cat-slider-amount-box">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={amt > 0 ? formatNumberInput(amt) : ''}
                            placeholder="0"
                            onChange={(e) => {
                              const nextAmt = parseNumberInput(e.target.value);
                              setDraftCatAmounts((prev) => ({ ...prev, [cat]: nextAmt }));
                            }}
                          />
                          <span>원</span>
                        </div>
                      </div>
                      <input
                        type="range"
                        className="cat-range-input"
                        min={0}
                        max={100}
                        step={1}
                        value={Math.min(pct, 100)}
                        onChange={(e) => {
                          const nextPct = Number(e.target.value);
                          const computed = roundByUnit((currentBudget * nextPct) / 100, 100);
                          setDraftCatAmounts((prev) => ({ ...prev, [cat]: computed }));
                        }}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="inline-edit-actions top-gap">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={saving}
                  onClick={() => setCatModalOpen(false)}
                >
                  취소
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  <Check size={15} />
                  <span>{saving ? '저장 중...' : '비중 저장'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
