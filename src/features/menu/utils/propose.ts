import type { Dish, DishId, Genre, Protein } from '@/types/dish'
import { describeCondition, isRuleActive, type Rule, type RuleCondition } from '@/types/rule'

export type DaySlot = { kind: 'dish'; dishId: DishId } | { kind: 'eatOut' }

export type ProposeInput = {
  dishes: Dish[]
  rules: Rule[]
  weekStart: string // 月曜の日付 YYYY-MM-DD
  lastWeek?: DishId[] // 先週確定した料理
  fixed?: Partial<Record<0 | 1 | 2 | 3 | 4 | 5 | 6, DaySlot>> // 手動指定・外食で固定した日
  random: () => number // テストで結果を固定するため注入する
}

export type ProposeResult = {
  days: DaySlot[]
  unmet: string[] // 守れなかったルールの説明（優先順位の高い順）
}

const DAYS = 7
// 乱択の出発点の数。料理200品・ルール5個でも 50 ms に十分収まる値
const RESTARTS = 10
const EAT_OUT = -1

// 1日分の選択肢。dishes の添字、外食は EAT_OUT
type Plan = number[]

type Item = {
  id: DishId
  protein?: Protein
  genre?: Genre
  inLastWeek: boolean
  matches: boolean[] // 有効なクォータルールごとに条件に合うか
}

/** 週の属する月は木曜日の月（ISO 8601 と同じ）。週をまたぐ月は日数の多い側になる */
function monthOfWeek(weekStart: string): number {
  const [y, m, d] = weekStart.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + 3)).getUTCMonth() + 1
}

function matchesCondition(dish: Dish, c: RuleCondition): boolean {
  switch (c.field) {
    case 'protein':
      return dish.protein === c.value
    case 'genre':
      return dish.genre === c.value
    case 'tag':
      return dish.tags.includes(c.value)
  }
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

/**
 * 登録した料理から7日分の主菜を選ぶ。
 * 守る順: 有効な週の回数ルール → 同じ料理を重ねない → 主な食材が続かない → 先週を避ける → 和洋中を散らす
 */
export function propose(input: ProposeInput): ProposeResult {
  const { dishes, rules, lastWeek = [], fixed = {}, random } = input
  const quotas = rules.filter((r) => isRuleActive(r, monthOfWeek(input.weekStart)))
  const last = new Set(lastWeek)

  const items: Item[] = dishes.map((d) => ({
    id: d.id,
    protein: d.protein,
    genre: d.genre,
    inLastWeek: last.has(d.id),
    matches: quotas.map((r) => matchesCondition(d, r.condition)),
  }))
  const indexById = new Map(items.map((it, i) => [it.id, i]))

  const fixedPlan = new Map<number, number>()
  for (let day = 0; day < DAYS; day++) {
    const slot = fixed[day as 0 | 1 | 2 | 3 | 4 | 5 | 6]
    if (!slot) continue
    if (slot.kind === 'eatOut') {
      fixedPlan.set(day, EAT_OUT)
      continue
    }
    // 登録にない id は、食材もジャンルもタグもない料理の日として数える
    let index = indexById.get(slot.dishId)
    if (index === undefined) {
      index = items.length
      items.push({ id: slot.dishId, inLastWeek: last.has(slot.dishId), matches: quotas.map(() => false) })
      indexById.set(slot.dishId, index)
    }
    fixedPlan.set(day, index)
  }

  const openDays = Array.from({ length: DAYS }, (_, i) => i).filter((i) => !fixedPlan.has(i))
  if (openDays.length > 0 && dishes.length === 0) {
    throw new Error('料理が登録されていません')
  }

  /** 優先順位の高い順に並べたコスト。辞書式比較で小さいほど良い */
  function cost(plan: Plan): number[] {
    const quotaDays = quotas.map(() => 0)
    const seen = new Set<number>()
    const genreCount = new Map<Genre, number>()
    let dishDays = 0
    let consecutive = 0
    let lastWeekDays = 0
    for (let i = 0; i < DAYS; i++) {
      const p = plan[i]
      if (p === EAT_OUT) continue
      const it = items[p]
      dishDays++
      seen.add(p)
      if (it.inLastWeek) lastWeekDays++
      if (it.genre) genreCount.set(it.genre, (genreCount.get(it.genre) ?? 0) + 1)
      for (let q = 0; q < quotas.length; q++) if (it.matches[q]) quotaDays[q]++
      const next = i + 1 < DAYS ? plan[i + 1] : EAT_OUT
      if (next !== EAT_OUT && it.protein !== undefined && items[next].protein === it.protein) consecutive++
    }
    let spread = 0
    for (const n of genreCount.values()) spread += n * n
    return [
      ...quotas.map((r, q) => Math.max(0, r.minPerWeek - quotaDays[q])),
      dishDays - seen.size,
      consecutive,
      lastWeekDays,
      spread,
    ]
  }

  function initialPlan(): Plan {
    const order = shuffle(dishes.map((_, i) => i), random)
    let k = 0
    return Array.from({ length: DAYS }, (_, day) => fixedPlan.get(day) ?? order[k++ % order.length])
  }

  function climb(plan: Plan): number[] {
    let current = cost(plan)
    let improved = true
    while (improved) {
      improved = false
      for (const day of openDays) {
        for (const d of shuffle(dishes.map((_, i) => i), random)) {
          if (plan[day] === d) continue
          const old = plan[day]
          plan[day] = d
          const c = cost(plan)
          if (isBetter(c, current)) {
            current = c
            improved = true
          } else {
            plan[day] = old
          }
        }
      }
      for (let a = 0; a < openDays.length; a++) {
        for (let b = a + 1; b < openDays.length; b++) {
          const i = openDays[a]
          const j = openDays[b]
          if (plan[i] === plan[j]) continue
          ;[plan[i], plan[j]] = [plan[j], plan[i]]
          const c = cost(plan)
          if (isBetter(c, current)) {
            current = c
            improved = true
          } else {
            ;[plan[i], plan[j]] = [plan[j], plan[i]]
          }
        }
      }
    }
    return current
  }

  let best: Plan
  let bestCost: number[]
  if (openDays.length === 0) {
    best = initialPlan()
    bestCost = cost(best)
  } else {
    best = []
    bestCost = []
    for (let r = 0; r < RESTARTS; r++) {
      const plan = initialPlan()
      const c = climb(plan)
      if (r === 0 || isBetter(c, bestCost)) {
        best = plan
        bestCost = c
      }
    }
  }

  const unmet: string[] = []
  quotas.forEach((rule, q) => {
    const shortfall = bestCost[q]
    if (shortfall > 0) {
      unmet.push(`${describeCondition(rule.condition)}を週${rule.minPerWeek}回以上（${rule.minPerWeek - shortfall}回）`)
    }
  })
  const n = quotas.length
  if (bestCost[n] > 0) unmet.push('同じ料理が同じ週に2回以上ある')
  if (bestCost[n + 1] > 0) unmet.push('主な食材が2日続く日がある')
  if (bestCost[n + 2] > 0) unmet.push('先週の料理を避けられなかった')

  const days: DaySlot[] = best.map((p) => (p === EAT_OUT ? { kind: 'eatOut' } : { kind: 'dish', dishId: items[p].id }))
  return { days, unmet }
}
