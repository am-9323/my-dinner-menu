import { type Dish, GENRES, PROTEINS } from '@/types/dish'
import type { DaySlot, WeekPlan } from '@/types/week'

export type SavedData = { version: 2; dishes: Dish[]; weeks: WeekPlan[] }

export const emptySavedData = (dishes: Dish[]): SavedData => ({ version: 2, dishes, weeks: [] })

export type LoadResult =
  | { ok: true; data: SavedData; migrated: boolean } // migrated: 古い version から移した読み込み
  | { ok: false; error: string }

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

function isDish(v: unknown): v is Dish {
  return (
    isRecord(v) &&
    typeof v.id === 'string' &&
    typeof v.name === 'string' &&
    v.name.trim() !== '' &&
    (PROTEINS as readonly unknown[]).includes(v.protein) &&
    (v.genre === undefined || (GENRES as readonly unknown[]).includes(v.genre)) &&
    Array.isArray(v.tags) &&
    v.tags.every((t) => typeof t === 'string')
  )
}

function isDaySlot(v: unknown): v is DaySlot {
  return (
    isRecord(v) &&
    (v.kind === 'eatOut' || (v.kind === 'dish' && typeof v.dishId === 'string'))
  )
}

function isWeekPlan(v: unknown): v is WeekPlan {
  return (
    isRecord(v) &&
    (v.status === 'draft' || (v.status === 'confirmed' && typeof v.confirmedAt === 'string')) &&
    typeof v.weekStart === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(v.weekStart) &&
    Array.isArray(v.days) &&
    v.days.length === 7 &&
    v.days.every(isDaySlot)
  )
}

function isWeeks(v: unknown): v is WeekPlan[] {
  return (
    Array.isArray(v) &&
    v.every(isWeekPlan) &&
    new Set(v.map((w) => w.weekStart)).size === v.length
  )
}

export function parseSavedData(raw: string): LoadResult {
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return { ok: false, error: '保存データがJSONとして読めません' }
  }
  if (!isRecord(value) || (value.version !== 1 && value.version !== 2)) {
    return { ok: false, error: '保存データのバージョンが想定と違います' }
  }
  if (!Array.isArray(value.dishes) || !value.dishes.every(isDish)) {
    return { ok: false, error: '保存データの料理に壊れた項目があります' }
  }
  // version 1 には献立がない。空の履歴として引き継ぐ
  const migrated = value.version === 1
  const weeks = migrated ? [] : value.weeks
  if (!isWeeks(weeks)) {
    return { ok: false, error: '保存データの献立に壊れた項目があります' }
  }
  return { ok: true, data: { ...emptySavedData(value.dishes), weeks }, migrated }
}
