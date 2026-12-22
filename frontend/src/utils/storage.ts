import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
  DEFAULT_PAYMENT_METHODS,
  type AppSettings,
  type ComposerDraftState,
  type InputHistoryItem,
} from '../types/ledger';

const SETTINGS_KEY = 'ai-ledger:settings:v2';
const LEGACY_SETTINGS_KEY = 'ai-ledger:settings:v1';
const DRAFT_KEY = 'ai-ledger:composer-draft:v1';
const HISTORY_KEY = 'ai-ledger:input-history:v1';

export const DEFAULT_SETTINGS: AppSettings = {
  monthlyBudget: 0,
  defaultPaymentMethod: '카드',
  paymentMethods: [...DEFAULT_PAYMENT_METHODS],
  expenseCategories: [...DEFAULT_EXPENSE_CATEGORIES],
  incomeCategories: [...DEFAULT_INCOME_CATEGORIES],
  showNetBalance: true,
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

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY) ?? localStorage.getItem(LEGACY_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const paymentMethods = normalizeStringList(parsed.paymentMethods, DEFAULT_PAYMENT_METHODS);
    const defaultPayment =
      typeof parsed.defaultPaymentMethod === 'string' && parsed.defaultPaymentMethod.trim()
        ? parsed.defaultPaymentMethod.trim()
        : paymentMethods[0];
    if (!paymentMethods.includes(defaultPayment)) {
      paymentMethods.unshift(defaultPayment);
    }

    return {
      monthlyBudget:
        typeof parsed.monthlyBudget === 'number' && parsed.monthlyBudget >= 0
          ? parsed.monthlyBudget
          : 0,
      defaultPaymentMethod: defaultPayment,
      paymentMethods,
      expenseCategories: normalizeStringList(parsed.expenseCategories, DEFAULT_EXPENSE_CATEGORIES),
      incomeCategories: normalizeStringList(parsed.incomeCategories, DEFAULT_INCOME_CATEGORIES),
      showNetBalance: parsed.showNetBalance !== false,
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
