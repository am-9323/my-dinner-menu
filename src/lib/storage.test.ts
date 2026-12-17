import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { type Dish, newDishId } from '@/types/dish'
import { STORAGE_KEY, loadSavedData } from './storage'

const seed = (): Dish[] => [{ id: newDishId(), name: 'サンプル', protein: 'meat', tags: [] }]

describe('loadSavedData', () => {
  let store: Map<string, string>

  beforeEach(() => {
    store = new Map()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('保存データがないときだけ、初期の料理を入れて保存する', () => {
    const result = loadSavedData(seed)
    expect(result.ok && result.data.dishes.map((d) => d.name)).toEqual(['サンプル'])
    expect(JSON.parse(store.get(STORAGE_KEY)!).dishes).toHaveLength(1)
  })

  it('保存データがあれば、初期の料理を足さず、保存内容も変えない', () => {
    const saved = JSON.stringify({ version: 4, dishes: [], weeks: [], rules: [], shopping: [] })
    store.set(STORAGE_KEY, saved)
    const result = loadSavedData(seed)
    expect(result.ok && result.data.dishes).toEqual([])
    expect(store.get(STORAGE_KEY)).toBe(saved)
  })
})
