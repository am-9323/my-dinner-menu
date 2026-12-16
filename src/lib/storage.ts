import { type LoadResult, emptySavedData, parseSavedData } from '@/lib/saved-data'
import type { SavedData } from '@/lib/saved-data'
import type { Dish } from '@/types/dish'

// PR プレビューは同じオリジンの別パスで配信されるため、配信パスごとにキーを分ける
export const STORAGE_KEY = `my-dinner-menu:${import.meta.env.BASE_URL}`

export function loadSavedData(seed: () => Dish[]): LoadResult {
  let raw: string | null
  try {
    raw = localStorage.getItem(STORAGE_KEY)
  } catch {
    return { ok: false, error: '保存領域を使えません' }
  }
  if (raw === null) {
    const data = emptySavedData(seed())
    writeSavedData(data)
    return { ok: true, data, migrated: false }
  }
  return parseSavedData(raw)
}

export function writeSavedData(data: SavedData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
