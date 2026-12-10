export type TransactionType = 'EXPENSE' | 'INCOME';

export interface ParsedLedgerEntry {
  transactionDate: string;
  type: TransactionType;
  category: string;
  item: string;
  amount: number;
  paymentMethod: string;
  memo: string | null;
}

export interface ParseLedgerResponse {
  rawInput: string;
  entries: ParsedLedgerEntry[];
}

export interface LedgerEntry extends ParsedLedgerEntry {
  id: number;
  rawInput: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryBreakdown {
  category: string;
  totalAmount: number;
  count: number;
}

export interface MonthlySummary {
  year: number;
  month: number;
  totalIncome: number;
  totalExpense: number;
  netAmount: number;
  entryCount: number;
  expenseByCategory: CategoryBreakdown[];
}

export interface HealthStatus {
  status: string;
  service: string;
  geminiModel: string;
  geminiConfigured: boolean;
  timestamp: string;
}

export interface UpdateLedgerEntryPayload {
  transactionDate?: string;
  type?: TransactionType;
  category?: string;
  item?: string;
  amount?: number;
  paymentMethod?: string;
  memo?: string;
}

export const EXPENSE_CATEGORIES = [
  '식비',
  '카페/간식',
  '생활/마트',
  '교통',
  '주거/통신',
  '의료/건강',
  '쇼핑',
  '문화/여가',
  '경조사/선물',
  '기타',
] as const;

export const INCOME_CATEGORIES = [
  '급여',
  '부수입',
  '용돈',
  '환급/이자',
  '기타수입',
] as const;
