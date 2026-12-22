import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Wallet } from 'lucide-react';
import { ledgerApi, type PeriodQuery } from './api/ledgerApi';
import { AssetsView } from './components/AssetsView';
import { BottomNav } from './components/BottomNav';
import { BudgetView } from './components/BudgetView';
import { EntryList, type EntryTypeFilter } from './components/EntryList';
import { InputBottomSheet } from './components/InputBottomSheet';
import { SettingsView } from './components/SettingsView';
import { StatsDashboard } from './components/StatsDashboard';
import type {
  ActiveTab,
  AppSettings,
  Asset,
  AssetOverview,
  ComposerDraftState,
  CreateAssetPayload,
  HealthStatus,
  InputHistoryItem,
  LedgerEntry,
  LedgerSummary,
  MoreSection,
  StatsPeriod,
  TransactionType,
  UpdateAssetPayload,
  UpdateLedgerEntryPayload,
} from './types/ledger';
import { getTodayIso, getWeekBounds, shiftIsoDate } from './utils/format';
import {
  EMPTY_DRAFT,
  loadComposerDraft,
  loadInputHistory,
  loadSettings,
  saveComposerDraft,
  saveInputHistory,
  saveSettings,
} from './utils/storage';

export default function App() {
  const todayIso = getTodayIso();
  const [todayYear, todayMonth] = todayIso.split('-').map(Number);

  const [activeTab, setActiveTab] = useState<ActiveTab>('stats');
  const [moreSection, setMoreSection] = useState<MoreSection>('menu');
  const [sheetOpen, setSheetOpen] = useState(false);

  const [period, setPeriod] = useState<StatsPeriod>('MONTHLY');
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [selectedYear, setSelectedYear] = useState(todayYear);
  const [selectedMonth, setSelectedMonth] = useState(todayMonth);

  const [entryTypeFilter, setEntryTypeFilter] = useState<EntryTypeFilter>('ALL');
  const [entryCategoryFilter, setEntryCategoryFilter] = useState<string | null>(null);

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [composerDraft, setComposerDraft] = useState<ComposerDraftState>(() => loadComposerDraft());
  const [inputHistory, setInputHistory] = useState<InputHistoryItem[]>(() => loadInputHistory());

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [assetOverview, setAssetOverview] = useState<AssetOverview | null>(null);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [summary, setSummary] = useState<LedgerSummary | null>(null);
  const [currentMonthExpense, setCurrentMonthExpense] = useState(0);
  const [loadingStats, setLoadingStats] = useState(true);

  const [parsing, setParsing] = useState(false);
  const [savingDrafts, setSavingDrafts] = useState(false);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const hasDraft =
    composerDraft.message.trim().length > 0 ||
    (composerDraft.entries !== null && composerDraft.entries.length > 0);

  const incomeAssetNames = (assetOverview?.assets ?? []).map((a) => a.name);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.darkMode);
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveComposerDraft(composerDraft);
  }, [composerDraft]);

  useEffect(() => {
    saveInputHistory(inputHistory);
  }, [inputHistory]);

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

  const loadAssets = useCallback(async () => {
    try {
      const overview = await ledgerApi.getAssets();
      setAssetOverview(overview);
    } catch {
      // backend might be restarting; main load reports connection error
    }
  }, []);

  const buildCurrentQuery = useCallback((): PeriodQuery => {
    if (period === 'DAILY') {
      return { period: 'DAILY', date: selectedDate };
    }
    if (period === 'WEEKLY') {
      return { period: 'WEEKLY', date: selectedDate };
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
      if (period === 'MONTHLY' && selectedYear === todayYear && selectedMonth === todayMonth) {
        setCurrentMonthExpense(fetchedSummary.totalExpense);
      } else {
        ledgerApi
          .getSummary({ period: 'MONTHLY', year: todayYear, month: todayMonth })
          .then((s) => setCurrentMonthExpense(s.totalExpense))
          .catch(() => {});
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : '백엔드 서버에 연결할 수 없습니다. Spring Boot 서버(8080)가 실행 중인지 확인해 주세요.'
      );
    } finally {
      setLoadingStats(false);
    }
  }, [buildCurrentQuery, period, selectedYear, selectedMonth, todayYear, todayMonth]);

  useEffect(() => {
    void refreshHealth();
    void loadAssets();
  }, [refreshHealth, loadAssets]);

  useEffect(() => {
    void loadPeriodData();
  }, [loadPeriodData]);

  function openMoreSection(section: MoreSection) {
    setSheetOpen(false);
    setActiveTab('more');
    setMoreSection(section);
  }

  function handlePrevPeriod() {
    if (period === 'DAILY') {
      const nextDate = shiftIsoDate(selectedDate, -1);
      const [y, m] = nextDate.split('-').map(Number);
      setSelectedDate(nextDate);
      setSelectedYear(y);
      setSelectedMonth(m);
      return;
    }
    if (period === 'WEEKLY') {
      const nextDate = shiftIsoDate(selectedDate, -7);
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
    if (period === 'WEEKLY') {
      const nextDate = shiftIsoDate(selectedDate, 7);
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
      : period === 'WEEKLY'
        ? getWeekBounds(selectedDate).start === getWeekBounds(todayIso).start
        : period === 'MONTHLY'
          ? selectedYear === todayYear && selectedMonth === todayMonth
          : selectedYear === todayYear;

  function handleAddCategory(type: TransactionType, rawName: string) {
    const name = rawName.trim();
    if (!name) return;
    setSettings((prev) => {
      if (type === 'INCOME') {
        if (prev.incomeCategories.includes(name)) return prev;
        return { ...prev, incomeCategories: [...prev.incomeCategories, name] };
      }
      if (prev.expenseCategories.includes(name)) return prev;
      return { ...prev, expenseCategories: [...prev.expenseCategories, name] };
    });
    showToast(`카테고리 "${name}"이(가) 추가되었습니다.`);
  }

  function handleRemoveCategories(type: TransactionType, names: string[]) {
    const removeSet = new Set(names);
    setSettings((prev) => {
      if (type === 'INCOME') {
        const next = prev.incomeCategories.filter((c) => !removeSet.has(c));
        return next.length > 0 ? { ...prev, incomeCategories: next } : prev;
      }
      const next = prev.expenseCategories.filter((c) => !removeSet.has(c));
      return next.length > 0 ? { ...prev, expenseCategories: next } : prev;
    });
    showToast(`카테고리 ${names.length}개를 삭제했습니다.`);
  }

  function handleAddPaymentMethod(rawName: string) {
    const name = rawName.trim();
    if (!name) return;
    setSettings((prev) => {
      if (prev.paymentMethods.includes(name)) return prev;
      return { ...prev, paymentMethods: [...prev.paymentMethods, name] };
    });
    showToast(`결제수단 "${name}"이(가) 추가되었습니다.`);
  }

  function handleRemovePaymentMethods(names: string[]) {
    const removeSet = new Set(names);
    setSettings((prev) => {
      const next = prev.paymentMethods.filter((m) => !removeSet.has(m));
      if (next.length === 0) return prev;
      const nextDefault = removeSet.has(prev.defaultPaymentMethod)
        ? next[0]
        : prev.defaultPaymentMethod;
      return { ...prev, paymentMethods: next, defaultPaymentMethod: nextDefault };
    });
    showToast(`결제수단 ${names.length}개를 삭제했습니다.`);
  }

  async function handleCreateAsset(payload: CreateAssetPayload): Promise<Asset | null> {
    setErrorMessage(null);
    try {
      const created = await ledgerApi.createAsset(payload);
      await loadAssets();

      const linked =
        created.type === 'DEPOSIT' || created.type === 'PAY' ? created.linkedPaymentMethod : null;
      if (linked) {
        setSettings((prev) =>
          prev.paymentMethods.includes(linked)
            ? prev
            : { ...prev, paymentMethods: [...prev.paymentMethods, linked] }
        );
        showToast(`자산 "${created.name}" 등록 · 결제수단 "${linked}" 추가됨`);
      } else {
        showToast(`자산 "${created.name}"을(를) 등록했습니다.`);
      }
      return created;
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '자산 등록에 실패했습니다.');
      return null;
    }
  }

  async function handleUpdateAsset(
    id: number,
    payload: UpdateAssetPayload
  ): Promise<Asset | null> {
    setErrorMessage(null);
    try {
      const updated = await ledgerApi.updateAsset(id, payload);
      await loadAssets();

      const linked =
        updated.type === 'DEPOSIT' || updated.type === 'PAY' ? updated.linkedPaymentMethod : null;
      if (linked) {
        setSettings((prev) =>
          prev.paymentMethods.includes(linked)
            ? prev
            : { ...prev, paymentMethods: [...prev.paymentMethods, linked] }
        );
      }

      showToast('자산 정보를 수정했습니다.');
      return updated;
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '자산 수정에 실패했습니다.');
      return null;
    }
  }

  async function handleSaveSelectedAssets(selectedIds: number[]) {
    const assets = assetOverview?.assets ?? [];
    const selectedSet = new Set(selectedIds);
    const updates = assets.filter((a) => a.includedInTotal !== selectedSet.has(a.id));
    if (updates.length === 0) return;

    setErrorMessage(null);
    try {
      await Promise.all(
        updates.map((a) =>
          ledgerApi.updateAsset(a.id, { includedInTotal: selectedSet.has(a.id) })
        )
      );
      await loadAssets();
      showToast('선택한 자산 구성을 저장했습니다.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '선택한 자산 저장에 실패했습니다.');
    }
  }

  async function handleDeleteAssets(ids: number[]) {
    setErrorMessage(null);
    try {
      await Promise.all(ids.map((id) => ledgerApi.deleteAsset(id)));
      await loadAssets();
      showToast(`자산 ${ids.length}건을 삭제했습니다.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '자산 삭제에 실패했습니다.');
    }
  }

  async function handleParse(message: string, append: boolean): Promise<boolean> {
    setParsing(true);
    setErrorMessage(null);
    try {
      const combinedPaymentHints = Array.from(
        new Set([...settings.paymentMethods, ...incomeAssetNames])
      );
      const result = await ledgerApi.parseMessage(message, {
        referenceDate: getTodayIso(),
        expenseCategories: settings.expenseCategories,
        incomeCategories: settings.incomeCategories,
        paymentMethods: combinedPaymentHints,
        defaultPaymentMethod: settings.defaultPaymentMethod,
      });

      setComposerDraft((prev) => {
        const mergedEntries =
          append && prev.entries ? [...prev.entries, ...result.entries] : result.entries;
        const mergedRaw =
          append && prev.rawInput
            ? `${prev.rawInput} / ${result.rawInput}`
            : result.rawInput;
        return {
          message: '',
          rawInput: mergedRaw,
          entries: mergedEntries,
        };
      });

      void refreshHealth();
      return true;
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'AI 파싱 요청에 실패했습니다.');
      return false;
    } finally {
      setParsing(false);
    }
  }

  async function handleSaveDrafts() {
    if (!composerDraft.entries || composerDraft.entries.length === 0) return;
    setSavingDrafts(true);
    setErrorMessage(null);
    const entriesToSave = composerDraft.entries;
    const rawText = composerDraft.rawInput || composerDraft.message.trim() || '직접 입력';
    try {
      const saved = await ledgerApi.createEntries(rawText, entriesToSave);

      const historyItem: InputHistoryItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
        rawInput: rawText,
        entryCount: saved.length,
        totalExpense: saved
          .filter((e) => e.type === 'EXPENSE')
          .reduce((sum, e) => sum + e.amount, 0),
        totalIncome: saved
          .filter((e) => e.type === 'INCOME')
          .reduce((sum, e) => sum + e.amount, 0),
        itemsSummary: saved.map((e) => `${e.item} ${e.amount.toLocaleString('ko-KR')}원`),
      };
      setInputHistory((prev) => [historyItem, ...prev]);

      setComposerDraft(EMPTY_DRAFT);
      setSheetOpen(false);
      setActiveTab('stats');

      const firstDate = saved[0]?.transactionDate;
      if (firstDate) {
        const [y, m] = firstDate.split('-').map(Number);
        if ((period === 'DAILY' || period === 'WEEKLY') && firstDate !== selectedDate) {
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

  function handleReuseHistory(rawInput: string) {
    setComposerDraft({
      message: rawInput,
      rawInput: '',
      entries: null,
    });
    setSheetOpen(true);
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
            onClick={() => openMoreSection('menu')}
            title={
              health
                ? `${health.geminiModel} · 오늘 ${health.dailyUsed}회 (${health.dailyTokens} tokens)`
                : '더보기에서 연결 상태 확인'
            }
          >
            <span className="status-dot" />
            {health?.status === 'UP' ? (
              <span className="status-text">
                <strong>{health.geminiModel}</strong>
                <span className="status-quota">
                  {health.dailyRemaining.toLocaleString('ko-KR')}/
                  {health.dailyLimit.toLocaleString('ko-KR')}
                </span>
              </span>
            ) : (
              <span>연결 대기</span>
            )}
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

        {activeTab === 'stats' && (
          <>
            <StatsDashboard
              period={period}
              selectedDate={selectedDate}
              selectedYear={selectedYear}
              selectedMonth={selectedMonth}
              summary={summary}
              monthlyBudget={settings.monthlyBudget}
              showNetBalance={settings.showNetBalance}
              selectedCategoryFilter={entryCategoryFilter}
              loading={loadingStats}
              isCurrentPeriod={isCurrentPeriod}
              onChangePeriod={(nextPeriod) => {
                setPeriod(nextPeriod);
                setEntryCategoryFilter(null);
              }}
              onPrev={handlePrevPeriod}
              onNext={handleNextPeriod}
              onResetToday={handleResetToday}
              onSelectMonthFromYearly={(m) => {
                setSelectedMonth(m);
                setPeriod('MONTHLY');
              }}
              onToggleCategoryFilter={(cat) => {
                setEntryCategoryFilter((prev) => (prev === cat ? null : cat));
                setEntryTypeFilter('EXPENSE');
              }}
              onOpenBudgetSetting={() => {
                setSheetOpen(false);
                setActiveTab('budget');
              }}
            />

            <EntryList
              entries={entries}
              loading={loadingStats}
              typeFilter={entryTypeFilter}
              categoryFilter={entryCategoryFilter}
              expenseCategories={settings.expenseCategories}
              incomeCategories={settings.incomeCategories}
              paymentMethods={settings.paymentMethods}
              incomeAssetNames={incomeAssetNames}
              onChangeTypeFilter={(next) => {
                setEntryTypeFilter(next);
                setEntryCategoryFilter(null);
              }}
              onChangeCategoryFilter={setEntryCategoryFilter}
              onAddCategory={handleAddCategory}
              onAddPaymentMethod={handleAddPaymentMethod}
              onUpdate={handleUpdateEntry}
              onDelete={handleDeleteEntry}
            />
          </>
        )}

        {activeTab === 'assets' && (
          <AssetsView
            assetOverview={assetOverview}
            onSaveSelectedAssets={handleSaveSelectedAssets}
            onOpenAssetManage={() => openMoreSection('assets')}
          />
        )}

        {activeTab === 'budget' && (
          <BudgetView
            monthlyBudget={settings.monthlyBudget}
            currentMonthExpense={currentMonthExpense}
            onSaveMonthlyBudget={(budget) =>
              handleSaveSettings({ ...settings, monthlyBudget: budget })
            }
          />
        )}

        {activeTab === 'more' && (
          <SettingsView
            section={moreSection}
            settings={settings}
            health={health}
            checkingHealth={checkingHealth}
            hasDraft={hasDraft}
            inputHistory={inputHistory}
            assetOverview={assetOverview}
            onChangeSection={setMoreSection}
            onSaveSettings={handleSaveSettings}
            onAddCategory={handleAddCategory}
            onRemoveCategories={handleRemoveCategories}
            onAddPaymentMethod={handleAddPaymentMethod}
            onRemovePaymentMethods={handleRemovePaymentMethods}
            onCreateAsset={handleCreateAsset}
            onUpdateAsset={handleUpdateAsset}
            onDeleteAssets={handleDeleteAssets}
            onRefreshHealth={() => void refreshHealth()}
            onClearDraft={handleClearDraft}
            onReuseHistory={handleReuseHistory}
            onDeleteHistoryItem={(id) =>
              setInputHistory((prev) => prev.filter((item) => item.id !== id))
            }
            onClearHistory={() => {
              setInputHistory([]);
              showToast('입력 기록을 모두 삭제했습니다.');
            }}
          />
        )}
      </main>

      <InputBottomSheet
        open={sheetOpen}
        draft={composerDraft}
        parsing={parsing}
        saving={savingDrafts}
        expenseCategories={settings.expenseCategories}
        incomeCategories={settings.incomeCategories}
        paymentMethods={settings.paymentMethods}
        incomeAssetNames={incomeAssetNames}
        defaultPaymentMethod={settings.defaultPaymentMethod}
        onClose={() => setSheetOpen(false)}
        onChangeDraft={setComposerDraft}
        onAddCategory={handleAddCategory}
        onAddPaymentMethod={handleAddPaymentMethod}
        onParse={handleParse}
        onSaveDrafts={handleSaveDrafts}
      />

      <BottomNav
        activeTab={activeTab}
        sheetOpen={sheetOpen}
        hasDraft={hasDraft}
        onSelectTab={(tab) => {
          setSheetOpen(false);
          setActiveTab(tab);
          if (tab === 'more') {
            setMoreSection('menu');
          }
        }}
        onToggleSheet={() => setSheetOpen((prev) => !prev)}
      />
    </div>
  );
}
