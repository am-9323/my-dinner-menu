import { placeholderDishes } from '@/data/placeholderDishes'
import { type LoadResult, type SavedData, parseSavedData } from './savedData'

export const STORAGE_KEY = 'my-dinner-menu'

export function loadSavedData(): LoadResult {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (raw === null) {
    const data: SavedData = { version: 1, dishes: placeholderDishes() }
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
