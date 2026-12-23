import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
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
  const creditPct =
    totalExpense > 0 ? Math.round((creditCardExpense / totalExpense) * 100) : 0;
  const regularPct = totalExpense > 0 ? 100 - creditPct : 0;

  const maxMonthlyExpense = monthlyTrend.reduce(
    (max, item) => Math.max(max, item.totalExpense),
    0
  );

  // Donut SVG geometry for Style 3
  const donutRadius = 26;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const regularStroke = (regularPct / 100) * donutCircumference;
  const creditStroke = (creditPct / 100) * donutCircumference;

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

      <section className={`finance-hero ${loading ? 'is-loading' : ''}`} aria-label="기간 요약">
        {showNetBalance && (
          <div className="hero-top-net-row">
            <strong className="hero-balance-value">
              {netAmount > 0 ? '+' : ''}
              {formatWon(netAmount)}
            </strong>
          </div>
        )}

        {/* Style 1: Integrated Expense Main Card + Income Strip */}
        {showSplit && expenseSplitStyle === 'integrated' ? (
          <div className="hero-integrated-stack">
            <div className="hero-integrated-expense">
              <div className="hero-integrated-top">
                <span className="hero-metric-label">
                  <TrendingDown size={14} className="metric-icon expense-light" />
                  지출
                </span>
                <strong className="hero-integrated-total">{formatWon(totalExpense)}</strong>
              </div>

              <div className="dual-ratio-track">
                {regularPct > 0 && (
                  <div className="dual-ratio-regular" style={{ width: `${regularPct}%` }} />
                )}
                <div className="dual-ratio-credit" style={{ width: `${creditPct}%` }} />
              </div>

              <div className="hero-integrated-pills">
                <div className="hero-split-pill regular">
                  <span className="split-item">
                    <i className="split-dot regular" />
                    현금·직불 {regularPct}%
                  </span>
                  <strong>{formatWon(regularExpense)}</strong>
                </div>
                <div className="hero-split-pill credit">
                  <span className="split-item">
                    <i className="split-dot credit" />
                    신용 {creditPct}%
                  </span>
                  <strong>{formatWon(creditCardExpense)}</strong>
                </div>
              </div>
            </div>

            <div className="hero-income-strip">
              <span className="hero-metric-label">
                <TrendingUp size={14} className="metric-icon income-light" />
                수입
              </span>
              <strong>{formatWon(totalIncome)}</strong>
            </div>
          </div>
        ) : (
          <>
            <div className="hero-split">
              <div className="hero-metric">
                <span className="hero-metric-label">
                  <TrendingDown size={14} className="metric-icon expense-light" />
                  지출
                </span>
                <strong>{formatWon(totalExpense)}</strong>
              </div>
              <div className="hero-divider" />
              <div className="hero-metric">
                <span className="hero-metric-label">
                  <TrendingUp size={14} className="metric-icon income-light" />
                  수입
                </span>
                <strong>{formatWon(totalIncome)}</strong>
              </div>
            </div>

            {/* Style 3: Donut Chart */}
            {showSplit && expenseSplitStyle === 'donut' && (
              <div className="hero-donut-box" aria-label="지출 구성 도넛 차트">
                <div className="hero-donut-wrap">
                  <svg width="68" height="68" viewBox="0 0 68 68" className="hero-donut-svg">
                    <circle
                      cx="34"
                      cy="34"
                      r={donutRadius}
                      fill="none"
                      stroke="rgba(255,255,255,0.18)"
                      strokeWidth="9"
                    />
                    <circle
                      cx="34"
                      cy="34"
                      r={donutRadius}
                      fill="none"
                      stroke="#34d399"
                      strokeWidth="9"
                      strokeDasharray={`${regularStroke} ${donutCircumference}`}
                    />
                    <circle
                      cx="34"
                      cy="34"
                      r={donutRadius}
                      fill="none"
                      stroke="#fbbf24"
                      strokeWidth="9"
                      strokeDasharray={`${creditStroke} ${donutCircumference}`}
                      strokeDashoffset={-regularStroke}
                    />
                  </svg>
                  <span className="hero-donut-center">지출</span>
                </div>

                <div className="hero-donut-legend">
                  <div className="hero-donut-row">
                    <span className="split-item">
                      <i className="split-dot regular" />
                      현금·직불
                    </span>
                    <strong>
                      {formatWon(regularExpense)} <small>({regularPct}%)</small>
                    </strong>
                  </div>
                  <div className="hero-donut-row">
                    <span className="split-item">
                      <i className="split-dot credit" />
                      신용
                    </span>
                    <strong>
                      {formatWon(creditCardExpense)} <small>({creditPct}%)</small>
                    </strong>
                  </div>
                </div>
              </div>
            )}

            {/* Style 4: Bold Segment Bar with In-Bar Labels */}
            {showSplit && expenseSplitStyle === 'bold-bar' && (
              <div className="hero-bold-split" aria-label="현금·직불 및 신용 지출 비율">
                <div className="bold-ratio-track">
                  {regularPct > 0 && (
                    <div className="bold-ratio-seg regular" style={{ width: `${regularPct}%` }}>
                      {regularPct >= 14 ? `${regularPct}%` : ''}
                    </div>
                  )}
                  <div className="bold-ratio-seg credit" style={{ width: `${creditPct}%` }}>
                    {creditPct >= 14 ? `${creditPct}%` : ''}
                  </div>
                </div>
                <div className="bold-split-labels">
                  <div>
                    <span className="bold-label-tag regular">현금·직불</span>
                    <strong>{formatWon(regularExpense)}</strong>
                  </div>
                  <div className="align-right">
                    <span className="bold-label-tag credit">신용</span>
                    <strong>{formatWon(creditCardExpense)}</strong>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {showBudgetInStats && period === budgetMode && (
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
        )}
      </section>

      {/* Style 2: Separate Card below Hero */}
      {showSplit && expenseSplitStyle === 'separate-card' && (
        <section className="card separate-split-card" aria-label="지출 결제 구성">
          <div className="card-header">
            <h2>지출 결제 구성</h2>
            <span className="hint-text">총 {formatWon(totalExpense)}</span>
          </div>
          <div className="separate-ratio-track">
            {regularPct > 0 && (
              <div className="separate-ratio-regular" style={{ width: `${regularPct}%` }} />
            )}
            <div className="separate-ratio-credit" style={{ width: `${creditPct}%` }} />
          </div>
          <div className="separate-split-grid">
            <div className="separate-split-tile regular">
              <span>현금·직불 ({regularPct}%)</span>
              <strong>{formatWon(regularExpense)}</strong>
            </div>
            <div className="separate-split-tile credit">
              <span>신용 ({creditPct}%)</span>
              <strong>{formatWon(creditCardExpense)}</strong>
            </div>
          </div>
        </section>
      )}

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
