import { useState } from 'react'
import { Plus } from 'lucide-react'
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
import { Badge } from '@/components/ui/badge'
import { tagColorClass } from '@/lib/tag-color'
import { Button } from '@/components/ui/button'
import { DishFormDrawer } from '@/features/dishes/components/dish-form'
import { type DishAction, dishesReducer } from '@/features/dishes/utils/dishes-reducer'
import { type Dish, GENRE_LABELS, PROTEIN_LABELS } from '@/types/dish'

type Props = {
  dishes: Dish[]
  onChange: (dishes: Dish[]) => void
}

type FormState = { open: boolean; editing: Dish | null }

export function DishesScreen({ dishes, onChange }: Props) {
  const dispatch = (action: DishAction) => onChange(dishesReducer(dishes, action))
  const [form, setForm] = useState<FormState>({ open: false, editing: null })
  const [deleting, setDeleting] = useState<Dish | null>(null)

  const closeForm = () => setForm((f) => ({ ...f, open: false }))

  return (
    <section>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">料理</h1>
        <Button
          className="h-11"
          onClick={() => setForm({ open: true, editing: null })}
        >
          <Plus />
          追加
        </Button>
      </div>
      {dishes.length === 0 ? (
        <p className="mt-6 text-muted-foreground">料理がまだありません。追加してください。</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-2">
          {dishes.map((dish) => (
            <li key={dish.id}>
              <button
                type="button"
                className="flex min-h-11 w-full flex-col items-start gap-1 rounded-lg border bg-card px-4 py-3 text-left"
                onClick={() => setForm({ open: true, editing: dish })}
              >
                <span className="font-medium">{dish.name}</span>
                <span className="flex flex-wrap gap-1">
                  <Badge>{PROTEIN_LABELS[dish.protein]}</Badge>
                  {dish.genre && <Badge variant="outline">{GENRE_LABELS[dish.genre]}</Badge>}
                  {dish.tags.map((t) => (
                    <Badge key={t} variant="secondary" className={tagColorClass(t)}>
                      {t}
                    </Badge>
                  ))}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <DishFormDrawer
        open={form.open}
        editing={form.editing}
        onClose={closeForm}
        onSave={(action) => {
          dispatch(action)
          closeForm()
        }}
        onDelete={setDeleting}
      />
      <AlertDialog open={deleting !== null} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>「{deleting?.name}」を削除しますか？</AlertDialogTitle>
            <AlertDialogDescription>この操作は取り消せません。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">キャンセル</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="h-11"
              onClick={() => {
                if (deleting) dispatch({ type: 'remove', id: deleting.id })
                setDeleting(null)
                closeForm()
              }}
            >
              削除する
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
