export type TransactionType = 'EXPENSE' | 'INCOME';
export type StatsPeriod = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';
export type BudgetMode = 'MONTHLY' | 'WEEKLY';
export type ActiveTab = 'stats' | 'assets' | 'budget' | 'more';
export type MoreSection =
  | 'menu'
  | 'admin-users'
  | 'books'
  | 'assets'
  | 'cards'
  | 'payments'
  | 'categories'
  | 'budget-settings'
  | 'stats-settings'
  | 'history';

export type BookRole = 'OWNER' | 'MEMBER';
export type UserRole = 'ADMIN' | 'USER';
export type UserStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface UserProfile {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  status: UserStatus;
  activeBookId: number | null;
}

export interface AdminUserItem {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  status: UserStatus;
  pendingInviteCode: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookMember {
  userId: number;
  name: string;
  email: string;
  role: BookRole;
  joinedAt: string;
}

export interface LedgerBook {
  id: number;
  name: string;
  inviteCode: string;
  myRole: BookRole;
  active: boolean;
  memberCount: number;
  members: BookMember[];
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string | null;
  refreshToken: string | null;
  pendingApproval: boolean;
  message: string | null;
  user: UserProfile;
  books: LedgerBook[];
}

export interface MeResponse {
  user: UserProfile;
  books: LedgerBook[];
}

export interface SignupPayload {
  email: string;
  password: string;
  name: string;
  inviteCode?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export type AssetType = 'DEPOSIT' | 'SAVINGS' | 'CASH' | 'PAY' | 'OTHER';
export type CardType = 'CREDIT' | 'CHECK';

export interface Asset {
  id: number;
  type: AssetType;
  name: string;
  balance: number;
  includedInTotal: boolean;
  linkedPaymentMethod: string | null;
  memo: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AssetOverview {
  totalBalance: number;
  allTotalBalance: number;
  includedCount: number;
  assetCount: number;
  assets: Asset[];
}

export interface AssetBalanceHistory {
  id: number;
  assetId: number;
  previousBalance: number;
  newBalance: number;
  diffAmount: number;
  reason: string | null;
  createdAt: string;
}

export interface AssetTimeline {
  asset: Asset;
  totalIncome: number;
  totalExpense: number;
  transactions: LedgerEntry[];
  balanceHistories: AssetBalanceHistory[];
}

export interface CreateAssetPayload {
  type: AssetType;
  name: string;
  balance: number;
  includedInTotal?: boolean;
  memo?: string;
}

export interface UpdateAssetPayload {
  type?: AssetType;
  name?: string;
  balance?: number;
  includedInTotal?: boolean;
  memo?: string;
  adjustmentReason?: string;
}

export type ExpenseSplitStyle = 'integrated' | 'separate-card' | 'donut' | 'bold-bar';

export interface CardItem {
  id: number;
  type: CardType;
  name: string;
  linkedPaymentMethod: string;
  linkedAssetId: number | null;
  linkedAssetName: string | null;
  paymentDay: number | null;
  billingStartMonthOffset: number | null;
  billingStartDay: number | null;
  billingEndMonthOffset: number | null;
  billingEndDay: number | null;
  memo: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCardPayload {
  type: CardType;
  name: string;
  linkedAssetId: number;
  paymentDay?: number | null;
  billingStartMonthOffset?: number | null;
  billingStartDay?: number | null;
  billingEndMonthOffset?: number | null;
  billingEndDay?: number | null;
  memo?: string;
}

export interface UpdateCardPayload {
  type?: CardType;
  name?: string;
  linkedAssetId?: number;
  paymentDay?: number | null;
  billingStartMonthOffset?: number | null;
  billingStartDay?: number | null;
  billingEndMonthOffset?: number | null;
  billingEndDay?: number | null;
  memo?: string;
}

export interface CreditCardBill {
  cardId: number;
  cardName: string;
  linkedAssetId: number | null;
  linkedAssetName: string | null;
  billingMonth: string;
  usageStartDate: string;
  usageEndDate: string;
  nominalPaymentDate: string;
  adjustedPaymentDate: string;
  shiftedToBusinessDay: boolean;
  billedAmount: number;
  paid: boolean;
  paidAmount: number | null;
  paidAt: string | null;
}

export interface PayCreditCardBillPayload {
  billingMonth: string;
  paidAmount: number;
}

export interface BudgetRecord {
  id: number | null;
  period: StatsPeriod;
  periodKey: string;
  amount: number;
  updatedAt: string | null;
}

export interface BudgetUpsertPayload {
  period: StatsPeriod;
  periodKey: string;
  amount: number;
}

export interface CategoryBudgetRecord {
  id: number | null;
  period: StatsPeriod;
  periodKey: string;
  category: string;
  amount: number;
  updatedAt: string | null;
}

export interface CategoryBudgetUpsertPayload {
  period: StatsPeriod;
  periodKey: string;
  category: string;
  amount: number;
}

export type RoundingUnit = 1 | 10 | 100 | 1000;

export const ASSET_TYPE_LABELS: Record<AssetType, string> = {
  DEPOSIT: '예금',
  SAVINGS: '적금',
  CASH: '현금',
  PAY: '페이 계좌',
  OTHER: '기타',
};

export const CARD_TYPE_LABELS: Record<CardType, string> = {
  CREDIT: '신용카드',
  CHECK: '체크카드',
};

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
  assetId: number | null;
  createdByUserId: number | null;
  createdByName: string | null;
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
  regularExpense: number;
  creditCardExpense: number;
  netAmount: number;
  entryCount: number;
  expenseByCategory: CategoryBreakdown[];
  monthlyTrend: MonthlyTrend[];
}

export interface PublicHealthStatus {
  status: string;
  service: string;
  demoAccountAvailable?: boolean;
  timestamp: string;
}

export interface HealthStatus {
  status: string;
  service: string;
  database?: string;
  demoAccountAvailable?: boolean;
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
  defaultPaymentMethod: string;
  expenseCategories: string[];
  incomeCategories: string[];
  defaultStatsPeriod: StatsPeriod;
  budgetMode: BudgetMode;
  showNetBalance: boolean;
  showBudgetInStats: boolean;
  expenseSplitStyle: ExpenseSplitStyle;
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
