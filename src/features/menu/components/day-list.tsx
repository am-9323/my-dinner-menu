import {
  DndContext,
  DragOverlay,
  type DragEndEvent,
  type DragStartEvent,
  MouseSensor,
  TouchSensor,
  type UniqueIdentifier,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { type ReactNode, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { slotName } from '@/features/menu/utils/plan-week'
import { addDays, DAY_INDEXES, dayLabel } from '@/features/menu/utils/week-dates'
import type { Dish } from '@/types/dish'
import type { DayIndex, WeekPlan } from '@/types/week'

const ROW_CLASS = 'flex min-h-11 w-full items-center rounded-lg border bg-card px-4 py-3 text-left'

// dnd-kit は偽の id を「なし」と扱うので、0 日目も使えるよう文字列にする
const dayId = (i: DayIndex) => `day-${i}`
const parseDay = (id: UniqueIdentifier | undefined) => DAY_INDEXES.find((i) => dayId(i) === id)

type Props = {
  plan: WeekPlan
  dishes: Dish[]
  todayDate: string
  onSelect: (index: DayIndex) => void
  onSwap: (from: DayIndex, to: DayIndex) => void
}

/** 7日分の行。下書きの週だけ、長押しで料理をほかの日へドラッグして入れ替えられる */
export function DayList({ plan, dishes, todayDate, onSelect, onSwap }: Props) {
  const rows = DAY_INDEXES.map((i) => {
    const date = addDays(plan.weekStart, i)
    const isToday = date === todayDate
    return {
      index: i,
      isToday,
      content: (
        <>
          <span className="w-24 shrink-0 text-sm text-muted-foreground">{dayLabel(date)}</span>
          <span className="font-medium">{slotName(plan.days[i], dishes)}</span>
          {isToday && <Badge className="ml-auto">今日</Badge>}
        </>
      ),
    }
  })

  if (plan.status === 'confirmed') {
    return (
      <ul className="mt-4 flex flex-col gap-2">
        {rows.map((r) => (
          <li key={r.index} aria-current={r.isToday ? 'date' : undefined}>
            <div className={ROW_CLASS}>{r.content}</div>
          </li>
        ))}
      </ul>
    )
  }
  return <DraftDayList rows={rows} dishes={dishes} plan={plan} onSelect={onSelect} onSwap={onSwap} />
}

type Row = { index: DayIndex; isToday: boolean; content: ReactNode }

function DraftDayList({
  rows,
  dishes,
  plan,
  onSelect,
  onSwap,
}: { rows: Row[] } & Pick<Props, 'dishes' | 'plan' | 'onSelect' | 'onSwap'>) {
  // PointerSensor は iOS でスクロールを止めてしまうので使わない。タッチは 250ms 長押しで始め、それまではスクロールする
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
  )
  const [dragging, setDragging] = useState<DayIndex | undefined>()
  const onDragStart = ({ active }: DragStartEvent) => setDragging(parseDay(active.id))
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setDragging(undefined)
    const from = parseDay(active.id)
    const to = parseDay(over?.id)
    if (from !== undefined && to !== undefined && from !== to) onSwap(from, to)
  }

  // 読み上げ向けの英語の案内は出さない。読み上げや片手操作では、日の詳細の「前の日／次の日と入れ替え」を使う
  return (
    <DndContext
      sensors={sensors}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDragging(undefined)}
      accessibility={{ announcements: SILENT, screenReaderInstructions: { draggable: '' } }}
    >
      <ul className="mt-4 flex flex-col gap-2">
        {rows.map((r) => (
          <li key={r.index} aria-current={r.isToday ? 'date' : undefined}>
            <DraftRow index={r.index} onSelect={onSelect}>
              {r.content}
            </DraftRow>
          </li>
        ))}
      </ul>
      {/* 日付は動かさず、料理名だけを指について動かす。離したら元の位置へ戻るアニメーションはしない */}
      <DragOverlay dropAnimation={null}>
        {dragging !== undefined && (
          <div className="rounded-lg border bg-card px-4 py-3 font-medium shadow-lg">
            {slotName(plan.days[dragging], dishes)}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}

const SILENT = {
  onDragStart: () => undefined,
  onDragMove: () => undefined,
  onDragOver: () => undefined,
  onDragEnd: () => undefined,
  onDragCancel: () => undefined,
}

function DraftRow({ index, onSelect, children }: { index: DayIndex; onSelect: (i: DayIndex) => void; children: ReactNode }) {
  const id = dayId(index)
  const drag = useDraggable({ id })
  const drop = useDroppable({ id })
  return (
    <button
      type="button"
      ref={(node) => {
        drag.setNodeRef(node)
        drop.setNodeRef(node)
      }}
      {...drag.listeners}
      className={`${ROW_CLASS} touch-manipulation select-none [-webkit-touch-callout:none] ${
        drag.isDragging ? 'opacity-50' : ''
      } ${drop.isOver && !drag.isDragging ? 'border-primary ring-2 ring-primary' : ''}`}
      onClick={() => onSelect(index)}
    >
      {children}
    </button>
  )
}
