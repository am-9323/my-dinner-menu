import { type Dish, newDishId } from '@/domain/dish'

export function placeholderDishes(): Dish[] {
  return [
    { id: newDishId(), name: '生姜焼き', protein: 'meat', genre: 'japanese', tags: [] },
    { id: newDishId(), name: '鮭の塩焼き', protein: 'fish', genre: 'japanese', tags: [] },
    { id: newDishId(), name: '麻婆豆腐', protein: 'other', genre: 'chinese', tags: [] },
    { id: newDishId(), name: '寄せ鍋', protein: 'fish', genre: 'japanese', tags: ['鍋'] },
  ]
}
