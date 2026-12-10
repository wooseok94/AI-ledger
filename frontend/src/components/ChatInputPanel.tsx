import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { Loader2, Send, Sparkles } from 'lucide-react';

interface ChatInputPanelProps {
  loading: boolean;
  onParse: (message: string) => Promise<void>;
}

const EXAMPLE_PROMPTS = [
  '오늘 점심 김치찌개 11,000원, 카페 아메리카노 4,500원 카드로 썼어',
  '어제 마트에서 장보고 4만3천원 현대카드 결제',
  '오늘 월급 300만원 계좌이체 입금, 통신비 55,000원 자동이체',
];

export function ChatInputPanel({ loading, onParse }: ChatInputPanelProps) {
  const [message, setMessage] = useState('');

  async function submit() {
    const trimmed = message.trim();
    if (!trimmed || loading) return;
    await onParse(trimmed);
    setMessage('');
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void submit();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void submit();
    }
  }

  return (
    <section className="card chat-card" aria-label="대화형 입력">
      <div className="card-header">
        <div className="card-title-row">
          <Sparkles className="icon-accent" size={18} />
          <h2>말하듯 가계부 입력</h2>
        </div>
        <span className="hint-text">Enter로 분석 · Shift+Enter 줄바꿈</span>
      </div>

      <form onSubmit={handleSubmit} className="chat-form">
        <textarea
          className="chat-textarea"
          rows={2}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="예: 오늘 점심 김치찌개 만천원, 커피 4500원 카드로 결제했어"
          disabled={loading}
          maxLength={500}
        />
        <div className="chat-actions">
          <span className="char-count">{message.length}/500</span>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading || message.trim().length === 0}
          >
            {loading ? (
              <>
                <Loader2 className="spin" size={16} />
                <span>AI 분석 중...</span>
              </>
            ) : (
              <>
                <Send size={15} />
                <span>AI 분석하기</span>
              </>
            )}
          </button>
        </div>
      </form>

      <div className="example-row" aria-label="빠른 입력 예시">
        <span className="example-label">예시:</span>
        {EXAMPLE_PROMPTS.map((sample) => (
          <button
            key={sample}
            type="button"
            className="chip-btn"
            disabled={loading}
            onClick={() => setMessage(sample)}
          >
            {sample}
          </button>
        ))}
      </div>
    </section>
  );
}
