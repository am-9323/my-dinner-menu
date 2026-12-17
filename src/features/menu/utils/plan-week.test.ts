import { describe, expect, it } from 'vitest'
import type { Dish, DishId } from '@/types/dish'
import type { DayIndex, DaySlot, WeekPlan } from '@/types/week'
import type { Rule } from '@/types/rule'
import { lastWeekDishes, proposeWeek, rerollDay, unmetRules } from './plan-week'

const dish = (id: string, protein: Dish['protein'] = 'meat'): Dish => ({
  id: id as DishId,
  name: id,
  protein,
  tags: [],
})
const slot = (id: string): DaySlot => ({ kind: 'dish', dishId: id as DishId })
const week = (weekStart: string, ids: string[], status: 'draft' | 'confirmed' = 'confirmed'): WeekPlan =>
  status === 'draft'
    ? { status, weekStart, days: ids.map(slot) }
    : { status, weekStart, days: ids.map(slot), confirmedAt: 't' }

const WEEK = '2026-12-21'
const many = Array.from({ length: 14 }, (_, i) => dish(`d${i}`, (['meat', 'fish', 'other'] as const)[i % 3]))

// 呼ぶたびに別の値を返す、決まった乱数
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

// 週・料理・乱数の既定値つき。テストごとに関係するものだけ上書きする
const ctx = (overrides: Partial<Parameters<typeof proposeWeek>[0]> = {}) => ({
  dishes: many,
  rules: [] as Rule[],
  weeks: [] as WeekPlan[],
  weekStart: WEEK,
  random: seeded(1),
  ...overrides,
})

describe('lastWeekDishes', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g']

  it('対象より前で、いちばん新しい確定済みの週の料理を返す', () => {
    const weeks = [week('2026-12-07', ids.map((i) => i + '0')), week('2026-12-14', ids)]
    expect(lastWeekDishes(weeks, WEEK)).toEqual(ids)
  })

  it('対象の週と日が重なる週（月曜始まりだったころの週）は使わない', () => {
    const weeks = [week('2026-12-12', ids), week('2026-12-21', ids.map((i) => i + '0'))]
    expect(lastWeekDishes(weeks, '2026-12-26')).toEqual(ids)
    expect(lastWeekDishes(weeks, '2026-12-19')).toEqual(ids)
  })

  it('下書きの週は使わない', () => {
    expect(lastWeekDishes([week('2026-12-14', ids, 'draft')], WEEK)).toEqual([])
  })

  it('対象の週と、それより後の週は使わない', () => {
    expect(lastWeekDishes([week(WEEK, ids), week('2026-12-28', ids)], WEEK)).toEqual([])
  })

  it('外食の日は含めない', () => {
    const w: WeekPlan = { status: 'confirmed', weekStart: '2026-12-14', days: [slot('a'), { kind: 'eatOut' }], confirmedAt: 't' }
    expect(lastWeekDishes([w], WEEK)).toEqual(['a'])
  })
})

describe('proposeWeek', () => {
  it('確定済みの先週の料理を避ける', () => {
    const last = ['d0', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6']
    const { days } = proposeWeek(ctx({ weeks: [week('2026-12-14', last)] }))
    expect(days.filter((d) => d.kind === 'dish' && last.includes(d.dishId))).toEqual([])
  })
})

describe('ルールの反映', () => {
  const nabe: Dish = { ...dish('nabe', 'fish'), tags: ['鍋'] }
  const dishes = [...many.slice(0, 9), nabe]
  const rule: Rule = {
    kind: 'weeklyQuota',
    id: 'r',
    minPerWeek: 1,
    condition: { field: 'tag', value: '鍋' },
    months: { from: 11, to: 2 },
  }

  it('期間内の週の提案に、条件に合う料理が入る', () => {
    for (const seed of [1, 2, 3]) {
      const { days } = proposeWeek(ctx({ dishes, rules: [rule], random: seeded(seed) }))
      expect(days).toContainEqual(slot('nabe'))
    }
  })

  it('守れていない7日は、手で直したあとでも挙げる', () => {
    const days = ['d0', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6'].map(slot)
    expect(unmetRules({ ...ctx({ dishes, rules: [rule] }), days })).toHaveLength(1)
    expect(unmetRules({ ...ctx({ dishes, rules: [rule], weekStart: '2026-06-22' }), days })).toEqual([])
  })
})

describe('rerollDay', () => {
  const days = ['d0', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6'].map(slot)

  it('その日の料理を別の物に変える', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const next = rerollDay({ ...ctx({ random: seeded(seed) }), days, index: 3 })
      expect(next).not.toEqual(days[3])
    }
  })

  it('料理が1つだけなら同じ料理でも返す', () => {
    const next = rerollDay({ ...ctx({ dishes: [dish('only')] }), days: Array(7).fill(slot('only')), index: 0 })
    expect(next).toEqual(slot('only'))
  })

  it('外食の日も料理に選び直せる', () => {
    const withOut = days.map((d, i) => (i === 2 ? ({ kind: 'eatOut' } as DaySlot) : d))
    const next = rerollDay({ ...ctx(), days: withOut, index: 2 as DayIndex })
    expect(next.kind).toBe('dish')
  })
})

describe('unmetRules', () => {
  it('手で並べた7日の守れなかった点を数える', () => {
    const dishes = [dish('a'), dish('b')]
    const days = ['a', 'a', 'b', 'b', 'a', 'b', 'a'].map(slot)
    expect(unmetRules({ ...ctx({ dishes }), days })).toContain('同じ料理が同じ週に2回以上ある')
  })

  it('守れていれば空', () => {
    const days = ['d0', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6'].map(slot)
    expect(unmetRules({ ...ctx(), days })).toEqual([])
  })

  it('先週の料理を使っていれば挙げる', () => {
    const days = ['d0', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6'].map(slot)
    const weeks = [week('2026-12-14', ['d0'])]
    expect(unmetRules({ ...ctx({ weeks }), days })).toEqual(['先週の料理を避けられなかった'])
  })
})
