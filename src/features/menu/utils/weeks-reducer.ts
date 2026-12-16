import type { DayIndex, DaySlot, WeekPlan } from '@/types/week'

export type WeekAction =
  | { type: 'draft'; weekStart: string; days: DaySlot[] }
  | { type: 'setDay'; weekStart: string; index: DayIndex; slot: DaySlot }
  | { type: 'swapDays'; weekStart: string; from: DayIndex; to: DayIndex }
  | { type: 'confirm'; weekStart: string; confirmedAt: string }
  | { type: 'reopen'; weekStart: string }

function put(weeks: WeekPlan[], plan: WeekPlan): WeekPlan[] {
  return weeks.some((w) => w.weekStart === plan.weekStart)
    ? weeks.map((w) => (w.weekStart === plan.weekStart ? plan : w))
    : [...weeks, plan]
}

// 該当する週がなければ何もしない
function edit(weeks: WeekPlan[], weekStart: string, change: (w: WeekPlan) => WeekPlan): WeekPlan[] {
  return weeks.map((w) => (w.weekStart === weekStart ? change(w) : w))
}

export function weeksReducer(weeks: WeekPlan[], action: WeekAction): WeekPlan[] {
  switch (action.type) {
    case 'draft':
      return put(weeks, { status: 'draft', weekStart: action.weekStart, days: action.days })
    case 'setDay':
      return edit(weeks, action.weekStart, (w) =>
        w.status === 'draft' ? { ...w, days: w.days.map((d, i) => (i === action.index ? action.slot : d)) } : w,
      )
    case 'swapDays':
      return edit(weeks, action.weekStart, (w) => {
        if (w.status !== 'draft' || action.from === action.to) return w
        const days = w.days.slice()
        days[action.from] = w.days[action.to]
        days[action.to] = w.days[action.from]
        return { ...w, days }
      })
    case 'confirm':
      return edit(weeks, action.weekStart, (w) =>
        w.status === 'draft'
          ? { status: 'confirmed', weekStart: w.weekStart, days: w.days, confirmedAt: action.confirmedAt }
          : w,
      )
    case 'reopen':
      return edit(weeks, action.weekStart, (w) =>
        w.status === 'confirmed' ? { status: 'draft', weekStart: w.weekStart, days: w.days } : w,
      )
  }
}
