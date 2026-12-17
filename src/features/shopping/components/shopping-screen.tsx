import { useRef, useState } from 'react'
import { X } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { newId } from '@/lib/id'
import { cn } from '@/lib/utils'
import { type ShoppingAction, shoppingReducer } from '@/features/shopping/utils/shopping-reducer'
import type { ShoppingItem } from '@/types/shopping'

type Props = {
  items: ShoppingItem[]
  onChange: (items: ShoppingItem[]) => void
}

export function ShoppingScreen({ items, onChange }: Props) {
  const dispatch = (action: ShoppingAction) => onChange(shoppingReducer(items, action))
  const [draft, setDraft] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  // 開いたときのチェック済みを持つ。消したあと閉じる間に「0件」と出さず、確認中に増えた分は消さない
  const [clearing, setClearing] = useState<{ open: boolean; ids: string[] }>({ open: false, ids: [] })
  const inputRef = useRef<HTMLInputElement>(null)

  // 配列の並びは書いた順。見せるときだけ未チェック→チェック済みに分ける
  const shown = [...items.filter((i) => !i.checked), ...items.filter((i) => i.checked)]
  const checkedIds = items.filter((i) => i.checked).map((i) => i.id)

  return (
    <section>
      <h1 className="text-2xl font-bold">買い物</h1>
      <form
        className="mt-4"
        onSubmit={(e) => {
          e.preventDefault()
          dispatch({ type: 'add', id: newId(), text: draft })
          setDraft('')
          // フォーカスを外さず、iPhone のキーボードを開いたままにする
          inputRef.current?.focus()
        }}
      >
        <Input
          ref={inputRef}
          className="h-11"
          aria-label="買うものを追加"
          placeholder="牛乳 2本"
          enterKeyHint="enter"
          autoComplete="off"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
      </form>
      {items.length === 0 ? (
        <p className="mt-6 text-muted-foreground">買うものがまだありません。上の欄に入力して追加してください。</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-2">
          {shown.map((item) => (
            <li key={item.id} className="flex items-center rounded-lg border bg-card">
              <label className="flex size-11 shrink-0 items-center justify-center">
                <input
                  type="checkbox"
                  className="size-6 accent-primary"
                  aria-label={item.text}
                  checked={item.checked}
                  onChange={() => dispatch({ type: 'toggle', id: item.id })}
                />
              </label>
              {editingId === item.id ? (
                <EditField
                  initial={item.text}
                  onDone={(text) => {
                    if (text !== null) dispatch({ type: 'edit', id: item.id, text })
                    setEditingId(null)
                  }}
                />
              ) : (
                <button
                  type="button"
                  className={cn(
                    'min-h-11 flex-1 py-2 text-left font-medium break-all',
                    item.checked && 'text-muted-foreground line-through',
                  )}
                  onClick={() => setEditingId(item.id)}
                >
                  {item.text}
                </button>
              )}
              <Button
                variant="ghost"
                className="size-11 shrink-0 text-muted-foreground"
                aria-label={`${item.text}を消す`}
                onClick={() => dispatch({ type: 'remove', id: item.id })}
              >
                <X />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {checkedIds.length > 0 && (
        <Button variant="outline" className="mt-4 h-11 w-full" onClick={() => setClearing({ open: true, ids: checkedIds })}>
          チェック済みを消す
        </Button>
      )}
      <AlertDialog open={clearing.open} onOpenChange={(open) => setClearing((c) => ({ ...c, open }))}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>チェック済みの{clearing.ids.length}件を消します</AlertDialogTitle>
            <AlertDialogDescription>この操作は取り消せません。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">キャンセル</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="h-11"
              onClick={() => dispatch({ type: 'clearChecked', ids: clearing.ids })}
            >
              消す
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}

// text は確定した文字列。Escape で取り消したときは null
function EditField({ initial, onDone }: { initial: string; onDone: (text: string | null) => void }) {
  const [value, setValue] = useState(initial)
  // Enter・Escape のあとに閉じる際の blur で、二重に確定しない
  const done = useRef(false)
  const finish = (text: string | null) => {
    if (done.current) return
    done.current = true
    onDone(text)
  }
  return (
    // Enter はフォームの送信で受ける。Safari は変換確定の Enter でも keydown を isComposing なしで出すが、送信は起きない
    <form
      className="flex-1"
      onSubmit={(e) => {
        e.preventDefault()
        finish(value)
      }}
    >
      <Input
        autoFocus
        className="my-1 h-11"
        aria-label="品名を書き直す"
        enterKeyHint="done"
        autoComplete="off"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        // 書き換えずに離れたときは保存しない
        onBlur={() => finish(value === initial ? null : value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') finish(null)
        }}
      />
    </form>
  )
}
