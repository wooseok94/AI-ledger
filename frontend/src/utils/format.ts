const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export function formatWon(amount: number): string {
  return `${amount.toLocaleString('ko-KR')}원`;
}

export function formatNumberInput(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '';
  const digits = String(value).replace(/[^\d]/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('ko-KR');
}

export function parseNumberInput(value: string): number {
  const digits = value.replace(/[^\d]/g, '');
  if (!digits) return 0;
  return Number(digits);
}

export function formatCompactWon(amount: number): string {
  if (amount >= 100_000_000) {
    const eok = Math.round((amount / 100_000_000) * 10) / 10;
    return `${Number.isInteger(eok) ? eok.toLocaleString('ko-KR') : eok.toFixed(1)}억`;
  }
  if (amount >= 10_000) {
    const man = Math.round((amount / 10_000) * 10) / 10;
    return `${
      Number.isInteger(man)
        ? man.toLocaleString('ko-KR')
        : man.toLocaleString('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
    }만`;
  }
  return amount.toLocaleString('ko-KR');
}

export function formatKoreanDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return isoDate;
  }
  const [year, month, day] = parts;
  const date = new Date(year, month - 1, day);
  const weekday = WEEKDAYS[date.getDay()];
  return `${month}월 ${day}일 (${weekday})`;
}

export function formatFullKoreanDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return isoDate;
  }
  const [year, month, day] = parts;
  const date = new Date(year, month - 1, day);
  const weekday = WEEKDAYS[date.getDay()];
  return `${year}년 ${month}월 ${day}일 (${weekday})`;
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d + deltaDays);
  const ny = date.getFullYear();
  const nm = String(date.getMonth() + 1).padStart(2, '0');
  const nd = String(date.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function getWeekBounds(isoDate: string): { start: string; end: string } {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const day = date.getDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = shiftIsoDate(isoDate, diffToMonday);
  const end = shiftIsoDate(start, 6);
  return { start, end };
}

export function formatWeekRange(isoDate: string): string {
  const { start, end } = getWeekBounds(isoDate);
  const [sy, sm, sd] = start.split('-').map(Number);
  const [ey, em, ed] = end.split('-').map(Number);
  if (sy !== ey) {
    return `${sy}.${sm}.${sd} ~ ${ey}.${em}.${ed}`;
  }
  return `${sm}월 ${sd}일 ~ ${em}월 ${ed}일`;
}

export function formatShortTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${m}/${d} ${hh}:${mm}`;
}
