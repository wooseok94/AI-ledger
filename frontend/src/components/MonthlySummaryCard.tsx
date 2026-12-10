import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { MonthlySummary } from '../types/ledger';
import { formatWon } from '../utils/format';

interface MonthlySummaryCardProps {
  year: number;
  month: number;
  summary: MonthlySummary | null;
  loading: boolean;
  onPrevMonth: () => void;
  onNextMonth: () => void;
}

export function MonthlySummaryCard({
  year,
  month,
  summary,
  loading,
  onPrevMonth,
  onNextMonth,
}: MonthlySummaryCardProps) {
  const totalExpense = summary?.totalExpense ?? 0;
  const totalIncome = summary?.totalIncome ?? 0;
  const netAmount = summary?.netAmount ?? 0;
  const categories = summary?.expenseByCategory ?? [];

  return (
    <section className="card summary-card" aria-label="월별 가계부 요약">
      <div className="month-nav">
        <button type="button" className="icon-btn" onClick={onPrevMonth} aria-label="이전 달">
          <ChevronLeft size={18} />
        </button>
        <div className="month-label">
          <strong>
            {year}년 {month}월
          </strong>
          <span className="entry-count">{summary?.entryCount ?? 0}건</span>
        </div>
        <button type="button" className="icon-btn" onClick={onNextMonth} aria-label="다음 달">
          <ChevronRight size={18} />
        </button>
      </div>

      <div className={`kpi-grid ${loading ? 'is-loading' : ''}`}>
        <div className="kpi-box">
          <span className="kpi-label">총 지출</span>
          <strong className="kpi-value expense">{formatWon(totalExpense)}</strong>
        </div>
        <div className="kpi-box">
          <span className="kpi-label">총 수입</span>
          <strong className="kpi-value income">{formatWon(totalIncome)}</strong>
        </div>
        <div className="kpi-box">
          <span className="kpi-label">잔액 (수입 - 지출)</span>
          <strong className={`kpi-value ${netAmount >= 0 ? 'income' : 'expense'}`}>
            {netAmount > 0 ? '+' : ''}
            {formatWon(netAmount)}
          </strong>
        </div>
      </div>

      {categories.length > 0 && (
        <div className="category-breakdown">
          <h3>카테고리별 지출</h3>
          <div className="bar-list">
            {categories.map((cat) => {
              const pct = totalExpense > 0 ? Math.round((cat.totalAmount / totalExpense) * 100) : 0;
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
        </div>
      )}
    </section>
  );
}
