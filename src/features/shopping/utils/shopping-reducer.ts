import type { ShoppingItem } from '@/types/shopping'

// add は新しい id を action に持たせ、reducer を純粋に保つ
export type ShoppingAction =
  | { type: 'add'; id: string; text: string }
  | { type: 'edit'; id: string; text: string }
  | { type: 'toggle'; id: string }
  | { type: 'remove'; id: string }
  | { type: 'clearChecked' }

export function shoppingReducer(items: ShoppingItem[], action: ShoppingAction): ShoppingItem[] {
  switch (action.type) {
    case 'add': {
      const text = action.text.trim()
      return text === '' ? items : [...items, { id: action.id, text, checked: false }]
    }
    case 'edit': {
      const text = action.text.trim()
      // 空に書き直したときは、消さずに元の品名を残す（消すのは「×」）
      return text === '' ? items : items.map((i) => (i.id === action.id ? { ...i, text } : i))
    }
    case 'toggle':
      return items.map((i) => (i.id === action.id ? { ...i, checked: !i.checked } : i))
    case 'remove':
      return items.filter((i) => i.id !== action.id)
    case 'clearChecked':
      return items.filter((i) => !i.checked)
  }
}
