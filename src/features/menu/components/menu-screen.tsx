import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DayDrawer } from '@/features/menu/components/day-drawer'
import { proposeWeek, rerollDay, unmetRules } from '@/features/menu/utils/plan-week'
import { addDays, dayLabel, nextWeekStart } from '@/features/menu/utils/week-dates'
import { type WeekAction, weeksReducer } from '@/features/menu/utils/weeks-reducer'
import type { Dish } from '@/types/dish'
import type { DayIndex, DaySlot, WeekPlan } from '@/types/week'

type Props = {
  dishes: Dish[]
  weeks: WeekPlan[]
  onChange: (weeks: WeekPlan[]) => void
}

const DAY_INDEXES: DayIndex[] = [0, 1, 2, 3, 4, 5, 6]
const random = Math.random

export function MenuScreen({ dishes, weeks, onChange }: Props) {
  const dispatch = (action: WeekAction) => onChange(weeksReducer(weeks, action))
  const [editing, setEditing] = useState<DayIndex | null>(null)

  // 開いた時点の翌週。タブを切り替えると画面が作り直され、日付も取り直す
  const [weekStart] = useState(() => nextWeekStart(new Date()))
  const plan = weeks.find((w) => w.weekStart === weekStart)
  const dishName = (slot: DaySlot) => {
    if (slot.kind === 'eatOut') return '外食・作らない'
    return dishes.find((d) => d.id === slot.dishId)?.name ?? '（削除した料理）'
  }
  const context = { dishes, weeks, weekStart }

  const proposeAll = () => dispatch({ type: 'draft', weekStart, days: proposeWeek({ ...context, random }).days })
  const unmet = plan?.status === 'draft' ? unmetRules({ ...context, days: plan.days }) : []
  const editingSlot = plan && editing !== null ? plan.days[editing] : undefined

  return (
    <section>
      <h1 className="text-2xl font-bold">献立</h1>
      <p className="mt-1 text-muted-foreground">
        {dayLabel(weekStart)}〜{dayLabel(addDays(weekStart, 6))}
      </p>

      {!plan && dishes.length === 0 && (
        <p className="mt-6 text-muted-foreground">料理がまだありません。先に「料理」タブで登録してください。</p>
      )}
      {!plan && dishes.length > 0 && (
        <Button className="mt-6 h-11 w-full" onClick={proposeAll}>
          提案する
        </Button>
      )}

      {plan && (
        <>
          {plan.status === 'confirmed' && (
            <div className="mt-4 flex items-center justify-between">
              <Badge>確定済み</Badge>
              <Button variant="outline" className="h-11" onClick={() => dispatch({ type: 'reopen', weekStart })}>
                直す
              </Button>
            </div>
          )}
          {unmet.length > 0 && (
            <p role="status" className="mt-4 text-sm text-muted-foreground">
              守れなかったルール: {unmet.join('、')}
            </p>
          )}
          <ul className="mt-4 flex flex-col gap-2">
            {DAY_INDEXES.map((i) => {
              const row = (
                <>
                  <span className="w-24 shrink-0 text-sm text-muted-foreground">{dayLabel(addDays(weekStart, i))}</span>
                  <span className="font-medium">{dishName(plan.days[i])}</span>
                </>
              )
              const className = 'flex min-h-11 w-full items-center rounded-lg border bg-card px-4 py-3 text-left'
              return (
                <li key={i}>
                  {plan.status === 'draft' ? (
                    <button type="button" className={className} onClick={() => setEditing(i)}>
                      {row}
                    </button>
                  ) : (
                    <div className={className}>{row}</div>
                  )}
                </li>
              )
            })}
          </ul>
          {plan.status === 'draft' && (
            <div className="mt-4 flex gap-2">
              <Button
                variant="outline"
                className="h-11 flex-1"
                disabled={dishes.length === 0}
                onClick={proposeAll}
              >
                全部提案し直す
              </Button>
              <Button
                className="h-11 flex-1"
                onClick={() => dispatch({ type: 'confirm', weekStart, confirmedAt: new Date().toISOString() })}
              >
                確定
              </Button>
            </div>
          )}
        </>
      )}

      <DayDrawer
        open={plan?.status === 'draft' && editing !== null}
        label={editing === null ? '' : dayLabel(addDays(weekStart, editing))}
        current={editingSlot}
        currentName={editingSlot ? dishName(editingSlot) : ''}
        dishes={dishes}
        onClose={() => setEditing(null)}
        onReroll={() => {
          if (plan && editing !== null) {
            const slot = rerollDay({ ...context, random, days: plan.days, index: editing })
            dispatch({ type: 'setDay', weekStart, index: editing, slot })
          }
        }}
        onPick={(slot) => {
          if (editing !== null) dispatch({ type: 'setDay', weekStart, index: editing, slot })
          setEditing(null)
        }}
      />
    </section>
  )
}
