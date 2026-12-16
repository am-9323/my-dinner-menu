import { newId } from '@/lib/id'

export type DishId = string & { readonly __brand: 'DishId' }

export const PROTEINS = ['meat', 'fish', 'other'] as const
export type Protein = (typeof PROTEINS)[number]

export const GENRES = ['japanese', 'western', 'chinese', 'other'] as const
export type Genre = (typeof GENRES)[number]

export type Dish = {
  id: DishId
  name: string
  protein: Protein
  genre?: Genre
  tags: string[]
}

export const PROTEIN_LABELS: Record<Protein, string> = {
  meat: '肉',
  fish: '魚',
  other: 'その他',
}

export const GENRE_LABELS: Record<Genre, string> = {
  japanese: '和',
  western: '洋',
  chinese: '中',
  other: 'その他',
}

export const newDishId = (): DishId => newId() as DishId
