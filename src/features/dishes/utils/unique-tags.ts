import type { Dish } from '@/types/dish'

/** 料理に付いているタグを、重複なく最初に出た順で返す */
export function uniqueTags(dishes: Dish[]): string[] {
  return [...new Set(dishes.flatMap((d) => d.tags))]
}
