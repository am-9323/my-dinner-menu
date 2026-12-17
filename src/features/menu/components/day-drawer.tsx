import { ArrowDown, ArrowUp, Check, Dices, UtensilsCrossed } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { slotName } from '@/features/menu/utils/plan-week'
import { addDays, dayLabel, neighborDay } from '@/features/menu/utils/week-dates'
import type { Dish } from '@/types/dish'
import type { DayIndex, DaySlot } from '@/types/week'

export type EditingDay = { index: DayIndex; slot: DaySlot }

type Props = {
  editingDay: EditingDay | null // null なら閉じる
  weekStart: string
  dishes: Dish[]
  onClose: () => void
  onReroll: () => void
  onSwapWithNeighbor: (offset: -1 | 1) => void
  onPick: (slot: DaySlot) => void
}

export function DayDrawer({ editingDay, weekStart, dishes, onClose, onReroll, onSwapWithNeighbor, onPick }: Props) {
  // 閉じるアニメーションの間も中身を残すため、最後に開いた日を覚えておく
  const [kept, setKept] = useState(editingDay)
  if (editingDay && (kept?.index !== editingDay.index || kept.slot !== editingDay.slot)) setKept(editingDay)
  const shown = editingDay ?? kept
  return (
    <Drawer open={editingDay !== null} onOpenChange={(next) => !next && onClose()}>
      {shown && <DayDrawerContent {...{ shown, weekStart, dishes, onReroll, onSwapWithNeighbor, onPick }} />}
    </Drawer>
  )
}

type ContentProps = { shown: EditingDay; weekStart: string } & Pick<Props, 'dishes' | 'onReroll' | 'onSwapWithNeighbor' | 'onPick'>

function DayDrawerContent({ shown, weekStart, dishes, onReroll, onSwapWithNeighbor, onPick }: ContentProps) {
  const current = shown.slot
  return (
    <DrawerContent className="data-[vaul-drawer-direction=bottom]:max-h-[90dvh]">
      <DrawerHeader className="pb-2 text-left">
        <DrawerTitle className="text-lg">{dayLabel(addDays(weekStart, shown.index))}</DrawerTitle>
        <DrawerDescription>今は「{slotName(current, dishes)}」</DrawerDescription>
      </DrawerHeader>
      <div className="flex gap-2 px-4 pb-2">
        <Button variant="outline" className="h-11 flex-1" disabled={dishes.length === 0} onClick={onReroll}>
          <Dices />
          選び直す
        </Button>
        <Button
          variant={current.kind === 'eatOut' ? 'secondary' : 'outline'}
          className="h-11 flex-1"
          onClick={() => onPick({ kind: 'eatOut' })}
        >
          <UtensilsCrossed />
          外食・作らない
        </Button>
      </div>
      <div className="flex gap-2 px-4 pb-2">
        <Button
          variant="outline"
          className="h-11 flex-1"
          disabled={neighborDay(shown.index, -1) === undefined}
          onClick={() => onSwapWithNeighbor(-1)}
        >
          <ArrowUp />
          前の日と入れ替え
        </Button>
        <Button
          variant="outline"
          className="h-11 flex-1"
          disabled={neighborDay(shown.index, 1) === undefined}
          onClick={() => onSwapWithNeighbor(1)}
        >
          <ArrowDown />
          次の日と入れ替え
        </Button>
      </div>
      <p className="px-4 pt-2 text-sm text-muted-foreground">料理を選ぶ</p>
      <ul
        data-vaul-no-drag
        className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        {dishes.map((dish) => {
          const selected = current.kind === 'dish' && current.dishId === dish.id
          return (
            <li key={dish.id}>
              <button
                type="button"
                aria-current={selected || undefined}
                className="flex min-h-11 w-full items-center justify-between rounded-lg border bg-card px-4 py-2 text-left"
                onClick={() => onPick({ kind: 'dish', dishId: dish.id })}
              >
                <span className="font-medium">{dish.name}</span>
                {selected && <Check className="size-4 text-primary" aria-hidden />}
              </button>
            </li>
          )
        })}
      </ul>
    </DrawerContent>
  )
}
