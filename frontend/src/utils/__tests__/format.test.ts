import { describe, expect, it } from 'vitest';
import {
  formatCompactWon,
  formatNumberInput,
  formatWon,
  getWeekBounds,
  parseNumberInput,
  shiftIsoDate,
} from '../format';

describe('format utilities', () => {
  it('formats Korean currency and comma-separated inputs', () => {
    expect(formatWon(1250000)).toBe('1,250,000원');
    expect(formatNumberInput('1250000')).toBe('1,250,000');
    expect(parseNumberInput('1,250,000원')).toBe(1250000);
    expect(parseNumberInput('')).toBe(0);
  });

  it('formats compact Korean units with 1 decimal when fractional', () => {
    expect(formatCompactWon(42900)).toBe('4.3만');
    expect(formatCompactWon(300000)).toBe('30만');
    expect(formatCompactWon(150000000)).toBe('1.5억');
    expect(formatCompactWon(9500)).toBe('9,500');
  });

  it('computes Monday-Sunday week bounds accurately across month boundaries', () => {
    // 2026-12-24 is Thursday -> Mon 2026-12-21 ~ Sun 2026-12-27
    expect(getWeekBounds('2026-12-24')).toEqual({
      start: '2026-12-21',
      end: '2026-12-27',
    });
    // Sunday rolls back 6 days to Monday
    expect(getWeekBounds('2026-12-27')).toEqual({
      start: '2026-12-21',
      end: '2026-12-27',
    });
    expect(shiftIsoDate('2026-12-31', 1)).toBe('2027-01-01');
  });
});
