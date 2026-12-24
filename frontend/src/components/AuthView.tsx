import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Clock,
  KeyRound,
  LogIn,
  Sparkles,
  UserPlus,
  Wallet,
} from 'lucide-react';
import type { LoginPayload, SignupPayload } from '../types/ledger';

export interface SignupSubmitResult {
  error?: string;
  pendingApproval?: boolean;
  message?: string;
}

interface AuthViewProps {
  demoAccountAvailable: boolean;
  onLogin: (payload: LoginPayload) => Promise<string | null>;
  onSignup: (payload: SignupPayload) => Promise<SignupSubmitResult>;
}

export function AuthView({ demoAccountAvailable, onLogin, onSignup }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [name, setName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingNotice, setPendingNotice] = useState<{
    email: string;
    message: string;
  } | null>(null);

  const passwordMismatch =
    mode === 'signup' && passwordConfirm.length > 0 && password !== passwordConfirm;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (mode === 'signup') {
      if (password !== passwordConfirm) {
        setError('비밀번호와 비밀번호 확인이 일치하지 않습니다.');
        return;
      }
      setSubmitting(true);
      const result = await onSignup({
        email: email.trim(),
        password,
        name: name.trim(),
        inviteCode: inviteCode.trim() || undefined,
      });
      setSubmitting(false);

      if (result.error) {
        if (result.error.includes('승인 대기')) {
          setPendingNotice({
            email: email.trim(),
            message: result.error,
          });
        } else {
          setError(result.error);
        }
        return;
      }

      if (result.pendingApproval) {
        setPendingNotice({
          email: email.trim(),
          message:
            result.message ??
            '가입 신청이 완료되었습니다. 관리자 승인 후 로그인할 수 있습니다.',
        });
        setPassword('');
        setPasswordConfirm('');
      }
      return;
    }

    setSubmitting(true);
    const errMsg = await onLogin({ email: email.trim(), password });
    setSubmitting(false);
    if (errMsg) {
      setError(errMsg);
    }
  }

  async function handleDemoLogin() {
    setError(null);
    setSubmitting(true);
    const errMsg = await onLogin({ email: 'demo@ailedger.com', password: 'demo1234' });
    setSubmitting(false);
    if (errMsg) {
      setError(errMsg);
    }
  }

  if (pendingNotice) {
    return (
      <div className="auth-shell">
        <div className="auth-card auth-pending-card">
          <div className="auth-pending-icon">
            <Clock size={26} />
          </div>
          <h2>가입 승인 대기 중</h2>
          <p className="auth-pending-msg">{pendingNotice.message}</p>
          <div className="auth-pending-email">{pendingNotice.email}</div>
          <p className="auth-pending-sub">
            관리자가 앱의 <strong>더보기 → 회원 승인 관리</strong>에서 승인하면 바로 로그인하실 수
            있습니다.
          </p>
          <button
            type="button"
            className="btn btn-primary auth-submit-btn"
            onClick={() => {
              setPendingNotice(null);
              setMode('login');
              setError(null);
            }}
          >
            <LogIn size={16} />
            <span>로그인 화면으로 돌아가기</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="brand-icon auth-brand-icon">
            <Wallet size={24} />
          </span>
          <h1>AI-ledger</h1>
          <p>LLM 대화형 공유 가계부</p>
        </div>

        <div className="segmented-control two-col" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`seg-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError(null);
            }}
          >
            로그인
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            className={`seg-btn ${mode === 'signup' ? 'active' : ''}`}
            onClick={() => {
              setMode('signup');
              setError(null);
            }}
          >
            회원가입
          </button>
        </div>

        {error && (
          <div className="banner error top-gap" role="alert">
            <AlertCircle size={15} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="auth-form">
          {mode === 'signup' && (
            <label className="field">
              <span>표시 이름 (닉네임)</span>
              <input
                type="text"
                required
                maxLength={40}
                placeholder="예: 우석"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
          )}

          <label className="field">
            <span>이메일</span>
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label className="field">
            <span>비밀번호</span>
            <input
              type="password"
              required
              minLength={6}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              placeholder={mode === 'signup' ? '6자 이상 입력' : '비밀번호 입력'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {mode === 'signup' && (
            <label className="field">
              <span>비밀번호 확인</span>
              <input
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                placeholder="비밀번호를 한 번 더 입력"
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
              />
              {passwordMismatch && (
                <small className="field-hint-error">비밀번호가 일치하지 않습니다.</small>
              )}
            </label>
          )}

          {mode === 'signup' && (
            <label className="field">
              <span>공유 가계부 초대 코드 (선택)</span>
              <div className="input-with-inner-btn">
                <input
                  type="text"
                  maxLength={16}
                  placeholder="초대 코드가 있으면 입력 (승인 시 자동 합류)"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                />
                <span className="inner-static-icon">
                  <KeyRound size={14} />
                </span>
              </div>
            </label>
          )}

          <button
            type="submit"
            className="btn btn-primary auth-submit-btn"
            disabled={submitting || passwordMismatch}
          >
            {mode === 'login' ? <LogIn size={16} /> : <UserPlus size={16} />}
            <span>
              {submitting ? '처리 중...' : mode === 'login' ? '로그인' : '가입 신청하기'}
            </span>
          </button>
        </form>

        {demoAccountAvailable && mode === 'login' && (
          <div className="auth-demo-box">
            <button
              type="button"
              className="btn btn-secondary auth-demo-btn"
              disabled={submitting}
              onClick={() => void handleDemoLogin()}
            >
              <Sparkles size={15} />
              <span>로컬 데모 계정으로 바로 체험 (demo@ailedger.com)</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
