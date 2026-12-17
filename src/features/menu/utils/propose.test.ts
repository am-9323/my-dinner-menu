import { describe, expect, it } from 'vitest'
import type { Dish, DishId, Genre, Protein } from '@/types/dish'
import type { Rule } from '@/types/rule'
import type { DaySlot } from '@/types/week'
import { evaluate, propose, type ProposeInput } from './propose'

function mulberry32(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function dish(id: string, protein: Protein, extra: { genre?: Genre; tags?: string[] } = {}): Dish {
  return { id: id as DishId, name: id, protein, genre: extra.genre, tags: extra.tags ?? [] }
}

const WEEK = '2026-06-08' // 4日目も6月

function run(overrides: Partial<ProposeInput> & Pick<ProposeInput, 'dishes'>, seed = 1) {
  return propose({ rules: [], weekStart: WEEK, random: mulberry32(seed), ...overrides })
}

function ids(days: DaySlot[]): string[] {
  return days.flatMap((d) => (d.kind === 'dish' ? [d.dishId as string] : []))
}

function quota(id: string, condition: Rule['condition'], months?: Rule['months']): Rule {
  return { kind: 'weeklyQuota', id, minPerWeek: 1, condition, months }
}

const varied = [
  dish('a', 'meat'),
  dish('b', 'fish'),
  dish('c', 'other'),
  dish('d', 'meat'),
  dish('e', 'fish'),
  dish('f', 'other'),
  dish('g', 'meat'),
  dish('h', 'fish'),
  dish('i', 'other'),
]

const mixed = (n: number) =>
  Array.from({ length: n }, (_, i) => dish(`x${i}`, i % 2 ? 'meat' : 'other'))

describe('propose: 週の回数ルール', () => {
  it('魚を週1回にする', () => {
    const dishes = [...mixed(8), dish('fish', 'fish')]
    for (let seed = 1; seed <= 5; seed++) {
      const r = run({ dishes, rules: [quota('fish', { field: 'protein', value: 'fish' })] }, seed)
      expect(ids(r.days)).toContain('fish')
      expect(r.unmet).toEqual([])
    }
  })

  const nabeRule = quota('nabe', { field: 'tag', value: '鍋' }, { from: 11, to: 2 })
  const nabeDishes = [...varied, dish('nabe', 'meat', { tags: ['鍋'] })]

  it.each([
    ['12月', '2026-12-14'],
    ['年をまたいだ1月', '2027-01-11'],
  ])('鍋ルール（11〜2月）が%sの週に効く', (_, weekStart) => {
    for (let seed = 1; seed <= 5; seed++) {
      const r = run({ dishes: nabeDishes, rules: [nabeRule], weekStart }, seed)
      expect(ids(r.days)).toContain('nabe')
      expect(r.unmet).toEqual([])
    }
  })

  it('期間外の6月は鍋を強制せず、unmet にも出さない', () => {
    const dishes = [...varied, dish('nabe', 'meat', { tags: ['鍋'] })]
    const forced = Array.from({ length: 20 }, (_, seed) => run({ dishes, rules: [nabeRule] }, seed + 1))
    expect(forced.some((r) => !ids(r.days).includes('nabe'))).toBe(true)
    expect(forced.every((r) => r.unmet.length === 0)).toBe(true)
  })

  it('月の境目は週の4日目の月で決まる', () => {
    const feb = quota('nabe', { field: 'tag', value: '鍋' }, { from: 2, to: 2 })
    const unmetOf = (rule: Rule, weekStart: string) => run({ dishes: varied, rules: [rule], weekStart }).unmet
    // 2/22 始まりの4日目は 2/25（2月）、3/1 始まりは 3/4（3月）
    expect(unmetOf(feb, '2027-02-22')).toEqual(['タグ「鍋」を週1回（0回）'])
    expect(unmetOf(feb, '2027-03-01')).toEqual([])
    // 1/26 始まりは 2月に3日かかるが4日目 1/29 は1月
    expect(unmetOf(feb, '2026-01-26')).toEqual([])
    const mar = quota('nabe', { field: 'tag', value: '鍋' }, { from: 3, to: 3 })
    // 2/23 始まりは4日目 2/26（2月）、3/30 始まりは4日目 4/2（4月）
    expect(unmetOf(mar, '2026-02-23')).toEqual([])
    expect(unmetOf(mar, '2026-03-30')).toEqual([])
    expect(unmetOf(mar, '2026-03-02')).toHaveLength(1)
  })
})

describe('propose: 通常のルール', () => {
  it('料理が足りるなら同じ料理を重ねない', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const r = run({ dishes: varied }, seed)
      expect(new Set(ids(r.days)).size).toBe(7)
      expect(r.unmet).toEqual([])
    }
  })

  it('できるかぎり主な食材を2日続けない', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const r = run({ dishes: varied }, seed)
      const proteins = ids(r.days).map((id) => varied.find((d) => d.id === id)?.protein)
      proteins.forEach((p, i) => expect(p).not.toBe(proteins[i + 1]))
    }
  })

  it('代わりがあれば先週の料理を避ける', () => {
    const lastWeek = ['a', 'b'] as DishId[]
    for (let seed = 1; seed <= 10; seed++) {
      const r = run({ dishes: varied, lastWeek }, seed)
      expect(ids(r.days).filter((id) => lastWeek.includes(id as DishId))).toEqual([])
      expect(r.unmet).toEqual([])
    }
  })
})

describe('propose: 守れないとき', () => {
  it('魚の料理しかないと、魚の回数ルール（多すぎ）と食材の連続が unmet になる', () => {
    const dishes = Array.from({ length: 9 }, (_, i) => dish(`f${i}`, 'fish'))
    const r = run({ dishes, rules: [quota('fish', { field: 'protein', value: 'fish' })] })
    expect(r.unmet).toEqual(['魚を週1回（7回）', '主な食材が2日続く日がある'])
  })

  it('回数ルールは多すぎても破ったと数え、合う料理が多くても週1回に抑える', () => {
    const dishes = [...Array.from({ length: 6 }, (_, i) => dish(`f${i}`, 'fish')), dish('m1', 'meat'), dish('m2', 'meat'), dish('o1', 'other'), dish('o2', 'other'), dish('o3', 'other'), dish('o4', 'other')]
    const r = run({ dishes, rules: [quota('fish', { field: 'protein', value: 'fish' })] })
    expect(ids(r.days).filter((id) => id.startsWith('f'))).toHaveLength(1)
    expect(r.unmet).toEqual([])
  })

  it('料理が3品だと、重複が unmet になる（食材の連続より優先して守る）', () => {
    const dishes = [dish('a', 'meat'), dish('b', 'fish'), dish('c', 'other')]
    const r = run({ dishes })
    expect(r.unmet).toContain('同じ料理が同じ週に2回以上ある')
    expect(r.days).toHaveLength(7)
  })

  it('食材の連続より重複を避けることを優先する', () => {
    // 肉5品・魚2品の7品は重複なしで並べられるが、肉を隣り合わせにせずには置けない
    const dishes = [...Array.from({ length: 5 }, (_, i) => dish(`m${i}`, 'meat')), dish('f1', 'fish'), dish('f2', 'fish')]
    const r = run({ dishes })
    expect(new Set(ids(r.days)).size).toBe(7)
    expect(r.unmet).toEqual(['主な食材が2日続く日がある'])
  })

  it('合う料理がない回数ルールだけが unmet になり、ほかは守る', () => {
    const rules = [
      quota('fish', { field: 'protein', value: 'fish' }),
      quota('nabe', { field: 'tag', value: '鍋' }),
      quota('wa', { field: 'genre', value: 'japanese' }),
    ]
    // 魚は1品だけにして、魚ちょうど1回と食材の連続なしを両立できるようにする
    const dishes = varied.map((d, i) => (i === 0 ? dish(d.id, 'fish', { genre: 'western' }) : d.protein === 'fish' ? dish(d.id, 'other') : d))
    const r = run({ dishes, rules })
    expect(r.unmet).toEqual(['タグ「鍋」を週1回（0回）', '「和」のジャンルを週1回（0回）'])
    expect(new Set(ids(r.days)).size).toBe(7)
  })

  it('先週の料理を避けられないときは最後に unmet になる', () => {
    const r = run({ dishes: varied, lastWeek: varied.slice(0, 8).map((d) => d.id) })
    expect(r.unmet).toEqual(['先週の料理を避けられなかった'])
  })

  it('優先順位の高い順に unmet に並ぶ', () => {
    const dishes = [dish('a', 'meat'), dish('b', 'meat')]
    const rules = [quota('fish', { field: 'protein', value: 'fish' })]
    const r = run({ dishes, rules, lastWeek: ['a' as DishId] })
    expect(r.unmet).toEqual([
      '魚を週1回（0回）',
      '同じ料理が同じ週に2回以上ある',
      '主な食材が2日続く日がある',
      '先週の料理を避けられなかった',
    ])
  })

  it('料理がなく空き日があると例外を投げる', () => {
    expect(() => run({ dishes: [] })).toThrow()
  })
})

describe('propose: 固定した日', () => {
  it('固定した日は外食も料理もそのまま返す', () => {
    const fixed = {
      0: { kind: 'eatOut' },
      3: { kind: 'dish', dishId: 'a' as DishId },
      6: { kind: 'dish', dishId: 'unknown' as DishId },
    } as const
    for (let seed = 1; seed <= 5; seed++) {
      const r = run({ dishes: varied, fixed }, seed)
      expect(r.days[0]).toEqual({ kind: 'eatOut' })
      expect(r.days[3]).toEqual({ kind: 'dish', dishId: 'a' })
      expect(r.days[6]).toEqual({ kind: 'dish', dishId: 'unknown' })
      expect(ids(r.days).filter((id) => id === 'a')).toHaveLength(1)
    }
  })

  it('固定した日も回数ルールに数える', () => {
    const dishes = [...mixed(8), dish('fish', 'fish')]
    const fixed = { 2: { kind: 'dish', dishId: 'fish' as DishId } } as const
    const r = run({ dishes, fixed, rules: [quota('fish', { field: 'protein', value: 'fish' })] })
    expect(ids(r.days).filter((id) => id === 'fish')).toHaveLength(1)
    expect(r.unmet).toEqual([])
  })

  it('全日固定なら料理がなくてもそのまま返す', () => {
    const fixed = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((i) => [i, { kind: 'eatOut' }])) as ProposeInput['fixed']
    const r = run({ dishes: [], fixed })
    expect(r.days).toEqual(Array.from({ length: 7 }, () => ({ kind: 'eatOut' })))
  })

  it('外食の日を挟めば同じ食材が続いたことにならない', () => {
    const dishes = [dish('m1', 'meat'), dish('m2', 'meat')]
    const fixed = {
      0: { kind: 'dish', dishId: 'm1' as DishId },
      1: { kind: 'eatOut' },
      2: { kind: 'dish', dishId: 'm2' as DishId },
      3: { kind: 'eatOut' },
      4: { kind: 'eatOut' },
      5: { kind: 'eatOut' },
      6: { kind: 'eatOut' },
    } as const
    expect(run({ dishes, fixed }).unmet).toEqual([])
  })
})

describe('propose: 再現性とばらつき', () => {
  it('同じ乱数の種なら同じ結果になる', () => {
    expect(run({ dishes: varied }, 42)).toEqual(run({ dishes: varied }, 42))
  })

  it('和洋中は3ジャンルあるとき1ジャンルが3日を超えない', () => {
    const genres: Genre[] = ['japanese', 'western', 'chinese']
    const dishes = Array.from({ length: 30 }, (_, i) => dish(`d${i}`, (['meat', 'fish', 'other'] as const)[i % 3], { genre: genres[Math.floor(i / 3) % 3] }))
    for (let seed = 1; seed <= 10; seed++) {
      const r = run({ dishes, rules: [quota('fish', { field: 'protein', value: 'fish' })] }, seed)
      const count = new Map<Genre | undefined, number>()
      for (const id of ids(r.days)) {
        const g = dishes.find((d) => d.id === id)?.genre
        count.set(g, (count.get(g) ?? 0) + 1)
      }
      expect(Math.max(...count.values())).toBeLessThanOrEqual(3)
    }
  })
})

describe('propose: ジャンル未設定の料理', () => {
  it('ジャンルのない料理ばかりが選ばれることはない', () => {
    const genres: Genre[] = ['japanese', 'western', 'chinese']
    const proteins: Protein[] = ['meat', 'fish', 'other']
    const dishes = [
      ...Array.from({ length: 14 }, (_, i) => dish(`g${i}`, proteins[i % 3], { genre: genres[i % 3] })),
      ...Array.from({ length: 7 }, (_, i) => dish(`n${i}`, proteins[(i + 1) % 3])),
    ]
    let noGenre = 0
    for (let seed = 1; seed <= 50; seed++) {
      noGenre += ids(run({ dishes }, seed).days).filter((id) => id.startsWith('n')).length
    }
    // 21品中7品なので、偏りがなければ約3分の1
    expect(noGenre / (50 * 7)).toBeLessThan(0.5)
  })
})

describe('propose: 探索の質', () => {
  // 先週の7品を除いた7品で、主な食材が続かない並びがあるときは、先週の料理を必ず避ける
  const dishes = Array.from({ length: 14 }, (_, i) => dish(`d${i}`, (['meat', 'fish', 'other'] as const)[i % 3]))
  const hasAlternatingOrder = (ds: Dish[]) => {
    const count = (p: Protein) => ds.filter((d) => d.protein === p).length
    return Math.max(count('meat'), count('fish'), count('other')) <= 4 // 7日で同じ食材が続かないのは4日まで
  }

  it('先週を避けた並びがあるのに先週の料理を使うことがない', () => {
    let reused = 0
    let checked = 0
    for (let seed = 1; seed <= 300; seed++) {
      const random = mulberry32(seed)
      const lastWeek = ids(propose({ dishes, rules: [], weekStart: WEEK, random }).days) as DishId[]
      const rest = dishes.filter((d) => !lastWeek.includes(d.id))
      if (!hasAlternatingOrder(rest)) continue
      checked++
      const next = propose({ dishes, rules: [], weekStart: WEEK, lastWeek, random })
      if (ids(next.days).some((id) => lastWeek.includes(id as DishId))) reused++
    }
    expect(checked).toBeGreaterThan(200)
    expect(reused).toBe(0)
    // propose を600回呼ぶので手元でも約4秒かかり、既定の5秒では CI で時間切れになる
  }, 20_000)
})

describe('propose: 性能', () => {
  it('料理200品・ルール5個で1回 50 ms 未満', () => {
    const dishes = Array.from({ length: 200 }, (_, i) =>
      dish(`d${i}`, (['meat', 'fish', 'other'] as const)[i % 3], {
        genre: (['japanese', 'western', 'chinese', 'other'] as const)[i % 4],
        tags: i % 7 === 0 ? ['鍋'] : [],
      }),
    )
    const rules = [
      quota('fish', { field: 'protein', value: 'fish' }),
      quota('nabe', { field: 'tag', value: '鍋' }, { from: 11, to: 2 }),
      quota('wa', { field: 'genre', value: 'japanese' }),
      quota('cn', { field: 'genre', value: 'chinese' }),
      quota('meat', { field: 'protein', value: 'meat' }),
    ]
    const input = { dishes, rules, weekStart: '2026-12-14', lastWeek: dishes.slice(0, 7).map((d) => d.id) }
    propose({ ...input, random: mulberry32(0) })
    const times = [1, 2, 3, 4, 5].map((seed) => {
      const start = performance.now()
      propose({ ...input, random: mulberry32(seed) })
      return performance.now() - start
    })
    const median = times.sort((a, b) => a - b)[2]
    expect(median).toBeLessThan(50)
  })
})

describe('evaluate', () => {
  const dishes = [dish('m1', 'meat'), dish('m2', 'meat'), dish('f1', 'fish'), dish('o1', 'other')]
  const slot = (id: string): DaySlot => ({ kind: 'dish', dishId: id as DishId })
  const week = (...xs: string[]) => xs.map(slot)
  const base = { dishes, rules: [], weekStart: WEEK }

  it('守れている7日は空', () => {
    const days = [...week('m1', 'f1', 'm2', 'o1'), ...Array.from({ length: 3 }, (): DaySlot => ({ kind: 'eatOut' }))]
    expect(evaluate({ ...base, days })).toEqual([])
  })

  it('重複・食材の連続・先週の再登場を、優先順位の順に挙げる', () => {
    const days = week('m1', 'm1', 'f1', 'o1', 'f1', 'o1', 'f1')
    expect(evaluate({ ...base, lastWeek: ['o1' as DishId], days })).toEqual([
      '同じ料理が同じ週に2回以上ある',
      '主な食材が2日続く日がある',
      '先週の料理を避けられなかった',
    ])
  })

  it('ルールを守れていなければ先頭に挙げる', () => {
    const days = [...week('m1', 'f1', 'm2', 'o1'), ...Array.from({ length: 3 }, (): DaySlot => ({ kind: 'eatOut' }))]
    const rules = [quota('nabe', { field: 'tag', value: '鍋' })]
    expect(evaluate({ ...base, rules, days })).toEqual(['タグ「鍋」を週1回（0回）'])
  })

  it('提案が返す unmet と同じ結果になる', () => {
    const input = { dishes: mixed(5), rules: [], weekStart: WEEK }
    const r = run(input)
    expect(evaluate({ ...input, days: r.days })).toEqual(r.unmet)
  })
})
