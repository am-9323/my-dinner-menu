import { Check, Dices, UtensilsCrossed } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer'
import type { Dish } from '@/types/dish'
import type { DaySlot } from '@/types/week'

type Props = {
  open: boolean
  label: string // 例: 12/21（月）
  current: DaySlot | undefined
  currentName: string
  dishes: Dish[]
  onClose: () => void
  onReroll: () => void
  onPick: (slot: DaySlot) => void
}

export function DayDrawer({ open, label, current, currentName, dishes, onClose, onReroll, onPick }: Props) {
  return (
    <Drawer open={open} onOpenChange={(next) => !next && onClose()}>
      <DrawerContent className="data-[vaul-drawer-direction=bottom]:max-h-[90dvh]">
        <DrawerHeader className="pb-2 text-left">
          <DrawerTitle className="text-lg">{label}</DrawerTitle>
          <DrawerDescription>今は「{currentName}」</DrawerDescription>
        </DrawerHeader>
        <div className="flex gap-2 px-4 pb-2">
          <Button variant="outline" className="h-11 flex-1" disabled={dishes.length === 0} onClick={onReroll}>
            <Dices />
            選び直す
          </Button>
          <Button
            variant={current?.kind === 'eatOut' ? 'secondary' : 'outline'}
            className="h-11 flex-1"
            onClick={() => onPick({ kind: 'eatOut' })}
          >
            <UtensilsCrossed />
            外食・作らない
          </Button>
        </div>
        <p className="px-4 pt-2 text-sm text-muted-foreground">料理を選ぶ</p>
        <ul
          data-vaul-no-drag
          className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]"
        >
          {dishes.map((dish) => {
            const selected = current?.kind === 'dish' && current.dishId === dish.id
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
    </Drawer>
  )
}
