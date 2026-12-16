import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { DishesScreen } from '@/features/dishes/components/dishes-screen'
import { RulesScreen } from '@/features/rules/components/rules-screen'
import { MenuScreen } from '@/features/menu/components/menu-screen'
import { placeholderDishes } from '@/features/dishes/utils/placeholder-dishes'
import type { SavedData } from '@/lib/saved-data'
import { STORAGE_KEY, loadSavedData, writeSavedData } from '@/lib/storage'
import { IS_PREVIEW } from '@/app/preview-samples'
import { PreviewTools } from '@/app/preview-tools'

const TABS = ['献立', '料理', '設定'] as const
type Tab = (typeof TABS)[number]

export default function App() {
  const [loaded] = useState(() => loadSavedData(placeholderDishes))
  if (!loaded.ok) {
    return (
      <main className="mx-auto max-w-md px-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <p role="alert" className="text-destructive">
          {loaded.error}。保存済みのデータは書き換えていません。
        </p>
      </main>
    )
  }
  return <Shell initial={loaded.data} />
}

function Shell({ initial }: { initial: SavedData }) {
  const [tab, setTab] = useState<Tab>('献立')
  const [data, setData] = useState(initial)
  const [saveFailed, setSaveFailed] = useState(false)
  const update = (next: SavedData) => {
    setData(next)
    setSaveFailed(!writeSavedData(next))
  }

  // 別のタブで保存された内容を取り込む。読めたときだけ置き換える
  useEffect(() => {
    const reload = () => {
      // 保存に失敗している間は、メモリ上の最新を保存済みの古い内容で上書きしない
      if (saveFailed) return
      const result = loadSavedData(() => data.dishes)
      // 古い版のタブが書いた version 1 は、移すと献立が空になる。メモリ上の履歴を消さないよう取り込まない
      if (result.ok && !result.migrated) setData(result.data)
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) reload()
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') reload()
    }
    window.addEventListener('storage', onStorage)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.removeEventListener('storage', onStorage)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [data, saveFailed])

  const screens: Record<Tab, React.ReactNode> = {
    献立: <MenuScreen dishes={data.dishes} rules={data.rules} weeks={data.weeks} onChange={(weeks) => update({ ...data, weeks })} />,
    料理: <DishesScreen dishes={data.dishes} onChange={(dishes) => update({ ...data, dishes })} />,
    設定: (
      <>
        <h1 className="text-2xl font-bold">設定</h1>
        <div className="mt-4">
          <RulesScreen
            rules={data.rules}
            tagOptions={[...new Set(data.dishes.flatMap((d) => d.tags))]}
            onChange={(rules) => update({ ...data, rules })}
          />
        </div>
        {IS_PREVIEW && <PreviewTools dishes={data.dishes} onChange={(dishes) => update({ ...data, dishes })} />}
      </>
    ),
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      <main className="flex-1 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-24">
        {saveFailed && (
          <p role="alert" className="mb-4 text-destructive">
            保存できませんでした。この変更はアプリを閉じると消えます。
          </p>
        )}
        {screens[tab]}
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
