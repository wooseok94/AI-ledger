import { useState } from 'react';
import {
  ChevronRight,
  CreditCard,
  ExternalLink,
  History,
  Landmark,
  LogOut,
  Moon,
  RefreshCw,
  Server,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Tag,
  User,
  Users,
  Wallet,
  WalletCards,
} from 'lucide-react';
import { AdminUsersSection } from './settings/AdminUsersSection';
import { AssetsManageSection } from './settings/AssetsManageSection';
import { BudgetModeSection } from './settings/BudgetModeSection';
import { CardsManageSection } from './settings/CardsManageSection';
import { CategoriesSection } from './settings/CategoriesSection';
import { InputHistorySection } from './settings/InputHistorySection';
import { PaymentsSection } from './settings/PaymentsSection';
import { SharedBooksSection } from './settings/SharedBooksSection';
import { StatsDisplaySection } from './settings/StatsDisplaySection';
import type {
  AdminUserItem,
  AppSettings,
  Asset,
  AssetOverview,
  BudgetMode,
  CardItem,
  CreateAssetPayload,
  CreateCardPayload,
  HealthStatus,
  InputHistoryItem,
  LedgerBook,
  MoreSection,
  StatsPeriod,
  TransactionType,
  UpdateAssetPayload,
  UpdateCardPayload,
  UserProfile,
} from '../types/ledger';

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

const PERIOD_LABELS: Record<StatsPeriod, string> = {
  DAILY: '일별',
  WEEKLY: '주별',
  MONTHLY: '월별',
  YEARLY: '년별',
};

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
  const [loggingOut, setLoggingOut] = useState(false);
  const goBackToMenu = () => onChangeSection('menu');

  if (section === 'admin-users' && user.role === 'ADMIN') {
    return (
      <AdminUsersSection
        currentUser={user}
        adminUsers={adminUsers}
        loading={loadingAdminUsers}
        onBack={goBackToMenu}
        onRefresh={onRefreshAdminUsers}
        onApprove={onApproveUser}
        onReject={onRejectUser}
        onDelete={onDeleteUser}
      />
    );
  }

  if (section === 'books') {
    return (
      <SharedBooksSection
        currentUser={user}
        books={books}
        onBack={goBackToMenu}
        onCreateBook={onCreateBook}
        onJoinBook={onJoinBook}
        onActivateBook={onActivateBook}
        onRenameBook={onRenameBook}
        onRegenerateInvite={onRegenerateInvite}
      />
    );
  }

  if (section === 'assets') {
    return (
      <AssetsManageSection
        assetOverview={assetOverview}
        onBack={goBackToMenu}
        onCreateAsset={onCreateAsset}
        onUpdateAsset={onUpdateAsset}
        onDeleteAssets={onDeleteAssets}
      />
    );
  }

  if (section === 'cards') {
    return (
      <CardsManageSection
        cards={cards}
        assetOverview={assetOverview}
        onBack={goBackToMenu}
        onNavigateSection={onChangeSection}
        onCreateCard={onCreateCard}
        onUpdateCard={onUpdateCard}
        onDeleteCards={onDeleteCards}
      />
    );
  }

  if (section === 'payments') {
    return (
      <PaymentsSection
        settings={settings}
        paymentMethods={paymentMethods}
        onBack={goBackToMenu}
        onNavigateSection={onChangeSection}
        onSaveSettings={onSaveSettings}
      />
    );
  }

  if (section === 'categories') {
    return (
      <CategoriesSection
        settings={settings}
        onBack={goBackToMenu}
        onAddCategory={onAddCategory}
        onRemoveCategories={onRemoveCategories}
      />
    );
  }

  if (section === 'budget-settings') {
    return (
      <BudgetModeSection
        settings={settings}
        onBack={goBackToMenu}
        onChangeBudgetMode={onChangeBudgetMode}
      />
    );
  }

  if (section === 'stats-settings') {
    return (
      <StatsDisplaySection
        settings={settings}
        onBack={goBackToMenu}
        onSaveSettings={onSaveSettings}
      />
    );
  }

  if (section === 'history') {
    return (
      <InputHistorySection
        inputHistory={inputHistory}
        onBack={goBackToMenu}
        onReuseHistory={onReuseHistory}
        onDeleteHistoryItem={onDeleteHistoryItem}
        onClearHistory={onClearHistory}
      />
    );
  }

  // Main More Menu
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

        <button type="button" className="menu-row" onClick={() => onChangeSection('books')}>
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

        <button type="button" className="menu-row" onClick={() => onChangeSection('assets')}>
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

        <button type="button" className="menu-row" onClick={() => onChangeSection('cards')}>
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

        <button type="button" className="menu-row" onClick={() => onChangeSection('payments')}>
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

        <button type="button" className="menu-row" onClick={() => onChangeSection('categories')}>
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

        <button type="button" className="menu-row" onClick={() => onChangeSection('history')}>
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
            <span>v0.20.0 · LLM 대화형 가계부</span>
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
