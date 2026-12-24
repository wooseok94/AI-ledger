import type {
  AdminUserItem,
  Asset,
  AssetOverview,
  AssetTimeline,
  AuthResponse,
  BudgetRecord,
  BudgetUpsertPayload,
  CardItem,
  CategoryBudgetRecord,
  CategoryBudgetUpsertPayload,
  CreateAssetPayload,
  CreateCardPayload,
  CreditCardBill,
  HealthStatus,
  LedgerBook,
  LedgerEntry,
  LedgerSummary,
  LoginPayload,
  MeResponse,
  ParsedLedgerEntry,
  ParseLedgerResponse,
  PayCreditCardBillPayload,
  PublicHealthStatus,
  SignupPayload,
  StatsPeriod,
  UpdateAssetPayload,
  UpdateCardPayload,
  UpdateLedgerEntryPayload,
} from '../types/ledger';
import { clearAuthTokens, loadAuthTokens, saveAuthTokens } from '../utils/storage';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export interface PeriodQuery {
  period: StatsPeriod;
  date?: string;
  year?: number;
  month?: number;
}

export interface ParseOptions {
  referenceDate?: string;
  expenseCategories?: string[];
  incomeCategories?: string[];
  paymentMethods?: string[];
  defaultPaymentMethod?: string;
}

let onAuthExpiredHandler: (() => void) | null = null;
let inflightRefresh: Promise<string | null> | null = null;

export function setAuthExpiredHandler(handler: (() => void) | null): void {
  onAuthExpiredHandler = handler;
}

function buildPeriodParams(query: PeriodQuery): string {
  const params = new URLSearchParams();
  params.set('period', query.period);
  if ((query.period === 'DAILY' || query.period === 'WEEKLY') && query.date) {
    params.set('date', query.date);
  }
  if (query.year !== undefined) {
    params.set('year', String(query.year));
  }
  if (query.period === 'MONTHLY' && query.month !== undefined) {
    params.set('month', String(query.month));
  }
  return params.toString();
}

async function tryRefreshAccessToken(): Promise<string | null> {
  if (inflightRefresh) {
    return inflightRefresh;
  }

  inflightRefresh = (async () => {
    const tokens = loadAuthTokens();
    if (!tokens?.refreshToken) {
      clearAuthTokens();
      onAuthExpiredHandler?.();
      return null;
    }

    try {
      const res = await fetch(`${API_BASE}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: tokens.refreshToken }),
      });
      if (!res.ok) {
        clearAuthTokens();
        onAuthExpiredHandler?.();
        return null;
      }
      const data = (await res.json()) as AuthResponse;
      if (!data.accessToken || !data.refreshToken) {
        clearAuthTokens();
        onAuthExpiredHandler?.();
        return null;
      }
      saveAuthTokens({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      });
      return data.accessToken;
    } catch {
      return null;
    } finally {
      inflightRefresh = null;
    }
  })();

  return inflightRefresh;
}

async function request<T>(
  path: string,
  init?: RequestInit,
  options?: { skipAuth?: boolean; retried?: boolean }
): Promise<T> {
  const skipAuth = options?.skipAuth === true;
  const tokens = skipAuth ? null : loadAuthTokens();

  const headers: Record<string, string> = {
    ...((init?.headers as Record<string, string> | undefined) ?? {}),
  };
  if (init?.body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (tokens?.accessToken) {
    headers.Authorization = `Bearer ${tokens.accessToken}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });

  // Auto-refresh on 401 once; force sign-out if refresh fails or retry still returns 401
  if (response.status === 401 && !skipAuth) {
    if (!options?.retried) {
      const refreshedAccess = await tryRefreshAccessToken();
      if (refreshedAccess) {
        return request<T>(path, init, { skipAuth: false, retried: true });
      }
    } else {
      clearAuthTokens();
      onAuthExpiredHandler?.();
    }
  }

  if (!response.ok) {
    let message = `요청 처리 중 오류가 발생했습니다. (HTTP ${response.status})`;
    try {
      const errBody = await response.json();
      if (errBody?.message) {
        message = errBody.message;
        if (Array.isArray(errBody.details) && errBody.details.length > 0) {
          message += ` (${errBody.details.join(', ')})`;
        }
      }
    } catch {
      // ignore non-json error body
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const ledgerApi = {
  getHealth(): Promise<PublicHealthStatus> {
    return request<PublicHealthStatus>('/api/health', undefined, { skipAuth: true });
  },

  getSystemStatus(): Promise<HealthStatus> {
    return request<HealthStatus>('/api/system/status');
  },

  // Auth
  signup(payload: SignupPayload): Promise<AuthResponse> {
    return request<AuthResponse>(
      '/api/auth/signup',
      { method: 'POST', body: JSON.stringify(payload) },
      { skipAuth: true }
    );
  },

  login(payload: LoginPayload): Promise<AuthResponse> {
    return request<AuthResponse>(
      '/api/auth/login',
      { method: 'POST', body: JSON.stringify(payload) },
      { skipAuth: true }
    );
  },

  logout(refreshToken: string | null): Promise<void> {
    return request<void>('/api/auth/logout', {
      method: 'POST',
      body: JSON.stringify(refreshToken ? { refreshToken } : {}),
    });
  },

  me(): Promise<MeResponse> {
    return request<MeResponse>('/api/auth/me');
  },

  // Admin User Approval
  getAdminUsers(): Promise<AdminUserItem[]> {
    return request<AdminUserItem[]>('/api/admin/users');
  },

  approveUser(id: number): Promise<AdminUserItem> {
    return request<AdminUserItem>(`/api/admin/users/${id}/approve`, {
      method: 'POST',
    });
  },

  rejectUser(id: number): Promise<AdminUserItem> {
    return request<AdminUserItem>(`/api/admin/users/${id}/reject`, {
      method: 'POST',
    });
  },

  deleteUser(id: number): Promise<void> {
    return request<void>(`/api/admin/users/${id}`, {
      method: 'DELETE',
    });
  },

  // Shared Ledger Books
  getBooks(): Promise<LedgerBook[]> {
    return request<LedgerBook[]>('/api/books');
  },

  createBook(name: string): Promise<LedgerBook> {
    return request<LedgerBook>('/api/books', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  },

  joinBook(inviteCode: string): Promise<LedgerBook> {
    return request<LedgerBook>('/api/books/join', {
      method: 'POST',
      body: JSON.stringify({ inviteCode }),
    });
  },

  activateBook(bookId: number): Promise<LedgerBook[]> {
    return request<LedgerBook[]>(`/api/books/${bookId}/activate`, {
      method: 'POST',
    });
  },

  renameBook(bookId: number, name: string): Promise<LedgerBook> {
    return request<LedgerBook>(`/api/books/${bookId}`, {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    });
  },

  regenerateInvite(bookId: number): Promise<LedgerBook> {
    return request<LedgerBook>(`/api/books/${bookId}/regenerate-invite`, {
      method: 'POST',
    });
  },

  // Ledger
  parseMessage(message: string, options?: ParseOptions): Promise<ParseLedgerResponse> {
    return request<ParseLedgerResponse>('/api/ledger/parse', {
      method: 'POST',
      body: JSON.stringify({
        message,
        referenceDate: options?.referenceDate,
        expenseCategories: options?.expenseCategories,
        incomeCategories: options?.incomeCategories,
        paymentMethods: options?.paymentMethods,
        defaultPaymentMethod: options?.defaultPaymentMethod,
      }),
    });
  },

  createEntries(rawInput: string | null, entries: ParsedLedgerEntry[]): Promise<LedgerEntry[]> {
    return request<LedgerEntry[]>('/api/ledger/entries', {
      method: 'POST',
      body: JSON.stringify({ rawInput, entries }),
    });
  },

  getEntries(query: PeriodQuery): Promise<LedgerEntry[]> {
    return request<LedgerEntry[]>(`/api/ledger/entries?${buildPeriodParams(query)}`);
  },

  updateEntry(id: number, payload: UpdateLedgerEntryPayload): Promise<LedgerEntry> {
    return request<LedgerEntry>(`/api/ledger/entries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteEntry(id: number): Promise<void> {
    return request<void>(`/api/ledger/entries/${id}`, {
      method: 'DELETE',
    });
  },

  getSummary(query: PeriodQuery): Promise<LedgerSummary> {
    return request<LedgerSummary>(`/api/ledger/summary?${buildPeriodParams(query)}`);
  },

  // Assets
  getAssets(): Promise<AssetOverview> {
    return request<AssetOverview>('/api/assets');
  },

  getAssetTimeline(id: number): Promise<AssetTimeline> {
    return request<AssetTimeline>(`/api/assets/${id}/timeline`);
  },

  createAsset(payload: CreateAssetPayload): Promise<Asset> {
    return request<Asset>('/api/assets', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateAsset(id: number, payload: UpdateAssetPayload): Promise<Asset> {
    return request<Asset>(`/api/assets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteAsset(id: number): Promise<void> {
    return request<void>(`/api/assets/${id}`, {
      method: 'DELETE',
    });
  },

  // Cards & Bills
  getCards(): Promise<CardItem[]> {
    return request<CardItem[]>('/api/cards');
  },

  getCreditCardBills(year?: number, month?: number): Promise<CreditCardBill[]> {
    const params = new URLSearchParams();
    if (year !== undefined) params.set('year', String(year));
    if (month !== undefined) params.set('month', String(month));
    const qs = params.toString();
    return request<CreditCardBill[]>(`/api/cards/bills${qs ? `?${qs}` : ''}`);
  },

  payCreditCardBill(
    cardId: number,
    payload: PayCreditCardBillPayload
  ): Promise<CreditCardBill> {
    return request<CreditCardBill>(`/api/cards/${cardId}/pay`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  createCard(payload: CreateCardPayload): Promise<CardItem> {
    return request<CardItem>('/api/cards', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateCard(id: number, payload: UpdateCardPayload): Promise<CardItem> {
    return request<CardItem>(`/api/cards/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteCard(id: number): Promise<void> {
    return request<void>(`/api/cards/${id}`, {
      method: 'DELETE',
    });
  },

  // Budgets
  getBudgets(period?: StatsPeriod): Promise<BudgetRecord[]> {
    const query = period ? `?period=${encodeURIComponent(period)}` : '';
    return request<BudgetRecord[]>(`/api/budgets${query}`);
  },

  upsertBudget(payload: BudgetUpsertPayload): Promise<BudgetRecord> {
    return request<BudgetRecord>('/api/budgets', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  batchUpsertBudgets(budgets: BudgetUpsertPayload[]): Promise<BudgetRecord[]> {
    return request<BudgetRecord[]>('/api/budgets/batch', {
      method: 'PUT',
      body: JSON.stringify({ budgets }),
    });
  },

  getCategoryBudgets(
    period?: StatsPeriod,
    periodKey?: string
  ): Promise<CategoryBudgetRecord[]> {
    const params = new URLSearchParams();
    if (period) params.set('period', period);
    if (periodKey) params.set('periodKey', periodKey);
    const qs = params.toString();
    return request<CategoryBudgetRecord[]>(`/api/budgets/categories${qs ? `?${qs}` : ''}`);
  },

  batchUpsertCategoryBudgets(
    budgets: CategoryBudgetUpsertPayload[]
  ): Promise<CategoryBudgetRecord[]> {
    return request<CategoryBudgetRecord[]>('/api/budgets/categories/batch', {
      method: 'PUT',
      body: JSON.stringify({ budgets }),
    });
  },

  deleteAllBudgets(): Promise<void> {
    return request<void>('/api/budgets/all', {
      method: 'DELETE',
    });
  },
};
