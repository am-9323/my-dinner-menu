import { placeholderDishes } from '@/data/placeholderDishes'
import { type LoadResult, type SavedData, parseSavedData } from './savedData'

export const STORAGE_KEY = 'my-dinner-menu'

export function loadSavedData(): LoadResult {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (raw === null) {
    return { ok: true, data: { version: 1, dishes: placeholderDishes() } }
  }
  return parseSavedData(raw)
}

export function writeSavedData(data: SavedData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}
