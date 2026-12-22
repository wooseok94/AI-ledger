import { useState, type FormEvent } from 'react';
import {
  Check,
  ExternalLink,
  Moon,
  RefreshCw,
  Server,
  Sun,
  Trash2,
  Wallet,
} from 'lucide-react';
import type { AppSettings, HealthStatus } from '../types/ledger';
import { formatWon } from '../utils/format';

interface SettingsViewProps {
  settings: AppSettings;
  health: HealthStatus | null;
  checkingHealth: boolean;
  hasDraft: boolean;
  onSaveSettings: (next: AppSettings) => void;
  onRefreshHealth: () => void;
  onClearDraft: () => void;
}

const BUDGET_PRESETS = [1_000_000, 1_500_000, 2_000_000, 3_000_000];
const PAYMENT_PRESETS = ['카드', '현대카드', '신한카드', '현금', '계좌이체'];

export function SettingsView({
  settings,
  health,
  checkingHealth,
  hasDraft,
  onSaveSettings,
  onRefreshHealth,
  onClearDraft,
}: SettingsViewProps) {
  const [budgetInput, setBudgetInput] = useState(
    settings.monthlyBudget > 0 ? String(settings.monthlyBudget) : ''
  );
  const [paymentInput, setPaymentInput] = useState(settings.defaultPaymentMethod);

  function handleBudgetSubmit(e: FormEvent) {
    e.preventDefault();
    const numeric = Number(budgetInput.replace(/[^\d]/g, '')) || 0;
    onSaveSettings({
      ...settings,
      monthlyBudget: numeric,
    });
  }

  function handlePaymentSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = paymentInput.trim() || '카드';
    setPaymentInput(trimmed);
    onSaveSettings({
      ...settings,
      defaultPaymentMethod: trimmed,
    });
  }

  return (
    <div className="settings-stack">
      <header className="section-title-block">
        <h2>더보기 · 설정</h2>
        <p>가계부 예산, 화면 테마, 서버 연결 상태를 관리합니다.</p>
      </header>

      {/* Monthly Budget */}
      <section className="card">
        <div className="card-header">
          <div className="card-title-row">
            <Wallet className="icon-accent" size={18} />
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

      {/* Default Payment Method */}
      <section className="card">
        <div className="card-header">
          <h2>기본 결제수단</h2>
          <span className="hint-text">수동 항목 추가 시 적용</span>
        </div>

        <form onSubmit={handlePaymentSubmit} className="setting-form">
          <div className="setting-input-row">
            <input
              type="text"
              maxLength={30}
              placeholder="예: 카드, 현대카드"
              value={paymentInput}
              onChange={(e) => setPaymentInput(e.target.value)}
            />
            <button type="submit" className="btn btn-secondary btn-sm">
              저장
            </button>
          </div>
          <div className="preset-row">
            {PAYMENT_PRESETS.map((method) => (
              <button
                key={method}
                type="button"
                className={`chip-btn ${settings.defaultPaymentMethod === method ? 'active' : ''}`}
                onClick={() => {
                  setPaymentInput(method);
                  onSaveSettings({ ...settings, defaultPaymentMethod: method });
                }}
              >
                {method}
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

      {/* Server & AI Status */}
      <section className="card">
        <div className="card-header">
          <div className="card-title-row">
            <Server className="icon-accent" size={17} />
            <h2>서버 &amp; AI 연결 상태</h2>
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
            <dt>LLM 모델</dt>
            <dd>{health?.geminiModel ?? '-'}</dd>
          </div>
          <div>
            <dt>Gemini API 키</dt>
            <dd>{health ? (health.geminiConfigured ? '설정됨' : '미설정') : '-'}</dd>
          </div>
        </dl>
      </section>

      {/* App Info */}
      <section className="card app-info-card">
        <div className="setting-row">
          <div className="setting-row-info">
            <strong>AI-ledger</strong>
            <span>v0.4.0 · LLM 대화형 가계부</span>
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
