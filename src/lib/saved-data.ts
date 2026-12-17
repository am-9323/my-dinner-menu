import { type Dish, GENRES, PROTEINS } from '@/types/dish'
import { isSingleTag } from '@/lib/tags'
import { COUNT_RANGE, MONTH_RANGE, type Rule, inRange } from '@/types/rule'
import type { ShoppingItem } from '@/types/shopping'
import type { DaySlot, WeekPlan } from '@/types/week'

export const LATEST_VERSION = 4 as const

export type SavedData = {
  version: typeof LATEST_VERSION
  dishes: Dish[]
  weeks: WeekPlan[]
  rules: Rule[]
  shopping: ShoppingItem[]
}

export const emptySavedData = (dishes: Dish[]): SavedData => ({ version: LATEST_VERSION, dishes, weeks: [], rules: [], shopping: [] })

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

function isCondition(v: unknown): boolean {
  if (!isRecord(v)) return false
  switch (v.field) {
    case 'protein':
      return (PROTEINS as readonly unknown[]).includes(v.value)
    case 'genre':
      return (GENRES as readonly unknown[]).includes(v.value)
    case 'tag':
      return typeof v.value === 'string' && isSingleTag(v.value)
    default:
      return false
  }
}

function isRule(v: unknown): v is Rule {
  return (
    isRecord(v) &&
    v.kind === 'weeklyQuota' &&
    typeof v.id === 'string' &&
    inRange(v.minPerWeek, COUNT_RANGE) &&
    isCondition(v.condition) &&
    (v.months === undefined || (isRecord(v.months) && inRange(v.months.from, MONTH_RANGE) && inRange(v.months.to, MONTH_RANGE)))
  )
}

function isRules(v: unknown): v is Rule[] {
  return Array.isArray(v) && v.every(isRule) && new Set(v.map((r) => r.id)).size === v.length
}

function isShoppingItem(v: unknown): v is ShoppingItem {
  return isRecord(v) && typeof v.id === 'string' && typeof v.text === 'string' && v.text.trim() !== '' && typeof v.checked === 'boolean'
}

function isShopping(v: unknown): v is ShoppingItem[] {
  return Array.isArray(v) && v.every(isShoppingItem) && new Set(v.map((i) => i.id)).size === v.length
}

// 古い version を1段ずつ新しい形へ移す。添字は移す前の version - 1（0 が v1→v2）。各段は version 以外を1つ上の形にして返し、version は呼び出し側が進める
export const MIGRATIONS: readonly ((old: Record<string, unknown>) => Record<string, unknown>)[] = [
  (old) => ({ ...old, weeks: [] }), // v1→v2: 献立がない。空の履歴として引き継ぐ
  (old) => ({ ...old, rules: [] }), // v2→v3: ルールがない。空として引き継ぐ
  (old) => ({ ...old, shopping: [] }), // v3→v4: 買い物メモがない。空として引き継ぐ
]

// 知らない項目は持ち込まない。バックアップのファイルは外から来るので、検証した項目だけで組み直す
const pickDish = ({ id, name, protein, genre, tags }: Dish): Dish => ({ id, name, protein, genre, tags: [...tags] })

const pickSlot = (d: DaySlot): DaySlot => (d.kind === 'eatOut' ? { kind: 'eatOut' } : { kind: 'dish', dishId: d.dishId })

const pickWeek = (w: WeekPlan): WeekPlan =>
  w.status === 'confirmed'
    ? { status: 'confirmed', weekStart: w.weekStart, days: w.days.map(pickSlot), confirmedAt: w.confirmedAt }
    : { status: 'draft', weekStart: w.weekStart, days: w.days.map(pickSlot) }

const pickRule = ({ kind, id, minPerWeek, condition, months }: Rule): Rule => ({
  kind,
  id,
  minPerWeek,
  condition: { field: condition.field, value: condition.value } as Rule['condition'],
  months: months && { from: months.from, to: months.to },
})

const pickShoppingItem = ({ id, text, checked }: ShoppingItem): ShoppingItem => ({ id, text, checked })

function validate(value: Record<string, unknown>, migrated: boolean, label: string): LoadResult {
  if (!Array.isArray(value.dishes) || !value.dishes.every(isDish)) {
    return { ok: false, error: `${label}の料理に壊れた項目があります` }
  }
  if (!isWeeks(value.weeks)) return { ok: false, error: `${label}の献立に壊れた項目があります` }
  if (!isRules(value.rules)) return { ok: false, error: `${label}のルールに壊れた項目があります` }
  if (!isShopping(value.shopping)) return { ok: false, error: `${label}の買い物メモに壊れた項目があります` }
  const data: SavedData = {
    version: LATEST_VERSION,
    dishes: value.dishes.map(pickDish),
    weeks: value.weeks.map(pickWeek),
    rules: value.rules.map(pickRule),
    shopping: value.shopping.map(pickShoppingItem),
  }
  return { ok: true, data, migrated }
}

/** label はエラー文の主語。保存領域なら「保存データ」、バックアップなら「ファイル」 */
export function parseSavedData(raw: string, label = '保存データ'): LoadResult {
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return { ok: false, error: `${label}がJSONとして読めません` }
  }
  const stored = isRecord(value) ? value.version : undefined
  if (!isRecord(value) || !Number.isInteger(stored) || (stored as number) < 1 || (stored as number) > LATEST_VERSION) {
    return { ok: false, error: `${label}のバージョンが想定と違います` }
  }
  let current: Record<string, unknown> = value
  for (let v = stored as number; v < LATEST_VERSION; v++) current = { ...MIGRATIONS[v - 1](current), version: v + 1 }
  return validate(current, (stored as number) < LATEST_VERSION, label)
}
