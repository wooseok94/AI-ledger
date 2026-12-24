import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  EMPTY_DRAFT,
  loadComposerDraft,
  loadInputHistory,
  loadSettings,
  saveComposerDraft,
  saveInputHistory,
  saveSettings,
} from '../storage';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (k: string) => store.get(k) ?? null,
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    removeItem: (k: string) => {
      store.delete(k);
    },
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };
}

describe('user & book scoped storage isolation', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: createMemoryStorage(),
      configurable: true,
    });
  });

  it('isolates drafts, history, and settings across different users and books', () => {
    saveComposerDraft({ message: 'User A secret draft', rawInput: '', entries: null }, 1, 10);
    saveInputHistory(
      [
        {
          id: 'h1',
          createdAt: '2026-12-24T00:00:00Z',
          rawInput: '점심 12000원',
          entryCount: 1,
          totalExpense: 12000,
          totalIncome: 0,
          itemsSummary: ['점심 12,000원'],
        },
      ],
      1,
      10
    );
    saveSettings({ ...DEFAULT_SETTINGS, budgetMode: 'WEEKLY' }, 1, 10);

    // User 1 Book 10 reads its own data
    expect(loadComposerDraft(1, 10).message).toBe('User A secret draft');
    expect(loadInputHistory(1, 10)).toHaveLength(1);
    expect(loadSettings(1, 10).budgetMode).toBe('WEEKLY');

    // User 2 Book 20 MUST NOT see User 1's drafts/history/settings
    expect(loadComposerDraft(2, 20)).toEqual(EMPTY_DRAFT);
    expect(loadInputHistory(2, 20)).toEqual([]);
    expect(loadSettings(2, 20).budgetMode).toBe('MONTHLY');

    // User 1 switching to Book 11 MUST NOT leak Book 10's draft/history
    expect(loadComposerDraft(1, 11)).toEqual(EMPTY_DRAFT);
    expect(loadInputHistory(1, 11)).toEqual([]);
  });
});
