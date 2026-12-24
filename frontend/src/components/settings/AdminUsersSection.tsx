import { useState } from 'react';
import { RefreshCw, ShieldCheck, Trash2, UserCheck, UserX } from 'lucide-react';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { SubHeader } from '../ui/SubHeader';
import type { AdminUserItem, UserProfile, UserStatus } from '../../types/ledger';
import { formatShortTimestamp } from '../../utils/format';

interface AdminUsersSectionProps {
  currentUser: UserProfile;
  adminUsers: AdminUserItem[];
  loading: boolean;
  onBack: () => void;
  onRefresh: () => Promise<void>;
  onApprove: (id: number) => Promise<void>;
  onReject: (id: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export function AdminUsersSection({
  currentUser,
  adminUsers,
  loading,
  onBack,
  onRefresh,
  onApprove,
  onReject,
  onDelete,
}: AdminUsersSectionProps) {
  const [statusTab, setStatusTab] = useState<UserStatus>('PENDING');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminUserItem | null>(null);

  const pendingUsers = adminUsers.filter((u) => u.status === 'PENDING');
  const approvedUsers = adminUsers.filter((u) => u.status === 'APPROVED');
  const rejectedUsers = adminUsers.filter((u) => u.status === 'REJECTED');
  const visibleUsers =
    statusTab === 'PENDING'
      ? pendingUsers
      : statusTab === 'APPROVED'
        ? approvedUsers
        : rejectedUsers;

  return (
    <div className="settings-stack">
      <SubHeader title="회원 승인 관리" onBack={onBack} />

      <section className="card">
        <div className="card-header">
          <div className="card-title-row">
            <ShieldCheck className="icon-accent" size={17} />
            <h2>가입 승인 관리</h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={() => void onRefresh()}
            disabled={loading}
            aria-label="회원 목록 새로고침"
          >
            <RefreshCw size={15} className={loading ? 'spin' : ''} />
          </button>
        </div>

        <div className="segmented-control three-col" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={statusTab === 'PENDING'}
            className={`seg-btn ${statusTab === 'PENDING' ? 'active' : ''}`}
            onClick={() => setStatusTab('PENDING')}
          >
            승인 대기 ({pendingUsers.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={statusTab === 'APPROVED'}
            className={`seg-btn ${statusTab === 'APPROVED' ? 'active' : ''}`}
            onClick={() => setStatusTab('APPROVED')}
          >
            승인됨 ({approvedUsers.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={statusTab === 'REJECTED'}
            className={`seg-btn ${statusTab === 'REJECTED' ? 'active' : ''}`}
            onClick={() => setStatusTab('REJECTED')}
          >
            거절됨 ({rejectedUsers.length})
          </button>
        </div>

        {loading && adminUsers.length === 0 ? (
          <div className="empty-compact top-gap">회원 목록을 불러오는 중...</div>
        ) : visibleUsers.length === 0 ? (
          <div className="empty-compact top-gap">
            {statusTab === 'PENDING'
              ? '승인 대기 중인 회원이 없습니다.'
              : statusTab === 'APPROVED'
                ? '승인된 회원이 없습니다.'
                : '거절/차단된 회원이 없습니다.'}
          </div>
        ) : (
          <ul className="admin-user-list top-gap">
            {visibleUsers.map((target) => {
              const isSelf = target.id === currentUser.id;
              const busy = busyId === target.id;
              return (
                <li key={target.id} className="admin-user-card">
                  <div className="admin-user-main">
                    <div className="admin-user-top">
                      <strong>
                        {target.name}
                        {isSelf ? ' (나)' : ''}
                      </strong>
                      {target.role === 'ADMIN' && <span className="role-badge owner">관리자</span>}
                      <span className={`status-badge ${target.status.toLowerCase()}`}>
                        {target.status === 'PENDING'
                          ? '대기 중'
                          : target.status === 'APPROVED'
                            ? '승인됨'
                            : '거절됨'}
                      </span>
                    </div>
                    <span className="admin-user-email">{target.email}</span>
                    <div className="admin-user-meta">
                      <span>신청일: {formatShortTimestamp(target.createdAt)}</span>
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
                            setBusyId(target.id);
                            await onApprove(target.id);
                            setBusyId(null);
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
                            setBusyId(target.id);
                            await onReject(target.id);
                            setBusyId(null);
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
                          onClick={() => setDeleteTarget(target)}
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

      <ConfirmDialog
        open={deleteTarget !== null}
        title="신청 계정 삭제"
        subtitle={deleteTarget ? `${deleteTarget.name} (${deleteTarget.email})` : undefined}
        description="이 계정을 영구 삭제합니다. 해당 사용자만 속해 있던 개인 가계부도 함께 정리됩니다."
        confirmLabel="영구 삭제"
        variant="danger"
        busy={deleteTarget !== null && busyId === deleteTarget.id}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          const id = deleteTarget.id;
          setBusyId(id);
          await onDelete(id);
          setBusyId(null);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
