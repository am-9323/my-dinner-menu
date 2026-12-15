import { describe, expect, it } from 'vitest'
import type { Dish, DishId } from '@/types/dish'
import { dishesReducer } from './dishes-reducer'

const dish = (id: string, name: string): Dish => ({
  id: id as DishId,
  name,
  protein: 'meat',
  tags: [],
})

describe('dishesReducer', () => {
  const a = dish('a', '生姜焼き')
  const b = dish('b', '麻婆豆腐')

  it('add は末尾に追加する', () => {
    expect(dishesReducer([a], { type: 'add', dish: b })).toEqual([a, b])
  })

  it('add は同じ id の料理があれば重複させず置き換える', () => {
    const again = { ...b, name: '麻婆茄子' }
    expect(dishesReducer([a, b], { type: 'add', dish: again })).toEqual([a, again])
  })

  it('update は同じ id の料理だけ置き換える', () => {
    const edited = { ...a, name: '豚の生姜焼き' }
    expect(dishesReducer([a, b], { type: 'update', dish: edited })).toEqual([edited, b])
  })

  it('remove は該当の料理だけ消す', () => {
    expect(dishesReducer([a, b], { type: 'remove', id: a.id })).toEqual([b])
  })
})
