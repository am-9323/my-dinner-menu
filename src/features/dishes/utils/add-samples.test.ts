import { describe, expect, it } from 'vitest'
import { addMissingSamples } from '@/features/dishes/utils/add-samples'
import { sampleDishes } from '@/features/dishes/utils/sample-dishes'
import { newDishId, type Dish } from '@/types/dish'

const own: Dish = { id: newDishId(), name: 'カレー', protein: 'fish', genre: 'other', tags: ['自作'] }

describe('addMissingSamples', () => {
  it('同じ名前の料理は足さず、自分の料理はそのまま残す', () => {
    const next = addMissingSamples([own])
    expect(next[0]).toBe(own)
    expect(next.filter((d) => d.name === 'カレー')).toHaveLength(1)
    expect(next).toHaveLength(sampleDishes().length)
  })

  it('2回押しても増えない', () => {
    const once = addMissingSamples([])
    expect(addMissingSamples(once)).toHaveLength(once.length)
  })
})
