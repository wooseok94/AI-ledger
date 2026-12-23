import type {
  BudgetRecord,
  CategoryBudgetRecord,
  RoundingUnit,
  StatsPeriod,
} from '../types/ledger';
import { getWeekBounds, shiftIsoDate } from './format';

export type BudgetMap = Record<string, number>;
/** Keyed by `${period}:${periodKey}` -> Record<category, amount> */
export type CategoryBudgetMap = Record<string, Record<string, number>>;

export function categoryBudgetsToMap(records: CategoryBudgetRecord[]): CategoryBudgetMap {
  const map: CategoryBudgetMap = {};
  for (const rec of records) {
    if (rec.amount > 0) {
      const key = makeBudgetMapKey(rec.period, rec.periodKey);
      if (!map[key]) map[key] = {};
      map[key][rec.category] = rec.amount;
    }
  }
  return map;
}

export function getCategoryBudgetsForPeriod(
  map: CategoryBudgetMap,
  period: StatsPeriod,
  periodKey: string
): Record<string, number> {
  return map[makeBudgetMapKey(period, periodKey)] ?? {};
}

/**
 * Resolves the owning calendar month (YYYY-MM) for a given week Monday (ISO Thursday rule).
 */
export function getOwningYearMonthForWeek(mondayIso: string): {
  year: number;
  month: number;
  key: string;
} {
  const thursday = shiftIsoDate(mondayIso, 3);
  const [year, month] = thursday.split('-').map(Number);
  return { year, month, key: formatYearMonthKey(year, month) };
}

export function makeBudgetMapKey(period: StatsPeriod, periodKey: string): string {
  return `${period}:${periodKey}`;
}

export function budgetsToMap(records: BudgetRecord[]): BudgetMap {
  const map: BudgetMap = {};
  for (const rec of records) {
    if (rec.amount > 0) {
      map[makeBudgetMapKey(rec.period, rec.periodKey)] = rec.amount;
    }
  }
  return map;
}

export function getBudgetAmount(
  map: BudgetMap,
  period: StatsPeriod,
  periodKey: string
): number {
  return map[makeBudgetMapKey(period, periodKey)] ?? 0;
}

export function getPeriodKeyFromSelection(
  period: StatsPeriod,
  selectedDate: string,
  selectedYear: number,
  selectedMonth: number
): string {
  if (period === 'DAILY') return selectedDate;
  if (period === 'WEEKLY') return getWeekBounds(selectedDate).start;
  if (period === 'MONTHLY') {
    return `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`;
  }
  return String(selectedYear);
}

export function formatYearMonthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

export function getPreviousYearMonthKey(year: number, month: number): {
  year: number;
  month: number;
  key: string;
} {
  if (month === 1) {
    return { year: year - 1, month: 12, key: formatYearMonthKey(year - 1, 12) };
  }
  return { year, month: month - 1, key: formatYearMonthKey(year, month - 1) };
}

export function roundByUnit(value: number, unit: RoundingUnit): number {
  if (value <= 0) return 0;
  return Math.round(value / unit) * unit;
}

export function getWeekDateKeys(mondayIso: string): string[] {
  const days: string[] = [];
  for (let i = 0; i < 7; i += 1) {
    days.push(shiftIsoDate(mondayIso, i));
  }
  return days;
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function getMonthDateKeys(year: number, month: number): string[] {
  const count = getDaysInMonth(year, month);
  const ym = formatYearMonthKey(year, month);
  const keys: string[] = [];
  for (let d = 1; d <= count; d += 1) {
    keys.push(`${ym}-${String(d).padStart(2, '0')}`);
  }
  return keys;
}

/**
 * Returns the Monday ISO keys of weeks belonging to the given year/month
 * (ISO rule: a week Mon-Sun belongs to the month containing its Thursday).
 */
export function getMonthWeekMondayKeys(year: number, month: number): string[] {
  const firstDayIso = `${formatYearMonthKey(year, month)}-01`;
  const lastDay = getDaysInMonth(year, month);
  const lastDayIso = `${formatYearMonthKey(year, month)}-${String(lastDay).padStart(2, '0')}`;

  const firstMonday = getWeekBounds(firstDayIso).start;
  const lastMonday = getWeekBounds(lastDayIso).start;

  const mondays: string[] = [];
  let cursor = firstMonday;
  while (cursor <= lastMonday) {
    const thursday = shiftIsoDate(cursor, 3);
    const [ty, tm] = thursday.split('-').map(Number);
    if (ty === year && tm === month) {
      mondays.push(cursor);
    }
    cursor = shiftIsoDate(cursor, 7);
  }
  return mondays;
}

export interface CalendarCell {
  iso: string;
  day: number;
  inMonth: boolean;
  weekMondayIso: string;
}

export function buildMonthCalendarWeeks(year: number, month: number): CalendarCell[][] {
  const firstDayIso = `${formatYearMonthKey(year, month)}-01`;
  const lastDay = getDaysInMonth(year, month);
  const lastDayIso = `${formatYearMonthKey(year, month)}-${String(lastDay).padStart(2, '0')}`;

  const startMonday = getWeekBounds(firstDayIso).start;
  const endSunday = getWeekBounds(lastDayIso).end;

  const weeks: CalendarCell[][] = [];
  let cursor = startMonday;
  while (cursor <= endSunday) {
    const weekMondayIso = cursor;
    const row: CalendarCell[] = [];
    for (let i = 0; i < 7; i += 1) {
      const iso = shiftIsoDate(cursor, i);
      const [cy, cm, cd] = iso.split('-').map(Number);
      row.push({
        iso,
        day: cd,
        inMonth: cy === year && cm === month,
        weekMondayIso,
      });
    }
    weeks.push(row);
    cursor = shiftIsoDate(cursor, 7);
  }
  return weeks;
}
