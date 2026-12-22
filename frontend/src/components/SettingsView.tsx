import { useState, type FormEvent } from 'react';
import {
  Check,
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
  Wallet,
  X,
} from 'lucide-react';
import type { AppSettings, HealthStatus, InputHistoryItem, TransactionType } from '../types/ledger';
import { formatWon } from '../utils/format';

interface SettingsViewProps {
  settings: AppSettings;
  health: HealthStatus | null;
  checkingHealth: boolean;
  hasDraft: boolean;
  inputHistory: InputHistoryItem[];
  onSaveSettings: (next: AppSettings) => void;
  onAddCategory: (type: TransactionType, name: string) => void;
  onRemoveCategory: (type: TransactionType, name: string) => void;
  onAddPaymentMethod: (name: string) => void;
  onRemovePaymentMethod: (name: string) => void;
  onRefreshHealth: () => void;
  onClearDraft: () => void;
  onReuseHistory: (rawInput: string) => void;
  onDeleteHistoryItem: (id: string) => void;
  onClearHistory: () => void;
}

const BUDGET_PRESETS = [1_000_000, 1_500_000, 2_000_000, 3_000_000];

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
  settings,
  health,
  checkingHealth,
  hasDraft,
  inputHistory,
  onSaveSettings,
  onAddCategory,
  onRemoveCategory,
  onAddPaymentMethod,
  onRemovePaymentMethod,
  onRefreshHealth,
  onClearDraft,
  onReuseHistory,
  onDeleteHistoryItem,
  onClearHistory,
}: SettingsViewProps) {
  const [budgetInput, setBudgetInput] = useState(
    settings.monthlyBudget > 0 ? String(settings.monthlyBudget) : ''
  );
  const [newPayment, setNewPayment] = useState('');
  const [catTab, setCatTab] = useState<TransactionType>('EXPENSE');
  const [newCategory, setNewCategory] = useState('');

  function handleBudgetSubmit(e: FormEvent) {
    e.preventDefault();
    const numeric = Number(budgetInput.replace(/[^\d]/g, '')) || 0;
    onSaveSettings({
      ...settings,
      monthlyBudget: numeric,
    });
  }

  function handleAddPaymentSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = newPayment.trim();
    if (!trimmed) return;
    onAddPaymentMethod(trimmed);
    setNewPayment('');
  }

  function handleAddCategorySubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = newCategory.trim();
    if (!trimmed) return;
    onAddCategory(catTab, trimmed);
    setNewCategory('');
  }

  const activeCategories =
    catTab === 'EXPENSE' ? settings.expenseCategories : settings.incomeCategories;

  return (
    <div className="settings-stack">
      <header className="section-title-block">
        <h2>더보기 · 설정</h2>
        <p>입력 기록, 결제수단, 카테고리 및 앱 환경을 관리합니다.</p>
      </header>

      {/* Input History */}
      <section className="card">
        <div className="card-header">
          <div className="card-title-row">
            <History className="icon-accent" size={17} />
            <h2>입력 기록 ({inputHistory.length})</h2>
          </div>
          {inputHistory.length > 0 && (
            <button type="button" className="text-btn danger" onClick={onClearHistory}>
              전체 삭제
            </button>
          )}
        </div>

        {inputHistory.length === 0 ? (
          <div className="empty-compact">아직 저장된 대화 입력 기록이 없습니다.</div>
        ) : (
          <ul className="history-list">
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

      {/* Payment Methods Management */}
      <section className="card">
        <div className="card-header">
          <div className="card-title-row">
            <CreditCard className="icon-accent" size={17} />
            <h2>결제수단 관리</h2>
          </div>
          <span className="hint-text">터치 시 기본값 지정</span>
        </div>

        <div className="manage-chip-list">
          {settings.paymentMethods.map((method) => {
            const isDefault = settings.defaultPaymentMethod === method;
            return (
              <div key={method} className={`manage-chip ${isDefault ? 'active' : ''}`}>
                <button
                  type="button"
                  className="manage-chip-label"
                  onClick={() =>
                    onSaveSettings({ ...settings, defaultPaymentMethod: method })
                  }
                >
                  {isDefault && <Check size={12} />}
                  <span>{method}</span>
                </button>
                {settings.paymentMethods.length > 1 && (
                  <button
                    type="button"
                    className="manage-chip-remove"
                    onClick={() => onRemovePaymentMethod(method)}
                    aria-label={`${method} 삭제`}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <form onSubmit={handleAddPaymentSubmit} className="setting-input-row top-gap">
          <input
            type="text"
            maxLength={25}
            placeholder="새 결제수단 추가 (예: 현대카드, 네이버페이)"
            value={newPayment}
            onChange={(e) => setNewPayment(e.target.value)}
          />
          <button type="submit" className="btn btn-primary btn-sm" disabled={!newPayment.trim()}>
            <Plus size={14} />
            <span>추가</span>
          </button>
        </form>
      </section>

      {/* Categories Management */}
      <section className="card">
        <div className="card-header">
          <div className="card-title-row">
            <Tag className="icon-accent" size={17} />
            <h2>카테고리 관리</h2>
          </div>
          <div className="type-toggle">
            <button
              type="button"
              className={`type-pill ${catTab === 'EXPENSE' ? 'active expense' : ''}`}
              onClick={() => setCatTab('EXPENSE')}
            >
              지출
            </button>
            <button
              type="button"
              className={`type-pill ${catTab === 'INCOME' ? 'active income' : ''}`}
              onClick={() => setCatTab('INCOME')}
            >
              수입
            </button>
          </div>
        </div>

        <div className="manage-chip-list">
          {activeCategories.map((cat) => (
            <div key={cat} className="manage-chip">
              <span className="manage-chip-label">{cat}</span>
              {activeCategories.length > 1 && (
                <button
                  type="button"
                  className="manage-chip-remove"
                  onClick={() => onRemoveCategory(catTab, cat)}
                  aria-label={`${cat} 삭제`}
                >
                  <X size={12} />
                </button>
              )}
            </div>
          ))}
        </div>

        <form onSubmit={handleAddCategorySubmit} className="setting-input-row top-gap">
          <input
            type="text"
            maxLength={25}
            placeholder={
              catTab === 'EXPENSE'
                ? '새 지출 카테고리 추가 (예: 반려동물, 구독)'
                : '새 수입 카테고리 추가 (예: 배당금, 중고판매)'
            }
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
          />
          <button type="submit" className="btn btn-primary btn-sm" disabled={!newCategory.trim()}>
            <Plus size={14} />
            <span>추가</span>
          </button>
        </form>
      </section>

      {/* Monthly Budget */}
      <section className="card">
        <div className="card-header">
          <div className="card-title-row">
            <Wallet className="icon-accent" size={17} />
            <h2>월 목표 예산</h2>
          </div>
          {settings.monthlyBudget > 0 && (
            <span className="badge-pill">{formatWon(settings.monthlyBudget)}</span>
          )}
        </div>

        <form onSubmit={handleBudgetSubmit} className="setting-form">
          <div className="setting-input-row">
            <input
              type="number"
              min={0}
              step={10000}
              placeholder="예: 1500000 (0이면 미설정)"
              value={budgetInput}
              onChange={(e) => setBudgetInput(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm">
              <Check size={14} />
              <span>저장</span>
            </button>
          </div>
          <div className="preset-row">
            {BUDGET_PRESETS.map((val) => (
              <button
                key={val}
                type="button"
                className="chip-btn"
                onClick={() => {
                  setBudgetInput(String(val));
                  onSaveSettings({ ...settings, monthlyBudget: val });
                }}
              >
                {val / 10_000}만원
              </button>
            ))}
          </div>
        </form>
      </section>

      {/* Display & Draft */}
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

      {/* Server & AI Usage Status */}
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
            <dt>오늘 사용 가능량 (앱 기준)</dt>
            <dd>
              {health
                ? `${health.dailyRemaining.toLocaleString('ko-KR')} / ${health.dailyLimit.toLocaleString('ko-KR')}회 (사용 ${health.dailyUsed}회)`
                : '-'}
            </dd>
          </div>
          <div>
            <dt>오늘 누적 토큰</dt>
            <dd>{health ? `${health.dailyTokens.toLocaleString('ko-KR')} tokens` : '-'}</dd>
          </div>
        </dl>
      </section>

      {/* App Info */}
      <section className="card app-info-card">
        <div className="setting-row">
          <div className="setting-row-info">
            <strong>AI-ledger</strong>
            <span>v0.5.0 · LLM 대화형 가계부</span>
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
