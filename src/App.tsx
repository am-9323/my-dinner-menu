import { useEffect, useReducer, useState } from 'react'
import { cn } from '@/lib/utils'
import { type Dish, dishesReducer } from '@/domain/dish'
import { DishesScreen } from '@/features/dishes/DishesScreen'
import { loadSavedData, writeSavedData } from '@/storage/storage'

const TABS = ['献立', '料理', '設定'] as const
type Tab = (typeof TABS)[number]

export default function App() {
  const [loaded] = useState(loadSavedData)
  if (!loaded.ok) {
    return (
      <main className="mx-auto max-w-md px-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <p role="alert" className="text-destructive">
          {loaded.error}。保存済みのデータは書き換えていません。
        </p>
      </main>
    )
  }
  return <Shell initial={loaded.data.dishes} />
}

function Shell({ initial }: { initial: Dish[] }) {
  const [tab, setTab] = useState<Tab>('料理')
  const [dishes, dispatch] = useReducer(dishesReducer, initial)
  useEffect(() => writeSavedData({ version: 1, dishes }), [dishes])

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      <main className="flex-1 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-24">
        {tab === '料理' ? (
          <DishesScreen dishes={dishes} dispatch={dispatch} />
        ) : (
          <p className="mt-6 text-muted-foreground">準備中</p>
        )}
      </main>
      <nav
        aria-label="メインメニュー"
        className="fixed inset-x-0 bottom-0 border-t bg-background pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="mx-auto flex max-w-md">
          {TABS.map((t) => (
            <li key={t} className="flex-1">
              <button
                type="button"
                aria-current={t === tab ? 'page' : undefined}
                className={cn(
                  'h-14 w-full text-sm font-medium',
                  t === tab ? 'text-primary' : 'text-muted-foreground',
                )}
                onClick={() => setTab(t)}
              >
                {t}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
