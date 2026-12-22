import { useEffect, useState, type FormEvent } from 'react';
import { Check, Wallet } from 'lucide-react';
import { formatWon } from '../utils/format';

interface BudgetViewProps {
  monthlyBudget: number;
  currentMonthExpense: number;
  onSaveMonthlyBudget: (budget: number) => void;
}

const BUDGET_PRESETS = [1_000_000, 1_500_000, 2_000_000, 3_000_000];

export function BudgetView({
  monthlyBudget,
  currentMonthExpense,
  onSaveMonthlyBudget,
}: BudgetViewProps) {
  const [budgetInput, setBudgetInput] = useState(
    monthlyBudget > 0 ? String(monthlyBudget) : ''
  );

  useEffect(() => {
    setBudgetInput(monthlyBudget > 0 ? String(monthlyBudget) : '');
  }, [monthlyBudget]);

  const budgetUsagePct =
    monthlyBudget > 0 ? Math.round((currentMonthExpense / monthlyBudget) * 100) : null;
  const remaining = monthlyBudget - currentMonthExpense;

  function handleBudgetSubmit(e: FormEvent) {
    e.preventDefault();
    const numeric = Number(budgetInput.replace(/[^\d]/g, '')) || 0;
    onSaveMonthlyBudget(numeric);
  }

  return (
    <div className="settings-stack">
      <section className="card">
        <div className="card-header">
          <div className="card-title-row">
            <Wallet className="icon-accent" size={18} />
            <h2>월 목표 예산</h2>
          </div>
          {monthlyBudget > 0 && <span className="badge-pill">{formatWon(monthlyBudget)}</span>}
        </div>

        <form onSubmit={handleBudgetSubmit} className="setting-form">
          <div className="setting-input-row">
            <input
              type="number"
              min={0}
              step={10000}
              placeholder="예: 1500000 (0이면 미설정)"
              value={budgetInput}
              onChange={(e) => setBudgetInput(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm">
              <Check size={14} />
              <span>저장</span>
            </button>
          </div>
          <div className="preset-row">
            {BUDGET_PRESETS.map((val) => (
              <button
                key={val}
                type="button"
                className={`chip-btn ${monthlyBudget === val ? 'active' : ''}`}
                onClick={() => {
                  setBudgetInput(String(val));
                  onSaveMonthlyBudget(val);
                }}
              >
                {val / 10_000}만원
              </button>
            ))}
            {monthlyBudget > 0 && (
              <button
                type="button"
                className="chip-btn"
                onClick={() => {
                  setBudgetInput('');
                  onSaveMonthlyBudget(0);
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
            <h2>이번 달 예산 현황</h2>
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
              <dt>월 목표 예산</dt>
              <dd>{formatWon(monthlyBudget)}</dd>
            </div>
            <div>
              <dt>이번 달 지출</dt>
              <dd className="expense">{formatWon(currentMonthExpense)}</dd>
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
            월 목표 예산을 설정하면 이번 달 지출 진행률과 남은 예산을 실시간으로 확인할 수 있어요.
          </div>
        </section>
      )}
    </div>
  );
}
