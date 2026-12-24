import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { ExpenseSplitHero } from './stats/ExpenseSplitHero';
import type { BudgetMode, ExpenseSplitStyle, LedgerSummary, StatsPeriod } from '../types/ledger';
import { getBudgetAmount, getPeriodKeyFromSelection, type BudgetMap } from '../utils/budget';
import { formatCompactWon, formatFullKoreanDate, formatWeekRange, formatWon } from '../utils/format';

interface StatsDashboardProps {
  period: StatsPeriod;
  selectedDate: string;
  selectedYear: number;
  selectedMonth: number;
  summary: LedgerSummary | null;
  budgetMap: BudgetMap;
  budgetMode: BudgetMode;
  showNetBalance: boolean;
  showBudgetInStats: boolean;
  expenseSplitStyle: ExpenseSplitStyle;
  selectedCategoryFilter: string | null;
  loading: boolean;
  isCurrentPeriod: boolean;
  onChangePeriod: (period: StatsPeriod) => void;
  onPrev: () => void;
  onNext: () => void;
  onResetToday: () => void;
  onSelectMonthFromYearly: (month: number) => void;
  onToggleCategoryFilter: (category: string) => void;
  onOpenBudgetSetting: () => void;
}

const PERIOD_OPTIONS: { value: StatsPeriod; label: string }[] = [
  { value: 'DAILY', label: '일별' },
  { value: 'WEEKLY', label: '주별' },
  { value: 'MONTHLY', label: '월별' },
  { value: 'YEARLY', label: '년별' },
];

const BUDGET_LABEL_BY_PERIOD: Record<StatsPeriod, string> = {
  DAILY: '일 목표 예산',
  WEEKLY: '주 목표 예산',
  MONTHLY: '월 목표 예산',
  YEARLY: '연 목표 예산',
};

export function StatsDashboard({
  period,
  selectedDate,
  selectedYear,
  selectedMonth,
  summary,
  budgetMap,
  budgetMode,
  showNetBalance,
  showBudgetInStats,
  expenseSplitStyle,
  selectedCategoryFilter,
  loading,
  isCurrentPeriod,
  onChangePeriod,
  onPrev,
  onNext,
  onResetToday,
  onSelectMonthFromYearly,
  onToggleCategoryFilter,
  onOpenBudgetSetting,
}: StatsDashboardProps) {
  const totalExpense = summary?.totalExpense ?? 0;
  const regularExpense = summary?.regularExpense ?? totalExpense;
  const creditCardExpense = summary?.creditCardExpense ?? 0;
  const totalIncome = summary?.totalIncome ?? 0;
  const netAmount = summary?.netAmount ?? 0;
  const categories = summary?.expenseByCategory ?? [];
  const monthlyTrend = summary?.monthlyTrend ?? [];

  const periodTitle =
    period === 'DAILY'
      ? formatFullKoreanDate(selectedDate)
      : period === 'WEEKLY'
        ? formatWeekRange(selectedDate)
        : period === 'MONTHLY'
          ? `${selectedYear}년 ${selectedMonth}월`
          : `${selectedYear}년`;

  const resetLabel =
    period === 'DAILY'
      ? '오늘'
      : period === 'WEEKLY'
        ? '이번주'
        : period === 'MONTHLY'
          ? '이번달'
          : '올해';

  const currentPeriodKey = getPeriodKeyFromSelection(
    period,
    selectedDate,
    selectedYear,
    selectedMonth
  );
  const currentPeriodBudget = getBudgetAmount(budgetMap, period, currentPeriodKey);
  const budgetUsagePct =
    currentPeriodBudget > 0 ? Math.round((totalExpense / currentPeriodBudget) * 100) : null;
  const remainingBudget = currentPeriodBudget - totalExpense;

  const showSplit = creditCardExpense > 0 && totalExpense > 0;
  const maxMonthlyExpense = monthlyTrend.reduce(
    (max, item) => Math.max(max, item.totalExpense),
    0
  );

  const budgetFooter =
    showBudgetInStats && period === budgetMode ? (
      <div className="budget-box">
        {budgetUsagePct !== null ? (
          <>
            <div className="budget-meta">
              <span>
                {BUDGET_LABEL_BY_PERIOD[period]} {formatWon(currentPeriodBudget)}
              </span>
              <strong className={budgetUsagePct > 100 ? 'budget-over' : ''}>
                {budgetUsagePct}% 사용
              </strong>
            </div>
            <div className="budget-track">
              <div
                className={`budget-fill ${
                  budgetUsagePct > 100 ? 'over' : budgetUsagePct >= 80 ? 'warn' : ''
                }`}
                style={{ width: `${Math.min(budgetUsagePct, 100)}%` }}
              />
            </div>
            <p className="budget-sub">
              {remainingBudget >= 0
                ? `남은 예산 ${formatWon(remainingBudget)}`
                : `예산 ${formatWon(Math.abs(remainingBudget))} 초과`}
            </p>
          </>
        ) : (
          <button type="button" className="budget-setup-link" onClick={onOpenBudgetSetting}>
            + 예산 탭에서 {BUDGET_LABEL_BY_PERIOD[period]}을 설정해 보세요
          </button>
        )}
      </div>
    ) : null;

  return (
    <div className="stats-stack">
      <section className="card period-card" aria-label="기간 선택">
        <div className="segmented-control four-col" role="tablist" aria-label="가계부 단위">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={period === opt.value}
              className={`seg-btn ${period === opt.value ? 'active' : ''}`}
              onClick={() => onChangePeriod(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="period-nav-row">
          <button type="button" className="icon-btn" onClick={onPrev} aria-label="이전 기간">
            <ChevronLeft size={19} />
          </button>

          <div className="period-center">
            <strong className="period-title">{periodTitle}</strong>
            {!isCurrentPeriod && (
              <button type="button" className="today-pill" onClick={onResetToday}>
                <RotateCcw size={11} />
                <span>{resetLabel}</span>
              </button>
            )}
          </div>

          <button type="button" className="icon-btn" onClick={onNext} aria-label="다음 기간">
            <ChevronRight size={19} />
          </button>
        </div>
      </section>

      <ExpenseSplitHero
        style={expenseSplitStyle}
        totalExpense={totalExpense}
        regularExpense={regularExpense}
        creditCardExpense={creditCardExpense}
        totalIncome={totalIncome}
        showSplit={showSplit}
        showNetBalance={showNetBalance}
        netAmount={netAmount}
        loading={loading}
        footer={budgetFooter}
      />

      {period === 'YEARLY' && monthlyTrend.length > 0 && (
        <section className="card" aria-label="월별 지출 추이">
          <div className="card-header">
            <h2>{selectedYear}년 월별 지출 추이</h2>
            <span className="hint-text">월 터치 시 상세 보기</span>
          </div>

          <div className="trend-chart">
            {monthlyTrend.map((item) => {
              const heightPct =
                maxMonthlyExpense > 0
                  ? Math.round((item.totalExpense / maxMonthlyExpense) * 100)
                  : 0;
              return (
                <button
                  key={item.month}
                  type="button"
                  className="trend-col"
                  onClick={() => onSelectMonthFromYearly(item.month)}
                  title={`${item.month}월 지출 ${formatWon(item.totalExpense)} / 수입 ${formatWon(item.totalIncome)}`}
                >
                  <span className="trend-val">
                    {item.totalExpense > 0 ? formatCompactWon(item.totalExpense) : ''}
                  </span>
                  <div className="trend-bar-wrap">
                    <div
                      className={`trend-bar ${item.totalExpense > 0 ? 'has-data' : ''}`}
                      style={{ height: `${item.totalExpense > 0 ? Math.max(heightPct, 8) : 4}%` }}
                    />
                  </div>
                  <span className="trend-month">{item.month}월</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section className="card" aria-label="카테고리별 지출 통계">
        <div className="card-header">
          <h2>카테고리별 지출</h2>
        </div>

        {categories.length === 0 ? (
          <div className="empty-compact">이 기간에 기록된 지출이 없습니다.</div>
        ) : (
          <div className="bar-list">
            {categories.map((cat) => {
              const pct =
                totalExpense > 0 ? Math.round((cat.totalAmount / totalExpense) * 100) : 0;
              const isSelected = selectedCategoryFilter === cat.category;
              return (
                <button
                  key={cat.category}
                  type="button"
                  className={`bar-row bar-row-btn ${isSelected ? 'active' : ''}`}
                  onClick={() => onToggleCategoryFilter(cat.category)}
                >
                  <div className="bar-meta">
                    <span className="bar-cat">
                      {cat.category} <small>({cat.count}건)</small>
                    </span>
                    <span className="bar-amount">
                      {formatWon(cat.totalAmount)} <small>{pct}%</small>
                    </span>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${Math.max(pct, 3)}%` }} />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
