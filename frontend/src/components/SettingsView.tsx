import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  CreditCard,
  ExternalLink,
  History,
  KeyRound,
  Landmark,
  LogOut,
  Moon,
  Pencil,
  Plus,
  RefreshCw,
  Server,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Tag,
  Trash2,
  TrendingDown,
  TrendingUp,
  User,
  UserCheck,
  UserX,
  Users,
  Wallet,
  WalletCards,
  X,
} from 'lucide-react';
import {
  ASSET_TYPE_LABELS,
  CARD_TYPE_LABELS,
  type AdminUserItem,
  type AppSettings,
  type Asset,
  type AssetOverview,
  type AssetType,
  type BudgetMode,
  type CardItem,
  type CardType,
  type CreateAssetPayload,
  type CreateCardPayload,
  type ExpenseSplitStyle,
  type HealthStatus,
  type InputHistoryItem,
  type LedgerBook,
  type MoreSection,
  type StatsPeriod,
  type TransactionType,
  type UpdateAssetPayload,
  type UpdateCardPayload,
  type UserProfile,
  type UserStatus,
} from '../types/ledger';
import { formatNumberInput, formatWon, parseNumberInput } from '../utils/format';

interface SettingsViewProps {
  section: MoreSection;
  user: UserProfile;
  books: LedgerBook[];
  adminUsers: AdminUserItem[];
  loadingAdminUsers: boolean;
  settings: AppSettings;
  paymentMethods: string[];
  cards: CardItem[];
  health: HealthStatus | null;
  checkingHealth: boolean;
  inputHistory: InputHistoryItem[];
  assetOverview: AssetOverview | null;
  onChangeSection: (section: MoreSection) => void;
  onSaveSettings: (next: AppSettings) => void;
  onChangeBudgetMode: (mode: BudgetMode) => Promise<boolean>;
  onCreateBook: (name: string) => Promise<boolean>;
  onJoinBook: (inviteCode: string) => Promise<boolean>;
  onActivateBook: (bookId: number) => Promise<boolean>;
  onRenameBook: (bookId: number, name: string) => Promise<boolean>;
  onRegenerateInvite: (bookId: number) => Promise<boolean>;
  onRefreshAdminUsers: () => Promise<void>;
  onApproveUser: (id: number) => Promise<void>;
  onRejectUser: (id: number) => Promise<void>;
  onDeleteUser: (id: number) => Promise<void>;
  onLogout: () => Promise<void>;
  onAddCategory: (type: TransactionType, name: string) => void;
  onRemoveCategories: (type: TransactionType, names: string[]) => void;
  onCreateAsset: (payload: CreateAssetPayload) => Promise<Asset | null>;
  onUpdateAsset: (id: number, payload: UpdateAssetPayload) => Promise<Asset | null>;
  onDeleteAssets: (ids: number[]) => Promise<void>;
  onCreateCard: (payload: CreateCardPayload) => Promise<CardItem | null>;
  onUpdateCard: (id: number, payload: UpdateCardPayload) => Promise<CardItem | null>;
  onDeleteCards: (ids: number[]) => Promise<void>;
  onRefreshHealth: () => void;
  onReuseHistory: (rawInput: string) => void;
  onDeleteHistoryItem: (id: string) => void;
  onClearHistory: () => void;
}

const ASSET_TYPES: AssetType[] = ['DEPOSIT', 'SAVINGS', 'CASH', 'PAY', 'OTHER'];
const CARD_TYPES: CardType[] = ['CREDIT', 'CHECK'];
const PERIOD_LABELS: Record<StatsPeriod, string> = {
  DAILY: '일별',
  WEEKLY: '주별',
  MONTHLY: '월별',
  YEARLY: '년별',
};
const PERIOD_ORDER: StatsPeriod[] = ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'];
const SPLIT_STYLE_OPTIONS: { value: ExpenseSplitStyle; title: string; desc: string }[] = [
  { value: 'integrated', title: '지출 내부 통합', desc: '지출 영역 안에 현금·직불/신용 내장' },
  { value: 'separate-card', title: '하단 별도 카드', desc: '요약 아래 별도 카드로 분리 표시' },
  { value: 'donut', title: '도넛 차트형', desc: '원형 도넛 차트와 우측 범례 표시' },
  { value: 'bold-bar', title: '굵은 비율 바', desc: '바 안에 % 수치와 큰 금액 표시' },
];
const MONTH_OFFSET_LABELS: Record<number, string> = {
  [-2]: '전전월',
  [-1]: '전월',
  [0]: '당월',
};
const DAYS_1_TO_31 = Array.from({ length: 31 }, (_, i) => i + 1);

function formatBillingPeriodSummary(card: CardItem): string | null {
  if (card.type !== 'CREDIT') return null;
  const payDay = card.paymentDay ?? 14;
  const sOff = MONTH_OFFSET_LABELS[card.billingStartMonthOffset ?? -1] ?? '전월';
  const sDay = card.billingStartDay ?? 1;
  const eOff = MONTH_OFFSET_LABELS[card.billingEndMonthOffset ?? -1] ?? '전월';
  const eDay = card.billingEndDay === 0 || card.billingEndDay == null ? '말일' : `${card.billingEndDay}일`;
  return `매월 ${payDay}일 결제 · ${sOff} ${sDay}일 ~ ${eOff} ${eDay}`;
}

function SplitStylePreview({ style }: { style: ExpenseSplitStyle }) {
  const donutRadius = 26;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const regularStroke = 0.32 * donutCircumference;
  const creditStroke = 0.68 * donutCircumference;

  if (style === 'integrated') {
    return (
      <div className="style-real-preview" aria-hidden="true">
        <div className="finance-hero preview-hero-card">
          <div className="hero-integrated-stack">
            <div className="hero-integrated-expense">
              <div className="hero-integrated-top">
                <span className="hero-metric-label">
                  <TrendingDown size={13} className="metric-icon expense-light" />
                  지출
                </span>
                <strong className="hero-integrated-total">482,000원</strong>
              </div>
              <div className="dual-ratio-track">
                <div className="dual-ratio-regular" style={{ width: '32%' }} />
                <div className="dual-ratio-credit" style={{ width: '68%' }} />
              </div>
              <div className="hero-integrated-pills">
                <div className="hero-split-pill regular">
                  <span className="split-item">
                    <i className="split-dot regular" />
                    현금·직불 32%
                  </span>
                  <strong>156,000원</strong>
                </div>
                <div className="hero-split-pill credit">
                  <span className="split-item">
                    <i className="split-dot credit" />
                    신용 68%
                  </span>
                  <strong>326,000원</strong>
                </div>
              </div>
            </div>
            <div className="hero-income-strip">
              <span className="hero-metric-label">
                <TrendingUp size={13} className="metric-icon income-light" />
                수입
              </span>
              <strong>3,265,000원</strong>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (style === 'separate-card') {
    return (
      <div className="style-real-preview separate-preview-stack" aria-hidden="true">
        <div className="finance-hero preview-hero-card">
          <div className="hero-split">
            <div className="hero-metric">
              <span className="hero-metric-label">
                <TrendingDown size={13} className="metric-icon expense-light" />
                지출
              </span>
              <strong>482,000원</strong>
            </div>
            <div className="hero-divider" />
            <div className="hero-metric">
              <span className="hero-metric-label">
                <TrendingUp size={13} className="metric-icon income-light" />
                수입
              </span>
              <strong>3,265,000원</strong>
            </div>
          </div>
        </div>

        <div className="preview-separate-box">
          <div className="preview-separate-head">
            <strong>지출 결제 구성</strong>
            <span>총 482,000원</span>
          </div>
          <div className="separate-ratio-track">
            <div className="separate-ratio-regular" style={{ width: '32%' }} />
            <div className="separate-ratio-credit" style={{ width: '68%' }} />
          </div>
          <div className="separate-split-grid">
            <div className="separate-split-tile regular">
              <span>현금·직불 (32%)</span>
              <strong>156,000원</strong>
            </div>
            <div className="separate-split-tile credit">
              <span>신용 (68%)</span>
              <strong>326,000원</strong>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (style === 'donut') {
    return (
      <div className="style-real-preview" aria-hidden="true">
        <div className="finance-hero preview-hero-card">
          <div className="hero-split">
            <div className="hero-metric">
              <span className="hero-metric-label">
                <TrendingDown size={13} className="metric-icon expense-light" />
                지출
              </span>
              <strong>482,000원</strong>
            </div>
            <div className="hero-divider" />
            <div className="hero-metric">
              <span className="hero-metric-label">
                <TrendingUp size={13} className="metric-icon income-light" />
                수입
              </span>
              <strong>3,265,000원</strong>
            </div>
          </div>

          <div className="hero-donut-box">
            <div className="hero-donut-wrap">
              <svg width="68" height="68" viewBox="0 0 68 68" className="hero-donut-svg">
                <circle
                  cx="34"
                  cy="34"
                  r={donutRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.18)"
                  strokeWidth="9"
                />
                <circle
                  cx="34"
                  cy="34"
                  r={donutRadius}
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="9"
                  strokeDasharray={`${regularStroke} ${donutCircumference}`}
                />
                <circle
                  cx="34"
                  cy="34"
                  r={donutRadius}
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="9"
                  strokeDasharray={`${creditStroke} ${donutCircumference}`}
                  strokeDashoffset={-regularStroke}
                />
              </svg>
              <span className="hero-donut-center">지출</span>
            </div>

            <div className="hero-donut-legend">
              <div className="hero-donut-row">
                <span className="split-item">
                  <i className="split-dot regular" />
                  현금·직불
                </span>
                <strong>
                  156,000원 <small>(32%)</small>
                </strong>
              </div>
              <div className="hero-donut-row">
                <span className="split-item">
                  <i className="split-dot credit" />
                  신용
                </span>
                <strong>
                  326,000원 <small>(68%)</small>
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="style-real-preview" aria-hidden="true">
      <div className="finance-hero preview-hero-card">
        <div className="hero-split">
          <div className="hero-metric">
            <span className="hero-metric-label">
              <TrendingDown size={13} className="metric-icon expense-light" />
              지출
            </span>
            <strong>482,000원</strong>
          </div>
          <div className="hero-divider" />
          <div className="hero-metric">
            <span className="hero-metric-label">
              <TrendingUp size={13} className="metric-icon income-light" />
              수입
            </span>
            <strong>3,265,000원</strong>
          </div>
        </div>

        <div className="hero-bold-split">
          <div className="bold-ratio-track">
            <div className="bold-ratio-seg regular" style={{ width: '32%' }}>
              32%
            </div>
            <div className="bold-ratio-seg credit" style={{ width: '68%' }}>
              68%
            </div>
          </div>
          <div className="bold-split-labels">
            <div>
              <span className="bold-label-tag regular">현금·직불</span>
              <strong>156,000원</strong>
            </div>
            <div className="align-right">
              <span className="bold-label-tag credit">신용</span>
              <strong>326,000원</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function formatHistoryTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${m}/${d} ${hh}:${mm}`;
}

function previewLinkedAssetPayment(type: AssetType, name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return null;
  if (type === 'DEPOSIT') return `계좌이체 - ${trimmed}`;
  if (type === 'PAY') return `페이결제(이체) - ${trimmed}`;
  return null;
}

function previewLinkedCardPayment(type: CardType, name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return null;
  return `${CARD_TYPE_LABELS[type]} - ${trimmed}`;
}

export function SettingsView({
  section,
  user,
  books,
  adminUsers,
  loadingAdminUsers,
  settings,
  paymentMethods,
  cards,
  health,
  checkingHealth,
  inputHistory,
  assetOverview,
  onChangeSection,
  onSaveSettings,
  onChangeBudgetMode,
  onCreateBook,
  onJoinBook,
  onActivateBook,
  onRenameBook,
  onRegenerateInvite,
  onRefreshAdminUsers,
  onApproveUser,
  onRejectUser,
  onDeleteUser,
  onLogout,
  onAddCategory,
  onRemoveCategories,
  onCreateAsset,
  onUpdateAsset,
  onDeleteAssets,
  onCreateCard,
  onUpdateCard,
  onDeleteCards,
  onRefreshHealth,
  onReuseHistory,
  onDeleteHistoryItem,
  onClearHistory,
}: SettingsViewProps) {
  // Shared books state
  const [newBookName, setNewBookName] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [renamingBookId, setRenamingBookId] = useState<number | null>(null);
  const [renameBookValue, setRenameBookValue] = useState('');
  const [bookBusy, setBookBusy] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Admin approval state
  const [adminStatusTab, setAdminStatusTab] = useState<UserStatus>('PENDING');
  const [adminActionId, setAdminActionId] = useState<number | null>(null);
  // Asset management state
  const [addingAsset, setAddingAsset] = useState(false);
  const [assetType, setAssetType] = useState<AssetType>('DEPOSIT');
  const [assetName, setAssetName] = useState('');
  const [assetBalance, setAssetBalance] = useState('');
  const [assetMemo, setAssetMemo] = useState('');
  const [savingAsset, setSavingAsset] = useState(false);
  const [editingAssetId, setEditingAssetId] = useState<number | null>(null);
  const [balanceEditable, setBalanceEditable] = useState(false);
  const [editAssetForm, setEditAssetForm] = useState<UpdateAssetPayload>({});
  const [deletingAssets, setDeletingAssets] = useState(false);
  const [selectedAssetIds, setSelectedAssetIds] = useState<number[]>([]);

  // Card management state
  const [addingCard, setAddingCard] = useState(false);
  const [cardType, setCardType] = useState<CardType>('CREDIT');
  const [cardName, setCardName] = useState('');
  const [cardLinkedAssetId, setCardLinkedAssetId] = useState<string>('');
  const [cardPaymentDay, setCardPaymentDay] = useState<number>(14);
  const [cardBillStartOffset, setCardBillStartOffset] = useState<number>(-1);
  const [cardBillStartDay, setCardBillStartDay] = useState<number>(1);
  const [cardBillEndOffset, setCardBillEndOffset] = useState<number>(-1);
  const [cardBillEndDay, setCardBillEndDay] = useState<number>(0);
  const [cardMemo, setCardMemo] = useState('');
  const [savingCard, setSavingCard] = useState(false);
  const [editingCardId, setEditingCardId] = useState<number | null>(null);
  const [editCardForm, setEditCardForm] = useState<UpdateCardPayload>({});
  const [deletingCards, setDeletingCards] = useState(false);
  const [selectedCardIds, setSelectedCardIds] = useState<number[]>([]);

  // Category management state
  const [catTab, setCatTab] = useState<TransactionType>('EXPENSE');
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [deletingCategories, setDeletingCategories] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  // Budget mode switch confirmation state
  const [pendingBudgetMode, setPendingBudgetMode] = useState<BudgetMode | null>(null);
  const [switchingBudgetMode, setSwitchingBudgetMode] = useState(false);

  function goBackToMenu() {
    setAddingAsset(false);
    setEditingAssetId(null);
    setBalanceEditable(false);
    setDeletingAssets(false);
    setSelectedAssetIds([]);
    setAddingCard(false);
    setEditingCardId(null);
    setDeletingCards(false);
    setSelectedCardIds([]);
    setAddingCategory(false);
    setDeletingCategories(false);
    setSelectedCategories([]);
    onChangeSection('menu');
  }

  function SubHeader({ title }: { title: string }) {
    return (
      <div className="sub-header">
        <button type="button" className="back-btn" onClick={goBackToMenu}>
          <ChevronLeft size={18} />
          <span>더보기</span>
        </button>
        <h2>{title}</h2>
        <div className="sub-header-spacer" />
      </div>
    );
  }

  // ==================== 0.3 ADMIN USER APPROVAL ====================
  if (section === 'admin-users' && user.role === 'ADMIN') {
    const pendingUsers = adminUsers.filter((u) => u.status === 'PENDING');
    const approvedUsers = adminUsers.filter((u) => u.status === 'APPROVED');
    const rejectedUsers = adminUsers.filter((u) => u.status === 'REJECTED');
    const visibleUsers =
      adminStatusTab === 'PENDING'
        ? pendingUsers
        : adminStatusTab === 'APPROVED'
          ? approvedUsers
          : rejectedUsers;

    return (
      <div className="settings-stack">
        <SubHeader title="회원 승인 관리" />

        <section className="card">
          <div className="card-header">
            <div className="card-title-row">
              <ShieldCheck className="icon-accent" size={17} />
              <h2>가입 승인 관리</h2>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={() => void onRefreshAdminUsers()}
              disabled={loadingAdminUsers}
              aria-label="회원 목록 새로고침"
            >
              <RefreshCw size={15} className={loadingAdminUsers ? 'spin' : ''} />
            </button>
          </div>

          <div className="segmented-control three-col" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={adminStatusTab === 'PENDING'}
              className={`seg-btn ${adminStatusTab === 'PENDING' ? 'active' : ''}`}
              onClick={() => setAdminStatusTab('PENDING')}
            >
              승인 대기 ({pendingUsers.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={adminStatusTab === 'APPROVED'}
              className={`seg-btn ${adminStatusTab === 'APPROVED' ? 'active' : ''}`}
              onClick={() => setAdminStatusTab('APPROVED')}
            >
              승인됨 ({approvedUsers.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={adminStatusTab === 'REJECTED'}
              className={`seg-btn ${adminStatusTab === 'REJECTED' ? 'active' : ''}`}
              onClick={() => setAdminStatusTab('REJECTED')}
            >
              거절됨 ({rejectedUsers.length})
            </button>
          </div>

          {loadingAdminUsers && adminUsers.length === 0 ? (
            <div className="empty-compact top-gap">회원 목록을 불러오는 중...</div>
          ) : visibleUsers.length === 0 ? (
            <div className="empty-compact top-gap">
              {adminStatusTab === 'PENDING'
                ? '승인 대기 중인 회원이 없습니다.'
                : adminStatusTab === 'APPROVED'
                  ? '승인된 회원이 없습니다.'
                  : '거절/차단된 회원이 없습니다.'}
            </div>
          ) : (
            <ul className="admin-user-list top-gap">
              {visibleUsers.map((target) => {
                const isSelf = target.id === user.id;
                const busy = adminActionId === target.id;
                return (
                  <li key={target.id} className="admin-user-card">
                    <div className="admin-user-main">
                      <div className="admin-user-top">
                        <strong>
                          {target.name}
                          {isSelf ? ' (나)' : ''}
                        </strong>
                        {target.role === 'ADMIN' && (
                          <span className="role-badge owner">관리자</span>
                        )}
                        <span
                          className={`status-badge ${target.status.toLowerCase()}`}
                        >
                          {target.status === 'PENDING'
                            ? '대기 중'
                            : target.status === 'APPROVED'
                              ? '승인됨'
                              : '거절됨'}
                        </span>
                      </div>
                      <span className="admin-user-email">{target.email}</span>
                      <div className="admin-user-meta">
                        <span>신청일: {formatHistoryTime(target.createdAt)}</span>
                        {target.pendingInviteCode && (
                          <span className="admin-invite-tag">
                            초대코드: {target.pendingInviteCode}
                          </span>
                        )}
                      </div>
                    </div>

                    {!isSelf && (
                      <div className="admin-user-actions">
                        {target.status !== 'APPROVED' && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={busy}
                            onClick={async () => {
                              setAdminActionId(target.id);
                              await onApproveUser(target.id);
                              setAdminActionId(null);
                            }}
                          >
                            <UserCheck size={14} />
                            <span>{target.status === 'REJECTED' ? '재승인' : '승인'}</span>
                          </button>
                        )}
                        {target.status !== 'REJECTED' && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={busy}
                            onClick={async () => {
                              setAdminActionId(target.id);
                              await onRejectUser(target.id);
                              setAdminActionId(null);
                            }}
                          >
                            <UserX size={14} />
                            <span>{target.status === 'APPROVED' ? '차단' : '거절'}</span>
                          </button>
                        )}
                        {target.status !== 'APPROVED' && (
                          <button
                            type="button"
                            className="icon-btn danger"
                            disabled={busy}
                            title="계정 영구 삭제"
                            aria-label="계정 영구 삭제"
                            onClick={async () => {
                              if (
                                !window.confirm(
                                  `${target.name} (${target.email}) 신청 계정을 영구 삭제할까요?`
                                )
                              ) {
                                return;
                              }
                              setAdminActionId(target.id);
                              await onDeleteUser(target.id);
                              setAdminActionId(null);
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    );
  }

  // ==================== 0.5 SHARED LEDGER BOOKS ====================
  if (section === 'books') {
    const activeBook = books.find((b) => b.active) ?? books[0] ?? null;

    async function handleCopyInvite(code: string) {
      try {
        await navigator.clipboard.writeText(code);
        setCopiedCode(true);
        window.setTimeout(() => setCopiedCode(false), 2000);
      } catch {
        // clipboard fallback ignored
      }
    }

    async function handleJoinSubmit(e: FormEvent) {
      e.preventDefault();
      const code = joinCodeInput.trim().toUpperCase();
      if (!code) return;
      setBookBusy(true);
      const ok = await onJoinBook(code);
      setBookBusy(false);
      if (ok) {
        setJoinCodeInput('');
      }
    }

    async function handleCreateSubmit(e: FormEvent) {
      e.preventDefault();
      const trimmed = newBookName.trim();
      if (!trimmed) return;
      setBookBusy(true);
      const ok = await onCreateBook(trimmed);
      setBookBusy(false);
      if (ok) {
        setNewBookName('');
      }
    }

    async function handleRenameSubmit(bookId: number) {
      const trimmed = renameBookValue.trim();
      if (!trimmed) return;
      setBookBusy(true);
      const ok = await onRenameBook(bookId, trimmed);
      setBookBusy(false);
      if (ok) {
        setRenamingBookId(null);
      }
    }

    return (
      <div className="settings-stack">
        <SubHeader title="공유 가계부" />

        {activeBook && (
          <section className="card">
            <div className="card-header">
              <div className="card-title-row">
                <Users className="icon-accent" size={17} />
                <h2>현재 사용 중인 가계부</h2>
              </div>
              <span className="badge-pill">
                {activeBook.myRole === 'OWNER' ? '방장' : '멤버'} · {activeBook.memberCount}명
              </span>
            </div>

            {renamingBookId === activeBook.id ? (
              <div className="inline-rename-row">
                <input
                  type="text"
                  maxLength={60}
                  value={renameBookValue}
                  onChange={(e) => setRenameBookValue(e.target.value)}
                  placeholder="가계부 이름 입력"
                />
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={bookBusy}
                  onClick={() => void handleRenameSubmit(activeBook.id)}
                >
                  <Check size={14} /> 저장
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={bookBusy}
                  onClick={() => setRenamingBookId(null)}
                >
                  취소
                </button>
              </div>
            ) : (
              <div className="active-book-title-row">
                <strong>{activeBook.name}</strong>
                {activeBook.myRole === 'OWNER' && (
                  <button
                    type="button"
                    className="icon-btn"
                    title="가계부 이름 변경"
                    aria-label="가계부 이름 변경"
                    onClick={() => {
                      setRenamingBookId(activeBook.id);
                      setRenameBookValue(activeBook.name);
                    }}
                  >
                    <Pencil size={14} />
                  </button>
                )}
              </div>
            )}

            <div className="invite-code-box">
              <div>
                <span className="invite-label">가족 · 파트너 초대 코드</span>
                <strong className="invite-code-value">{activeBook.inviteCode}</strong>
              </div>
              <div className="invite-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => void handleCopyInvite(activeBook.inviteCode)}
                >
                  {copiedCode ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedCode ? '복사됨' : '복사'}</span>
                </button>
                {activeBook.myRole === 'OWNER' && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={bookBusy}
                    title="새 초대 코드 재발급"
                    onClick={async () => {
                      setBookBusy(true);
                      await onRegenerateInvite(activeBook.id);
                      setBookBusy(false);
                    }}
                  >
                    <RefreshCw size={13} />
                    <span>재발급</span>
                  </button>
                )}
              </div>
            </div>

            <div className="member-section">
              <span className="invite-label">참여 멤버 ({activeBook.members.length}명)</span>
              <ul className="member-list">
                {activeBook.members.map((m) => (
                  <li key={m.userId} className="member-item">
                    <div>
                      <strong>
                        {m.name}
                        {m.userId === user.id ? ' (나)' : ''}
                      </strong>
                      <span>{m.email}</span>
                    </div>
                    <span className={`role-badge ${m.role === 'OWNER' ? 'owner' : 'member'}`}>
                      {m.role === 'OWNER' ? '방장' : '멤버'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {books.length > 1 && (
          <section className="card">
            <div className="card-header">
              <h2>내 가계부 전환 ({books.length})</h2>
              <span className="hint-text">선택 시 해당 가계부 데이터로 전환</span>
            </div>
            <div className="book-switch-list">
              {books.map((book) => (
                <button
                  key={book.id}
                  type="button"
                  className={`payment-select-item ${book.active ? 'active' : ''}`}
                  disabled={bookBusy || book.active}
                  onClick={async () => {
                    setBookBusy(true);
                    await onActivateBook(book.id);
                    setBookBusy(false);
                  }}
                >
                  <div>
                    <strong>{book.name}</strong>
                    <span className="book-switch-sub">
                      {book.myRole === 'OWNER' ? '방장' : '멤버'} · {book.memberCount}명 참여 중
                    </span>
                  </div>
                  {book.active && (
                    <span className="badge-pill default-active-pill">
                      <Check size={12} /> 사용 중
                    </span>
                  )}
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="card">
          <div className="card-header">
            <h2>초대 코드로 참여하기</h2>
            <span className="hint-text">공유받은 8자리 코드 입력</span>
          </div>
          <form onSubmit={(e) => void handleJoinSubmit(e)} className="inline-book-form">
            <div className="input-with-inner-btn flex-1">
              <input
                type="text"
                maxLength={16}
                placeholder="예: A1B2C3D4"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
              />
              <span className="inner-static-icon">
                <KeyRound size={14} />
              </span>
            </div>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={bookBusy || !joinCodeInput.trim()}
            >
              참여
            </button>
          </form>
        </section>

        <section className="card">
          <div className="card-header">
            <h2>새 가계부 만들기</h2>
            <span className="hint-text">목적별(개인/여행/모임) 분리 가능</span>
          </div>
          <form onSubmit={(e) => void handleCreateSubmit(e)} className="inline-book-form">
            <input
              type="text"
              maxLength={60}
              className="flex-1"
              placeholder="예: 제주도 여행 가계부"
              value={newBookName}
              onChange={(e) => setNewBookName(e.target.value)}
            />
            <button
              type="submit"
              className="btn btn-secondary btn-sm"
              disabled={bookBusy || !newBookName.trim()}
            >
              <Plus size={14} /> 생성
            </button>
          </form>
        </section>
      </div>
    );
  }

  // ==================== 1. ASSET MANAGEMENT ====================
  if (section === 'assets') {
    const assets = assetOverview?.assets ?? [];
    const linkedPreview = previewLinkedAssetPayment(assetType, assetName);
    const deletableAssets = assets.filter((a) => !(a.type === 'CASH' && a.name === '현금'));

    async function handleCreateAsset(e: FormEvent) {
      e.preventDefault();
      const trimmedName = assetName.trim();
      const numericBalance = Number(assetBalance.replace(/[^\d]/g, ''));
      if (!trimmedName || Number.isNaN(numericBalance) || numericBalance < 0) return;

      setSavingAsset(true);
      const created = await onCreateAsset({
        type: assetType,
        name: trimmedName,
        balance: numericBalance,
        includedInTotal: true,
        memo: assetMemo.trim() || undefined,
      });
      setSavingAsset(false);
      if (created) {
        setAssetName('');
        setAssetBalance('');
        setAssetMemo('');
        setAddingAsset(false);
      }
    }

    function startEditAsset(asset: Asset) {
      setEditingAssetId(asset.id);
      setBalanceEditable(false);
      setEditAssetForm({
        type: asset.type,
        name: asset.name,
        balance: asset.balance,
        memo: asset.memo ?? '',
        adjustmentReason: '',
      });
    }

    async function saveEditAsset(asset: Asset) {
      setSavingAsset(true);
      const payload: UpdateAssetPayload = {
        type: editAssetForm.type,
        name: editAssetForm.name,
        memo: editAssetForm.memo,
      };
      if (balanceEditable) {
        payload.balance = editAssetForm.balance;
        payload.adjustmentReason = editAssetForm.adjustmentReason;
      }
      const updated = await onUpdateAsset(asset.id, payload);
      setSavingAsset(false);
      if (updated) {
        setEditingAssetId(null);
        setBalanceEditable(false);
      }
    }

    async function confirmDeleteAssets() {
      if (selectedAssetIds.length === 0) return;
      if (
        !window.confirm(
          `선택한 자산 ${selectedAssetIds.length}건을 삭제할까요?\n(결제수단 목록에서 제외되지만, 기존 거래 내역의 결제 기록은 그대로 유지됩니다.)`
        )
      ) {
        return;
      }
      await onDeleteAssets(selectedAssetIds);
      setSelectedAssetIds([]);
      setDeletingAssets(false);
    }

    return (
      <div className="settings-stack">
        <SubHeader title="자산 관리" />

        <section className="card">
          <div className="manage-toolbar">
            <h3>보유 자산 ({assets.length})</h3>
            <div className="manage-toolbar-actions">
              {!deletingAssets ? (
                <>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      setAddingAsset(true);
                      setEditingAssetId(null);
                      setBalanceEditable(false);
                    }}
                  >
                    <Plus size={14} />
                    <span>추가</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={deletableAssets.length === 0}
                    onClick={() => {
                      setAddingAsset(false);
                      setEditingAssetId(null);
                      setBalanceEditable(false);
                      setDeletingAssets(true);
                      setSelectedAssetIds([]);
                    }}
                  >
                    <Trash2 size={14} />
                    <span>삭제</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={selectedAssetIds.length === 0}
                    onClick={() => void confirmDeleteAssets()}
                  >
                    선택 삭제 ({selectedAssetIds.length})
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setDeletingAssets(false);
                      setSelectedAssetIds([]);
                    }}
                  >
                    완료
                  </button>
                </>
              )}
            </div>
          </div>

          {assets.length === 0 ? (
            <div className="empty-compact">
              등록된 자산이 없습니다. 상단 <strong>추가</strong> 버튼을 눌러 등록해 보세요.
            </div>
          ) : (
            <ul className="manage-list">
              {assets.map((asset) => {
                const isEditing = editingAssetId === asset.id;
                const isDefaultCash = asset.type === 'CASH' && asset.name === '현금';
                const checked = selectedAssetIds.includes(asset.id);

                if (isEditing) {
                  return (
                    <li key={asset.id} className="manage-list-item editing">
                      <div className="draft-grid">
                        <label className="field">
                          <span>유형</span>
                          <select
                            value={editAssetForm.type ?? asset.type}
                            disabled={isDefaultCash}
                            onChange={(e) =>
                              setEditAssetForm({
                                ...editAssetForm,
                                type: e.target.value as AssetType,
                              })
                            }
                          >
                            {ASSET_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {ASSET_TYPE_LABELS[t]}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="field">
                          <span>자산명</span>
                          <input
                            type="text"
                            disabled={isDefaultCash}
                            value={editAssetForm.name ?? ''}
                            onChange={(e) =>
                              setEditAssetForm({ ...editAssetForm, name: e.target.value })
                            }
                          />
                        </label>

                        <div className="field">
                          <span>잔액 (원)</span>
                          <div className="input-with-inner-btn">
                            <input
                              type="text"
                              inputMode="numeric"
                              disabled={!balanceEditable}
                              value={
                                editAssetForm.balance !== undefined
                                  ? formatNumberInput(editAssetForm.balance)
                                  : ''
                              }
                              onChange={(e) =>
                                setEditAssetForm({
                                  ...editAssetForm,
                                  balance: parseNumberInput(e.target.value),
                                })
                              }
                            />
                            <button
                              type="button"
                              className={`inner-edit-btn ${balanceEditable ? 'active' : ''}`}
                              onClick={() => {
                                if (balanceEditable) {
                                  setBalanceEditable(false);
                                  setEditAssetForm((prev) => ({
                                    ...prev,
                                    balance: asset.balance,
                                    adjustmentReason: '',
                                  }));
                                } else {
                                  setBalanceEditable(true);
                                }
                              }}
                              title={balanceEditable ? '잔액 수정 취소' : '잔액 수정하기'}
                              aria-label={balanceEditable ? '잔액 수정 취소' : '잔액 수정하기'}
                            >
                              <Pencil size={13} />
                            </button>
                          </div>
                        </div>

                        <label className="field">
                          <span>메모</span>
                          <input
                            type="text"
                            value={editAssetForm.memo ?? ''}
                            onChange={(e) =>
                              setEditAssetForm({ ...editAssetForm, memo: e.target.value })
                            }
                          />
                        </label>
                      </div>

                      {balanceEditable && (
                        <label className="field top-gap">
                          <span>잔액 수정 사유 (선택 · 자산 상세에 기록됨)</span>
                          <input
                            type="text"
                            maxLength={200}
                            placeholder="예: 실제 통장 잔액 맞춤, 이자 입금 반영"
                            value={editAssetForm.adjustmentReason ?? ''}
                            onChange={(e) =>
                              setEditAssetForm({
                                ...editAssetForm,
                                adjustmentReason: e.target.value,
                              })
                            }
                          />
                        </label>
                      )}

                      <div className="inline-edit-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setEditingAssetId(null);
                            setBalanceEditable(false);
                          }}
                        >
                          취소
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={savingAsset}
                          onClick={() => void saveEditAsset(asset)}
                        >
                          <Check size={14} /> 저장
                        </button>
                      </div>
                    </li>
                  );
                }

                return (
                  <li key={asset.id} className="manage-list-item">
                    <div className="manage-item-left">
                      {deletingAssets && !isDefaultCash && (
                        <input
                          type="checkbox"
                          className="item-checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedAssetIds((prev) => [...prev, asset.id]);
                            } else {
                              setSelectedAssetIds((prev) => prev.filter((id) => id !== asset.id));
                            }
                          }}
                        />
                      )}
                      <div>
                        <div className="entry-top">
                          <span className="cat-badge">{ASSET_TYPE_LABELS[asset.type]}</span>
                          <strong className="manage-item-name">{asset.name}</strong>
                          {isDefaultCash && <span className="badge-pill">기본</span>}
                        </div>
                        {asset.memo && <p className="manage-item-memo">{asset.memo}</p>}
                      </div>
                    </div>

                    <div className="manage-item-right">
                      <strong className="asset-balance-text">{formatWon(asset.balance)}</strong>
                      {!deletingAssets && (
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => startEditAsset(asset)}
                          aria-label="자산 수정"
                          title="자산 수정"
                        >
                          <Pencil size={14} />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Bottom Sheet Popup for Adding Asset */}
        <div
          className={`sheet-overlay ${addingAsset ? 'open' : ''}`}
          aria-hidden={!addingAsset}
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingAsset) {
              setAddingAsset(false);
            }
          }}
        >
          <div
            className={`bottom-sheet ${addingAsset ? 'open' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-label="자산 등록"
          >
            <div className="sheet-handle-area" onClick={() => !savingAsset && setAddingAsset(false)}>
              <span className="sheet-handle" />
            </div>

            <div className="sheet-body">
              <div className="card-header">
                <h2>새 자산 등록</h2>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="닫기"
                  onClick={() => setAddingAsset(false)}
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={(e) => void handleCreateAsset(e)}>
                <div className="preset-row">
                  {ASSET_TYPES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={`chip-btn ${assetType === t ? 'active' : ''}`}
                      onClick={() => setAssetType(t)}
                    >
                      {ASSET_TYPE_LABELS[t]}
                    </button>
                  ))}
                </div>

                <div className="draft-grid top-gap">
                  <label className="field">
                    <span>자산명</span>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      placeholder="예: 카카오뱅크, 카카오페이"
                      value={assetName}
                      onChange={(e) => setAssetName(e.target.value)}
                    />
                  </label>
                  <label className="field">
                    <span>현재 잔액 (원)</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      placeholder="예: 1,500,000"
                      value={assetBalance}
                      onChange={(e) => setAssetBalance(formatNumberInput(e.target.value))}
                    />
                  </label>
                </div>

                <label className="field top-gap">
                  <span>메모 (선택)</span>
                  <input
                    type="text"
                    maxLength={200}
                    placeholder="예: 생활비 계좌, 비상금"
                    value={assetMemo}
                    onChange={(e) => setAssetMemo(e.target.value)}
                  />
                </label>

                {linkedPreview && (
                  <p className="linked-hint top-gap">
                    <CreditCard size={13} />
                    <span>
                      결제수단에 <strong>{linkedPreview}</strong> 자동 연동
                    </span>
                  </p>
                )}

                <div className="inline-edit-actions top-gap">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={savingAsset}
                    onClick={() => setAddingAsset(false)}
                  >
                    취소
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={savingAsset}>
                    <Check size={15} />
                    <span>{savingAsset ? '저장 중...' : '자산 등록'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== 2. CARD MANAGEMENT ====================
  if (section === 'cards') {
    const linkedPreview = previewLinkedCardPayment(cardType, cardName);
    const linkableAssets = (assetOverview?.assets ?? []).filter(
      (a) => a.type === 'DEPOSIT' || a.type === 'PAY'
    );

    async function handleCreateCard(e: FormEvent) {
      e.preventDefault();
      const trimmed = cardName.trim();
      const assetIdNum = Number(cardLinkedAssetId);
      if (!trimmed || !assetIdNum) return;
      setSavingCard(true);
      const created = await onCreateCard({
        type: cardType,
        name: trimmed,
        linkedAssetId: assetIdNum,
        paymentDay: cardType === 'CREDIT' ? cardPaymentDay : null,
        billingStartMonthOffset: cardType === 'CREDIT' ? cardBillStartOffset : null,
        billingStartDay: cardType === 'CREDIT' ? cardBillStartDay : null,
        billingEndMonthOffset: cardType === 'CREDIT' ? cardBillEndOffset : null,
        billingEndDay: cardType === 'CREDIT' ? cardBillEndDay : null,
        memo: cardMemo.trim() || undefined,
      });
      setSavingCard(false);
      if (created) {
        setCardName('');
        setCardLinkedAssetId('');
        setCardPaymentDay(14);
        setCardBillStartOffset(-1);
        setCardBillStartDay(1);
        setCardBillEndOffset(-1);
        setCardBillEndDay(0);
        setCardMemo('');
        setAddingCard(false);
      }
    }

    function startEditCard(card: CardItem) {
      setEditingCardId(card.id);
      setEditCardForm({
        type: card.type,
        name: card.name,
        linkedAssetId: card.linkedAssetId ?? linkableAssets[0]?.id,
        paymentDay: card.paymentDay ?? 14,
        billingStartMonthOffset: card.billingStartMonthOffset ?? -1,
        billingStartDay: card.billingStartDay ?? 1,
        billingEndMonthOffset: card.billingEndMonthOffset ?? -1,
        billingEndDay: card.billingEndDay ?? 0,
        memo: card.memo ?? '',
      });
    }

    async function saveEditCard(id: number) {
      if (!editCardForm.linkedAssetId) {
        window.alert('결제 계좌를 반드시 선택해 주세요.');
        return;
      }
      setSavingCard(true);
      const isCredit = editCardForm.type === 'CREDIT';
      const payload: UpdateCardPayload = {
        type: editCardForm.type,
        name: editCardForm.name,
        linkedAssetId: editCardForm.linkedAssetId,
        paymentDay: isCredit ? (editCardForm.paymentDay ?? 14) : null,
        billingStartMonthOffset: isCredit ? (editCardForm.billingStartMonthOffset ?? -1) : null,
        billingStartDay: isCredit ? (editCardForm.billingStartDay ?? 1) : null,
        billingEndMonthOffset: isCredit ? (editCardForm.billingEndMonthOffset ?? -1) : null,
        billingEndDay: isCredit ? (editCardForm.billingEndDay ?? 0) : null,
        memo: editCardForm.memo,
      };
      const updated = await onUpdateCard(id, payload);
      setSavingCard(false);
      if (updated) {
        setEditingCardId(null);
      }
    }

    async function confirmDeleteCards() {
      if (selectedCardIds.length === 0) return;
      if (
        !window.confirm(
          `선택한 카드 ${selectedCardIds.length}개를 삭제할까요?\n(결제수단 목록에서 제외되지만, 기존 거래 내역의 카드 이름은 그대로 유지됩니다.)`
        )
      ) {
        return;
      }
      await onDeleteCards(selectedCardIds);
      setSelectedCardIds([]);
      setDeletingCards(false);
    }

    return (
      <div className="settings-stack">
        <SubHeader title="카드 관리" />

        <section className="card">
          <div className="manage-toolbar">
            <h3>등록된 카드 ({cards.length})</h3>
            <div className="manage-toolbar-actions">
              {!deletingCards ? (
                <>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      setAddingCard(true);
                      setEditingCardId(null);
                    }}
                  >
                    <Plus size={14} />
                    <span>추가</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={cards.length === 0}
                    onClick={() => {
                      setAddingCard(false);
                      setEditingCardId(null);
                      setDeletingCards(true);
                      setSelectedCardIds([]);
                    }}
                  >
                    <Trash2 size={14} />
                    <span>삭제</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={selectedCardIds.length === 0}
                    onClick={() => void confirmDeleteCards()}
                  >
                    선택 삭제 ({selectedCardIds.length})
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setDeletingCards(false);
                      setSelectedCardIds([]);
                    }}
                  >
                    완료
                  </button>
                </>
              )}
            </div>
          </div>

          {cards.length === 0 ? (
            <div className="empty-compact">
              등록된 카드가 없습니다. 상단 <strong>추가</strong> 버튼을 눌러 신용카드·체크카드를
              등록해 보세요.
            </div>
          ) : (
            <ul className="manage-list">
              {cards.map((card) => {
                const isEditing = editingCardId === card.id;
                const checked = selectedCardIds.includes(card.id);

                if (isEditing) {
                  return (
                    <li key={card.id} className="manage-list-item editing">
                      <div className="draft-grid">
                        <label className="field">
                          <span>카드 유형</span>
                          <select
                            value={editCardForm.type ?? card.type}
                            onChange={(e) =>
                              setEditCardForm({
                                ...editCardForm,
                                type: e.target.value as CardType,
                              })
                            }
                          >
                            {CARD_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {CARD_TYPE_LABELS[t]}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="field">
                          <span>카드명</span>
                          <input
                            type="text"
                            value={editCardForm.name ?? ''}
                            onChange={(e) =>
                              setEditCardForm({ ...editCardForm, name: e.target.value })
                            }
                          />
                        </label>
                        <label className="field">
                          <span>결제 계좌 (필수)</span>
                          <select
                            required
                            value={editCardForm.linkedAssetId ?? ''}
                            onChange={(e) =>
                              setEditCardForm({
                                ...editCardForm,
                                linkedAssetId: e.target.value ? Number(e.target.value) : undefined,
                              })
                            }
                          >
                            <option value="" disabled>
                              계좌 선택
                            </option>
                            {linkableAssets.map((a) => (
                              <option key={a.id} value={a.id}>
                                [{ASSET_TYPE_LABELS[a.type]}] {a.name}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="field">
                          <span>메모</span>
                          <input
                            type="text"
                            value={editCardForm.memo ?? ''}
                            onChange={(e) =>
                              setEditCardForm({ ...editCardForm, memo: e.target.value })
                            }
                          />
                        </label>
                      </div>

                      {(editCardForm.type ?? card.type) === 'CREDIT' && (
                        <div className="credit-billing-edit-box top-gap">
                          <label className="field">
                            <span>매월 결제일</span>
                            <select
                              value={editCardForm.paymentDay ?? 14}
                              onChange={(e) =>
                                setEditCardForm({
                                  ...editCardForm,
                                  paymentDay: Number(e.target.value),
                                })
                              }
                            >
                              {DAYS_1_TO_31.map((d) => (
                                <option key={d} value={d}>
                                  매월 {d}일
                                </option>
                              ))}
                            </select>
                          </label>
                          <div className="billing-range-grid top-gap">
                            <label className="field">
                              <span>이용 시작</span>
                              <div className="inline-select-pair">
                                <select
                                  value={editCardForm.billingStartMonthOffset ?? -1}
                                  onChange={(e) =>
                                    setEditCardForm({
                                      ...editCardForm,
                                      billingStartMonthOffset: Number(e.target.value),
                                    })
                                  }
                                >
                                  <option value={-2}>전전월</option>
                                  <option value={-1}>전월</option>
                                </select>
                                <select
                                  value={editCardForm.billingStartDay ?? 1}
                                  onChange={(e) =>
                                    setEditCardForm({
                                      ...editCardForm,
                                      billingStartDay: Number(e.target.value),
                                    })
                                  }
                                >
                                  {DAYS_1_TO_31.map((d) => (
                                    <option key={d} value={d}>
                                      {d}일
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </label>
                            <label className="field">
                              <span>이용 종료</span>
                              <div className="inline-select-pair">
                                <select
                                  value={editCardForm.billingEndMonthOffset ?? -1}
                                  onChange={(e) =>
                                    setEditCardForm({
                                      ...editCardForm,
                                      billingEndMonthOffset: Number(e.target.value),
                                    })
                                  }
                                >
                                  <option value={-1}>전월</option>
                                  <option value={0}>당월</option>
                                </select>
                                <select
                                  value={editCardForm.billingEndDay ?? 0}
                                  onChange={(e) =>
                                    setEditCardForm({
                                      ...editCardForm,
                                      billingEndDay: Number(e.target.value),
                                    })
                                  }
                                >
                                  <option value={0}>말일</option>
                                  {DAYS_1_TO_31.map((d) => (
                                    <option key={d} value={d}>
                                      {d}일
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </label>
                          </div>
                        </div>
                      )}
                      <div className="inline-edit-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setEditingCardId(null)}
                        >
                          취소
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={savingCard}
                          onClick={() => void saveEditCard(card.id)}
                        >
                          <Check size={14} /> 저장
                        </button>
                      </div>
                    </li>
                  );
                }

                return (
                  <li key={card.id} className="manage-list-item">
                    <div className="manage-item-left">
                      {deletingCards && (
                        <input
                          type="checkbox"
                          className="item-checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedCardIds((prev) => [...prev, card.id]);
                            } else {
                              setSelectedCardIds((prev) => prev.filter((id) => id !== card.id));
                            }
                          }}
                        />
                      )}
                      <div>
                        <div className="entry-top">
                          <span className={`cat-badge ${card.type === 'CREDIT' ? 'credit-tag' : ''}`}>
                            {CARD_TYPE_LABELS[card.type]}
                          </span>
                          <strong className="manage-item-name">{card.name}</strong>
                        </div>
                        {card.linkedAssetName ? (
                          <p className="card-account-link">
                            <Landmark size={11} />
                            <span>결제 계좌 · {card.linkedAssetName}</span>
                          </p>
                        ) : (
                          <p className="card-account-missing">결제 계좌 미지정 (수정 필요)</p>
                        )}
                        {formatBillingPeriodSummary(card) && (
                          <p className="manage-item-memo">{formatBillingPeriodSummary(card)}</p>
                        )}
                        {card.memo && <p className="manage-item-memo">{card.memo}</p>}
                      </div>
                    </div>

                    {!deletingCards && (
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => startEditCard(card)}
                        aria-label="카드 수정"
                        title="카드 수정"
                      >
                        <Pencil size={14} />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Bottom Sheet Popup for Adding Card */}
        <div
          className={`sheet-overlay ${addingCard ? 'open' : ''}`}
          aria-hidden={!addingCard}
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingCard) {
              setAddingCard(false);
            }
          }}
        >
          <div
            className={`bottom-sheet ${addingCard ? 'open' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-label="카드 등록"
          >
            <div className="sheet-handle-area" onClick={() => !savingCard && setAddingCard(false)}>
              <span className="sheet-handle" />
            </div>

            <div className="sheet-body">
              <div className="card-header">
                <h2>새 카드 등록</h2>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="닫기"
                  onClick={() => setAddingCard(false)}
                >
                  <X size={18} />
                </button>
              </div>

              {linkableAssets.length === 0 ? (
                <div className="empty-compact">
                  카드를 등록하려면 먼저 결제 계좌(예금 또는 페이 계좌)를 1개 이상 등록해야
                  합니다.
                  <div className="top-gap">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setAddingCard(false);
                        onChangeSection('assets');
                      }}
                    >
                      자산 관리로 이동
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={(e) => void handleCreateCard(e)}>
                  <div className="preset-row">
                    {CARD_TYPES.map((t) => (
                      <button
                        key={t}
                        type="button"
                        className={`chip-btn ${cardType === t ? 'active' : ''}`}
                        onClick={() => setCardType(t)}
                      >
                        {CARD_TYPE_LABELS[t]}
                      </button>
                    ))}
                  </div>

                  <div className="draft-grid top-gap">
                    <label className="field">
                      <span>카드명</span>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        placeholder="예: 현대카드, 카카오뱅크 체크"
                        value={cardName}
                        onChange={(e) => setCardName(e.target.value)}
                      />
                    </label>
                    <label className="field">
                      <span>결제 계좌 (필수)</span>
                      <select
                        required
                        value={cardLinkedAssetId}
                        onChange={(e) => setCardLinkedAssetId(e.target.value)}
                      >
                        <option value="" disabled>
                          결제 계좌 선택
                        </option>
                        {linkableAssets.map((a) => (
                          <option key={a.id} value={a.id}>
                            [{ASSET_TYPE_LABELS[a.type]}] {a.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {cardType === 'CREDIT' && (
                    <div className="credit-billing-edit-box top-gap">
                      <label className="field">
                        <span>매월 결제일 (영업일 기준 자동 조정)</span>
                        <select
                          value={cardPaymentDay}
                          onChange={(e) => setCardPaymentDay(Number(e.target.value))}
                        >
                          {DAYS_1_TO_31.map((d) => (
                            <option key={d} value={d}>
                              매월 {d}일
                            </option>
                          ))}
                        </select>
                      </label>

                      <div className="preset-row top-gap">
                        <button
                          type="button"
                          className={`chip-btn ${
                            cardBillStartOffset === -1 &&
                            cardBillStartDay === 1 &&
                            cardBillEndOffset === -1 &&
                            cardBillEndDay === 0
                              ? 'active'
                              : ''
                          }`}
                          onClick={() => {
                            setCardBillStartOffset(-1);
                            setCardBillStartDay(1);
                            setCardBillEndOffset(-1);
                            setCardBillEndDay(0);
                          }}
                        >
                          전월 1일 ~ 말일
                        </button>
                        <button
                          type="button"
                          className={`chip-btn ${
                            cardBillStartOffset === -1 &&
                            cardBillStartDay === 15 &&
                            cardBillEndOffset === 0 &&
                            cardBillEndDay === 14
                              ? 'active'
                              : ''
                          }`}
                          onClick={() => {
                            setCardBillStartOffset(-1);
                            setCardBillStartDay(15);
                            setCardBillEndOffset(0);
                            setCardBillEndDay(14);
                          }}
                        >
                          전월 15일 ~ 당월 14일
                        </button>
                      </div>

                      <div className="billing-range-grid top-gap">
                        <label className="field">
                          <span>청구 이용 시작</span>
                          <div className="inline-select-pair">
                            <select
                              value={cardBillStartOffset}
                              onChange={(e) => setCardBillStartOffset(Number(e.target.value))}
                            >
                              <option value={-2}>전전월</option>
                              <option value={-1}>전월</option>
                            </select>
                            <select
                              value={cardBillStartDay}
                              onChange={(e) => setCardBillStartDay(Number(e.target.value))}
                            >
                              {DAYS_1_TO_31.map((d) => (
                                <option key={d} value={d}>
                                  {d}일
                                </option>
                              ))}
                            </select>
                          </div>
                        </label>

                        <label className="field">
                          <span>청구 이용 종료</span>
                          <div className="inline-select-pair">
                            <select
                              value={cardBillEndOffset}
                              onChange={(e) => setCardBillEndOffset(Number(e.target.value))}
                            >
                              <option value={-1}>전월</option>
                              <option value={0}>당월</option>
                            </select>
                            <select
                              value={cardBillEndDay}
                              onChange={(e) => setCardBillEndDay(Number(e.target.value))}
                            >
                              <option value={0}>말일</option>
                              {DAYS_1_TO_31.map((d) => (
                                <option key={d} value={d}>
                                  {d}일
                                </option>
                              ))}
                            </select>
                          </div>
                        </label>
                      </div>
                    </div>
                  )}

                  <label className="field top-gap">
                    <span>메모 (선택)</span>
                    <input
                      type="text"
                      maxLength={200}
                      placeholder="예: 생활비 주력, 교통비 결제"
                      value={cardMemo}
                      onChange={(e) => setCardMemo(e.target.value)}
                    />
                  </label>

                  {linkedPreview && (
                    <p className="linked-hint top-gap">
                      <CreditCard size={13} />
                      <span>
                        결제수단에 <strong>{linkedPreview}</strong> 자동 연동
                      </span>
                    </p>
                  )}

                  <div className="inline-edit-actions top-gap">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={savingCard}
                      onClick={() => setAddingCard(false)}
                    >
                      취소
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={savingCard || !cardLinkedAssetId}
                    >
                      <Check size={15} />
                      <span>{savingCard ? '저장 중...' : '카드 등록'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== 3. PAYMENT METHODS (AUTO-DERIVED) ====================
  if (section === 'payments') {
    const activeDefault = paymentMethods.includes(settings.defaultPaymentMethod)
      ? settings.defaultPaymentMethod
      : paymentMethods[0] ?? '현금';

    return (
      <div className="settings-stack">
        <SubHeader title="결제수단 관리" />

        <section className="card">
          <div className="shortcut-pair">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onChangeSection('assets')}
            >
              <Landmark size={14} />
              <span>자산관리</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onChangeSection('cards')}
            >
              <CreditCard size={14} />
              <span>카드관리</span>
            </button>
          </div>

          <p className="derived-hint below-shortcuts">
            결제수단은 <strong>현금</strong>과 등록된 <strong>자산(예금·페이 계좌)</strong> 및{' '}
            <strong>카드(신용·체크)</strong>에 따라 자동으로 구성됩니다. 추가·삭제는 위 메뉴에서
            관리해 주세요.
          </p>
        </section>

        <section className="card">
          <div className="card-header">
            <h2>결제수단 ({paymentMethods.length})</h2>
            <span className="hint-text">항목을 눌러 기본 선택</span>
          </div>

          <ul className="manage-list">
            {paymentMethods.map((method) => {
              const isDefault = method === activeDefault;
              return (
                <li key={method}>
                  <button
                    type="button"
                    className={`payment-select-item ${isDefault ? 'active' : ''}`}
                    onClick={() => {
                      if (!isDefault) {
                        onSaveSettings({ ...settings, defaultPaymentMethod: method });
                      }
                    }}
                  >
                    <strong className="manage-item-name">{method}</strong>
                    {isDefault ? (
                      <span className="badge-pill default-active-pill">
                        <Check size={12} />
                        <span>기본</span>
                      </span>
                    ) : (
                      <span className="hint-text">선택</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    );
  }

  // ==================== 4. CATEGORIES MANAGEMENT ====================
  if (section === 'categories') {
    const activeCategories =
      catTab === 'EXPENSE' ? settings.expenseCategories : settings.incomeCategories;

    function switchCatTab(nextTab: TransactionType) {
      setCatTab(nextTab);
      setAddingCategory(false);
      setDeletingCategories(false);
      setSelectedCategories([]);
    }

    function handleAddCategorySubmit(e: FormEvent) {
      e.preventDefault();
      const trimmed = newCategory.trim();
      if (!trimmed) return;
      onAddCategory(catTab, trimmed);
      setNewCategory('');
      setAddingCategory(false);
    }

    function confirmDeleteCategories() {
      if (selectedCategories.length === 0) return;
      if (selectedCategories.length >= activeCategories.length) {
        window.alert('최소 1개의 카테고리는 남겨두어야 합니다.');
        return;
      }
      if (!window.confirm(`선택한 카테고리 ${selectedCategories.length}개를 삭제할까요?`)) return;
      onRemoveCategories(catTab, selectedCategories);
      setSelectedCategories([]);
      setDeletingCategories(false);
    }

    return (
      <div className="settings-stack">
        <SubHeader title="카테고리 관리" />

        <section className="card">
          <div className="segmented-control two-col">
            <button
              type="button"
              className={`seg-btn ${catTab === 'EXPENSE' ? 'active' : ''}`}
              onClick={() => switchCatTab('EXPENSE')}
            >
              지출 ({settings.expenseCategories.length})
            </button>
            <button
              type="button"
              className={`seg-btn ${catTab === 'INCOME' ? 'active' : ''}`}
              onClick={() => switchCatTab('INCOME')}
            >
              수입 ({settings.incomeCategories.length})
            </button>
          </div>

          <div className="manage-toolbar top-gap">
            <h3>{catTab === 'EXPENSE' ? '지출 카테고리' : '수입 카테고리'}</h3>
            <div className="manage-toolbar-actions">
              {!deletingCategories ? (
                <>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setAddingCategory((prev) => !prev)}
                  >
                    <Plus size={14} />
                    <span>추가</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={activeCategories.length <= 1}
                    onClick={() => {
                      setAddingCategory(false);
                      setDeletingCategories(true);
                      setSelectedCategories([]);
                    }}
                  >
                    <Trash2 size={14} />
                    <span>삭제</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={selectedCategories.length === 0}
                    onClick={confirmDeleteCategories}
                  >
                    선택 삭제 ({selectedCategories.length})
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setDeletingCategories(false);
                      setSelectedCategories([]);
                    }}
                  >
                    완료
                  </button>
                </>
              )}
            </div>
          </div>

          {addingCategory && (
            <form onSubmit={handleAddCategorySubmit} className="add-panel">
              <div className="setting-input-row">
                <input
                  type="text"
                  autoFocus
                  maxLength={25}
                  placeholder={
                    catTab === 'EXPENSE'
                      ? '새 지출 카테고리 (예: 반려동물, 구독)'
                      : '새 수입 카테고리 (예: 배당금, 중고판매)'
                  }
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                />
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={!newCategory.trim()}
                >
                  저장
                </button>
              </div>
            </form>
          )}

          <ul className="manage-list">
            {activeCategories.map((cat) => {
              const checked = selectedCategories.includes(cat);
              return (
                <li key={cat} className="manage-list-item">
                  <div className="manage-item-left">
                    {deletingCategories && (
                      <input
                        type="checkbox"
                        className="item-checkbox"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedCategories((prev) => [...prev, cat]);
                          } else {
                            setSelectedCategories((prev) => prev.filter((c) => c !== cat));
                          }
                        }}
                      />
                    )}
                    <strong className="manage-item-name">{cat}</strong>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    );
  }

  // ==================== 4.5 BUDGET MODE SETTINGS ====================
  if (section === 'budget-settings') {
    const modeOptions: { value: BudgetMode; title: string; desc: string }[] = [
      {
        value: 'MONTHLY',
        title: '월별 예산',
        desc: '매월 1일 이전달 예산 자동 이월 · 12개월 그리드와 가계부 월별 탭에 표시',
      },
      {
        value: 'WEEKLY',
        title: '주별 예산',
        desc: '주 단위 목표 설정 + 달력 일별 분배 표시 · 가계부 주별 탭에 표시',
      },
    ];

    return (
      <div className="settings-stack">
        <SubHeader title="예산 설정" />

        <section className="card">
          <div className="card-header">
            <h2>예산 관리 기준</h2>
            <span className="badge-pill">
              {settings.budgetMode === 'MONTHLY' ? '월별' : '주별'}
            </span>
          </div>

          <div className="budget-warning-box" role="note">
            <AlertTriangle size={16} />
            <span>
              예산 관리 기준(<strong>월별 ↔ 주별</strong>)을 변경하면{' '}
              <strong>기존에 등록된 모든 예산 데이터(목표 예산·카테고리별 예산)가 삭제</strong>
              됩니다.
            </span>
          </div>

          <div className="budget-mode-grid top-gap">
            {modeOptions.map((opt) => {
              const active = settings.budgetMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  className={`split-style-card ${active ? 'active' : ''}`}
                  onClick={() => {
                    if (!active) {
                      setPendingBudgetMode(opt.value);
                    }
                  }}
                >
                  <div className="split-style-top">
                    <strong>{opt.title}</strong>
                    {active && <Check size={15} />}
                  </div>
                  <span className="split-style-desc">{opt.desc}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Confirm Modal for Switching Budget Mode */}
        <div
          className={`confirm-overlay ${pendingBudgetMode ? 'open' : ''}`}
          aria-hidden={!pendingBudgetMode}
          onClick={(e) => {
            if (e.target === e.currentTarget && !switchingBudgetMode) {
              setPendingBudgetMode(null);
            }
          }}
        >
          {pendingBudgetMode && (
            <div
              className="confirm-modal"
              role="dialog"
              aria-modal="true"
              aria-label="예산 기준 변경 확인"
            >
              <div className="confirm-modal-head">
                <span className="confirm-modal-icon danger">
                  <AlertTriangle size={18} />
                </span>
                <div>
                  <h3>예산 기준 변경</h3>
                  <p>
                    {settings.budgetMode === 'MONTHLY' ? '월별' : '주별'} →{' '}
                    {pendingBudgetMode === 'MONTHLY' ? '월별' : '주별'}
                  </p>
                </div>
              </div>

              <p className="confirm-modal-note">
                예산 관리 기준을{' '}
                <strong>{pendingBudgetMode === 'MONTHLY' ? '월별 예산' : '주별 예산'}</strong>으로
                변경하면 <strong>기존에 등록된 모든 예산 데이터가 영구 삭제</strong>됩니다.
                계속 진행할까요?
              </p>

              <div className="confirm-modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={switchingBudgetMode}
                  onClick={() => setPendingBudgetMode(null)}
                >
                  취소
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={switchingBudgetMode}
                  onClick={async () => {
                    setSwitchingBudgetMode(true);
                    const ok = await onChangeBudgetMode(pendingBudgetMode);
                    setSwitchingBudgetMode(false);
                    if (ok) {
                      setPendingBudgetMode(null);
                    }
                  }}
                >
                  <Check size={15} />
                  <span>{switchingBudgetMode ? '변경 중...' : '초기화 후 변경'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==================== 5. STATS DISPLAY SETTINGS ====================
  if (section === 'stats-settings') {
    return (
      <div className="settings-stack">
        <SubHeader title="가계부 설정" />

        <section className="card">
          <div className="card-header">
            <h2>기본 조회 기간</h2>
            <span className="hint-text">가계부 열 때 처음 보이는 기간</span>
          </div>
          <div className="segmented-control four-col">
            {PERIOD_ORDER.map((p) => (
              <button
                key={p}
                type="button"
                className={`seg-btn ${settings.defaultStatsPeriod === p ? 'active' : ''}`}
                onClick={() => onSaveSettings({ ...settings, defaultStatsPeriod: p })}
              >
                {PERIOD_LABELS[p]}
              </button>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="setting-row">
            <div className="setting-row-info">
              <strong>수입 - 지출 잔액 표시</strong>
              <span>끄면 가계부 요약 카드에 지출과 수입만 표시됩니다</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.showNetBalance}
              className={`toggle-switch ${settings.showNetBalance ? 'on' : ''}`}
              onClick={() =>
                onSaveSettings({ ...settings, showNetBalance: !settings.showNetBalance })
              }
            >
              <span className="toggle-knob" />
            </button>
          </div>

          <div className="setting-divider" />

          <div className="setting-row">
            <div className="setting-row-info">
              <strong>목표 예산 · 남은 예산 표시</strong>
              <span>가계부 요약 카드 아래에 기간별 예산 진행률을 표시합니다</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.showBudgetInStats}
              className={`toggle-switch ${settings.showBudgetInStats ? 'on' : ''}`}
              onClick={() =>
                onSaveSettings({
                  ...settings,
                  showBudgetInStats: !settings.showBudgetInStats,
                })
              }
            >
              <span className="toggle-knob" />
            </button>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h2>지출 구성 표시 스타일</h2>
            <span className="hint-text">현금·직불 / 신용 표시 방식</span>
          </div>
          <div className="split-style-grid">
            {SPLIT_STYLE_OPTIONS.map((opt) => {
              const active = settings.expenseSplitStyle === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  className={`split-style-card ${active ? 'active' : ''}`}
                  onClick={() => onSaveSettings({ ...settings, expenseSplitStyle: opt.value })}
                >
                  <SplitStylePreview style={opt.value} />
                  <div className="split-style-top">
                    <strong>{opt.title}</strong>
                    {active && <Check size={14} />}
                  </div>
                  <span className="split-style-desc">{opt.desc}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // ==================== 6. INPUT HISTORY ====================
  if (section === 'history') {
    return (
      <div className="settings-stack">
        <SubHeader title="입력 기록" />

        <section className="card">
          <div className="card-header">
            <h2>대화 입력 기록 ({inputHistory.length})</h2>
            {inputHistory.length > 0 && (
              <button type="button" className="text-btn danger" onClick={onClearHistory}>
                전체 삭제
              </button>
            )}
          </div>

          {inputHistory.length === 0 ? (
            <div className="empty-compact">아직 저장된 대화 입력 기록이 없습니다.</div>
          ) : (
            <ul className="history-list full">
              {inputHistory.map((item) => (
                <li key={item.id} className="history-item">
                  <div className="history-top">
                    <span className="history-time">{formatHistoryTime(item.createdAt)}</span>
                    <div className="history-amounts">
                      {item.totalIncome > 0 && (
                        <span className="income">+{formatWon(item.totalIncome)}</span>
                      )}
                      {item.totalExpense > 0 && (
                        <span className="expense">-{formatWon(item.totalExpense)}</span>
                      )}
                    </div>
                  </div>
                  <p className="history-raw">“{item.rawInput}”</p>
                  <div className="history-bottom">
                    <div className="history-tags">
                      {item.itemsSummary.slice(0, 4).map((label, i) => (
                        <span key={i} className="history-chip">
                          {label}
                        </span>
                      ))}
                      {item.itemsSummary.length > 4 && (
                        <span className="history-chip">+{item.itemsSummary.length - 4}</span>
                      )}
                    </div>
                    <div className="history-actions">
                      <button
                        type="button"
                        className="text-btn"
                        onClick={() => onReuseHistory(item.rawInput)}
                      >
                        다시 입력
                      </button>
                      <button
                        type="button"
                        className="icon-btn danger"
                        onClick={() => onDeleteHistoryItem(item.id)}
                        aria-label="기록 삭제"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    );
  }

  // ==================== 0. MORE MAIN MENU ====================
  const activeDefaultPayment = paymentMethods.includes(settings.defaultPaymentMethod)
    ? settings.defaultPaymentMethod
    : paymentMethods[0] ?? '현금';
  const activeBook = books.find((b) => b.active) ?? books[0] ?? null;
  const pendingApprovalCount = adminUsers.filter((u) => u.status === 'PENDING').length;

  return (
    <div className="settings-stack">
      <header className="section-title-block">
        <h2>더보기</h2>
        <p>공유 가계부·자산·카드·결제수단·화면 옵션을 관리합니다.</p>
      </header>

      <section className="card account-card">
        <div className="account-card-row">
          <div className="account-avatar">
            <User size={19} />
          </div>
          <div className="account-info">
            <div className="account-name-row">
              <strong>{user.name}</strong>
              {user.role === 'ADMIN' && <span className="role-badge owner">관리자</span>}
            </div>
            <span>{user.email}</span>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={loggingOut}
            onClick={async () => {
              setLoggingOut(true);
              await onLogout();
              setLoggingOut(false);
            }}
          >
            <LogOut size={14} />
            <span>{loggingOut ? '처리 중...' : '로그아웃'}</span>
          </button>
        </div>
      </section>

      <section className="card menu-card">
        {user.role === 'ADMIN' && (
          <>
            <button
              type="button"
              className="menu-row"
              onClick={() => {
                onChangeSection('admin-users');
                void onRefreshAdminUsers();
              }}
            >
              <div className="menu-row-left">
                <span className="menu-icon rose">
                  <ShieldCheck size={18} />
                </span>
                <div className="menu-text">
                  <strong>회원 승인 관리</strong>
                  <span>신규 가입 신청 승인 · 거절 · 차단</span>
                </div>
              </div>
              <div className="menu-row-right">
                {pendingApprovalCount > 0 ? (
                  <span className="pending-count-badge">대기 {pendingApprovalCount}명</span>
                ) : (
                  <span className="menu-value">전체 {adminUsers.length}명</span>
                )}
                <ChevronRight size={17} />
              </div>
            </button>

            <div className="menu-divider" />
          </>
        )}

        <button
          type="button"
          className="menu-row"
          onClick={() => onChangeSection('books')}
        >
          <div className="menu-row-left">
            <span className="menu-icon purple">
              <Users size={18} />
            </span>
            <div className="menu-text">
              <strong>공유 가계부</strong>
              <span>초대 코드 공유 · 멤버 확인 · 가계부 전환</span>
            </div>
          </div>
          <div className="menu-row-right">
            <span className="menu-value">
              {activeBook ? `${activeBook.name} (${activeBook.memberCount}명)` : '-'}
            </span>
            <ChevronRight size={17} />
          </div>
        </button>

        <div className="menu-divider" />

        <button
          type="button"
          className="menu-row"
          onClick={() => onChangeSection('assets')}
        >
          <div className="menu-row-left">
            <span className="menu-icon blue">
              <Landmark size={18} />
            </span>
            <div className="menu-text">
              <strong>자산 관리</strong>
              <span>예금·적금·현금·페이 계좌 추가 · 수정 · 삭제</span>
            </div>
          </div>
          <div className="menu-row-right">
            <span className="menu-value">{assetOverview?.assetCount ?? 0}개</span>
            <ChevronRight size={17} />
          </div>
        </button>

        <div className="menu-divider" />

        <button
          type="button"
          className="menu-row"
          onClick={() => onChangeSection('cards')}
        >
          <div className="menu-row-left">
            <span className="menu-icon green">
              <CreditCard size={18} />
            </span>
            <div className="menu-text">
              <strong>카드 관리</strong>
              <span>신용카드 · 체크카드 등록 및 관리</span>
            </div>
          </div>
          <div className="menu-row-right">
            <span className="menu-value">{cards.length}개</span>
            <ChevronRight size={17} />
          </div>
        </button>

        <div className="menu-divider" />

        <button
          type="button"
          className="menu-row"
          onClick={() => onChangeSection('payments')}
        >
          <div className="menu-row-left">
            <span className="menu-icon slate">
              <WalletCards size={18} />
            </span>
            <div className="menu-text">
              <strong>결제수단 관리</strong>
              <span>기본 결제수단 선택 및 연동 목록 확인</span>
            </div>
          </div>
          <div className="menu-row-right">
            <span className="menu-value">{activeDefaultPayment}</span>
            <ChevronRight size={17} />
          </div>
        </button>

        <div className="menu-divider" />

        <button
          type="button"
          className="menu-row"
          onClick={() => onChangeSection('categories')}
        >
          <div className="menu-row-left">
            <span className="menu-icon purple">
              <Tag size={18} />
            </span>
            <div className="menu-text">
              <strong>카테고리 관리</strong>
              <span>지출 / 수입 분류 추가 · 삭제</span>
            </div>
          </div>
          <div className="menu-row-right">
            <span className="menu-value">
              {settings.expenseCategories.length + settings.incomeCategories.length}개
            </span>
            <ChevronRight size={17} />
          </div>
        </button>

        <div className="menu-divider" />

        <button
          type="button"
          className="menu-row"
          onClick={() => onChangeSection('budget-settings')}
        >
          <div className="menu-row-left">
            <span className="menu-icon green">
              <Wallet size={18} />
            </span>
            <div className="menu-text">
              <strong>예산 설정</strong>
              <span>월별 / 주별 예산 관리 기준 선택</span>
            </div>
          </div>
          <div className="menu-row-right">
            <span className="menu-value">
              {settings.budgetMode === 'MONTHLY' ? '월별' : '주별'}
            </span>
            <ChevronRight size={17} />
          </div>
        </button>

        <div className="menu-divider" />

        <button
          type="button"
          className="menu-row"
          onClick={() => onChangeSection('stats-settings')}
        >
          <div className="menu-row-left">
            <span className="menu-icon blue">
              <SlidersHorizontal size={18} />
            </span>
            <div className="menu-text">
              <strong>가계부 설정</strong>
              <span>기본 기간 · 잔액 표시 · 예산 현황 표시</span>
            </div>
          </div>
          <div className="menu-row-right">
            <span className="menu-value">{PERIOD_LABELS[settings.defaultStatsPeriod]}</span>
            <ChevronRight size={17} />
          </div>
        </button>

        <div className="menu-divider" />

        <button
          type="button"
          className="menu-row"
          onClick={() => onChangeSection('history')}
        >
          <div className="menu-row-left">
            <span className="menu-icon amber">
              <History size={18} />
            </span>
            <div className="menu-text">
              <strong>입력 기록</strong>
              <span>대화형으로 입력한 원문 및 저장 이력</span>
            </div>
          </div>
          <div className="menu-row-right">
            <span className="menu-value">{inputHistory.length}건</span>
            <ChevronRight size={17} />
          </div>
        </button>
      </section>

      <section className="card">
        <div className="setting-row">
          <div className="setting-row-info">
            <div className="card-title-row">
              {settings.darkMode ? <Moon size={17} /> : <Sun size={17} />}
              <strong>다크 모드</strong>
            </div>
            <span>어두운 화면 테마를 사용합니다</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.darkMode}
            className={`toggle-switch ${settings.darkMode ? 'on' : ''}`}
            onClick={() => onSaveSettings({ ...settings, darkMode: !settings.darkMode })}
          >
            <span className="toggle-knob" />
          </button>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <div className="card-title-row">
            <Server className="icon-accent" size={17} />
            <h2>서버 &amp; AI 사용량</h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onRefreshHealth}
            disabled={checkingHealth}
            aria-label="연결 상태 새로고침"
          >
            <RefreshCw size={15} className={checkingHealth ? 'spin' : ''} />
          </button>
        </div>

        <dl className="status-dl">
          <div>
            <dt>백엔드 상태</dt>
            <dd className={health?.status === 'UP' ? 'income' : 'expense'}>
              {health?.status === 'UP' ? '정상 연결 (UP)' : '연결 안 됨'}
            </dd>
          </div>
          <div>
            <dt>데이터베이스</dt>
            <dd>{health?.database ?? '-'}</dd>
          </div>
          <div>
            <dt>사용 중인 모델</dt>
            <dd>{health?.geminiModel ?? '-'}</dd>
          </div>
          <div>
            <dt>오늘 사용량 (앱 기준)</dt>
            <dd>
              {health
                ? `${health.dailyUsed}회 사용 · 남은 추정 ${health.dailyRemaining.toLocaleString('ko-KR')}/${health.dailyLimit.toLocaleString('ko-KR')}`
                : '-'}
            </dd>
          </div>
          <div>
            <dt>오늘 누적 토큰 (Google 응답)</dt>
            <dd>{health ? `${health.dailyTokens.toLocaleString('ko-KR')} tokens` : '-'}</dd>
          </div>
        </dl>
      </section>

      <section className="card app-info-card">
        <div className="setting-row">
          <div className="setting-row-info">
            <strong>AI-ledger</strong>
            <span>v0.17.1 · LLM 대화형 가계부</span>
          </div>
          <a
            href="https://github.com/wooseok94/AI-ledger"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary btn-sm"
          >
            <span>GitHub</span>
            <ExternalLink size={13} />
          </a>
        </div>
      </section>
    </div>
  );
}
