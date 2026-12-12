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

export function newDishId(): DishId {
  return crypto.randomUUID() as DishId
}

export type DishAction =
  | { type: 'add'; dish: Dish }
  | { type: 'update'; dish: Dish }
  | { type: 'remove'; id: DishId }

export function dishesReducer(dishes: Dish[], action: DishAction): Dish[] {
  switch (action.type) {
    case 'add':
      return [...dishes, action.dish]
    case 'update':
      return dishes.map((d) => (d.id === action.dish.id ? action.dish : d))
    case 'remove':
      return dishes.filter((d) => d.id !== action.id)
  }
}
