import { useEffect, useState, type FormEvent } from 'react';
import { Check, Wallet } from 'lucide-react';
import type { PeriodBudgets, StatsPeriod } from '../types/ledger';
import { formatWon } from '../utils/format';

interface BudgetViewProps {
  budgets: PeriodBudgets;
  currentExpenses: Record<StatsPeriod, number>;
  onSaveBudget: (period: StatsPeriod, amount: number) => void;
}

const PERIOD_TABS: { value: StatsPeriod; label: string; title: string; currentLabel: string }[] = [
  { value: 'DAILY', label: '일별', title: '일 목표 예산', currentLabel: '오늘 지출' },
  { value: 'WEEKLY', label: '주별', title: '주 목표 예산', currentLabel: '이번 주 지출' },
  { value: 'MONTHLY', label: '월별', title: '월 목표 예산', currentLabel: '이번 달 지출' },
  { value: 'YEARLY', label: '년별', title: '연 목표 예산', currentLabel: '올해 지출' },
];

const PRESETS_BY_PERIOD: Record<StatsPeriod, number[]> = {
  DAILY: [20_000, 30_000, 50_000, 100_000],
  WEEKLY: [100_000, 200_000, 300_000, 500_000],
  MONTHLY: [1_000_000, 1_500_000, 2_000_000, 3_000_000],
  YEARLY: [10_000_000, 20_000_000, 30_000_000, 50_000_000],
};

function formatPreset(amount: number): string {
  if (amount >= 10_000) {
    return `${(amount / 10_000).toLocaleString('ko-KR')}만원`;
  }
  return formatWon(amount);
}

export function BudgetView({ budgets, currentExpenses, onSaveBudget }: BudgetViewProps) {
  const [activePeriod, setActivePeriod] = useState<StatsPeriod>('MONTHLY');
  const currentBudget = budgets[activePeriod] ?? 0;
  const currentExpense = currentExpenses[activePeriod] ?? 0;

  const [budgetInput, setBudgetInput] = useState(
    currentBudget > 0 ? String(currentBudget) : ''
  );

  useEffect(() => {
    setBudgetInput(currentBudget > 0 ? String(currentBudget) : '');
  }, [activePeriod, currentBudget]);

  const meta = PERIOD_TABS.find((t) => t.value === activePeriod)!;
  const presets = PRESETS_BY_PERIOD[activePeriod];
  const budgetUsagePct =
    currentBudget > 0 ? Math.round((currentExpense / currentBudget) * 100) : null;
  const remaining = currentBudget - currentExpense;

  function handleBudgetSubmit(e: FormEvent) {
    e.preventDefault();
    const numeric = Number(budgetInput.replace(/[^\d]/g, '')) || 0;
    onSaveBudget(activePeriod, numeric);
  }

  return (
    <div className="settings-stack">
      <section className="card period-card" aria-label="예산 기간 선택">
        <div className="segmented-control four-col" role="tablist">
          {PERIOD_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={activePeriod === tab.value}
              className={`seg-btn ${activePeriod === tab.value ? 'active' : ''}`}
              onClick={() => setActivePeriod(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <div className="card-title-row">
            <Wallet className="icon-accent" size={18} />
            <h2>{meta.title}</h2>
          </div>
          {currentBudget > 0 && <span className="badge-pill">{formatWon(currentBudget)}</span>}
        </div>

        <form onSubmit={handleBudgetSubmit} className="setting-form">
          <div className="setting-input-row">
            <input
              type="number"
              min={0}
              step={10000}
              placeholder="금액 입력 (0이면 미설정)"
              value={budgetInput}
              onChange={(e) => setBudgetInput(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm">
              <Check size={14} />
              <span>저장</span>
            </button>
          </div>
          <div className="preset-row">
            {presets.map((val) => (
              <button
                key={val}
                type="button"
                className={`chip-btn ${currentBudget === val ? 'active' : ''}`}
                onClick={() => {
                  setBudgetInput(String(val));
                  onSaveBudget(activePeriod, val);
                }}
              >
                {formatPreset(val)}
              </button>
            ))}
            {currentBudget > 0 && (
              <button
                type="button"
                className="chip-btn"
                onClick={() => {
                  setBudgetInput('');
                  onSaveBudget(activePeriod, 0);
                }}
              >
                예산 해제
              </button>
            )}
          </div>
        </form>
      </section>

      {budgetUsagePct !== null ? (
        <section className="card">
          <div className="card-header">
            <h2>{meta.label} 예산 현황</h2>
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
              <dt>{meta.currentLabel}</dt>
              <dd className="expense">{formatWon(currentExpense)}</dd>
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
            {meta.title}을 설정하면 지출 진행률과 남은 예산을 실시간으로 확인할 수 있어요.
          </div>
        </section>
      )}
    </div>
  );
}
