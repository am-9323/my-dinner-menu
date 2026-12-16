import { type Dish, newDishId } from '@/types/dish'

/** 本人が用意した見本の料理。初回起動で入り、設定から足すこともできる */
export function sampleDishes(): Dish[] {
  return [
    { id: newDishId(), name: 'ミートソース', protein: 'meat', genre: 'western', tags: ['麺'] },
    { id: newDishId(), name: 'カレー', protein: 'meat', genre: 'western', tags: ['ご飯もの'] },
    { id: newDishId(), name: '豚汁', protein: 'meat', genre: 'japanese', tags: ['汁物'] },
    { id: newDishId(), name: '鯖', protein: 'fish', genre: 'japanese', tags: [] },
    { id: newDishId(), name: 'ししゃも', protein: 'fish', genre: 'japanese', tags: [] },
    { id: newDishId(), name: '𩸽', protein: 'fish', genre: 'japanese', tags: [] },
    { id: newDishId(), name: '鮭', protein: 'fish', genre: 'japanese', tags: [] },
    { id: newDishId(), name: 'パンガシウス', protein: 'fish', genre: 'western', tags: [] },
    { id: newDishId(), name: '鍋', protein: 'other', genre: 'japanese', tags: ['鍋'] },
    { id: newDishId(), name: '豚丼', protein: 'meat', genre: 'japanese', tags: ['ご飯もの'] },
    { id: newDishId(), name: 'チキンチャップ', protein: 'meat', genre: 'western', tags: [] },
    { id: newDishId(), name: 'ハヤシライス', protein: 'meat', genre: 'western', tags: ['ご飯もの'] },
    { id: newDishId(), name: '豚ナス', protein: 'meat', genre: 'japanese', tags: [] },
    { id: newDishId(), name: '生姜焼き', protein: 'meat', genre: 'japanese', tags: [] },
    { id: newDishId(), name: 'トマト煮', protein: 'meat', genre: 'western', tags: [] },
    { id: newDishId(), name: '肉豆腐', protein: 'meat', genre: 'japanese', tags: [] },
    { id: newDishId(), name: '肉じゃが', protein: 'meat', genre: 'japanese', tags: [] },
    { id: newDishId(), name: 'エビカツ', protein: 'fish', genre: 'western', tags: ['揚げ物'] },
    { id: newDishId(), name: 'チンジャオロース', protein: 'meat', genre: 'chinese', tags: [] },
    { id: newDishId(), name: '焼きそば', protein: 'meat', genre: 'other', tags: ['麺'] },
    { id: newDishId(), name: '麻婆豆腐', protein: 'meat', genre: 'chinese', tags: [] },
    { id: newDishId(), name: '豚大根', protein: 'meat', genre: 'japanese', tags: [] },
    { id: newDishId(), name: '中華飯', protein: 'meat', genre: 'chinese', tags: ['ご飯もの'] },
    { id: newDishId(), name: 'オムライス', protein: 'other', genre: 'western', tags: ['ご飯もの'] },
    { id: newDishId(), name: 'お好み焼き', protein: 'meat', genre: 'japanese', tags: [] },
    { id: newDishId(), name: 'ナスの挟み焼き', protein: 'meat', genre: 'japanese', tags: [] },
  ]
}

/** 同じ名前の料理がまだない見本だけを、末尾に足した一覧 */
export function addMissingSamples(dishes: Dish[]): Dish[] {
  const names = new Set(dishes.map((d) => d.name))
  return [...dishes, ...sampleDishes().filter((d) => !names.has(d.name))]
}
