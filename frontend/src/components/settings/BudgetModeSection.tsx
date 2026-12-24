import { useState } from 'react';
import { AlertTriangle, Check } from 'lucide-react';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { SubHeader } from '../ui/SubHeader';
import type { AppSettings, BudgetMode } from '../../types/ledger';

interface BudgetModeSectionProps {
  settings: AppSettings;
  onBack: () => void;
  onChangeBudgetMode: (mode: BudgetMode) => Promise<boolean>;
}

const MODE_OPTIONS: { value: BudgetMode; title: string; desc: string }[] = [
  {
    value: 'MONTHLY',
    title: '월별 예산',
    desc: '매월 1일 이전달 예산 자동 이월 · 12개월 그리드와 가계부 월별 탭에 표시',
  },
  {
    value: 'WEEKLY',
    title: '주별 예산',
    desc: '주 단위 목표 설정 + 달력 일별 분배 표시 · 가계부 주별 탭에 표시',
  },
];

export function BudgetModeSection({
  settings,
  onBack,
  onChangeBudgetMode,
}: BudgetModeSectionProps) {
  const [pendingMode, setPendingMode] = useState<BudgetMode | null>(null);
  const [switching, setSwitching] = useState(false);

  return (
    <div className="settings-stack">
      <SubHeader title="예산 설정" onBack={onBack} />

      <section className="card">
        <div className="card-header">
          <h2>예산 관리 기준</h2>
          <span className="badge-pill">
            {settings.budgetMode === 'MONTHLY' ? '월별' : '주별'}
          </span>
        </div>

        <div className="budget-warning-box" role="note">
          <AlertTriangle size={16} />
          <span>
            예산 관리 기준(<strong>월별 ↔ 주별</strong>)을 변경하면{' '}
            <strong>기존에 등록된 모든 예산 데이터(목표 예산·카테고리별 예산)가 삭제</strong>
            됩니다.
          </span>
        </div>

        <div className="budget-mode-grid top-gap">
          {MODE_OPTIONS.map((opt) => {
            const active = settings.budgetMode === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                className={`split-style-card ${active ? 'active' : ''}`}
                onClick={() => {
                  if (!active) setPendingMode(opt.value);
                }}
              >
                <div className="split-style-top">
                  <strong>{opt.title}</strong>
                  {active && <Check size={15} />}
                </div>
                <span className="split-style-desc">{opt.desc}</span>
              </button>
            );
          })}
        </div>
      </section>

      <ConfirmDialog
        open={pendingMode !== null}
        title="예산 기준 변경"
        subtitle={
          pendingMode
            ? `${settings.budgetMode === 'MONTHLY' ? '월별' : '주별'} → ${
                pendingMode === 'MONTHLY' ? '월별' : '주별'
              }`
            : undefined
        }
        description={
          <>
            예산 관리 기준을{' '}
            <strong>{pendingMode === 'MONTHLY' ? '월별 예산' : '주별 예산'}</strong>으로 변경하면{' '}
            <strong>기존에 등록된 모든 예산 데이터가 영구 삭제</strong>됩니다. 계속 진행할까요?
          </>
        }
        confirmLabel="초기화 후 변경"
        variant="danger"
        busy={switching}
        onCancel={() => setPendingMode(null)}
        onConfirm={async () => {
          if (!pendingMode) return;
          setSwitching(true);
          const ok = await onChangeBudgetMode(pendingMode);
          setSwitching(false);
          if (ok) setPendingMode(null);
        }}
      />
    </div>
  );
}
