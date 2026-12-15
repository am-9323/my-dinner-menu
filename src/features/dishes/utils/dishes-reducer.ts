import type { Dish, DishId } from '@/types/dish'

export type DishAction =
  | { type: 'add'; dish: Dish }
  | { type: 'update'; dish: Dish }
  | { type: 'remove'; id: DishId }

export function dishesReducer(dishes: Dish[], action: DishAction): Dish[] {
  switch (action.type) {
    case 'add':
      return dishes.some((d) => d.id === action.dish.id)
        ? dishes.map((d) => (d.id === action.dish.id ? action.dish : d))
        : [...dishes, action.dish]
    case 'update':
      return dishes.map((d) => (d.id === action.dish.id ? action.dish : d))
    case 'remove':
      return dishes.filter((d) => d.id !== action.id)
  }
}
