import type { DishId } from '@/types/dish'

export type DayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6
export type DaySlot = { kind: 'dish'; dishId: DishId } | { kind: 'eatOut' }

// 確定した週だけが「先週と被らない」の判定に使われる。確定した週は全部残す
export type WeekPlan =
  | { status: 'draft'; weekStart: string; days: DaySlot[] }
  | { status: 'confirmed'; weekStart: string; days: DaySlot[]; confirmedAt: string }
