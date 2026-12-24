import { describe, expect, it } from 'vitest';
import {
  buildMonthCalendarWeeks,
  getPeriodKeyFromSelection,
  getWeekDateKeys,
  roundByUnit,
} from '../budget';

describe('budget utilities', () => {
  it('rounds amounts cleanly by selected rounding unit', () => {
    expect(roundByUnit(42857, 1000)).toBe(43000);
    expect(roundByUnit(42857, 100)).toBe(42900);
    expect(roundByUnit(42857, 10)).toBe(42860);
    expect(roundByUnit(0, 1000)).toBe(0);
  });

  it('builds 7-day week keys and month calendar grids starting on Monday', () => {
    const days = getWeekDateKeys('2026-12-21');
    expect(days).toHaveLength(7);
    expect(days[0]).toBe('2026-12-21');
    expect(days[6]).toBe('2026-12-27');

    const weeks = buildMonthCalendarWeeks(2026, 12);
    expect(weeks.length).toBeGreaterThanOrEqual(4);
    expect(weeks.every((row) => row.length === 7)).toBe(true);
  });

  it('resolves period keys consistently across all 4 periods', () => {
    expect(getPeriodKeyFromSelection('DAILY', '2026-12-24', 2026, 12)).toBe('2026-12-24');
    expect(getPeriodKeyFromSelection('WEEKLY', '2026-12-24', 2026, 12)).toBe('2026-12-21');
    expect(getPeriodKeyFromSelection('MONTHLY', '2026-12-24', 2026, 12)).toBe('2026-12');
    expect(getPeriodKeyFromSelection('YEARLY', '2026-12-24', 2026, 12)).toBe('2026');
  });
});
