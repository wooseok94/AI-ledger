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

function makeBudgetMapKey(period: StatsPeriod, periodKey: string): string {
  return `${period}:${periodKey}`;
}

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

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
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
