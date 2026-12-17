import type { Dish, DishId, Genre } from '@/types/dish'
import type { DayIndex, DaySlot } from '@/types/week'
import { describeCondition, isRuleActive, matchesCondition, type Rule } from '@/types/rule'

export type ProposeInput = {
  dishes: Dish[]
  rules: Rule[]
  weekStart: string // 月曜の日付 YYYY-MM-DD
  lastWeek?: DishId[] // 先週確定した料理
  fixed?: Partial<Record<DayIndex, DaySlot>> // 手動指定・外食で固定した日
  random: () => number // [0, 1) を返す。テストで結果を固定するため注入する
}

export type ProposeResult = {
  days: DaySlot[]
  unmet: string[] // 守れなかったルールの説明（優先順位の高い順）
}

const DAYS = 7
// 出発点の数。料理が少ないと1回の山登りは軽いが局所解に陥りやすいので、出発点を増やす。
// 14品で先週を避けた並びがあるのに外す確率は 300 で約2%、1500 で0%（2000回）
const MIN_RESTARTS = 10
const RESTART_BUDGET = 1500
// 1つのジャンルがこの日数を超えた分だけ減点する。超えなければジャンルの偏りは問わない
const GENRE_CAP = 3
const EAT_OUT = -1

// 1日分の選択。items の添字、外食は EAT_OUT
type Plan = number[]

// 固定日に登録にない料理 id があれば、その日だけ dish なしの項目になる
type Item = { id: DishId; dish?: Dish; inLastWeek: boolean }

// 提案の良さを測る1項目。小さいほど良い。criteria の並びがそのまま優先順位
type Criterion = {
  score: (plan: Plan) => number
  unmet?: (plan: Plan) => string // ない項目は破っても unmet に出さない
}

/** 週の属する月は木曜日の月（ISO 8601 と同じ）。月をまたぐ週は日数の多い側になる */
function monthOfWeek(weekStart: string): number {
  const [y, m, d] = weekStart.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + 3)).getUTCMonth() + 1
}

function shuffle<T>(xs: T[], random: () => number): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** 辞書式に小さいほうが良い */
function isBetter(a: number[], b: number[]): boolean {
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return a[i] < b[i]
  }
  return false
}

function ruleCriterion(rule: Rule, items: Item[]): Criterion {
  switch (rule.kind) {
    case 'weeklyQuota': {
      const matching = items.map((it) => it.dish !== undefined && matchesCondition(it.dish, rule.condition))
      const count = (plan: Plan) => {
        let n = 0
        for (const p of plan) if (p !== EAT_OUT && matching[p]) n++
        return n
      }
      return {
        score: (plan) => Math.abs(count(plan) - rule.minPerWeek),
        unmet: (plan) => `${describeCondition(rule.condition)}を週${rule.minPerWeek}回（${count(plan)}回）`,
      }
    }
  }
}

function baseCriteria(items: Item[]): Criterion[] {
  return [
    {
      // 前の日に同じ料理があれば1と数える
      score: (plan) => {
        let n = 0
        for (let i = 0; i < DAYS; i++) {
          if (plan[i] !== EAT_OUT && plan.indexOf(plan[i]) < i) n++
        }
        return n
      },
      unmet: () => '同じ料理が同じ週に2回以上ある',
    },
    {
      // 外食の日を挟めば続いたことにならない
      score: (plan) => {
        let n = 0
        for (let i = 0; i + 1 < DAYS; i++) {
          const a = items[plan[i]]?.dish
          const b = items[plan[i + 1]]?.dish
          if (a && b && a.protein === b.protein) n++
        }
        return n
      },
      unmet: () => '主な食材が2日続く日がある',
    },
    {
      score: (plan) => {
        let n = 0
        for (const p of plan) if (p !== EAT_OUT && items[p].inLastWeek) n++
        return n
      },
      unmet: () => '先週の料理を避けられなかった',
    },
    {
      score: (plan) => {
        const count = new Map<Genre, number>()
        for (const p of plan) {
          const genre = p === EAT_OUT ? undefined : items[p].dish?.genre
          if (genre) count.set(genre, (count.get(genre) ?? 0) + 1)
        }
        let excess = 0
        for (const n of count.values()) excess += Math.max(0, n - GENRE_CAP)
        return excess
      },
    },
  ]
}

type Setup = {
  items: Item[]
  fixedPlan: Map<number, number>
  criteria: Criterion[]
}

// 固定日の料理を items に引き当て、守る項目を優先順に並べる
function setup(input: Omit<ProposeInput, 'random'>): Setup {
  const { dishes } = input
  const fixed = input.fixed ?? {}
  const last = new Set(input.lastWeek)
  const month = monthOfWeek(input.weekStart)

  const items: Item[] = dishes.map((dish) => ({ id: dish.id, dish, inLastWeek: last.has(dish.id) }))
  const indexById = new Map(items.map((it, i) => [it.id, i]))

  const fixedPlan = new Map<number, number>()
  for (let day = 0; day < DAYS; day++) {
    const slot = fixed[day as DayIndex]
    if (!slot) continue
    if (slot.kind === 'eatOut') {
      fixedPlan.set(day, EAT_OUT)
      continue
    }
    let index = indexById.get(slot.dishId)
    if (index === undefined) {
      index = items.push({ id: slot.dishId, inLastWeek: last.has(slot.dishId) }) - 1
      indexById.set(slot.dishId, index)
    }
    fixedPlan.set(day, index)
  }

  const criteria = [
    ...input.rules.filter((r) => isRuleActive(r, month)).map((r) => ruleCriterion(r, items)),
    ...baseCriteria(items),
  ]
  return { items, fixedPlan, criteria }
}

const unmetOf = (criteria: Criterion[], plan: Plan, cost: number[]) =>
  criteria.flatMap((c, i) => (c.unmet && cost[i] > 0 ? [c.unmet(plan)] : []))

/** 決まった7日で守れていないルールの説明（優先順位の高い順）。提案と同じ項目で数える */
export function evaluate(input: Omit<ProposeInput, 'random' | 'fixed'> & { days: DaySlot[] }): string[] {
  const { fixedPlan, criteria } = setup({ ...input, fixed: Object.fromEntries(input.days.map((d, i) => [i, d])) })
  const plan = input.days.map((_, day) => fixedPlan.get(day) as number)
  return unmetOf(criteria, plan, criteria.map((c) => c.score(plan)))
}

/**
 * 登録した料理から7日分の主菜を選ぶ。
 * 守る順: 有効なルール（配列の順）→ 同じ料理を重ねない → 主な食材が続かない → 先週を避ける → ジャンルを偏らせない
 * 料理が1つもなく、固定していない日があれば例外を投げる。呼び出す側で先に確かめる
 */
export function propose(input: ProposeInput): ProposeResult {
  const { dishes, random } = input
  const { items, fixedPlan, criteria } = setup(input)

  const openDays = Array.from({ length: DAYS }, (_, i) => i).filter((i) => !fixedPlan.has(i))
  if (openDays.length > 0 && dishes.length === 0) {
    throw new Error('料理が登録されていません')
  }

  const cost = (plan: Plan) => criteria.map((c) => c.score(plan))
  const dishIndexes = dishes.map((_, i) => i)

  // 料理を重ねずに並べ、足りない日は乱択で埋める
  function initialPlan(): Plan {
    const order = shuffle(dishIndexes, random)
    let k = 0
    return Array.from(
      { length: DAYS },
      (_, day) => fixedPlan.get(day) ?? order[k++] ?? dishIndexes[Math.floor(random() * dishIndexes.length)],
    )
  }

  // 1日の差し替えと2日の入れ替えを、良くならなくなるまで繰り返す
  function climb(plan: Plan): number[] {
    let current = cost(plan)
    const tryChange = (apply: () => void, undo: () => void) => {
      apply()
      const c = cost(plan)
      if (isBetter(c, current)) {
        current = c
        return true
      }
      undo()
      return false
    }
    let improved = true
    while (improved) {
      improved = false
      for (const day of openDays) {
        for (const d of shuffle(dishIndexes, random)) {
          const old = plan[day]
          if (old === d) continue
          if (tryChange(() => (plan[day] = d), () => (plan[day] = old))) improved = true
        }
      }
      for (let a = 0; a < openDays.length; a++) {
        for (let b = a + 1; b < openDays.length; b++) {
          const i = openDays[a]
          const j = openDays[b]
          if (plan[i] === plan[j]) continue
          const swap = () => ([plan[i], plan[j]] = [plan[j], plan[i]])
          if (tryChange(swap, swap)) improved = true
        }
      }
    }
    return current
  }

  const restarts = Math.max(MIN_RESTARTS, Math.ceil(RESTART_BUDGET / Math.max(1, dishes.length)))
  let best = initialPlan()
  let bestCost = climb(best)
  for (let r = 1; r < restarts && openDays.length > 0; r++) {
    const plan = initialPlan()
    const c = climb(plan)
    if (isBetter(c, bestCost)) {
      best = plan
      bestCost = c
    }
  }

  const unmet = unmetOf(criteria, best, bestCost)
  const days = best.map((p): DaySlot => (p === EAT_OUT ? { kind: 'eatOut' } : { kind: 'dish', dishId: items[p].id }))
  return { days, unmet }
}
