import { useEffect, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { DayList } from '@/features/menu/components/day-list'
import { DayDrawer, type EditingDay } from '@/features/menu/components/day-drawer'
import { proposeWeek, rerollDay, unmetRules } from '@/features/menu/utils/plan-week'
import {
  addDays,
  dayLabel,
  neighborDay,
  nextWeekStart,
  thisWeekStart,
  todayString,
} from '@/features/menu/utils/week-dates'
import { type WeekAction, weeksReducer } from '@/features/menu/utils/weeks-reducer'
import type { Dish } from '@/types/dish'
import type { Rule } from '@/types/rule'
import type { DayIndex, WeekPlan } from '@/types/week'

type Props = {
  dishes: Dish[]
  rules: Rule[]
  weeks: WeekPlan[]
  onChange: (weeks: WeekPlan[]) => void
}

const random = Math.random

/** 今日の日付。アプリを開いたまま日をまたぐ（iOS は PWA を再開する）ので、画面に戻るたびに取り直す */
function useToday(): Date {
  const [today, setToday] = useState(() => new Date())
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== 'visible') return
      const now = new Date()
      setToday((prev) => (todayString(prev) === todayString(now) ? prev : now))
    }
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [])
  return today
}

export function MenuScreen({ dishes, rules, weeks, onChange }: Props) {
  const dispatch = (action: WeekAction) => onChange(weeksReducer(weeks, action))
  const today = useToday()
  const todayDate = todayString(today)
  const thisStart = thisWeekStart(today)
  const nextStart = nextWeekStart(today)

  // 選んだ週。日をまたいで今週・来週のどちらでもなくなったら、既定に戻す
  const [chosen, setChosen] = useState<string | null>(null)
  const defaultStart = weeks.some((w) => w.weekStart === thisStart) ? thisStart : nextStart
  const weekStart = chosen === thisStart || chosen === nextStart ? chosen : defaultStart
  const plan = weeks.find((w) => w.weekStart === weekStart)

  // 直す日。下書きの週を見ている間だけ持ち、確定・週の切り替え・別タブの更新で外れたら捨てる
  const [selected, setSelected] = useState<{ weekStart: string; index: DayIndex } | null>(null)
  const selectable = plan?.status === 'draft' && selected?.weekStart === weekStart
  if (selected && !selectable) setSelected(null)
  const editingDay: EditingDay | null =
    plan?.status === 'draft' && selectable ? { index: selected.index, slot: plan.days[selected.index] } : null

  const context = { dishes, rules, weeks, weekStart }
  const proposeAll = () =>
    dispatch({ type: 'draft', weekStart, days: proposeWeek({ ...context, random }).days })
  const unmet = plan?.status === 'draft' ? unmetRules({ ...context, days: plan.days }) : []

  return (
    <section>
      <h1 className="text-2xl font-bold">献立</h1>
      <ToggleGroup
        type="single"
        variant="outline"
        value={weekStart === thisStart ? 'this' : 'next'}
        onValueChange={(v) => v && setChosen(v === 'this' ? thisStart : nextStart)}
        aria-label="表示する週"
        className="mt-3"
      >
        <ToggleGroupItem value="this" className="h-11 px-5">
          今週
        </ToggleGroupItem>
        <ToggleGroupItem value="next" className="h-11 px-5">
          来週
        </ToggleGroupItem>
      </ToggleGroup>
      <p className="mt-2 text-muted-foreground">
        {dayLabel(weekStart)}〜{dayLabel(addDays(weekStart, 6))}
      </p>

      {!plan && dishes.length === 0 && (
        <p className="mt-6 text-muted-foreground">
          料理がまだありません。先に「料理」タブで登録してください。
        </p>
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
              <Button
                variant="outline"
                className="h-11"
                onClick={() => dispatch({ type: 'reopen', weekStart })}
              >
                直す
              </Button>
            </div>
          )}
          {unmet.length > 0 && (
            <p role="status" className="mt-4 text-sm text-muted-foreground">
              守れなかったルール: {unmet.join('、')}
            </p>
          )}
          <DayList
            plan={plan}
            dishes={dishes}
            todayDate={todayDate}
            onSelect={(index) => setSelected({ weekStart, index })}
            onSwap={(from, to) => dispatch({ type: 'swapDays', weekStart, from, to })}
          />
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
                onClick={() =>
                  dispatch({ type: 'confirm', weekStart, confirmedAt: new Date().toISOString() })
                }
              >
                確定
              </Button>
            </div>
          )}
        </>
      )}

      <DayDrawer
        editingDay={editingDay}
        weekStart={weekStart}
        dishes={dishes}
        onClose={() => setSelected(null)}
        onReroll={() => {
          if (editingDay && plan) {
            const slot = rerollDay({ ...context, random, days: plan.days, index: editingDay.index })
            dispatch({ type: 'setDay', weekStart, index: editingDay.index, slot })
          }
        }}
        onSwapWithNeighbor={(offset) => {
          if (!editingDay) return
          const to = neighborDay(editingDay.index, offset)
          if (to === undefined) return
          dispatch({ type: 'swapDays', weekStart, from: editingDay.index, to })
          // 入れ替えた料理を追って、開いている日も隣に移す
          setSelected({ weekStart, index: to })
        }}
        onPick={(slot) => {
          if (editingDay) dispatch({ type: 'setDay', weekStart, index: editingDay.index, slot })
          setSelected(null)
        }}
      />
    </section>
  )
}
