import { X } from 'lucide-react';
import { SubHeader } from '../ui/SubHeader';
import type { InputHistoryItem } from '../../types/ledger';
import { formatShortTimestamp, formatWon } from '../../utils/format';

interface InputHistorySectionProps {
  inputHistory: InputHistoryItem[];
  onBack: () => void;
  onReuseHistory: (rawInput: string) => void;
  onDeleteHistoryItem: (id: string) => void;
  onClearHistory: () => void;
}

export function InputHistorySection({
  inputHistory,
  onBack,
  onReuseHistory,
  onDeleteHistoryItem,
  onClearHistory,
}: InputHistorySectionProps) {
  return (
    <div className="settings-stack">
      <SubHeader title="입력 기록" onBack={onBack} />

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
                  <span className="history-time">{formatShortTimestamp(item.createdAt)}</span>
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
