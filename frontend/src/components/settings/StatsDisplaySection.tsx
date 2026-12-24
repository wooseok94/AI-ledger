import { Check } from 'lucide-react';
import { ExpenseSplitHero } from '../stats/ExpenseSplitHero';
import { SubHeader } from '../ui/SubHeader';
import type { AppSettings, ExpenseSplitStyle, StatsPeriod } from '../../types/ledger';

interface StatsDisplaySectionProps {
  settings: AppSettings;
  onBack: () => void;
  onSaveSettings: (next: AppSettings) => void;
}

const PERIOD_LABELS: Record<StatsPeriod, string> = {
  DAILY: '일별',
  WEEKLY: '주별',
  MONTHLY: '월별',
  YEARLY: '년별',
};
const PERIOD_ORDER: StatsPeriod[] = ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'];
const SPLIT_STYLE_OPTIONS: { value: ExpenseSplitStyle; title: string; desc: string }[] = [
  { value: 'integrated', title: '지출 내부 통합', desc: '지출 영역 안에 현금·직불/신용 내장' },
  { value: 'separate-card', title: '하단 별도 카드', desc: '요약 아래 별도 카드로 분리 표시' },
  { value: 'donut', title: '도넛 차트형', desc: '원형 도넛 차트와 우측 범례 표시' },
  { value: 'bold-bar', title: '굵은 비율 바', desc: '바 안에 % 수치와 큰 금액 표시' },
];

export function StatsDisplaySection({
  settings,
  onBack,
  onSaveSettings,
}: StatsDisplaySectionProps) {
  return (
    <div className="settings-stack">
      <SubHeader title="가계부 설정" onBack={onBack} />

      <section className="card">
        <div className="card-header">
          <h2>기본 조회 기간</h2>
          <span className="hint-text">가계부 열 때 처음 보이는 기간</span>
        </div>
        <div className="segmented-control four-col" role="tablist">
          {PERIOD_ORDER.map((p) => (
            <button
              key={p}
              type="button"
              role="tab"
              aria-selected={settings.defaultStatsPeriod === p}
              className={`seg-btn ${settings.defaultStatsPeriod === p ? 'active' : ''}`}
              onClick={() => onSaveSettings({ ...settings, defaultStatsPeriod: p })}
            >
              {PERIOD_LABELS[p]}
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <div className="setting-row">
          <div className="setting-row-info">
            <strong>수입 - 지출 잔액 표시</strong>
            <span>끄면 가계부 요약 카드에 지출과 수입만 표시됩니다</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.showNetBalance}
            className={`toggle-switch ${settings.showNetBalance ? 'on' : ''}`}
            onClick={() =>
              onSaveSettings({ ...settings, showNetBalance: !settings.showNetBalance })
            }
          >
            <span className="toggle-knob" />
          </button>
        </div>

        <div className="setting-divider" />

        <div className="setting-row">
          <div className="setting-row-info">
            <strong>목표 예산 · 남은 예산 표시</strong>
            <span>가계부 요약 카드 아래에 기간별 예산 진행률을 표시합니다</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.showBudgetInStats}
            className={`toggle-switch ${settings.showBudgetInStats ? 'on' : ''}`}
            onClick={() =>
              onSaveSettings({ ...settings, showBudgetInStats: !settings.showBudgetInStats })
            }
          >
            <span className="toggle-knob" />
          </button>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <h2>지출 구성 표시 스타일</h2>
          <span className="hint-text">현금·직불 / 신용 표시 방식</span>
        </div>
        <div className="split-style-grid">
          {SPLIT_STYLE_OPTIONS.map((opt) => {
            const active = settings.expenseSplitStyle === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                className={`split-style-card ${active ? 'active' : ''}`}
                onClick={() => onSaveSettings({ ...settings, expenseSplitStyle: opt.value })}
              >
                <ExpenseSplitHero
                  style={opt.value}
                  totalExpense={482_000}
                  regularExpense={156_000}
                  creditCardExpense={326_000}
                  totalIncome={3_265_000}
                  showSplit
                  preview
                />
                <div className="split-style-top">
                  <strong>{opt.title}</strong>
                  {active && <Check size={14} />}
                </div>
                <span className="split-style-desc">{opt.desc}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
