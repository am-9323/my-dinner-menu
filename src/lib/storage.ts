import { type LoadResult, type SavedData, parseSavedData } from '@/lib/saved-data'
import type { Dish } from '@/types/dish'

export const STORAGE_KEY = 'my-dinner-menu'

export function loadSavedData(seed: () => Dish[]): LoadResult {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (raw === null) {
    const data: SavedData = { version: 1, dishes: seed() }
    writeSavedData(data)
    return { ok: true, data }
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
