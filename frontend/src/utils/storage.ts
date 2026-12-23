import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
  type AppSettings,
  type BudgetMode,
  type ComposerDraftState,
  type ExpenseSplitStyle,
  type InputHistoryItem,
  type PeriodBudgets,
  type StatsPeriod,
} from '../types/ledger';

const SETTINGS_KEY = 'ai-ledger:settings:v3';
const LEGACY_SETTINGS_KEY = 'ai-ledger:settings:v2';
const DRAFT_KEY = 'ai-ledger:composer-draft:v1';
const HISTORY_KEY = 'ai-ledger:input-history:v1';
const AUTH_TOKENS_KEY = 'ai-ledger:auth:v1';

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

const DEFAULT_BUDGETS: PeriodBudgets = {
  DAILY: 0,
  WEEKLY: 0,
  MONTHLY: 0,
  YEARLY: 0,
};

export const DEFAULT_SETTINGS: AppSettings = {
  budgets: { ...DEFAULT_BUDGETS },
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

function safeBudget(val: unknown): number {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0 ? val : 0;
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

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY) ?? localStorage.getItem(LEGACY_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings> & { monthlyBudget?: number };

    const budgets: PeriodBudgets = parsed.budgets
      ? {
          DAILY: safeBudget(parsed.budgets.DAILY),
          WEEKLY: safeBudget(parsed.budgets.WEEKLY),
          MONTHLY: safeBudget(parsed.budgets.MONTHLY),
          YEARLY: safeBudget(parsed.budgets.YEARLY),
        }
      : {
          ...DEFAULT_BUDGETS,
          MONTHLY: safeBudget(parsed.monthlyBudget),
        };

    return {
      budgets,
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
      darkMode: Boolean(parsed.darkMode),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function loadComposerDraft(): ComposerDraftState {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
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

export function saveComposerDraft(draft: ComposerDraftState): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // ignore storage quota errors
  }
}

export function loadInputHistory(): InputHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as InputHistoryItem[]) : [];
  } catch {
    return [];
  }
}

export function saveInputHistory(history: InputHistoryItem[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 100)));
  } catch {
    // ignore storage quota errors
  }
}
