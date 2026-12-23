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
  getDaysInMonth,
  getMonthDateKeys,
  getMonthWeekMondayKeys,
  getOwningYearMonthForWeek,
  getWeekDateKeys,
  roundByUnit,
  type BudgetMap,
  type CategoryBudgetMap,
} from '../utils/budget';
import {
  formatCompactWon,
  formatWeekRange,
  formatWon,
  getTodayIso,
  getWeekBounds,
} from '../utils/format';

type BudgetTab = 'WEEKLY' | 'MONTHLY';

interface BudgetViewProps {
  budgetMap: BudgetMap;
  categoryBudgetMap: CategoryBudgetMap;
  expenseCategories: string[];
  onSaveBudgetsAndCategories: (
    budgetPayloads: BudgetUpsertPayload[],
    categoryPayloads: CategoryBudgetUpsertPayload[],
    toastMsg?: string
  ) => Promise<boolean>;
}

const PERIOD_TABS: { value: BudgetTab; label: string; title: string }[] = [
  { value: 'WEEKLY', label: '주별', title: '주 목표 예산' },
  { value: 'MONTHLY', label: '월별', title: '월 목표 예산' },
];

const PRESETS_BY_TAB: Record<BudgetTab, number[]> = {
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
  budgetMap,
  categoryBudgetMap,
  expenseCategories,
  onSaveBudgetsAndCategories,
}: BudgetViewProps) {
  const todayIso = getTodayIso();
  const [todayYear, todayMonth] = todayIso.split('-').map(Number);

  const [activeTab, setActiveTab] = useState<BudgetTab>('MONTHLY');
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
  const [splitWeekly, setSplitWeekly] = useState(true);
  const [splitDaily, setSplitDaily] = useState(true);
  const [syncMonthlyFromWeekly, setSyncMonthlyFromWeekly] = useState(true);
  const [roundingUnit, setRoundingUnit] = useState<RoundingUnit>(100);

  // Category Budget Allocation Modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [draftCatAmounts, setDraftCatAmounts] = useState<Record<string, number>>({});
  const [syncCatAcrossPeriod, setSyncCatAcrossPeriod] = useState(true);

  const activePeriodKey = useMemo(() => {
    if (activeTab === 'WEEKLY') return getWeekBounds(selectedDate).start;
    return formatYearMonthKey(viewYear, viewMonth);
  }, [activeTab, selectedDate, viewYear, viewMonth]);

  const currentBudget = getBudgetAmount(budgetMap, activeTab, activePeriodKey);
  const currentCatBudgets = useMemo(
    () => getCategoryBudgetsForPeriod(categoryBudgetMap, activeTab, activePeriodKey),
    [categoryBudgetMap, activeTab, activePeriodKey]
  );

  // Fetch actual expenses (total + per-category) for the selected week/month
  useEffect(() => {
    let cancelled = false;
    setLoadingExpense(true);

    const query =
      activeTab === 'WEEKLY'
        ? { period: 'WEEKLY' as const, date: selectedDate }
        : { period: 'MONTHLY' as const, year: viewYear, month: viewMonth };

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
  }, [activeTab, selectedDate, viewYear, viewMonth]);

  const meta = PERIOD_TABS.find((t) => t.value === activeTab)!;
  const presets = PRESETS_BY_TAB[activeTab];
  const calendarWeeks = useMemo(
    () => buildMonthCalendarWeeks(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const selectedWeekMonday = getWeekBounds(selectedDate).start;
  const selectedPeriodLabel =
    activeTab === 'WEEKLY' ? formatWeekRange(selectedDate) : `${viewYear}년 ${viewMonth}월`;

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
    setEditAmountInput(currentBudget > 0 ? String(currentBudget) : '');
    setSplitWeekly(true);
    setSplitDaily(true);
    setSyncMonthlyFromWeekly(true);
    setEditModalOpen(true);
  }

  function openCategoryModal() {
    const initial: Record<string, number> = {};
    for (const cat of allDisplayCategories) {
      initial[cat] = currentCatBudgets[cat] ?? 0;
    }
    setDraftCatAmounts(initial);
    setSyncCatAcrossPeriod(true);
    setCatModalOpen(true);
  }

  // Live preview inside the Unified Edit Budget Popup
  const numericEditAmount = Number(editAmountInput.replace(/[^\d]/g, '')) || 0;

  const editPreview = useMemo(() => {
    if (numericEditAmount <= 0) return null;

    if (activeTab === 'MONTHLY') {
      const weekKeys = getMonthWeekMondayKeys(viewYear, viewMonth);
      const dayKeys = getMonthDateKeys(viewYear, viewMonth);
      const weeklyAmount =
        weekKeys.length > 0 ? roundByUnit(numericEditAmount / weekKeys.length, roundingUnit) : 0;
      const dailyAmount =
        dayKeys.length > 0 ? roundByUnit(numericEditAmount / dayKeys.length, roundingUnit) : 0;
      return {
        weekKeys,
        weeklyAmount,
        dayKeys,
        dailyAmount,
        ownerMonth: null as { year: number; month: number; key: string } | null,
        projectedMonthAmount: 0,
      };
    }

    // WEEKLY
    const dayKeys = getWeekDateKeys(selectedWeekMonday);
    const dailyAmount = roundByUnit(numericEditAmount / 7, roundingUnit);
    const owner = getOwningYearMonthForWeek(selectedWeekMonday);
    const ownerWeeks = getMonthWeekMondayKeys(owner.year, owner.month);
    const oldMonthBudget = getBudgetAmount(budgetMap, 'MONTHLY', owner.key);
    const oldWeekBudget = getBudgetAmount(budgetMap, 'WEEKLY', selectedWeekMonday);

    let projectedMonthAmount = 0;
    if (oldMonthBudget > 0 && oldWeekBudget > 0) {
      // Proportional adjustment preserving delta
      projectedMonthAmount = Math.max(0, oldMonthBudget + (numericEditAmount - oldWeekBudget));
    } else if (oldMonthBudget > 0 && oldWeekBudget === 0) {
      const otherWeeksSum = ownerWeeks
        .filter((wk) => wk !== selectedWeekMonday)
        .reduce((sum, wk) => sum + getBudgetAmount(budgetMap, 'WEEKLY', wk), 0);
      projectedMonthAmount =
        otherWeeksSum > 0
          ? otherWeeksSum + numericEditAmount
          : Math.max(oldMonthBudget, roundByUnit(numericEditAmount * ownerWeeks.length, roundingUnit));
    } else {
      projectedMonthAmount = roundByUnit(numericEditAmount * ownerWeeks.length, roundingUnit);
    }

    return {
      weekKeys: ownerWeeks,
      weeklyAmount: numericEditAmount,
      dayKeys,
      dailyAmount,
      ownerMonth: owner,
      projectedMonthAmount,
    };
  }, [activeTab, numericEditAmount, viewYear, viewMonth, selectedWeekMonday, roundingUnit, budgetMap]);

  async function handleSubmitEditModal(e: FormEvent) {
    e.preventDefault();
    const amount = numericEditAmount;
    const budgetPayloads: BudgetUpsertPayload[] = [
      { period: activeTab, periodKey: activePeriodKey, amount },
    ];
    const catPayloads: CategoryBudgetUpsertPayload[] = [];
    const summaryParts: string[] = [];

    if (amount <= 0) {
      // Clear current period budget and its category budgets
      for (const cat of Object.keys(currentCatBudgets)) {
        catPayloads.push({
          period: activeTab,
          periodKey: activePeriodKey,
          category: cat,
          amount: 0,
        });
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

    // 1. Scale existing category budgets of the edited period proportionally by ratio
    const existingCats = currentCatBudgets;
    const oldTotal = currentBudget;
    const scaledCurrentRatios: Record<string, number> = {};
    if (oldTotal > 0 && Object.keys(existingCats).length > 0) {
      for (const [cat, oldAmt] of Object.entries(existingCats)) {
        const ratio = oldAmt / oldTotal;
        scaledCurrentRatios[cat] = ratio;
        catPayloads.push({
          period: activeTab,
          periodKey: activePeriodKey,
          category: cat,
          amount: roundByUnit(amount * ratio, roundingUnit),
        });
      }
    }

    if (activeTab === 'MONTHLY' && editPreview) {
      if (splitWeekly) {
        for (const wk of editPreview.weekKeys) {
          budgetPayloads.push({
            period: 'WEEKLY',
            periodKey: wk,
            amount: editPreview.weeklyAmount,
          });
          // Propagate monthly category ratios to each week
          if (Object.keys(scaledCurrentRatios).length > 0) {
            for (const [cat, ratio] of Object.entries(scaledCurrentRatios)) {
              catPayloads.push({
                period: 'WEEKLY',
                periodKey: wk,
                category: cat,
                amount: roundByUnit(editPreview.weeklyAmount * ratio, roundingUnit),
              });
            }
          }
        }
        summaryParts.push(
          `주별 ${formatWon(editPreview.weeklyAmount)} × ${editPreview.weekKeys.length}주`
        );
      }

      if (splitDaily) {
        for (const dk of editPreview.dayKeys) {
          budgetPayloads.push({
            period: 'DAILY',
            periodKey: dk,
            amount: editPreview.dailyAmount,
          });
        }
        summaryParts.push(
          `일별 ${formatWon(editPreview.dailyAmount)} × ${editPreview.dayKeys.length}일`
        );
      }
    }

    if (activeTab === 'WEEKLY' && editPreview) {
      if (splitDaily) {
        for (const dk of editPreview.dayKeys) {
          budgetPayloads.push({
            period: 'DAILY',
            periodKey: dk,
            amount: editPreview.dailyAmount,
          });
        }
        summaryParts.push(`일별 ${formatWon(editPreview.dailyAmount)} × 7일`);
      }

      if (syncMonthlyFromWeekly && editPreview.ownerMonth && editPreview.projectedMonthAmount > 0) {
        const ownerKey = editPreview.ownerMonth.key;
        const oldMonthAmt = getBudgetAmount(budgetMap, 'MONTHLY', ownerKey);
        budgetPayloads.push({
          period: 'MONTHLY',
          periodKey: ownerKey,
          amount: editPreview.projectedMonthAmount,
        });

        // Proportionally scale owning month's category budgets too
        const ownerCats = getCategoryBudgetsForPeriod(categoryBudgetMap, 'MONTHLY', ownerKey);
        if (oldMonthAmt > 0 && Object.keys(ownerCats).length > 0) {
          for (const [cat, oldCatAmt] of Object.entries(ownerCats)) {
            const ratio = oldCatAmt / oldMonthAmt;
            catPayloads.push({
              period: 'MONTHLY',
              periodKey: ownerKey,
              category: cat,
              amount: roundByUnit(editPreview.projectedMonthAmount * ratio, roundingUnit),
            });
          }
        } else if (Object.keys(scaledCurrentRatios).length > 0) {
          for (const [cat, ratio] of Object.entries(scaledCurrentRatios)) {
            catPayloads.push({
              period: 'MONTHLY',
              periodKey: ownerKey,
              category: cat,
              amount: roundByUnit(editPreview.projectedMonthAmount * ratio, roundingUnit),
            });
          }
        }

        summaryParts.push(
          `${editPreview.ownerMonth.month}월 예산 ${formatWon(editPreview.projectedMonthAmount)} 연동`
        );
      }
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

  // Category modal totals
  const draftCatSum = useMemo(
    () => Object.values(draftCatAmounts).reduce((sum, v) => sum + (v || 0), 0),
    [draftCatAmounts]
  );
  const draftCatPct = currentBudget > 0 ? Math.round((draftCatSum / currentBudget) * 100) : 0;

  async function handleSaveCategoryBudgets(e: FormEvent) {
    e.preventDefault();
    if (currentBudget <= 0) return;

    const payloads: CategoryBudgetUpsertPayload[] = [];
    for (const cat of allDisplayCategories) {
      const amt = Math.max(0, Math.round(draftCatAmounts[cat] ?? 0));
      payloads.push({
        period: activeTab,
        periodKey: activePeriodKey,
        category: cat,
        amount: amt,
      });
    }

    // Proportional cross-period sync (Monthly <-> Weekly)
    if (syncCatAcrossPeriod) {
      if (activeTab === 'MONTHLY') {
        const weekKeys = getMonthWeekMondayKeys(viewYear, viewMonth);
        for (const wk of weekKeys) {
          const wkBudget = getBudgetAmount(budgetMap, 'WEEKLY', wk);
          if (wkBudget <= 0) continue;
          for (const cat of allDisplayCategories) {
            const amt = draftCatAmounts[cat] ?? 0;
            const ratio = amt / currentBudget;
            payloads.push({
              period: 'WEEKLY',
              periodKey: wk,
              category: cat,
              amount: amt > 0 ? roundByUnit(wkBudget * ratio, roundingUnit) : 0,
            });
          }
        }
      } else {
        const owner = getOwningYearMonthForWeek(selectedWeekMonday);
        const monthBudget = getBudgetAmount(budgetMap, 'MONTHLY', owner.key);
        if (monthBudget > 0) {
          for (const cat of allDisplayCategories) {
            const amt = draftCatAmounts[cat] ?? 0;
            const ratio = amt / currentBudget;
            payloads.push({
              period: 'MONTHLY',
              periodKey: owner.key,
              category: cat,
              amount: amt > 0 ? roundByUnit(monthBudget * ratio, roundingUnit) : 0,
            });
          }
        }
      }
    }

    setSaving(true);
    const ok = await onSaveBudgetsAndCategories(
      [],
      payloads,
      syncCatAcrossPeriod
        ? '카테고리별 예산이 저장되었습니다 (월별·주별 비중 연동).'
        : '카테고리별 예산이 저장되었습니다.'
    );
    setSaving(false);
    if (ok) {
      setCatModalOpen(false);
    }
  }

  return (
    <div className="settings-stack">
      {/* 1. Period Tabs (주별 | 월별) */}
      <section className="card period-card" aria-label="예산 기간 선택">
        <div className="segmented-control two-col" role="tablist">
          {PERIOD_TABS.map((tab) => (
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

      {/* 2. Interactive Calendar */}
      <section className="card calendar-card" aria-label="예산 달력">
        {activeTab === 'WEEKLY' && (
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

        {activeTab === 'MONTHLY' && (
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

      {/* 3. Goal Budget Display Card (Amount + Edit Button -> Popup) */}
      <section className="card budget-goal-card">
        <div className="budget-goal-row">
          <div className="budget-goal-info">
            <div className="card-title-row">
              <Wallet className="icon-accent" size={17} />
              <span className="budget-goal-label">
                {meta.title} · {selectedPeriodLabel}
              </span>
            </div>
            <strong className="budget-goal-amount">
              {currentBudget > 0 ? formatWon(currentBudget) : '미설정'}
            </strong>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={openEditModal}
          >
            <Pencil size={13} />
            <span>{currentBudget > 0 ? '수정' : '설정'}</span>
          </button>
        </div>
      </section>

      {/* 4. Progress Status Card */}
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
              <dt>{meta.title}</dt>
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
            <strong>{selectedPeriodLabel}</strong>의 {meta.title}을 설정하면 지출 진행률과 카테고리별
            예산을 함께 관리할 수 있어요.
          </div>
        </section>
      )}

      {/* 5. Category Budgets Section */}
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
            먼저 위에서 <strong>{meta.title}</strong>을 설정하면 카테고리별 예산 비중을 나눌 수
            있습니다.
          </div>
        ) : (
          <>
            {/* Overall allocation ratio bar */}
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
                          <span className={isOver ? 'expense' : ''}>
                            {formatWon(row.spent)}
                          </span>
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

      {/* 6. Unified Goal Budget Edit Bottom-Sheet Popup */}
      <div
        className={`sheet-backdrop ${editModalOpen ? 'open' : ''}`}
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
                <h2>{meta.title} 수정</h2>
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
                  type="number"
                  min={0}
                  step={10000}
                  placeholder="금액 입력 (0이면 예산 해제)"
                  value={editAmountInput}
                  onChange={(e) => setEditAmountInput(e.target.value)}
                />
              </label>

              <div className="preset-row top-gap">
                {presets.map((val) => (
                  <button
                    key={val}
                    type="button"
                    className={`chip-btn ${numericEditAmount === val ? 'active' : ''}`}
                    onClick={() => setEditAmountInput(String(val))}
                  >
                    {formatPreset(val)}
                  </button>
                ))}
                {numericEditAmount > 0 && (
                  <button
                    type="button"
                    className="chip-btn"
                    onClick={() => setEditAmountInput('0')}
                  >
                    예산 해제
                  </button>
                )}
              </div>

              {numericEditAmount > 0 && editPreview && (
                <div className="modal-split-section">
                  <div className="split-rounding-block">
                    <span className="split-block-label">분배 · 연동 반올림 단위</span>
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
                    {activeTab === 'MONTHLY' && (
                      <>
                        <li className="manage-list-item">
                          <label className="select-check-row">
                            <input
                              type="checkbox"
                              className="asset-include-checkbox"
                              checked={splitWeekly}
                              onChange={(e) => setSplitWeekly(e.target.checked)}
                            />
                            <div>
                              <strong className="manage-item-name">
                                주별 예산으로 분배 ({editPreview.weekKeys.length}주)
                              </strong>
                              <p className="manage-item-memo">
                                주당 {formatWon(editPreview.weeklyAmount)} · 카테고리 비중 연동
                              </p>
                            </div>
                          </label>
                          <strong className="asset-balance-text">
                            {formatWon(editPreview.weeklyAmount)}
                          </strong>
                        </li>

                        <li className="manage-list-item">
                          <label className="select-check-row">
                            <input
                              type="checkbox"
                              className="asset-include-checkbox"
                              checked={splitDaily}
                              onChange={(e) => setSplitDaily(e.target.checked)}
                            />
                            <div>
                              <strong className="manage-item-name">
                                일별 예산으로 분배 ({getDaysInMonth(viewYear, viewMonth)}일)
                              </strong>
                              <p className="manage-item-memo">
                                달력 각 날짜에 {formatWon(editPreview.dailyAmount)} 표시
                              </p>
                            </div>
                          </label>
                          <strong className="asset-balance-text">
                            {formatWon(editPreview.dailyAmount)}
                          </strong>
                        </li>
                      </>
                    )}

                    {activeTab === 'WEEKLY' && (
                      <>
                        <li className="manage-list-item">
                          <label className="select-check-row">
                            <input
                              type="checkbox"
                              className="asset-include-checkbox"
                              checked={splitDaily}
                              onChange={(e) => setSplitDaily(e.target.checked)}
                            />
                            <div>
                              <strong className="manage-item-name">
                                일별 예산으로 분배 (7일)
                              </strong>
                              <p className="manage-item-memo">
                                달력 각 날짜에 {formatWon(editPreview.dailyAmount)} 표시
                              </p>
                            </div>
                          </label>
                          <strong className="asset-balance-text">
                            {formatWon(editPreview.dailyAmount)}
                          </strong>
                        </li>

                        {editPreview.ownerMonth && (
                          <li className="manage-list-item">
                            <label className="select-check-row">
                              <input
                                type="checkbox"
                                className="asset-include-checkbox"
                                checked={syncMonthlyFromWeekly}
                                onChange={(e) => setSyncMonthlyFromWeekly(e.target.checked)}
                              />
                              <div>
                                <strong className="manage-item-name">
                                  {editPreview.ownerMonth.month}월 예산에도 비율 연동
                                </strong>
                                <p className="manage-item-memo">
                                  월 총액 및 카테고리 예산 비율 자동 조정
                                </p>
                              </div>
                            </label>
                            <strong className="asset-balance-text">
                              {formatWon(editPreview.projectedMonthAmount)}
                            </strong>
                          </li>
                        )}
                      </>
                    )}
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

      {/* 7. Category Budget Allocation Bottom-Sheet Popup */}
      <div
        className={`sheet-backdrop ${catModalOpen ? 'open' : ''}`}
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
                            type="number"
                            min={0}
                            step={1000}
                            value={amt || ''}
                            placeholder="0"
                            onChange={(e) => {
                              const nextAmt = Math.max(0, Number(e.target.value) || 0);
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
                          const computed = roundByUnit(
                            (currentBudget * nextPct) / 100,
                            roundingUnit >= 100 ? roundingUnit : 100
                          );
                          setDraftCatAmounts((prev) => ({ ...prev, [cat]: computed }));
                        }}
                      />
                    </div>
                  );
                })}
              </div>

              <label className="select-check-row top-gap sync-ratio-check">
                <input
                  type="checkbox"
                  className="asset-include-checkbox"
                  checked={syncCatAcrossPeriod}
                  onChange={(e) => setSyncCatAcrossPeriod(e.target.checked)}
                />
                <span className="hint-text">
                  {activeTab === 'MONTHLY'
                    ? '이번 달 주별 예산에도 같은 카테고리 비중(%) 연동'
                    : '해당 월의 월별 예산에도 같은 카테고리 비중(%) 연동'}
                </span>
              </label>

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
