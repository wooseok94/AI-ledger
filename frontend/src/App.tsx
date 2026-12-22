import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Wallet } from 'lucide-react';
import { ledgerApi, type PeriodQuery } from './api/ledgerApi';
import { BottomNav } from './components/BottomNav';
import { EntryList } from './components/EntryList';
import { InputBottomSheet } from './components/InputBottomSheet';
import { SettingsView } from './components/SettingsView';
import { StatsDashboard } from './components/StatsDashboard';
import type {
  ActiveTab,
  AppSettings,
  ComposerDraftState,
  HealthStatus,
  LedgerEntry,
  LedgerSummary,
  StatsPeriod,
  UpdateLedgerEntryPayload,
} from './types/ledger';
import { getTodayIso, shiftIsoDate } from './utils/format';
import {
  EMPTY_DRAFT,
  loadComposerDraft,
  loadSettings,
  saveComposerDraft,
  saveSettings,
} from './utils/storage';

export default function App() {
  const todayIso = getTodayIso();
  const [todayYear, todayMonth] = todayIso.split('-').map(Number);

  const [activeTab, setActiveTab] = useState<ActiveTab>('stats');
  const [sheetOpen, setSheetOpen] = useState(false);

  const [period, setPeriod] = useState<StatsPeriod>('MONTHLY');
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [selectedYear, setSelectedYear] = useState(todayYear);
  const [selectedMonth, setSelectedMonth] = useState(todayMonth);

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [composerDraft, setComposerDraft] = useState<ComposerDraftState>(() => loadComposerDraft());

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [summary, setSummary] = useState<LedgerSummary | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);

  const [parsing, setParsing] = useState(false);
  const [savingDrafts, setSavingDrafts] = useState(false);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const hasDraft =
    composerDraft.message.trim().length > 0 ||
    (composerDraft.entries !== null && composerDraft.entries.length > 0);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.darkMode);
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveComposerDraft(composerDraft);
  }, [composerDraft]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  const refreshHealth = useCallback(async () => {
    setCheckingHealth(true);
    try {
      const status = await ledgerApi.getHealth();
      setHealth(status);
    } catch {
      setHealth(null);
    } finally {
      setCheckingHealth(false);
    }
  }, []);

  const buildCurrentQuery = useCallback((): PeriodQuery => {
    if (period === 'DAILY') {
      return { period: 'DAILY', date: selectedDate };
    }
    if (period === 'YEARLY') {
      return { period: 'YEARLY', year: selectedYear };
    }
    return { period: 'MONTHLY', year: selectedYear, month: selectedMonth };
  }, [period, selectedDate, selectedYear, selectedMonth]);

  const loadPeriodData = useCallback(async () => {
    setLoadingStats(true);
    setErrorMessage(null);
    const query = buildCurrentQuery();
    try {
      const [fetchedEntries, fetchedSummary] = await Promise.all([
        ledgerApi.getEntries(query),
        ledgerApi.getSummary(query),
      ]);
      setEntries(fetchedEntries);
      setSummary(fetchedSummary);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : '백엔드 서버에 연결할 수 없습니다. Spring Boot 서버(8080)가 실행 중인지 확인해 주세요.'
      );
    } finally {
      setLoadingStats(false);
    }
  }, [buildCurrentQuery]);

  useEffect(() => {
    void refreshHealth();
  }, [refreshHealth]);

  useEffect(() => {
    void loadPeriodData();
  }, [loadPeriodData]);

  function handlePrevPeriod() {
    if (period === 'DAILY') {
      const nextDate = shiftIsoDate(selectedDate, -1);
      const [y, m] = nextDate.split('-').map(Number);
      setSelectedDate(nextDate);
      setSelectedYear(y);
      setSelectedMonth(m);
      return;
    }
    if (period === 'YEARLY') {
      setSelectedYear((y) => y - 1);
      return;
    }
    if (selectedMonth === 1) {
      setSelectedYear((y) => y - 1);
      setSelectedMonth(12);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  }

  function handleNextPeriod() {
    if (period === 'DAILY') {
      const nextDate = shiftIsoDate(selectedDate, 1);
      const [y, m] = nextDate.split('-').map(Number);
      setSelectedDate(nextDate);
      setSelectedYear(y);
      setSelectedMonth(m);
      return;
    }
    if (period === 'YEARLY') {
      setSelectedYear((y) => y + 1);
      return;
    }
    if (selectedMonth === 12) {
      setSelectedYear((y) => y + 1);
      setSelectedMonth(1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  }

  function handleResetToday() {
    const nowIso = getTodayIso();
    const [y, m] = nowIso.split('-').map(Number);
    setSelectedDate(nowIso);
    setSelectedYear(y);
    setSelectedMonth(m);
  }

  const isCurrentPeriod =
    period === 'DAILY'
      ? selectedDate === todayIso
      : period === 'MONTHLY'
        ? selectedYear === todayYear && selectedMonth === todayMonth
        : selectedYear === todayYear;

  async function handleParse(message: string) {
    setParsing(true);
    setErrorMessage(null);
    try {
      const result = await ledgerApi.parseMessage(message, getTodayIso());
      setComposerDraft((prev) => ({
        ...prev,
        rawInput: result.rawInput,
        entries: result.entries,
      }));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'AI 파싱 요청에 실패했습니다.');
    } finally {
      setParsing(false);
    }
  }

  async function handleSaveDrafts() {
    if (!composerDraft.entries || composerDraft.entries.length === 0) return;
    setSavingDrafts(true);
    setErrorMessage(null);
    try {
      const saved = await ledgerApi.createEntries(
        composerDraft.rawInput || composerDraft.message.trim() || null,
        composerDraft.entries
      );
      setComposerDraft(EMPTY_DRAFT);
      setSheetOpen(false);
      setActiveTab('stats');

      const firstDate = saved[0]?.transactionDate;
      if (firstDate) {
        const [y, m] = firstDate.split('-').map(Number);
        if (period === 'DAILY' && firstDate !== selectedDate) {
          setSelectedDate(firstDate);
          setSelectedYear(y);
          setSelectedMonth(m);
        } else if (period === 'MONTHLY' && (y !== selectedYear || m !== selectedMonth)) {
          setSelectedYear(y);
          setSelectedMonth(m);
        } else if (period === 'YEARLY' && y !== selectedYear) {
          setSelectedYear(y);
        } else {
          await loadPeriodData();
        }
      } else {
        await loadPeriodData();
      }

      showToast(`${saved.length}건의 거래 내역이 저장되었습니다.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '거래 내역 저장에 실패했습니다.');
    } finally {
      setSavingDrafts(false);
    }
  }

  async function handleUpdateEntry(id: number, payload: UpdateLedgerEntryPayload) {
    setErrorMessage(null);
    try {
      await ledgerApi.updateEntry(id, payload);
      await loadPeriodData();
      showToast('거래 내역을 수정했습니다.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '수정에 실패했습니다.');
    }
  }

  async function handleDeleteEntry(id: number) {
    setErrorMessage(null);
    try {
      await ledgerApi.deleteEntry(id);
      await loadPeriodData();
      showToast('거래 내역을 삭제했습니다.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '삭제에 실패했습니다.');
    }
  }

  function handleSaveSettings(next: AppSettings) {
    setSettings(next);
    showToast('설정이 저장되었습니다.');
  }

  function handleClearDraft() {
    setComposerDraft(EMPTY_DRAFT);
    showToast('작성 중인 입력 내용을 비웠습니다.');
  }

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="top-bar-inner">
          <div className="brand">
            <span className="brand-icon">
              <Wallet size={17} />
            </span>
            <div>
              <h1>AI-ledger</h1>
              <p>LLM 대화형 가계부</p>
            </div>
          </div>

          <button
            type="button"
            className={`status-pill ${health?.status === 'UP' ? 'online' : 'offline'}`}
            onClick={() => setActiveTab('more')}
            title="더보기에서 연결 상태 확인"
          >
            <span className="status-dot" />
            <span>{health?.status === 'UP' ? '연결됨' : '대기 중'}</span>
          </button>
        </div>
      </header>

      <main className="main-container">
        {errorMessage && (
          <div className="banner error" role="alert">
            <AlertCircle size={16} />
            <span>{errorMessage}</span>
          </div>
        )}

        {toastMessage && (
          <div className="banner success" role="status">
            <CheckCircle2 size={16} />
            <span>{toastMessage}</span>
          </div>
        )}

        {activeTab === 'stats' ? (
          <>
            <StatsDashboard
              period={period}
              selectedDate={selectedDate}
              selectedYear={selectedYear}
              selectedMonth={selectedMonth}
              summary={summary}
              monthlyBudget={settings.monthlyBudget}
              loading={loadingStats}
              isCurrentPeriod={isCurrentPeriod}
              onChangePeriod={setPeriod}
              onPrev={handlePrevPeriod}
              onNext={handleNextPeriod}
              onResetToday={handleResetToday}
              onSelectMonthFromYearly={(m) => {
                setSelectedMonth(m);
                setPeriod('MONTHLY');
              }}
              onOpenBudgetSetting={() => setActiveTab('more')}
            />

            <EntryList
              entries={entries}
              loading={loadingStats}
              onUpdate={handleUpdateEntry}
              onDelete={handleDeleteEntry}
            />
          </>
        ) : (
          <SettingsView
            settings={settings}
            health={health}
            checkingHealth={checkingHealth}
            hasDraft={hasDraft}
            onSaveSettings={handleSaveSettings}
            onRefreshHealth={() => void refreshHealth()}
            onClearDraft={handleClearDraft}
          />
        )}
      </main>

      <InputBottomSheet
        open={sheetOpen}
        draft={composerDraft}
        parsing={parsing}
        saving={savingDrafts}
        defaultPaymentMethod={settings.defaultPaymentMethod}
        onClose={() => setSheetOpen(false)}
        onChangeDraft={setComposerDraft}
        onParse={handleParse}
        onSaveDrafts={handleSaveDrafts}
        onClearDraft={handleClearDraft}
      />

      <BottomNav
        activeTab={activeTab}
        sheetOpen={sheetOpen}
        hasDraft={hasDraft}
        onSelectTab={(tab) => {
          setSheetOpen(false);
          setActiveTab(tab);
        }}
        onToggleSheet={() => setSheetOpen((prev) => !prev)}
      />
    </div>
  );
}
