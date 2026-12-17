import type { Dish, DishId } from '@/types/dish'
import type { Rule } from '@/types/rule'
import type { DayIndex, DaySlot, WeekPlan } from '@/types/week'
import { evaluate, propose, type ProposeResult } from './propose'
import { addDays } from './week-dates'

/** 対象の週が始まる前に終わった週のうち、いちばん新しく確定した週の料理。
 * 終わりで比べるのは、月曜始まりだったころの週が土曜始まりの週と重なっても、重なる週を「先週」にしないため */
export function lastWeekDishes(weeks: WeekPlan[], weekStart: string): DishId[] {
  let last: WeekPlan | undefined
  for (const w of weeks) {
    if (w.status === 'confirmed' && addDays(w.weekStart, 6) < weekStart && (!last || w.weekStart > last.weekStart)) last = w
  }
  return (last?.days ?? []).flatMap((d) => (d.kind === 'dish' ? [d.dishId] : []))
}

type Context = { dishes: Dish[]; rules: Rule[]; weeks: WeekPlan[]; weekStart: string; random: () => number }

/** 7日分を提案し直す */
export function proposeWeek({ dishes, rules, weeks, weekStart, random }: Context): ProposeResult {
  return propose({ dishes, rules, weekStart, lastWeek: lastWeekDishes(weeks, weekStart), random })
}

/**
 * 1日だけ選び直す。ほかの6日は動かさない。
 * 料理が2つ以上あれば、その日の今の料理は候補から外して、必ず別の物にする
 */
export function rerollDay(context: Context & { days: DaySlot[]; index: DayIndex }): DaySlot {
  const { dishes, rules, weeks, weekStart, random, days, index } = context
  const current = days[index]
  const candidates =
    current.kind === 'dish' && dishes.length > 1 ? dishes.filter((d) => d.id !== current.dishId) : dishes
  const fixed = Object.fromEntries(days.flatMap((d, i) => (i === index ? [] : [[i, d]])))
  return propose({
    dishes: candidates,
    rules,
    weekStart,
    lastWeek: lastWeekDishes(weeks, weekStart),
    fixed,
    random,
  }).days[index]
}

/** 今の7日で守れていないルール。手で直したあとも正しいよう、保存せず毎回数える */
export function unmetRules({ dishes, rules, weeks, weekStart, days }: Omit<Context, 'random'> & { days: DaySlot[] }): string[] {
  return evaluate({ dishes, rules, weekStart, lastWeek: lastWeekDishes(weeks, weekStart), days })
}

/** 画面に出す名前。外食、または削除した料理はそれと分かる名前にする */
export function slotName(slot: DaySlot, dishes: Dish[]): string {
  if (slot.kind === 'eatOut') return '外食・作らない'
  return dishes.find((d) => d.id === slot.dishId)?.name ?? '（削除した料理）'
}
