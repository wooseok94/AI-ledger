import type { ReactNode } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import type { ExpenseSplitStyle } from '../../types/ledger';
import { formatWon } from '../../utils/format';

interface ExpenseSplitHeroProps {
  style: ExpenseSplitStyle;
  totalExpense: number;
  regularExpense: number;
  creditCardExpense: number;
  totalIncome: number;
  showSplit: boolean;
  showNetBalance?: boolean;
  netAmount?: number;
  loading?: boolean;
  preview?: boolean;
  footer?: ReactNode;
}

export function ExpenseSplitHero({
  style,
  totalExpense,
  regularExpense,
  creditCardExpense,
  totalIncome,
  showSplit,
  showNetBalance = false,
  netAmount = 0,
  loading = false,
  preview = false,
  footer,
}: ExpenseSplitHeroProps) {
  const creditPct =
    totalExpense > 0 ? Math.min(100, Math.round((creditCardExpense / totalExpense) * 100)) : 0;
  const regularPct = totalExpense > 0 ? 100 - creditPct : 0;

  const donutRadius = 26;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const regularStroke = (regularPct / 100) * donutCircumference;
  const creditStroke = (creditPct / 100) * donutCircumference;

  const iconSize = preview ? 13 : 14;

  const heroBody =
    showSplit && style === 'integrated' ? (
      <div className="hero-integrated-stack">
        <div className="hero-integrated-expense">
          <div className="hero-integrated-top">
            <span className="hero-metric-label">
              <TrendingDown size={iconSize} className="metric-icon expense-light" />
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
            <TrendingUp size={iconSize} className="metric-icon income-light" />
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
              <TrendingDown size={iconSize} className="metric-icon expense-light" />
              지출
            </span>
            <strong>{formatWon(totalExpense)}</strong>
          </div>
          <div className="hero-divider" />
          <div className="hero-metric">
            <span className="hero-metric-label">
              <TrendingUp size={iconSize} className="metric-icon income-light" />
              수입
            </span>
            <strong>{formatWon(totalIncome)}</strong>
          </div>
        </div>

        {showSplit && style === 'donut' && (
          <div className="hero-donut-box" aria-label={preview ? undefined : '지출 구성 도넛 차트'}>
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

        {showSplit && style === 'bold-bar' && (
          <div
            className="hero-bold-split"
            aria-label={preview ? undefined : '현금·직불 및 신용 지출 비율'}
          >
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
    );

  if (preview) {
    return (
      <div
        className={`style-real-preview ${style === 'separate-card' ? 'separate-preview-stack' : ''}`}
        aria-hidden="true"
      >
        <div className="finance-hero preview-hero-card">{heroBody}</div>

        {showSplit && style === 'separate-card' && (
          <div className="preview-separate-box">
            <div className="preview-separate-head">
              <strong>지출 결제 구성</strong>
              <span>총 {formatWon(totalExpense)}</span>
            </div>
            <div className="separate-ratio-track">
              <div className="separate-ratio-regular" style={{ width: `${regularPct}%` }} />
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
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      <section className={`finance-hero ${loading ? 'is-loading' : ''}`} aria-label="기간 요약">
        {showNetBalance && (
          <div className="hero-top-net-row">
            <strong className="hero-balance-value">
              {netAmount > 0 ? '+' : ''}
              {formatWon(netAmount)}
            </strong>
          </div>
        )}
        {heroBody}
        {footer}
      </section>

      {showSplit && style === 'separate-card' && (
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
    </>
  );
}
