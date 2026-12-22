import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  RotateCcw,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import { ledgerApi } from '../api/ledgerApi';
import type { BudgetUpsertPayload, RoundingUnit, StatsPeriod } from '../types/ledger';
import {
  buildMonthCalendarWeeks,
  formatYearMonthKey,
  getBudgetAmount,
  getDaysInMonth,
  getMonthDateKeys,
  getMonthWeekMondayKeys,
  getPreviousYearMonthKey,
  getWeekDateKeys,
  roundByUnit,
  type BudgetMap,
} from '../utils/budget';
import {
  formatCompactWon,
  formatFullKoreanDate,
  formatWeekRange,
  formatWon,
  getTodayIso,
  getWeekBounds,
} from '../utils/format';

interface BudgetViewProps {
  budgetMap: BudgetMap;
  onUpsertBudgets: (payloads: BudgetUpsertPayload[], toastMsg?: string) => Promise<boolean>;
}

const PERIOD_TABS: { value: StatsPeriod; label: string; title: string }[] = [
  { value: 'DAILY', label: '일별', title: '일 목표 예산' },
  { value: 'WEEKLY', label: '주별', title: '주 목표 예산' },
  { value: 'MONTHLY', label: '월별', title: '월 목표 예산' },
  { value: 'YEARLY', label: '년별', title: '연 목표 예산' },
];

const PRESETS_BY_PERIOD: Record<StatsPeriod, number[]> = {
  DAILY: [20_000, 30_000, 50_000, 100_000],
  WEEKLY: [100_000, 200_000, 300_000, 500_000],
  MONTHLY: [1_000_000, 1_500_000, 2_000_000, 3_000_000],
  YEARLY: [10_000_000, 20_000_000, 30_000_000, 50_000_000],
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

interface PendingSplitState {
  period: 'WEEKLY' | 'MONTHLY';
  periodKey: string;
  amount: number;
  label: string;
  sourceLabel?: string;
}

export function BudgetView({ budgetMap, onUpsertBudgets }: BudgetViewProps) {
  const todayIso = getTodayIso();
  const [todayYear, todayMonth] = todayIso.split('-').map(Number);

  const [activePeriod, setActivePeriod] = useState<StatsPeriod>('MONTHLY');
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [viewYear, setViewYear] = useState(todayYear);
  const [viewMonth, setViewMonth] = useState(todayMonth);

  const [periodExpense, setPeriodExpense] = useState(0);
  const [loadingExpense, setLoadingExpense] = useState(false);
  const [saving, setSaving] = useState(false);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  // Split distribution modal state
  const [pendingSplit, setPendingSplit] = useState<PendingSplitState | null>(null);
  const [splitWeekly, setSplitWeekly] = useState(true);
  const [splitDaily, setSplitDaily] = useState(true);
  const [roundingUnit, setRoundingUnit] = useState<RoundingUnit>(100);

  const activePeriodKey = useMemo(() => {
    if (activePeriod === 'DAILY') return selectedDate;
    if (activePeriod === 'WEEKLY') return getWeekBounds(selectedDate).start;
    if (activePeriod === 'MONTHLY') return formatYearMonthKey(viewYear, viewMonth);
    return String(viewYear);
  }, [activePeriod, selectedDate, viewYear, viewMonth]);

  const currentBudget = getBudgetAmount(budgetMap, activePeriod, activePeriodKey);
  const [budgetInput, setBudgetInput] = useState(
    currentBudget > 0 ? String(currentBudget) : ''
  );

  useEffect(() => {
    setBudgetInput(currentBudget > 0 ? String(currentBudget) : '');
    setImportNotice(null);
  }, [activePeriod, activePeriodKey, currentBudget]);

  // Fetch actual expense for the selected calendar date/week/month/year
  useEffect(() => {
    let cancelled = false;
    setLoadingExpense(true);

    const query =
      activePeriod === 'DAILY'
        ? { period: 'DAILY' as const, date: selectedDate }
        : activePeriod === 'WEEKLY'
          ? { period: 'WEEKLY' as const, date: selectedDate }
          : activePeriod === 'MONTHLY'
            ? { period: 'MONTHLY' as const, year: viewYear, month: viewMonth }
            : { period: 'YEARLY' as const, year: viewYear };

    ledgerApi
      .getSummary(query)
      .then((res) => {
        if (!cancelled) {
          setPeriodExpense(res.totalExpense);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPeriodExpense(0);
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
  }, [activePeriod, selectedDate, viewYear, viewMonth]);

  const meta = PERIOD_TABS.find((t) => t.value === activePeriod)!;
  const presets = PRESETS_BY_PERIOD[activePeriod];
  const calendarWeeks = useMemo(
    () => buildMonthCalendarWeeks(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const selectedWeekMonday = getWeekBounds(selectedDate).start;
  const prevMonthInfo = getPreviousYearMonthKey(viewYear, viewMonth);
  const prevMonthBudget = getBudgetAmount(budgetMap, 'MONTHLY', prevMonthInfo.key);

  const selectedPeriodLabel =
    activePeriod === 'DAILY'
      ? formatFullKoreanDate(selectedDate)
      : activePeriod === 'WEEKLY'
        ? formatWeekRange(selectedDate)
        : activePeriod === 'MONTHLY'
          ? `${viewYear}년 ${viewMonth}월`
          : `${viewYear}년`;

  const budgetUsagePct =
    currentBudget > 0 ? Math.round((periodExpense / currentBudget) * 100) : null;
  const remaining = currentBudget - periodExpense;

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

  async function saveDirect(period: StatsPeriod, periodKey: string, amount: number, toast?: string) {
    setSaving(true);
    await onUpsertBudgets([{ period, periodKey, amount }], toast);
    setSaving(false);
  }

  function requestSaveBudget(amount: number, sourceLabel?: string) {
    if (amount <= 0) {
      void saveDirect(activePeriod, activePeriodKey, 0, `${selectedPeriodLabel} 예산을 해제했습니다.`);
      return;
    }

    if (activePeriod === 'WEEKLY' || activePeriod === 'MONTHLY') {
      setSplitWeekly(true);
      setSplitDaily(true);
      setPendingSplit({
        period: activePeriod,
        periodKey: activePeriodKey,
        amount,
        label: selectedPeriodLabel,
        sourceLabel,
      });
      return;
    }

    void saveDirect(
      activePeriod,
      activePeriodKey,
      amount,
      `${selectedPeriodLabel} 예산이 저장되었습니다.`
    );
  }

  function handleBudgetSubmit(e: FormEvent) {
    e.preventDefault();
    const numeric = Number(budgetInput.replace(/[^\d]/g, '')) || 0;
    requestSaveBudget(numeric);
  }

  function handleImportPreviousMonth() {
    if (prevMonthBudget <= 0) {
      setImportNotice(
        `${prevMonthInfo.year}년 ${prevMonthInfo.month}월에 등록된 예산이 없습니다.`
      );
      return;
    }
    setImportNotice(null);
    setBudgetInput(String(prevMonthBudget));
    requestSaveBudget(
      prevMonthBudget,
      `${prevMonthInfo.year}년 ${prevMonthInfo.month}월 예산(${formatWon(prevMonthBudget)}) 불러옴`
    );
  }

  // Split preview calculations
  const splitPreview = useMemo(() => {
    if (!pendingSplit) return null;
    if (pendingSplit.period === 'WEEKLY') {
      const days = getWeekDateKeys(pendingSplit.periodKey);
      const dailyAmount = roundByUnit(pendingSplit.amount / days.length, roundingUnit);
      return {
        weekKeys: [] as string[],
        weeklyAmount: 0,
        dayKeys: days,
        dailyAmount,
      };
    }
    const [y, m] = pendingSplit.periodKey.split('-').map(Number);
    const weekKeys = getMonthWeekMondayKeys(y, m);
    const dayKeys = getMonthDateKeys(y, m);
    const weeklyAmount =
      weekKeys.length > 0 ? roundByUnit(pendingSplit.amount / weekKeys.length, roundingUnit) : 0;
    const dailyAmount =
      dayKeys.length > 0 ? roundByUnit(pendingSplit.amount / dayKeys.length, roundingUnit) : 0;
    return { weekKeys, weeklyAmount, dayKeys, dailyAmount };
  }, [pendingSplit, roundingUnit]);

  async function confirmSplitSave(withDistribution: boolean) {
    if (!pendingSplit || !splitPreview) return;
    const payloads: BudgetUpsertPayload[] = [
      {
        period: pendingSplit.period,
        periodKey: pendingSplit.periodKey,
        amount: pendingSplit.amount,
      },
    ];

    const parts: string[] = [];

    if (withDistribution) {
      if (pendingSplit.period === 'WEEKLY' && splitDaily) {
        for (const dayKey of splitPreview.dayKeys) {
          payloads.push({
            period: 'DAILY',
            periodKey: dayKey,
            amount: splitPreview.dailyAmount,
          });
        }
        parts.push(`일별 ${formatWon(splitPreview.dailyAmount)} × ${splitPreview.dayKeys.length}일`);
      }

      if (pendingSplit.period === 'MONTHLY') {
        if (splitWeekly) {
          for (const wk of splitPreview.weekKeys) {
            payloads.push({
              period: 'WEEKLY',
              periodKey: wk,
              amount: splitPreview.weeklyAmount,
            });
          }
          parts.push(`주별 ${formatWon(splitPreview.weeklyAmount)} × ${splitPreview.weekKeys.length}주`);
        }
        if (splitDaily) {
          for (const dk of splitPreview.dayKeys) {
            payloads.push({
              period: 'DAILY',
              periodKey: dk,
              amount: splitPreview.dailyAmount,
            });
          }
          parts.push(`일별 ${formatWon(splitPreview.dailyAmount)} × ${splitPreview.dayKeys.length}일`);
        }
      }
    }

    setSaving(true);
    const ok = await onUpsertBudgets(
      payloads,
      parts.length > 0
        ? `${pendingSplit.label} 예산 저장 · ${parts.join(', ')} 분배 완료`
        : `${pendingSplit.label} 예산이 저장되었습니다.`
    );
    setSaving(false);
    if (ok) {
      setPendingSplit(null);
    }
  }

  const canDistribute =
    pendingSplit?.period === 'WEEKLY'
      ? splitDaily
      : pendingSplit?.period === 'MONTHLY'
        ? splitWeekly || splitDaily
        : false;

  return (
    <div className="settings-stack">
      {/* 1. Period Tabs */}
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

      {/* 2. Interactive Calendar / Period Selector */}
      <section className="card calendar-card" aria-label="예산 달력">
        {(activePeriod === 'DAILY' || activePeriod === 'WEEKLY') && (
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
                    <span>오늘</span>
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
                <span
                  key={wd}
                  className={idx === 5 ? 'sat' : idx === 6 ? 'sun' : undefined}
                >
                  {wd}
                </span>
              ))}
            </div>

            <div className="cal-weeks">
              {calendarWeeks.map((week) => {
                const weekMonday = week[0].weekMondayIso;
                const isSelectedWeek =
                  activePeriod === 'WEEKLY' && weekMonday === selectedWeekMonday;
                const weekBudgetAmt = getBudgetAmount(budgetMap, 'WEEKLY', weekMonday);

                return (
                  <div
                    key={weekMonday}
                    className={`cal-week-row ${isSelectedWeek ? 'week-selected' : ''} ${
                      activePeriod === 'WEEKLY' ? 'weekly-mode' : ''
                    }`}
                  >
                    {week.map((cell) => {
                      const isToday = cell.iso === todayIso;
                      const isSelectedDay =
                        activePeriod === 'DAILY' && cell.iso === selectedDate;
                      const dayBudgetAmt = getBudgetAmount(budgetMap, 'DAILY', cell.iso);

                      return (
                        <button
                          key={cell.iso}
                          type="button"
                          className={`cal-day-btn ${!cell.inMonth ? 'outside' : ''} ${
                            isToday ? 'today' : ''
                          } ${isSelectedDay ? 'selected' : ''}`}
                          onClick={() => {
                            setSelectedDate(cell.iso);
                            const [cy, cm] = cell.iso.split('-').map(Number);
                            if (activePeriod === 'DAILY' && !cell.inMonth) {
                              setViewYear(cy);
                              setViewMonth(cm);
                            }
                          }}
                        >
                          <span className="cal-day-num">{cell.day}</span>
                          {activePeriod === 'DAILY' && dayBudgetAmt > 0 && (
                            <span className="cal-mini-amt">
                              {formatCompactWon(dayBudgetAmt)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                    {activePeriod === 'WEEKLY' && weekBudgetAmt > 0 && (
                      <span className="cal-week-badge" title={`주 예산 ${formatWon(weekBudgetAmt)}`}>
                        {formatCompactWon(weekBudgetAmt)}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {activePeriod === 'MONTHLY' && (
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
                    <span className="cal-month-amt">
                      {amt > 0 ? formatCompactWon(amt) : '-'}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {activePeriod === 'YEARLY' && (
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
                {viewYear !== todayYear && (
                  <button type="button" className="today-pill" onClick={resetToToday}>
                    <RotateCcw size={11} />
                    <span>올해</span>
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

            <div className="cal-year-grid">
              {[viewYear - 1, viewYear, viewYear + 1, viewYear + 2].map((y) => {
                const amt = getBudgetAmount(budgetMap, 'YEARLY', String(y));
                return (
                  <button
                    key={y}
                    type="button"
                    className={`cal-month-btn ${y === viewYear ? 'selected' : ''} ${
                      y === todayYear ? 'today' : ''
                    }`}
                    onClick={() => setViewYear(y)}
                  >
                    <strong>{y}년</strong>
                    <span className="cal-month-amt">
                      {amt > 0 ? formatCompactWon(amt) : '-'}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* 3. Budget Input Card */}
      <section className="card">
        <div className="card-header">
          <div className="card-title-row">
            <Wallet className="icon-accent" size={18} />
            <div>
              <h2>{meta.title}</h2>
              <p className="budget-period-sub">{selectedPeriodLabel}</p>
            </div>
          </div>
          {currentBudget > 0 && <span className="badge-pill">{formatWon(currentBudget)}</span>}
        </div>

        {activePeriod === 'MONTHLY' && (
          <div className="import-prev-row">
            <button
              type="button"
              className="btn btn-secondary btn-sm import-prev-btn"
              disabled={saving}
              onClick={handleImportPreviousMonth}
            >
              <Copy size={13} />
              <span>
                이전달({prevMonthInfo.month}월) 예산 가져오기
                {prevMonthBudget > 0 ? ` · ${formatWon(prevMonthBudget)}` : ''}
              </span>
            </button>
            {importNotice && <p className="import-notice">{importNotice}</p>}
          </div>
        )}

        <form onSubmit={handleBudgetSubmit} className="setting-form">
          <div className="setting-input-row">
            <input
              type="number"
              min={0}
              step={activePeriod === 'DAILY' ? 1000 : 10000}
              placeholder="금액 입력 (0이면 미설정)"
              value={budgetInput}
              onChange={(e) => setBudgetInput(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
              <Check size={14} />
              <span>{saving ? '저장 중' : '저장'}</span>
            </button>
          </div>
          <div className="preset-row">
            {presets.map((val) => (
              <button
                key={val}
                type="button"
                className={`chip-btn ${currentBudget === val ? 'active' : ''}`}
                disabled={saving}
                onClick={() => {
                  setBudgetInput(String(val));
                  requestSaveBudget(val);
                }}
              >
                {formatPreset(val)}
              </button>
            ))}
            {currentBudget > 0 && (
              <button
                type="button"
                className="chip-btn"
                disabled={saving}
                onClick={() => {
                  setBudgetInput('');
                  requestSaveBudget(0);
                }}
              >
                예산 해제
              </button>
            )}
          </div>
        </form>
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
            <strong>{selectedPeriodLabel}</strong>의 {meta.title}을 설정하면 지출 진행률과 남은
            예산을 실시간으로 확인할 수 있어요.
          </div>
        </section>
      )}

      {/* 5. Auto-Distribution Bottom Sheet Popup */}
      <div
        className={`sheet-backdrop ${pendingSplit ? 'open' : ''}`}
        aria-hidden={!pendingSplit}
        onClick={(e) => {
          if (e.target === e.currentTarget && !saving) {
            setPendingSplit(null);
          }
        }}
      >
        <div
          className={`bottom-sheet ${pendingSplit ? 'open' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-label="하위 기간 예산 자동 분배"
        >
          <div className="sheet-handle-area" onClick={() => !saving && setPendingSplit(null)}>
            <span className="sheet-handle" />
          </div>

          {pendingSplit && splitPreview && (
            <div className="sheet-body">
              <div className="card-header">
                <div className="card-title-row">
                  <Sparkles className="icon-accent" size={18} />
                  <h2>하위 기간 예산 분배</h2>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="닫기"
                  onClick={() => !saving && setPendingSplit(null)}
                >
                  <X size={18} />
                </button>
              </div>

              <div className="split-summary-box">
                {pendingSplit.sourceLabel && (
                  <p className="split-source-note">{pendingSplit.sourceLabel}</p>
                )}
                <strong>
                  {pendingSplit.label} · {formatWon(pendingSplit.amount)}
                </strong>
                <span>
                  {pendingSplit.period === 'WEEKLY'
                    ? '이번 주 예산을 일별 예산으로도 자동 분배할까요?'
                    : '이번 달 예산을 주별·일별 예산으로도 자동 분배할까요?'}
                </span>
              </div>

              <div className="split-rounding-block">
                <span className="split-block-label">반올림 단위</span>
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
                {pendingSplit.period === 'MONTHLY' && (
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
                          주별 예산으로 분배 ({splitPreview.weekKeys.length}주)
                        </strong>
                        <p className="manage-item-memo">
                          주당 {formatWon(splitPreview.weeklyAmount)} 적용
                        </p>
                      </div>
                    </label>
                    <strong className="asset-balance-text">
                      {formatWon(splitPreview.weeklyAmount)}
                    </strong>
                  </li>
                )}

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
                        일별 예산으로 분배 (
                        {pendingSplit.period === 'WEEKLY'
                          ? '7일'
                          : `${getDaysInMonth(
                              Number(pendingSplit.periodKey.split('-')[0]),
                              Number(pendingSplit.periodKey.split('-')[1])
                            )}일`}
                        )
                      </strong>
                      <p className="manage-item-memo">
                        일당 {formatWon(splitPreview.dailyAmount)} 적용
                      </p>
                    </div>
                  </label>
                  <strong className="asset-balance-text">
                    {formatWon(splitPreview.dailyAmount)}
                  </strong>
                </li>
              </ul>

              <div className="split-action-row top-gap">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={saving}
                  onClick={() => void confirmSplitSave(false)}
                >
                  {pendingSplit.period === 'WEEKLY' ? '주별만 저장' : '월별만 저장'}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={saving || !canDistribute}
                  onClick={() => void confirmSplitSave(true)}
                >
                  <Check size={15} />
                  <span>{saving ? '저장 중...' : '함께 분배 저장'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
