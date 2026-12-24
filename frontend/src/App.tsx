import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Users, Wallet, X } from 'lucide-react';
import { ledgerApi, setAuthExpiredHandler, type PeriodQuery } from './api/ledgerApi';
import { AuthView, type SignupSubmitResult } from './components/AuthView';
import { BottomNav } from './components/BottomNav';
import { EntryList, type EntryTypeFilter } from './components/EntryList';
import { InputBottomSheet } from './components/InputBottomSheet';
import { StatsDashboard } from './components/StatsDashboard';

const AssetsView = lazy(() =>
  import('./components/AssetsView').then((m) => ({ default: m.AssetsView }))
);
const BudgetView = lazy(() =>
  import('./components/BudgetView').then((m) => ({ default: m.BudgetView }))
);
const SettingsView = lazy(() =>
  import('./components/SettingsView').then((m) => ({ default: m.SettingsView }))
);
import type {
  ActiveTab,
  AdminUserItem,
  AppSettings,
  Asset,
  AssetOverview,
  BudgetMode,
  BudgetUpsertPayload,
  CardItem,
  CategoryBudgetUpsertPayload,
  ComposerDraftState,
  CreateAssetPayload,
  CreateCardPayload,
  CreditCardBill,
  HealthStatus,
  InputHistoryItem,
  LedgerBook,
  LedgerEntry,
  LedgerSummary,
  LoginPayload,
  MoreSection,
  SignupPayload,
  StatsPeriod,
  TransactionType,
  UpdateAssetPayload,
  UpdateCardPayload,
  UpdateLedgerEntryPayload,
  UserProfile,
} from './types/ledger';
import {
  budgetsToMap,
  categoryBudgetsToMap,
  type BudgetMap,
  type CategoryBudgetMap,
} from './utils/budget';
import { getTodayIso, getWeekBounds, shiftIsoDate } from './utils/format';
import {
  clearAuthTokens,
  EMPTY_DRAFT,
  loadAuthTokens,
  loadComposerDraft,
  loadInputHistory,
  loadSettings,
  saveAuthTokens,
  saveComposerDraft,
  saveInputHistory,
  saveSettings,
} from './utils/storage';

export default function App() {
  const todayIso = getTodayIso();
  const [todayYear, todayMonth] = todayIso.split('-').map(Number);

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [authUser, setAuthUser] = useState<UserProfile | null>(null);
  const [books, setBooks] = useState<LedgerBook[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUserItem[]>([]);
  const [loadingAdminUsers, setLoadingAdminUsers] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [demoAccountAvailable, setDemoAccountAvailable] = useState(false);

  const [activeTab, setActiveTab] = useState<ActiveTab>('stats');
  const [moreSection, setMoreSection] = useState<MoreSection>('menu');
  const [sheetOpen, setSheetOpen] = useState(false);

  const [period, setPeriod] = useState<StatsPeriod>(settings.defaultStatsPeriod);
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [selectedYear, setSelectedYear] = useState(todayYear);
  const [selectedMonth, setSelectedMonth] = useState(todayMonth);

  const [entryTypeFilter, setEntryTypeFilter] = useState<EntryTypeFilter>('ALL');
  const [entryCategoryFilter, setEntryCategoryFilter] = useState<string | null>(null);

  const [composerDraft, setComposerDraft] = useState<ComposerDraftState>(EMPTY_DRAFT);
  const [inputHistory, setInputHistory] = useState<InputHistoryItem[]>([]);

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [assetOverview, setAssetOverview] = useState<AssetOverview | null>(null);
  const [cards, setCards] = useState<CardItem[]>([]);
  const [creditCardBills, setCreditCardBills] = useState<CreditCardBill[]>([]);
  const [budgetMap, setBudgetMap] = useState<BudgetMap>({});
  const [categoryBudgetMap, setCategoryBudgetMap] = useState<CategoryBudgetMap>({});
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [summary, setSummary] = useState<LedgerSummary | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const entryListAnchorRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const periodReqIdRef = useRef(0);
  const overviewReqIdRef = useRef(0);
  const hydratedScopeRef = useRef<string | null>(null);

  const [parsing, setParsing] = useState(false);
  const [savingDrafts, setSavingDrafts] = useState(false);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const activeBook = useMemo(
    () => books.find((b) => b.active) ?? books[0] ?? null,
    [books]
  );

  const hasDraft =
    composerDraft.message.trim().length > 0 ||
    (composerDraft.entries !== null && composerDraft.entries.length > 0);

  // Derived payment methods (Single Source of Truth: 현금 + 자산 + 카드)
  const paymentMethods = useMemo(() => {
    const list: string[] = ['현금'];
    for (const card of cards) {
      if (!list.includes(card.linkedPaymentMethod)) {
        list.push(card.linkedPaymentMethod);
      }
    }
    for (const asset of assetOverview?.assets ?? []) {
      if (
        (asset.type === 'DEPOSIT' || asset.type === 'PAY') &&
        asset.linkedPaymentMethod &&
        !list.includes(asset.linkedPaymentMethod)
      ) {
        list.push(asset.linkedPaymentMethod);
      }
    }
    return list;
  }, [cards, assetOverview]);

  const effectiveDefaultPayment = paymentMethods.includes(settings.defaultPaymentMethod)
    ? settings.defaultPaymentMethod
    : paymentMethods[0] ?? '현금';

  const incomeAssetNames = useMemo(
    () => (assetOverview?.assets ?? []).map((a) => a.name),
    [assetOverview]
  );

  const authUserId = authUser?.id ?? null;
  const authUserRole = authUser?.role ?? null;
  const activeBookId = authUser?.activeBookId ?? null;
  const currentScopeKey = authUserId !== null ? `${authUserId}:${activeBookId ?? 0}` : null;

  useEffect(() => {
    if (authUserId === null) {
      hydratedScopeRef.current = null;
      return;
    }
    const scopedSettings = loadSettings(authUserId, activeBookId);
    setSettings(scopedSettings);
    setPeriod(scopedSettings.defaultStatsPeriod);
    setComposerDraft(loadComposerDraft(authUserId, activeBookId));
    setInputHistory(loadInputHistory(authUserId, activeBookId));
    hydratedScopeRef.current = `${authUserId}:${activeBookId ?? 0}`;
  }, [authUserId, activeBookId]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.darkMode);
    if (currentScopeKey && hydratedScopeRef.current === currentScopeKey) {
      saveSettings(settings, authUserId, activeBookId);
    }
  }, [settings, authUserId, activeBookId, currentScopeKey]);

  useEffect(() => {
    if (currentScopeKey && hydratedScopeRef.current === currentScopeKey) {
      saveComposerDraft(composerDraft, authUserId, activeBookId);
    }
  }, [composerDraft, authUserId, activeBookId, currentScopeKey]);

  useEffect(() => {
    if (currentScopeKey && hydratedScopeRef.current === currentScopeKey) {
      saveInputHistory(inputHistory, authUserId, activeBookId);
    }
  }, [inputHistory, authUserId, activeBookId, currentScopeKey]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMessage(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2800);
  }, []);

  const refreshPublicHealth = useCallback(async () => {
    try {
      const pub = await ledgerApi.getHealth();
      setDemoAccountAvailable(pub.demoAccountAvailable === true);
    } catch {
      setDemoAccountAvailable(false);
    }
  }, []);

  const refreshHealth = useCallback(async () => {
    setCheckingHealth(true);
    try {
      const status = await ledgerApi.getSystemStatus();
      setHealth(status);
    } catch {
      setHealth(null);
    } finally {
      setCheckingHealth(false);
    }
  }, []);

  const loadAssetsCardsBudgets = useCallback(async () => {
    const reqId = ++overviewReqIdRef.current;
    try {
      const [overview, fetchedCards, fetchedBills, fetchedBudgets, fetchedCatBudgets] =
        await Promise.all([
          ledgerApi.getAssets(),
          ledgerApi.getCards(),
          ledgerApi.getCreditCardBills(),
          ledgerApi.getBudgets(),
          ledgerApi.getCategoryBudgets(),
        ]);
      if (reqId !== overviewReqIdRef.current) return;
      setAssetOverview(overview);
      setCards(fetchedCards);
      setCreditCardBills(fetchedBills);
      setBudgetMap(budgetsToMap(fetchedBudgets));
      setCategoryBudgetMap(categoryBudgetsToMap(fetchedCatBudgets));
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
    const reqId = ++periodReqIdRef.current;
    setLoadingStats(true);
    setErrorMessage(null);
    const query = buildCurrentQuery();
    try {
      const [fetchedEntries, fetchedSummary] = await Promise.all([
        ledgerApi.getEntries(query),
        ledgerApi.getSummary(query),
      ]);
      if (reqId !== periodReqIdRef.current) return;
      setEntries(fetchedEntries);
      setSummary(fetchedSummary);
    } catch (err) {
      if (reqId !== periodReqIdRef.current) return;
      setErrorMessage(
        err instanceof Error
          ? err.message
          : '백엔드 서버에 연결할 수 없습니다. Spring Boot 서버(8080)가 실행 중인지 확인해 주세요.'
      );
    } finally {
      if (reqId === periodReqIdRef.current) {
        setLoadingStats(false);
      }
    }
  }, [buildCurrentQuery]);

  const resetSignedOutState = useCallback(() => {
    periodReqIdRef.current += 1;
    overviewReqIdRef.current += 1;
    hydratedScopeRef.current = null;
    setAuthUser(null);
    setBooks([]);
    setAdminUsers([]);
    setHealth(null);
    setAssetOverview(null);
    setCards([]);
    setCreditCardBills([]);
    setBudgetMap({});
    setCategoryBudgetMap({});
    setEntries([]);
    setSummary(null);
    setComposerDraft(EMPTY_DRAFT);
    setInputHistory([]);
    setSheetOpen(false);
    setActiveTab('stats');
    setMoreSection('menu');
  }, []);

  useEffect(() => {
    setAuthExpiredHandler(() => {
      resetSignedOutState();
      setErrorMessage('세션이 만료되어 로그아웃되었습니다. 다시 로그인해 주세요.');
    });
    return () => setAuthExpiredHandler(null);
  }, [resetSignedOutState]);

  useEffect(() => {
    void refreshPublicHealth();
    const tokens = loadAuthTokens();
    if (!tokens?.accessToken) {
      setAuthChecking(false);
      return;
    }
    ledgerApi
      .me()
      .then((res) => {
        setAuthUser(res.user);
        setBooks(res.books);
      })
      .catch(() => {
        clearAuthTokens();
        resetSignedOutState();
      })
      .finally(() => {
        setAuthChecking(false);
      });
  }, [refreshPublicHealth, resetSignedOutState]);

  const refreshAdminUsers = useCallback(async () => {
    setLoadingAdminUsers(true);
    try {
      const list = await ledgerApi.getAdminUsers();
      setAdminUsers(list);
    } catch {
      // non-admin or network issue
    } finally {
      setLoadingAdminUsers(false);
    }
  }, []);

  useEffect(() => {
    if (authUserId === null) return;
    void refreshHealth();
  }, [authUserId, refreshHealth]);

  useEffect(() => {
    if (authUserId === null || authUserRole !== 'ADMIN') return;
    void refreshAdminUsers();
  }, [authUserId, authUserRole, refreshAdminUsers]);

  useEffect(() => {
    if (authUserId === null) return;
    void loadAssetsCardsBudgets();
  }, [authUserId, activeBookId, loadAssetsCardsBudgets]);

  useEffect(() => {
    if (authUserId === null) return;
    void loadPeriodData();
  }, [authUserId, activeBookId, loadPeriodData]);

  async function handleLogin(payload: LoginPayload): Promise<string | null> {
    setErrorMessage(null);
    try {
      const res = await ledgerApi.login(payload);
      if (!res.accessToken || !res.refreshToken) {
        return res.message ?? '로그인할 수 없습니다.';
      }
      saveAuthTokens({ accessToken: res.accessToken, refreshToken: res.refreshToken });
      setAuthUser(res.user);
      setBooks(res.books);
      showToast(`${res.user.name}님 환영합니다!`);
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : '로그인에 실패했습니다.';
    }
  }

  async function handleSignup(payload: SignupPayload): Promise<SignupSubmitResult> {
    setErrorMessage(null);
    try {
      const res = await ledgerApi.signup(payload);
      if (res.pendingApproval || !res.accessToken || !res.refreshToken) {
        return {
          pendingApproval: true,
          message:
            res.message ??
            '가입 신청이 완료되었습니다. 관리자 승인 후 로그인할 수 있습니다.',
        };
      }
      saveAuthTokens({ accessToken: res.accessToken, refreshToken: res.refreshToken });
      setAuthUser(res.user);
      setBooks(res.books);
      showToast(`${res.user.name}님, 가입을 환영합니다!`);
      return { pendingApproval: false };
    } catch (err) {
      return {
        error: err instanceof Error ? err.message : '회원가입에 실패했습니다.',
      };
    }
  }

  async function handleApproveUser(id: number) {
    setErrorMessage(null);
    try {
      const updated = await ledgerApi.approveUser(id);
      await Promise.all([refreshAdminUsers(), syncBooksFromMe()]);
      showToast(`${updated.name}님의 가입을 승인했습니다.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '회원 승인에 실패했습니다.');
    }
  }

  async function handleRejectUser(id: number) {
    setErrorMessage(null);
    try {
      const updated = await ledgerApi.rejectUser(id);
      await refreshAdminUsers();
      showToast(`${updated.name}님의 계정을 거절/차단했습니다.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '회원 거절에 실패했습니다.');
    }
  }

  async function handleDeleteUser(id: number) {
    setErrorMessage(null);
    try {
      await ledgerApi.deleteUser(id);
      await refreshAdminUsers();
      showToast('신청 계정을 삭제했습니다.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '계정 삭제에 실패했습니다.');
    }
  }

  async function handleLogout(): Promise<void> {
    const tokens = loadAuthTokens();
    try {
      await ledgerApi.logout(tokens?.refreshToken ?? null);
    } catch {
      // ignore network error on logout
    } finally {
      clearAuthTokens();
      resetSignedOutState();
      showToast('로그아웃되었습니다.');
    }
  }

  async function syncBooksFromMe() {
    const me = await ledgerApi.me();
    setAuthUser(me.user);
    setBooks(me.books);
  }

  async function handleCreateBook(name: string): Promise<boolean> {
    setErrorMessage(null);
    try {
      const created = await ledgerApi.createBook(name);
      await syncBooksFromMe();
      showToast(`"${created.name}" 가계부를 만들고 전환했습니다.`);
      return true;
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '가계부 생성에 실패했습니다.');
      return false;
    }
  }

  async function handleJoinBook(inviteCode: string): Promise<boolean> {
    setErrorMessage(null);
    try {
      const joined = await ledgerApi.joinBook(inviteCode);
      await syncBooksFromMe();
      showToast(`"${joined.name}" 공유 가계부에 참여했습니다.`);
      return true;
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '초대 코드 참여에 실패했습니다.');
      return false;
    }
  }

  async function handleActivateBook(bookId: number): Promise<boolean> {
    setErrorMessage(null);
    try {
      const updated = await ledgerApi.activateBook(bookId);
      setBooks(updated);
      setAuthUser((prev) => (prev ? { ...prev, activeBookId: bookId } : prev));
      const target = updated.find((b) => b.id === bookId);
      showToast(`"${target?.name ?? '가계부'}"(으)로 전환했습니다.`);
      return true;
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '가계부 전환에 실패했습니다.');
      return false;
    }
  }

  async function handleRenameBook(bookId: number, name: string): Promise<boolean> {
    setErrorMessage(null);
    try {
      const updated = await ledgerApi.renameBook(bookId, name);
      setBooks((prev) => prev.map((b) => (b.id === bookId ? updated : b)));
      showToast('가계부 이름을 변경했습니다.');
      return true;
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '이름 변경에 실패했습니다.');
      return false;
    }
  }

  async function handleRegenerateInvite(bookId: number): Promise<boolean> {
    setErrorMessage(null);
    try {
      const updated = await ledgerApi.regenerateInvite(bookId);
      setBooks((prev) => prev.map((b) => (b.id === bookId ? updated : b)));
      showToast('새 초대 코드가 발급되었습니다.');
      return true;
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '초대 코드 재발급에 실패했습니다.');
      return false;
    }
  }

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

  async function handleCreateAsset(payload: CreateAssetPayload): Promise<Asset | null> {
    setErrorMessage(null);
    try {
      const created = await ledgerApi.createAsset(payload);
      await loadAssetsCardsBudgets();
      const linked =
        created.type === 'DEPOSIT' || created.type === 'PAY' ? created.linkedPaymentMethod : null;
      showToast(
        linked
          ? `자산 "${created.name}" 등록 · 결제수단 "${linked}" 연동됨`
          : `자산 "${created.name}"을(를) 등록했습니다.`
      );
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
      await loadAssetsCardsBudgets();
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
      await loadAssetsCardsBudgets();
      showToast('주요 자산 선택을 저장했습니다.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '주요 자산 저장에 실패했습니다.');
    }
  }

  async function handleDeleteAssets(ids: number[]) {
    setErrorMessage(null);
    try {
      await Promise.all(ids.map((id) => ledgerApi.deleteAsset(id)));
      await loadAssetsCardsBudgets();
      showToast(`자산 ${ids.length}건을 삭제했습니다.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '자산 삭제에 실패했습니다.');
    }
  }

  async function handleCreateCard(payload: CreateCardPayload): Promise<CardItem | null> {
    setErrorMessage(null);
    try {
      const created = await ledgerApi.createCard(payload);
      await loadAssetsCardsBudgets();
      showToast(`카드 "${created.name}" 등록 · 결제수단 "${created.linkedPaymentMethod}" 연동됨`);
      return created;
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '카드 등록에 실패했습니다.');
      return null;
    }
  }

  async function handleUpdateCard(
    id: number,
    payload: UpdateCardPayload
  ): Promise<CardItem | null> {
    setErrorMessage(null);
    try {
      const updated = await ledgerApi.updateCard(id, payload);
      await loadAssetsCardsBudgets();
      showToast('카드 정보를 수정했습니다.');
      return updated;
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '카드 수정에 실패했습니다.');
      return null;
    }
  }

  async function handleDeleteCards(ids: number[]) {
    setErrorMessage(null);
    try {
      await Promise.all(ids.map((id) => ledgerApi.deleteCard(id)));
      await loadAssetsCardsBudgets();
      showToast(`카드 ${ids.length}건을 삭제했습니다.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '카드 삭제에 실패했습니다.');
    }
  }

  async function handlePayCreditCardBill(
    cardId: number,
    billingMonth: string,
    paidAmount: number
  ): Promise<boolean> {
    setErrorMessage(null);
    try {
      const paid = await ledgerApi.payCreditCardBill(cardId, { billingMonth, paidAmount });
      await loadAssetsCardsBudgets();
      showToast(
        `${paid.cardName} ${billingMonth} 대금 ${paidAmount.toLocaleString('ko-KR')}원 납부 완료`
      );
      return true;
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '카드대금 납부 처리에 실패했습니다.');
      return false;
    }
  }

  async function handleParse(message: string, append: boolean): Promise<boolean> {
    setParsing(true);
    setErrorMessage(null);
    try {
      const combinedHints = Array.from(new Set([...paymentMethods, ...incomeAssetNames]));
      const result = await ledgerApi.parseMessage(message, {
        referenceDate: getTodayIso(),
        expenseCategories: settings.expenseCategories,
        incomeCategories: settings.incomeCategories,
        paymentMethods: combinedHints,
        defaultPaymentMethod: effectiveDefaultPayment,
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

      await loadAssetsCardsBudgets();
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
      await Promise.all([loadPeriodData(), loadAssetsCardsBudgets()]);
      showToast('거래 내역을 수정했습니다.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '수정에 실패했습니다.');
    }
  }

  async function handleDeleteEntry(id: number) {
    setErrorMessage(null);
    try {
      await ledgerApi.deleteEntry(id);
      await Promise.all([loadPeriodData(), loadAssetsCardsBudgets()]);
      showToast('거래 내역을 삭제했습니다.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '삭제에 실패했습니다.');
    }
  }

  function handleSaveSettings(next: AppSettings) {
    setSettings(next);
    showToast('설정이 저장되었습니다.');
  }

  async function handleSaveBudgetsAndCategories(
    budgetPayloads: BudgetUpsertPayload[],
    categoryPayloads: CategoryBudgetUpsertPayload[],
    toastMsg?: string
  ): Promise<boolean> {
    setErrorMessage(null);
    try {
      if (budgetPayloads.length === 1) {
        await ledgerApi.upsertBudget(budgetPayloads[0]);
      } else if (budgetPayloads.length > 1) {
        await ledgerApi.batchUpsertBudgets(budgetPayloads);
      }
      if (categoryPayloads.length > 0) {
        await ledgerApi.batchUpsertCategoryBudgets(categoryPayloads);
      }
      const [latestBudgets, latestCatBudgets] = await Promise.all([
        ledgerApi.getBudgets(),
        ledgerApi.getCategoryBudgets(),
      ]);
      setBudgetMap(budgetsToMap(latestBudgets));
      setCategoryBudgetMap(categoryBudgetsToMap(latestCatBudgets));
      showToast(toastMsg ?? '예산이 저장되었습니다.');
      return true;
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '예산 저장에 실패했습니다.');
      return false;
    }
  }

  async function handleChangeBudgetMode(nextMode: BudgetMode): Promise<boolean> {
    setErrorMessage(null);
    try {
      await ledgerApi.deleteAllBudgets();
      setBudgetMap({});
      setCategoryBudgetMap({});
      setSettings((prev) => ({ ...prev, budgetMode: nextMode }));
      showToast(
        `기존 예산을 초기화하고 ${nextMode === 'MONTHLY' ? '월별' : '주별'} 예산으로 변경했습니다.`
      );
      return true;
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '예산 기준 변경에 실패했습니다.');
      return false;
    }
  }

  function handleReuseHistory(rawInput: string) {
    setComposerDraft({
      message: rawInput,
      rawInput: '',
      entries: null,
    });
    setSheetOpen(true);
  }

  if (authChecking) {
    return (
      <div className="auth-shell">
        <div className="auth-loading">세션을 확인하는 중...</div>
      </div>
    );
  }

  if (!authUser) {
    return (
      <AuthView
        demoAccountAvailable={demoAccountAvailable}
        onLogin={handleLogin}
        onSignup={handleSignup}
      />
    );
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
              <button
                type="button"
                className="top-bar-book-sub"
                onClick={() => openMoreSection('books')}
              >
                <span>{activeBook ? activeBook.name : 'LLM 대화형 가계부'}</span>
                {activeBook && activeBook.memberCount >= 2 && (
                  <span className="top-bar-member-chip">
                    <Users size={11} />
                    {activeBook.memberCount}
                  </span>
                )}
              </button>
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
            <span className="banner-msg">{errorMessage}</span>
            <button
              type="button"
              className="banner-close-btn"
              onClick={() => setErrorMessage(null)}
              aria-label="오류 닫기"
            >
              <X size={14} />
            </button>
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
              budgetMap={budgetMap}
              budgetMode={settings.budgetMode}
              showNetBalance={settings.showNetBalance}
              showBudgetInStats={settings.showBudgetInStats}
              expenseSplitStyle={settings.expenseSplitStyle}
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
                const nextCat = entryCategoryFilter === cat ? null : cat;
                setEntryCategoryFilter(nextCat);
                setEntryTypeFilter('EXPENSE');
                if (nextCat) {
                  window.requestAnimationFrame(() => {
                    entryListAnchorRef.current?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'start',
                    });
                  });
                }
              }}
              onOpenBudgetSetting={() => {
                setSheetOpen(false);
                setActiveTab('budget');
              }}
            />

            <div ref={entryListAnchorRef} className="entry-list-scroll-anchor">
              <EntryList
                entries={entries}
                loading={loadingStats}
                showAuthorBadge={(activeBook?.memberCount ?? 1) >= 2}
                typeFilter={entryTypeFilter}
                categoryFilter={entryCategoryFilter}
                expenseCategories={settings.expenseCategories}
                incomeCategories={settings.incomeCategories}
                paymentMethods={paymentMethods}
                incomeAssetNames={incomeAssetNames}
                onChangeTypeFilter={(next) => {
                  setEntryTypeFilter(next);
                  setEntryCategoryFilter(null);
                }}
                onChangeCategoryFilter={setEntryCategoryFilter}
                onAddCategory={handleAddCategory}
                onUpdate={handleUpdateEntry}
                onDelete={handleDeleteEntry}
              />
            </div>
          </>
        )}

        <Suspense fallback={<div className="empty-state">화면을 불러오는 중...</div>}>
          {activeTab === 'assets' && (
            <AssetsView
              assetOverview={assetOverview}
              creditCardBills={creditCardBills}
              onSaveSelectedAssets={handleSaveSelectedAssets}
              onPayCreditCardBill={handlePayCreditCardBill}
              onOpenAssetManage={() => openMoreSection('assets')}
            />
          )}

          {activeTab === 'budget' && (
            <BudgetView
              budgetMode={settings.budgetMode}
              budgetMap={budgetMap}
              categoryBudgetMap={categoryBudgetMap}
              expenseCategories={settings.expenseCategories}
              onSaveBudgetsAndCategories={handleSaveBudgetsAndCategories}
            />
          )}

          {activeTab === 'more' && (
            <SettingsView
              section={moreSection}
              user={authUser}
              books={books}
              adminUsers={adminUsers}
              loadingAdminUsers={loadingAdminUsers}
              settings={settings}
              paymentMethods={paymentMethods}
              cards={cards}
              health={health}
              checkingHealth={checkingHealth}
              inputHistory={inputHistory}
              assetOverview={assetOverview}
              onChangeSection={setMoreSection}
              onSaveSettings={handleSaveSettings}
              onChangeBudgetMode={handleChangeBudgetMode}
              onCreateBook={handleCreateBook}
              onJoinBook={handleJoinBook}
              onActivateBook={handleActivateBook}
              onRenameBook={handleRenameBook}
              onRegenerateInvite={handleRegenerateInvite}
              onRefreshAdminUsers={refreshAdminUsers}
              onApproveUser={handleApproveUser}
              onRejectUser={handleRejectUser}
              onDeleteUser={handleDeleteUser}
              onLogout={handleLogout}
              onAddCategory={handleAddCategory}
              onRemoveCategories={handleRemoveCategories}
              onCreateAsset={handleCreateAsset}
              onUpdateAsset={handleUpdateAsset}
              onDeleteAssets={handleDeleteAssets}
              onCreateCard={handleCreateCard}
              onUpdateCard={handleUpdateCard}
              onDeleteCards={handleDeleteCards}
              onRefreshHealth={() => void refreshHealth()}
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
        </Suspense>
      </main>

      <InputBottomSheet
        open={sheetOpen}
        draft={composerDraft}
        parsing={parsing}
        saving={savingDrafts}
        expenseCategories={settings.expenseCategories}
        incomeCategories={settings.incomeCategories}
        paymentMethods={paymentMethods}
        incomeAssetNames={incomeAssetNames}
        defaultPaymentMethod={effectiveDefaultPayment}
        onClose={() => setSheetOpen(false)}
        onChangeDraft={setComposerDraft}
        onAddCategory={handleAddCategory}
        onParse={handleParse}
        onSaveDrafts={handleSaveDrafts}
      />

      {toastMessage && (
        <div className="floating-toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} />
          <span>{toastMessage}</span>
        </div>
      )}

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
