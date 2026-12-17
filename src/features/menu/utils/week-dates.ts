import type { DayIndex } from '@/types/week'

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'] as const

const pad = (n: number) => String(n).padStart(2, '0')

function parse(date: string): number {
  const [y, m, d] = date.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}

function format(ms: number): string {
  const d = new Date(ms)
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

/** 今の週の月曜（YYYY-MM-DD）。端末の日付で数える。日曜は前の月曜から始まった週に入る */
export function thisWeekStart(today: Date): string {
  const sinceMonday = (today.getDay() + 6) % 7
  return addDays(todayString(today), -sinceMonday)
}

/** 端末の日付（YYYY-MM-DD） */
export function todayString(today: Date): string {
  return format(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()))
}

/** 今の週の次の月曜（YYYY-MM-DD）。端末の日付で数える。月曜なら翌週の月曜 */
export function nextWeekStart(today: Date): string {
  return addDays(thisWeekStart(today), 7)
}

export function addDays(date: string, n: number): string {
  return format(parse(date) + n * 86_400_000)
}

/** 例: 12/21（月） */
export function dayLabel(date: string): string {
  const d = new Date(parse(date))
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}（${WEEKDAYS[d.getUTCDay()]}）`
}

export const DAY_INDEXES: readonly DayIndex[] = [0, 1, 2, 3, 4, 5, 6]

/** 前の日（-1）か次の日（1）。週の外なら undefined */
export function neighborDay(index: DayIndex, offset: -1 | 1): DayIndex | undefined {
  return DAY_INDEXES[index + offset]
}
