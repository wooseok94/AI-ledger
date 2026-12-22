import type { AppSettings, ComposerDraftState } from '../types/ledger';

const SETTINGS_KEY = 'ai-ledger:settings:v1';
const DRAFT_KEY = 'ai-ledger:composer-draft:v1';

export const DEFAULT_SETTINGS: AppSettings = {
  monthlyBudget: 0,
  defaultPaymentMethod: '카드',
  darkMode: false,
};

export const EMPTY_DRAFT: ComposerDraftState = {
  message: '',
  rawInput: '',
  entries: null,
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      monthlyBudget: typeof parsed.monthlyBudget === 'number' && parsed.monthlyBudget >= 0 ? parsed.monthlyBudget : 0,
      defaultPaymentMethod:
        typeof parsed.defaultPaymentMethod === 'string' && parsed.defaultPaymentMethod.trim()
          ? parsed.defaultPaymentMethod.trim()
          : '카드',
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
