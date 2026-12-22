export type TransactionType = 'EXPENSE' | 'INCOME';
export type StatsPeriod = 'DAILY' | 'MONTHLY' | 'YEARLY';
export type ActiveTab = 'stats' | 'more';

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

export interface MonthlyTrend {
  month: number;
  totalIncome: number;
  totalExpense: number;
}

export interface LedgerSummary {
  period: StatsPeriod;
  startDate: string;
  endDate: string;
  year: number;
  month: number | null;
  totalIncome: number;
  totalExpense: number;
  netAmount: number;
  entryCount: number;
  expenseByCategory: CategoryBreakdown[];
  monthlyTrend: MonthlyTrend[];
}

export interface HealthStatus {
  status: string;
  service: string;
  geminiModel: string;
  geminiConfigured: boolean;
  dailyUsed: number;
  dailyLimit: number;
  dailyRemaining: number;
  dailyTokens: number;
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

export interface AppSettings {
  monthlyBudget: number;
  defaultPaymentMethod: string;
  paymentMethods: string[];
  expenseCategories: string[];
  incomeCategories: string[];
  darkMode: boolean;
}

export interface ComposerDraftState {
  message: string;
  rawInput: string;
  entries: ParsedLedgerEntry[] | null;
}

export interface InputHistoryItem {
  id: string;
  createdAt: string;
  rawInput: string;
  entryCount: number;
  totalExpense: number;
  totalIncome: number;
  itemsSummary: string[];
}

export const DEFAULT_EXPENSE_CATEGORIES = [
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
];

export const DEFAULT_INCOME_CATEGORIES = [
  '급여',
  '부수입',
  '용돈',
  '환급/이자',
  '기타수입',
];

export const DEFAULT_PAYMENT_METHODS = ['카드', '현금', '계좌이체'];
