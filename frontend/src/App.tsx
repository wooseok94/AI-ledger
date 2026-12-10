import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Wallet } from 'lucide-react';
import { ledgerApi } from './api/ledgerApi';
import { ChatInputPanel } from './components/ChatInputPanel';
import { EntryList } from './components/EntryList';
import { MonthlySummaryCard } from './components/MonthlySummaryCard';
import { ParsedDraftList } from './components/ParsedDraftList';
import type {
  HealthStatus,
  LedgerEntry,
  MonthlySummary,
  ParsedLedgerEntry,
  UpdateLedgerEntryPayload,
} from './types/ledger';
import { getTodayIso } from './utils/format';

export default function App() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [loadingMonth, setLoadingMonth] = useState(true);

  const [parsing, setParsing] = useState(false);
  const [savingDrafts, setSavingDrafts] = useState(false);
  const [draftRawInput, setDraftRawInput] = useState('');
  const [drafts, setDrafts] = useState<ParsedLedgerEntry[] | null>(null);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  const loadMonthData = useCallback(async (targetYear: number, targetMonth: number) => {
    setLoadingMonth(true);
    setErrorMessage(null);
    try {
      const [fetchedEntries, fetchedSummary] = await Promise.all([
        ledgerApi.getEntries(targetYear, targetMonth),
        ledgerApi.getSummary(targetYear, targetMonth),
      ]);
      setEntries(fetchedEntries);
      setSummary(fetchedSummary);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : '백엔드 서버에 연결할 수 없습니다. Spring Boot 서버(8080)가 실행 중인지 확인해 주세요.'
      );
    } finally {
      setLoadingMonth(false);
    }
  }, []);

  useEffect(() => {
    ledgerApi
      .getHealth()
      .then(setHealth)
      .catch(() => setHealth(null));
  }, []);

  useEffect(() => {
    void loadMonthData(year, month);
  }, [year, month, loadMonthData]);

  function handlePrevMonth() {
    if (month === 1) {
      setYear((y) => y - 1);
      setMonth(12);
    } else {
      setMonth((m) => m - 1);
    }
  }

  function handleNextMonth() {
    if (month === 12) {
      setYear((y) => y + 1);
      setMonth(1);
    } else {
      setMonth((m) => m + 1);
    }
  }

  async function handleParse(message: string) {
    setParsing(true);
    setErrorMessage(null);
    try {
      const result = await ledgerApi.parseMessage(message, getTodayIso());
      setDraftRawInput(result.rawInput);
      setDrafts(result.entries);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'AI 파싱 요청에 실패했습니다.');
    } finally {
      setParsing(false);
    }
  }

  async function handleSaveDrafts() {
    if (!drafts || drafts.length === 0) return;
    setSavingDrafts(true);
    setErrorMessage(null);
    try {
      const saved = await ledgerApi.createEntries(draftRawInput, drafts);
      setDrafts(null);
      setDraftRawInput('');

      // 저장된 첫 항목의 월로 자동 이동 또는 현재 월 새로고침
      const firstDate = saved[0]?.transactionDate;
      if (firstDate) {
        const [y, m] = firstDate.split('-').map(Number);
        if (y && m && (y !== year || m !== month)) {
          setYear(y);
          setMonth(m);
        } else {
          await loadMonthData(year, month);
        }
      } else {
        await loadMonthData(year, month);
      }

      showToast(`${saved.length}건의 거래 내역이 저장되었습니다.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '거래 내역 저장에 실패했습니다.');
    } finally {
      setSavingDrafts(false);
    }
  }

  async function handleUpdateEntry(id: number, payload: UpdateLedgerEntryPayload) {
    setErrorMessage(null);
    try {
      await ledgerApi.updateEntry(id, payload);
      await loadMonthData(year, month);
      showToast('거래 내역을 수정했습니다.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '수정에 실패했습니다.');
    }
  }

  async function handleDeleteEntry(id: number) {
    setErrorMessage(null);
    try {
      await ledgerApi.deleteEntry(id);
      await loadMonthData(year, month);
      showToast('거래 내역을 삭제했습니다.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '삭제에 실패했습니다.');
    }
  }

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="top-bar-inner">
          <div className="brand">
            <span className="brand-icon">
              <Wallet size={18} />
            </span>
            <div>
              <h1>AI-ledger</h1>
              <p>LLM 대화형 가계부</p>
            </div>
          </div>

          <div
            className={`status-pill ${health?.status === 'UP' ? 'online' : 'offline'}`}
            title={health ? `Model: ${health.geminiModel}` : '백엔드 서버 미연결'}
          >
            <span className="status-dot" />
            <span>
              {health?.status === 'UP'
                ? `${health.geminiModel}`
                : 'API 연결 대기'}
            </span>
          </div>
        </div>
      </header>

      <main className="main-container">
        {errorMessage && (
          <div className="banner error" role="alert">
            <AlertCircle size={16} />
            <span>{errorMessage}</span>
          </div>
        )}

        {toastMessage && (
          <div className="banner success" role="status">
            <CheckCircle2 size={16} />
            <span>{toastMessage}</span>
          </div>
        )}

        <ChatInputPanel loading={parsing} onParse={handleParse} />

        {drafts !== null && (
          <ParsedDraftList
            rawInput={draftRawInput}
            drafts={drafts}
            saving={savingDrafts}
            onChange={setDrafts}
            onSave={handleSaveDrafts}
            onCancel={() => {
              setDrafts(null);
              setDraftRawInput('');
            }}
          />
        )}

        <MonthlySummaryCard
          year={year}
          month={month}
          summary={summary}
          loading={loadingMonth}
          onPrevMonth={handlePrevMonth}
          onNextMonth={handleNextMonth}
        />

        <EntryList
          entries={entries}
          loading={loadingMonth}
          onUpdate={handleUpdateEntry}
          onDelete={handleDeleteEntry}
        />
      </main>
    </div>
  );
}
