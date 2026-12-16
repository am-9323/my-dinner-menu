import { expect, it } from 'vitest'
import type { Dish, DishId } from '@/types/dish'
import { uniqueTags } from './unique-tags'

const dish = (tags: string[]): Dish => ({ id: 'x' as DishId, name: 'x', protein: 'meat', tags })

it('全料理のタグを、重複なく最初に出た順で返す', () => {
  expect(uniqueTags([dish(['鍋', '冬']), dish([]), dish(['冬', '簡単'])])).toEqual(['鍋', '冬', '簡単'])
  expect(uniqueTags([])).toEqual([])
})
