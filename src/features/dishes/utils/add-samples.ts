import type { Dish } from '@/types/dish'
import { sampleDishes } from '@/features/dishes/utils/sample-dishes'

/** 同じ名前の料理がまだない見本だけを、末尾に足した一覧 */
export function addMissingSamples(dishes: Dish[]): Dish[] {
  const names = new Set(dishes.map((d) => d.name))
  return [...dishes, ...sampleDishes().filter((d) => !names.has(d.name))]
}
