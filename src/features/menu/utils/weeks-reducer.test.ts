import { describe, expect, it } from 'vitest'
import type { DishId } from '@/types/dish'
import type { DaySlot, WeekPlan } from '@/types/week'
import { weeksReducer } from './weeks-reducer'

const dish = (id: string): DaySlot => ({ kind: 'dish', dishId: id as DishId })
const eatOut: DaySlot = { kind: 'eatOut' }
const days = (id: string): DaySlot[] => Array.from({ length: 7 }, () => dish(id))

describe('weeksReducer', () => {
  const draftA: WeekPlan = { status: 'draft', weekStart: '2026-12-21', days: days('a') }
  const doneB: WeekPlan = { status: 'confirmed', weekStart: '2026-12-14', days: days('b'), confirmedAt: 't' }

  it('draft は新しい週を下書きで追加する', () => {
    expect(weeksReducer([doneB], { type: 'draft', weekStart: '2026-12-21', days: days('a') })).toEqual([doneB, draftA])
  })

  it('draft は同じ週があれば重複させず置き換える', () => {
    expect(weeksReducer([draftA], { type: 'draft', weekStart: '2026-12-21', days: days('c') })).toEqual([
      { ...draftA, days: days('c') },
    ])
  })

  it('draft は確定済みの週も下書きに戻して置き換える', () => {
    const [week] = weeksReducer([doneB], { type: 'draft', weekStart: '2026-12-14', days: days('c') })
    expect(week).toEqual({ status: 'draft', weekStart: '2026-12-14', days: days('c') })
  })

  it('setDay は指定した日だけ差し替える', () => {
    const [week] = weeksReducer([draftA], { type: 'setDay', weekStart: '2026-12-21', index: 2, slot: eatOut })
    expect(week.days).toEqual([dish('a'), dish('a'), eatOut, dish('a'), dish('a'), dish('a'), dish('a')])
  })

  it('setDay は確定済みの週を変えない', () => {
    expect(weeksReducer([doneB], { type: 'setDay', weekStart: '2026-12-14', index: 0, slot: eatOut })).toEqual([doneB])
  })

  it('setDay は他の週を変えない', () => {
    expect(weeksReducer([doneB, draftA], { type: 'setDay', weekStart: '2026-12-21', index: 0, slot: eatOut })[0]).toBe(
      doneB,
    )
  })

  it('confirm は下書きを確定にして日時を残す', () => {
    expect(weeksReducer([draftA], { type: 'confirm', weekStart: '2026-12-21', confirmedAt: 'now' })).toEqual([
      { status: 'confirmed', weekStart: '2026-12-21', days: days('a'), confirmedAt: 'now' },
    ])
  })

  it('confirm は確定済みの日時を書き換えない', () => {
    expect(weeksReducer([doneB], { type: 'confirm', weekStart: '2026-12-14', confirmedAt: 'now' })).toEqual([doneB])
  })

  it('reopen は確定を下書きに戻し、日はそのまま残す', () => {
    expect(weeksReducer([doneB], { type: 'reopen', weekStart: '2026-12-14' })).toEqual([
      { status: 'draft', weekStart: '2026-12-14', days: days('b') },
    ])
  })

  describe('swapDays', () => {
    const mixed: WeekPlan = {
      status: 'draft',
      weekStart: '2026-12-21',
      days: [dish('a'), dish('b'), dish('c'), eatOut, dish('e'), dish('f'), dish('g')],
    }

    it('指定した2日の中身だけを入れ替える', () => {
      const [week] = weeksReducer([mixed], { type: 'swapDays', weekStart: '2026-12-21', from: 0, to: 3 })
      expect(week).toEqual({ ...mixed, days: [eatOut, dish('b'), dish('c'), dish('a'), dish('e'), dish('f'), dish('g')] })
    })

    it('from と to を逆にしても同じ結果になる', () => {
      const forward = weeksReducer([mixed], { type: 'swapDays', weekStart: '2026-12-21', from: 1, to: 5 })
      const backward = weeksReducer([mixed], { type: 'swapDays', weekStart: '2026-12-21', from: 5, to: 1 })
      expect(backward).toEqual(forward)
    })

    it('同じ日どうしなら何も変えない', () => {
      expect(weeksReducer([mixed], { type: 'swapDays', weekStart: '2026-12-21', from: 2, to: 2 })).toEqual([mixed])
    })

    it('確定済みの週は変えない', () => {
      expect(weeksReducer([doneB], { type: 'swapDays', weekStart: '2026-12-14', from: 0, to: 1 })).toEqual([doneB])
    })

    it('他の週は変えない', () => {
      const [other] = weeksReducer([doneB, mixed], { type: 'swapDays', weekStart: '2026-12-21', from: 0, to: 1 })
      expect(other).toBe(doneB)
    })
  })

  it('存在しない週への操作は何もしない', () => {
    expect(weeksReducer([draftA], { type: 'confirm', weekStart: '2027-01-04', confirmedAt: 'now' })).toEqual([draftA])
    expect(weeksReducer([draftA], { type: 'reopen', weekStart: '2027-01-04' })).toEqual([draftA])
  })
})
