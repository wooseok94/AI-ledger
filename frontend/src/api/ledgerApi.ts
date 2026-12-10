import type {
  HealthStatus,
  LedgerEntry,
  MonthlySummary,
  ParsedLedgerEntry,
  ParseLedgerResponse,
  UpdateLedgerEntryPayload,
} from '../types/ledger';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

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
  getHealth(): Promise<HealthStatus> {
    return request<HealthStatus>('/api/health');
  },

  parseMessage(message: string, referenceDate?: string): Promise<ParseLedgerResponse> {
    return request<ParseLedgerResponse>('/api/ledger/parse', {
      method: 'POST',
      body: JSON.stringify({ message, referenceDate }),
    });
  },

  createEntries(rawInput: string | null, entries: ParsedLedgerEntry[]): Promise<LedgerEntry[]> {
    return request<LedgerEntry[]>('/api/ledger/entries', {
      method: 'POST',
      body: JSON.stringify({ rawInput, entries }),
    });
  },

  getEntries(year: number, month: number): Promise<LedgerEntry[]> {
    return request<LedgerEntry[]>(`/api/ledger/entries?year=${year}&month=${month}`);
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

  getSummary(year: number, month: number): Promise<MonthlySummary> {
    return request<MonthlySummary>(`/api/ledger/summary?year=${year}&month=${month}`);
  },
};
