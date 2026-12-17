import { describe, expect, it } from 'vitest'
import { addMissingSamples, sampleDishes } from '@/features/dishes/utils/sample-dishes'
import { uniqueTags } from '@/features/dishes/utils/unique-tags'
import { tagColorClass } from '@/lib/tag-color'
import { newDishId, type Dish } from '@/types/dish'

const own: Dish = { id: newDishId(), name: 'カレー', protein: 'fish', genre: 'other', tags: ['自作'] }

it('見本の料理名は重ならない', () => {
  const names = sampleDishes().map((d) => d.name)
  expect(new Set(names).size).toBe(names.length)
})

it('見本の料理に付いているタグは、すべて違う色になる', () => {
  const tags = uniqueTags(sampleDishes())
  expect(new Set(tags.map(tagColorClass)).size).toBe(tags.length)
})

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
