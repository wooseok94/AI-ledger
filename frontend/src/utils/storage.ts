import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
  type AppSettings,
  type BudgetMode,
  type ComposerDraftState,
  type ExpenseSplitStyle,
  type InputHistoryItem,
  type StatsPeriod,
} from '../types/ledger';

const SETTINGS_PREFIX = 'ai-ledger:settings:v4';
const LEGACY_SETTINGS_KEY = 'ai-ledger:settings:v3';
const DRAFT_PREFIX = 'ai-ledger:composer-draft:v2';
const HISTORY_PREFIX = 'ai-ledger:input-history:v2';
const AUTH_TOKENS_KEY = 'ai-ledger:auth:v1';
const THEME_KEY = 'ai-ledger:dark-mode:v1';

export interface StoredAuthTokens {
  accessToken: string;
  refreshToken: string;
}

export function loadAuthTokens(): StoredAuthTokens | null {
  try {
    const raw = localStorage.getItem(AUTH_TOKENS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredAuthTokens>;
    if (typeof parsed.accessToken === 'string' && typeof parsed.refreshToken === 'string') {
      return { accessToken: parsed.accessToken, refreshToken: parsed.refreshToken };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveAuthTokens(tokens: StoredAuthTokens): void {
  try {
    localStorage.setItem(AUTH_TOKENS_KEY, JSON.stringify(tokens));
  } catch {
    // ignore storage errors
  }
}

export function clearAuthTokens(): void {
  try {
    localStorage.removeItem(AUTH_TOKENS_KEY);
  } catch {
    // ignore storage errors
  }
}

export function loadStoredDarkMode(): boolean {
  try {
    return localStorage.getItem(THEME_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveStoredDarkMode(darkMode: boolean): void {
  try {
    localStorage.setItem(THEME_KEY, String(darkMode));
  } catch {
    // ignore storage errors
  }
}

export const DEFAULT_SETTINGS: AppSettings = {
  defaultPaymentMethod: '현금',
  expenseCategories: [...DEFAULT_EXPENSE_CATEGORIES],
  incomeCategories: [...DEFAULT_INCOME_CATEGORIES],
  defaultStatsPeriod: 'MONTHLY',
  budgetMode: 'MONTHLY',
  showNetBalance: true,
  showBudgetInStats: true,
  expenseSplitStyle: 'integrated',
  darkMode: false,
};

export const EMPTY_DRAFT: ComposerDraftState = {
  message: '',
  rawInput: '',
  entries: null,
};

function normalizeStringList(value: unknown, fallback: string[]): string[] {
  if (!Array.isArray(value)) return [...fallback];
  const cleaned = Array.from(
    new Set(
      value
        .filter((v): v is string => typeof v === 'string')
        .map((v) => v.trim())
        .filter(Boolean)
    )
  );
  return cleaned.length > 0 ? cleaned : [...fallback];
}

function safePeriod(val: unknown): StatsPeriod {
  if (val === 'DAILY' || val === 'WEEKLY' || val === 'MONTHLY' || val === 'YEARLY') {
    return val;
  }
  return 'MONTHLY';
}

function safeBudgetMode(val: unknown): BudgetMode {
  return val === 'WEEKLY' ? 'WEEKLY' : 'MONTHLY';
}

function safeSplitStyle(val: unknown): ExpenseSplitStyle {
  if (
    val === 'integrated' ||
    val === 'separate-card' ||
    val === 'donut' ||
    val === 'bold-bar'
  ) {
    return val;
  }
  return 'integrated';
}

function settingsKey(userId: number, bookId: number | null): string {
  return `${SETTINGS_PREFIX}:u${userId}:b${bookId ?? 0}`;
}

function draftKey(userId: number, bookId: number | null): string {
  return `${DRAFT_PREFIX}:u${userId}:b${bookId ?? 0}`;
}

function historyKey(userId: number, bookId: number | null): string {
  return `${HISTORY_PREFIX}:u${userId}:b${bookId ?? 0}`;
}

export function loadSettings(userId?: number | null, bookId?: number | null): AppSettings {
  if (!userId) {
    return { ...DEFAULT_SETTINGS, darkMode: loadStoredDarkMode() };
  }
  try {
    const scopedKey = settingsKey(userId, bookId ?? null);
    const raw = localStorage.getItem(scopedKey) ?? localStorage.getItem(LEGACY_SETTINGS_KEY);
    if (!raw) {
      return { ...DEFAULT_SETTINGS, darkMode: loadStoredDarkMode() };
    }
    const parsed = JSON.parse(raw) as Partial<AppSettings>;

    return {
      defaultPaymentMethod:
        typeof parsed.defaultPaymentMethod === 'string' && parsed.defaultPaymentMethod.trim()
          ? parsed.defaultPaymentMethod.trim()
          : '현금',
      expenseCategories: normalizeStringList(parsed.expenseCategories, DEFAULT_EXPENSE_CATEGORIES),
      incomeCategories: normalizeStringList(parsed.incomeCategories, DEFAULT_INCOME_CATEGORIES),
      defaultStatsPeriod: safePeriod(parsed.defaultStatsPeriod),
      budgetMode: safeBudgetMode(parsed.budgetMode),
      showNetBalance: parsed.showNetBalance !== false,
      showBudgetInStats: parsed.showBudgetInStats !== false,
      expenseSplitStyle: safeSplitStyle(parsed.expenseSplitStyle),
      darkMode: typeof parsed.darkMode === 'boolean' ? parsed.darkMode : loadStoredDarkMode(),
    };
  } catch {
    return { ...DEFAULT_SETTINGS, darkMode: loadStoredDarkMode() };
  }
}

export function saveSettings(
  settings: AppSettings,
  userId?: number | null,
  bookId?: number | null
): void {
  saveStoredDarkMode(settings.darkMode);
  if (!userId) return;
  try {
    localStorage.setItem(settingsKey(userId, bookId ?? null), JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function loadComposerDraft(
  userId?: number | null,
  bookId?: number | null
): ComposerDraftState {
  if (!userId) return EMPTY_DRAFT;
  try {
    const raw = localStorage.getItem(draftKey(userId, bookId ?? null));
    if (!raw) return EMPTY_DRAFT;
    const parsed = JSON.parse(raw) as Partial<ComposerDraftState>;
    return {
      message: typeof parsed.message === 'string' ? parsed.message : '',
      rawInput: typeof parsed.rawInput === 'string' ? parsed.rawInput : '',
      entries: Array.isArray(parsed.entries) ? parsed.entries : null,
    };
  } catch {
    return EMPTY_DRAFT;
  }
}

export function saveComposerDraft(
  draft: ComposerDraftState,
  userId?: number | null,
  bookId?: number | null
): void {
  if (!userId) return;
  try {
    localStorage.setItem(draftKey(userId, bookId ?? null), JSON.stringify(draft));
  } catch {
    // ignore storage quota errors
  }
}

export function loadInputHistory(
  userId?: number | null,
  bookId?: number | null
): InputHistoryItem[] {
  if (!userId) return [];
  try {
    const raw = localStorage.getItem(historyKey(userId, bookId ?? null));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as InputHistoryItem[]) : [];
  } catch {
    return [];
  }
}

export function saveInputHistory(
  history: InputHistoryItem[],
  userId?: number | null,
  bookId?: number | null
): void {
  if (!userId) return;
  try {
    localStorage.setItem(
      historyKey(userId, bookId ?? null),
      JSON.stringify(history.slice(0, 100))
    );
  } catch {
    // ignore storage quota errors
  }
}
