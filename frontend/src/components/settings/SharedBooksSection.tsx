import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, Copy, KeyRound, Pencil, Plus, RefreshCw, Users } from 'lucide-react';
import { SubHeader } from '../ui/SubHeader';
import type { LedgerBook, UserProfile } from '../../types/ledger';

interface SharedBooksSectionProps {
  currentUser: UserProfile;
  books: LedgerBook[];
  onBack: () => void;
  onCreateBook: (name: string) => Promise<boolean>;
  onJoinBook: (inviteCode: string) => Promise<boolean>;
  onActivateBook: (bookId: number) => Promise<boolean>;
  onRenameBook: (bookId: number, name: string) => Promise<boolean>;
  onRegenerateInvite: (bookId: number) => Promise<boolean>;
}

export function SharedBooksSection({
  currentUser,
  books,
  onBack,
  onCreateBook,
  onJoinBook,
  onActivateBook,
  onRenameBook,
  onRegenerateInvite,
}: SharedBooksSectionProps) {
  const [newBookName, setNewBookName] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [renamingBookId, setRenamingBookId] = useState<number | null>(null);
  const [renameBookValue, setRenameBookValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const activeBook = books.find((b) => b.active) ?? books[0] ?? null;

  async function handleCopyInvite(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      setCopiedCode(true);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedCode(false);
        copyTimerRef.current = null;
      }, 2000);
    } catch {
      // clipboard fallback ignored
    }
  }

  async function handleJoinSubmit(e: FormEvent) {
    e.preventDefault();
    const code = joinCodeInput.trim().toUpperCase();
    if (!code) return;
    setBusy(true);
    const ok = await onJoinBook(code);
    setBusy(false);
    if (ok) setJoinCodeInput('');
  }

  async function handleCreateSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = newBookName.trim();
    if (!trimmed) return;
    setBusy(true);
    const ok = await onCreateBook(trimmed);
    setBusy(false);
    if (ok) setNewBookName('');
  }

  async function handleRenameSubmit(bookId: number) {
    const trimmed = renameBookValue.trim();
    if (!trimmed) return;
    setBusy(true);
    const ok = await onRenameBook(bookId, trimmed);
    setBusy(false);
    if (ok) setRenamingBookId(null);
  }

  return (
    <div className="settings-stack">
      <SubHeader title="공유 가계부" onBack={onBack} />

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
                disabled={busy}
                onClick={() => void handleRenameSubmit(activeBook.id)}
              >
                <Check size={14} /> 저장
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={busy}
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
                  disabled={busy}
                  title="새 초대 코드 재발급"
                  onClick={async () => {
                    setBusy(true);
                    await onRegenerateInvite(activeBook.id);
                    setBusy(false);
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
                      {m.userId === currentUser.id ? ' (나)' : ''}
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
                disabled={busy || book.active}
                onClick={async () => {
                  setBusy(true);
                  await onActivateBook(book.id);
                  setBusy(false);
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
            disabled={busy || !joinCodeInput.trim()}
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
            disabled={busy || !newBookName.trim()}
          >
            <Plus size={14} /> 생성
          </button>
        </form>
      </section>
    </div>
  );
}
