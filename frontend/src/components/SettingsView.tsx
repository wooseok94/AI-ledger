import { useState, type FormEvent } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CreditCard,
  ExternalLink,
  History,
  Moon,
  Plus,
  RefreshCw,
  Server,
  Sun,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AppSettings,
  HealthStatus,
  InputHistoryItem,
  MoreSection,
  TransactionType,
} from '../types/ledger';
import { formatWon } from '../utils/format';

interface SettingsViewProps {
  section: MoreSection;
  settings: AppSettings;
  health: HealthStatus | null;
  checkingHealth: boolean;
  hasDraft: boolean;
  inputHistory: InputHistoryItem[];
  onChangeSection: (section: MoreSection) => void;
  onSaveSettings: (next: AppSettings) => void;
  onAddCategory: (type: TransactionType, name: string) => void;
  onRemoveCategories: (type: TransactionType, names: string[]) => void;
  onAddPaymentMethod: (name: string) => void;
  onRemovePaymentMethods: (names: string[]) => void;
  onRefreshHealth: () => void;
  onClearDraft: () => void;
  onReuseHistory: (rawInput: string) => void;
  onDeleteHistoryItem: (id: string) => void;
  onClearHistory: () => void;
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

export function SettingsView({
  section,
  settings,
  health,
  checkingHealth,
  hasDraft,
  inputHistory,
  onChangeSection,
  onSaveSettings,
  onAddCategory,
  onRemoveCategories,
  onAddPaymentMethod,
  onRemovePaymentMethods,
  onRefreshHealth,
  onClearDraft,
  onReuseHistory,
  onDeleteHistoryItem,
  onClearHistory,
}: SettingsViewProps) {
  const [addingPayment, setAddingPayment] = useState(false);
  const [newPayment, setNewPayment] = useState('');
  const [deletingPayments, setDeletingPayments] = useState(false);
  const [selectedPayments, setSelectedPayments] = useState<string[]>([]);

  const [catTab, setCatTab] = useState<TransactionType>('EXPENSE');
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [deletingCategories, setDeletingCategories] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  function goBackToMenu() {
    setAddingPayment(false);
    setDeletingPayments(false);
    setSelectedPayments([]);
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

  // ==================== PAYMENT METHODS SUB-SCREEN ====================
  if (section === 'payments') {
    function handleAddPaymentSubmit(e: FormEvent) {
      e.preventDefault();
      const trimmed = newPayment.trim();
      if (!trimmed) return;
      onAddPaymentMethod(trimmed);
      setNewPayment('');
      setAddingPayment(false);
    }

    function confirmDeletePayments() {
      if (selectedPayments.length === 0) return;
      if (selectedPayments.length >= settings.paymentMethods.length) {
        window.alert('최소 1개의 결제수단은 남겨두어야 합니다.');
        return;
      }
      if (!window.confirm(`선택한 결제수단 ${selectedPayments.length}개를 삭제할까요?`)) return;
      onRemovePaymentMethods(selectedPayments);
      setSelectedPayments([]);
      setDeletingPayments(false);
    }

    return (
      <div className="settings-stack">
        <SubHeader title="결제수단 관리" />

        <section className="card">
          <div className="card-header">
            <h2>기본 결제수단</h2>
            <span className="hint-text">입력 시 기본으로 선택됨</span>
          </div>
          <label className="field">
            <select
              value={settings.defaultPaymentMethod}
              onChange={(e) =>
                onSaveSettings({ ...settings, defaultPaymentMethod: e.target.value })
              }
            >
              {settings.paymentMethods.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </label>
        </section>

        <section className="card">
          <div className="manage-toolbar">
            <h3>결제수단 목록 ({settings.paymentMethods.length})</h3>
            <div className="manage-toolbar-actions">
              {!deletingPayments ? (
                <>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setAddingPayment((prev) => !prev)}
                  >
                    <Plus size={14} />
                    <span>추가</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={settings.paymentMethods.length <= 1}
                    onClick={() => {
                      setAddingPayment(false);
                      setDeletingPayments(true);
                      setSelectedPayments([]);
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
                    disabled={selectedPayments.length === 0}
                    onClick={confirmDeletePayments}
                  >
                    선택 삭제 ({selectedPayments.length})
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setDeletingPayments(false);
                      setSelectedPayments([]);
                    }}
                  >
                    완료
                  </button>
                </>
              )}
            </div>
          </div>

          {addingPayment && (
            <form onSubmit={handleAddPaymentSubmit} className="add-panel">
              <div className="setting-input-row">
                <input
                  type="text"
                  autoFocus
                  maxLength={25}
                  placeholder="새 결제수단 (예: 현대카드, 카카오페이)"
                  value={newPayment}
                  onChange={(e) => setNewPayment(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm" disabled={!newPayment.trim()}>
                  저장
                </button>
              </div>
            </form>
          )}

          <ul className="manage-list">
            {settings.paymentMethods.map((method) => {
              const isDefault = settings.defaultPaymentMethod === method;
              const checked = selectedPayments.includes(method);
              return (
                <li key={method} className="manage-list-item">
                  <div className="manage-item-left">
                    {deletingPayments && (
                      <input
                        type="checkbox"
                        className="item-checkbox"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedPayments((prev) => [...prev, method]);
                          } else {
                            setSelectedPayments((prev) => prev.filter((m) => m !== method));
                          }
                        }}
                      />
                    )}
                    <strong className="manage-item-name">{method}</strong>
                  </div>
                  {isDefault && <span className="badge-pill">기본</span>}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    );
  }

  // ==================== CATEGORIES SUB-SCREEN ====================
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

  // ==================== INPUT HISTORY SUB-SCREEN ====================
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

  // ==================== MORE MAIN MENU ====================
  return (
    <div className="settings-stack">
      <header className="section-title-block">
        <h2>더보기</h2>
        <p>결제수단·카테고리 설정과 입력 기록을 관리합니다.</p>
      </header>

      <section className="card menu-card">
        <button
          type="button"
          className="menu-row"
          onClick={() => onChangeSection('payments')}
        >
          <div className="menu-row-left">
            <span className="menu-icon slate">
              <CreditCard size={18} />
            </span>
            <div className="menu-text">
              <strong>결제수단 관리</strong>
              <span>기본 결제수단 지정 · 추가 · 삭제</span>
            </div>
          </div>
          <div className="menu-row-right">
            <span className="menu-value">{settings.defaultPaymentMethod}</span>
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

        <div className="setting-divider" />

        <div className="setting-row">
          <div className="setting-row-info">
            <strong>임시 저장된 입력 내용</strong>
            <span>
              {hasDraft
                ? '팝업에 작성 중인 입력 초안이 저장되어 있습니다'
                : '임시 저장된 입력 내용이 없습니다'}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={!hasDraft}
            onClick={onClearDraft}
          >
            <Trash2 size={14} />
            <span>비우기</span>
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
            <span>v0.7.0 · LLM 대화형 가계부</span>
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
