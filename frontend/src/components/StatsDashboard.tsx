import { ChevronLeft, ChevronRight, Landmark, RotateCcw, TrendingDown, TrendingUp } from 'lucide-react';
import type { AssetOverview, LedgerSummary, StatsPeriod } from '../types/ledger';
import { formatCompactWon, formatFullKoreanDate, formatWon } from '../utils/format';

interface StatsDashboardProps {
  period: StatsPeriod;
  selectedDate: string;
  selectedYear: number;
  selectedMonth: number;
  summary: LedgerSummary | null;
  assetOverview: AssetOverview | null;
  monthlyBudget: number;
  loading: boolean;
  isCurrentPeriod: boolean;
  onChangePeriod: (period: StatsPeriod) => void;
  onPrev: () => void;
  onNext: () => void;
  onResetToday: () => void;
  onSelectMonthFromYearly: (month: number) => void;
  onOpenBudgetSetting: () => void;
  onOpenAssets: () => void;
}

const PERIOD_OPTIONS: { value: StatsPeriod; label: string }[] = [
  { value: 'DAILY', label: '일별' },
  { value: 'MONTHLY', label: '월별' },
  { value: 'YEARLY', label: '년별' },
];

export function StatsDashboard({
  period,
  selectedDate,
  selectedYear,
  selectedMonth,
  summary,
  assetOverview,
  monthlyBudget,
  loading,
  isCurrentPeriod,
  onChangePeriod,
  onPrev,
  onNext,
  onResetToday,
  onSelectMonthFromYearly,
  onOpenBudgetSetting,
  onOpenAssets,
}: StatsDashboardProps) {
  const totalExpense = summary?.totalExpense ?? 0;
  const totalIncome = summary?.totalIncome ?? 0;
  const netAmount = summary?.netAmount ?? 0;
  const entryCount = summary?.entryCount ?? 0;
  const categories = summary?.expenseByCategory ?? [];
  const monthlyTrend = summary?.monthlyTrend ?? [];

  const periodTitle =
    period === 'DAILY'
      ? formatFullKoreanDate(selectedDate)
      : period === 'MONTHLY'
        ? `${selectedYear}년 ${selectedMonth}월`
        : `${selectedYear}년`;

  const overviewSubtitle =
    period === 'DAILY'
      ? '일간 재정 상태'
      : period === 'MONTHLY'
        ? '월간 재정 상태'
        : '연간 재정 상태';

  const budgetUsagePct =
    period === 'MONTHLY' && monthlyBudget > 0
      ? Math.round((totalExpense / monthlyBudget) * 100)
      : null;
  const remainingBudget = monthlyBudget - totalExpense;

  const maxMonthlyExpense = monthlyTrend.reduce(
    (max, item) => Math.max(max, item.totalExpense),
    0
  );

  return (
    <div className="stats-stack">
      {/* Period Selector & Date Navigator */}
      <section className="card period-card" aria-label="기간 선택">
        <div className="segmented-control" role="tablist" aria-label="통계 단위">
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
                <span>{period === 'DAILY' ? '오늘' : period === 'MONTHLY' ? '이번달' : '올해'}</span>
              </button>
            )}
          </div>

          <button type="button" className="icon-btn" onClick={onNext} aria-label="다음 기간">
            <ChevronRight size={19} />
          </button>
        </div>
      </section>

      {/* Current Financial Status Hero Card */}
      <section className={`finance-hero ${loading ? 'is-loading' : ''}`} aria-label="현재 재정 상태">
        <div className="finance-hero-top">
          <span className="hero-kicker">{overviewSubtitle}</span>
          <span className="hero-count">총 {entryCount}건</span>
        </div>

        <div className="hero-balance-block">
          <span className="hero-balance-label">순수지 (수입 - 지출)</span>
          <strong className="hero-balance-value">
            {netAmount > 0 ? '+' : ''}
            {formatWon(netAmount)}
          </strong>
        </div>

        <button type="button" className="hero-asset-strip" onClick={onOpenAssets}>
          <span className="hero-asset-left">
            <Landmark size={14} />
            <span>현재 보유 자산</span>
          </span>
          <span className="hero-asset-right">
            {assetOverview && assetOverview.assetCount > 0 ? (
              <strong>{formatWon(assetOverview.totalBalance)}</strong>
            ) : (
              <span>자산 등록하기</span>
            )}
            <ChevronRight size={14} />
          </span>
        </button>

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

        {period === 'MONTHLY' && (
          <div className="budget-box">
            {budgetUsagePct !== null ? (
              <>
                <div className="budget-meta">
                  <span>월 목표 예산 {formatWon(monthlyBudget)}</span>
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
                + 예산 탭에서 월 목표 예산을 설정하면 사용률을 볼 수 있어요
              </button>
            )}
          </div>
        )}
      </section>

      {/* Yearly Monthly Trend Chart */}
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

      {/* Category Breakdown */}
      <section className="card" aria-label="카테고리별 지출 통계">
        <div className="card-header">
          <h2>카테고리별 지출</h2>
          <span className="hint-text">{categories.length}개 분류</span>
        </div>

        {categories.length === 0 ? (
          <div className="empty-compact">이 기간에 기록된 지출이 없습니다.</div>
        ) : (
          <div className="bar-list">
            {categories.map((cat) => {
              const pct =
                totalExpense > 0 ? Math.round((cat.totalAmount / totalExpense) * 100) : 0;
              return (
                <div key={cat.category} className="bar-row">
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
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
