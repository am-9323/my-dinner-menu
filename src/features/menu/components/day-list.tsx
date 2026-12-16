import {
  DndContext,
  type DragEndEvent,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { rectSwappingStrategy, SortableContext, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Badge } from '@/components/ui/badge'
import { slotName } from '@/features/menu/utils/plan-week'
import { addDays, dayLabel } from '@/features/menu/utils/week-dates'
import type { Dish } from '@/types/dish'
import type { DayIndex, WeekPlan } from '@/types/week'

const DAY_INDEXES: DayIndex[] = [0, 1, 2, 3, 4, 5, 6]
// dnd-kit の id は文字列。日の番号をそのまま使う
const SORTABLE_IDS = DAY_INDEXES.map(String)

const ROW_CLASS = 'flex min-h-11 w-full items-center rounded-lg border bg-card px-4 py-3 text-left'

type Props = {
  plan: WeekPlan
  dishes: Dish[]
  todayDate: string
  onSelect: (index: DayIndex) => void
  onSwap: (from: DayIndex, to: DayIndex) => void
}

/** 7日分の行。下書きの週だけ、長押しで別の日とドラッグして入れ替えられる */
export function DayList({ plan, dishes, todayDate, onSelect, onSwap }: Props) {
  // PointerSensor は iOS でスクロールを止めてしまうので使わない。タッチは 250ms 長押しで始め、それまではスクロールする
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
  )
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const from = DAY_INDEXES.find((i) => String(i) === active.id)
    const to = DAY_INDEXES.find((i) => String(i) === over?.id)
    if (from !== undefined && to !== undefined) onSwap(from, to)
  }

  return (
    <DndContext sensors={sensors} onDragEnd={onDragEnd}>
      <SortableContext items={SORTABLE_IDS} strategy={rectSwappingStrategy}>
        <ul className="mt-4 flex flex-col gap-2">
          {DAY_INDEXES.map((i) => {
            const date = addDays(plan.weekStart, i)
            const isToday = date === todayDate
            const row = (
              <>
                <span className="w-24 shrink-0 text-sm text-muted-foreground">{dayLabel(date)}</span>
                <span className="font-medium">{slotName(plan.days[i], dishes)}</span>
                {isToday && <Badge className="ml-auto">今日</Badge>}
              </>
            )
            return (
              <li key={i} aria-current={isToday ? 'date' : undefined}>
                {plan.status === 'draft' ? (
                  <DraftRow index={i} onSelect={onSelect}>
                    {row}
                  </DraftRow>
                ) : (
                  <div className={ROW_CLASS}>{row}</div>
                )}
              </li>
            )
          })}
        </ul>
      </SortableContext>
    </DndContext>
  )
}

type DraftRowProps = { index: DayIndex; onSelect: (index: DayIndex) => void; children: React.ReactNode }

function DraftRow({ index, onSelect, children }: DraftRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: String(index),
  })
  return (
    <button
      type="button"
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={`${ROW_CLASS} touch-manipulation select-none [-webkit-touch-callout:none] ${
        isDragging ? 'relative z-10 shadow-lg' : ''
      }`}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      onClick={() => onSelect(index)}
    >
      {children}
    </button>
  )
}
