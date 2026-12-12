import { type Dish, GENRES, PROTEINS } from '@/domain/dish'

export type SavedData = { version: 1; dishes: Dish[] }

export type LoadResult =
  | { ok: true; data: SavedData }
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

export function parseSavedData(raw: string): LoadResult {
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return { ok: false, error: '保存データがJSONとして読めません' }
  }
  if (!isRecord(value) || value.version !== 1) {
    return { ok: false, error: '保存データのバージョンが想定と違います' }
  }
  if (!Array.isArray(value.dishes) || !value.dishes.every(isDish)) {
    return { ok: false, error: '保存データの料理に壊れた項目があります' }
  }
  return { ok: true, data: { version: 1, dishes: value.dishes } }
}
