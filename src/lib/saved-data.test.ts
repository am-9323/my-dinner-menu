import { describe, expect, it } from 'vitest'
import { LATEST_VERSION, MIGRATIONS, emptySavedData, parseSavedData } from './saved-data'

const dishes = [
    { id: 'a', name: '生姜焼き', protein: 'meat', genre: 'japanese', tags: ['定番'] },
    { id: 'b', name: '麻婆豆腐', protein: 'other', tags: [] },
]
const days = Array.from({ length: 7 }, (_, i) => (i === 6 ? { kind: 'eatOut' } : { kind: 'dish', dishId: 'a' }))
const draft = { status: 'draft', weekStart: '2026-12-21', days }
const confirmed = { status: 'confirmed', weekStart: '2026-12-14', days, confirmedAt: '2026-12-13T10:00:00.000Z' }
const rules = [
  { kind: 'weeklyQuota', id: 'r1', minPerWeek: 1, condition: { field: 'protein', value: 'fish' } },
  { kind: 'weeklyQuota', id: 'r2', minPerWeek: 2, condition: { field: 'tag', value: '鍋' }, months: { from: 11, to: 2 } },
]
const shopping = [
  { id: 's1', text: '牛乳 2本', checked: false },
  { id: 's2', text: '卵', checked: true },
]
const valid = { version: LATEST_VERSION, dishes, weeks: [draft, confirmed], rules, shopping }
const parse = (v: unknown) => parseSavedData(JSON.stringify(v))

describe('MIGRATIONS', () => {
  it('現行の version まで1段ずつ、抜けなく移せる', () => {
    expect(LATEST_VERSION).toBe(MIGRATIONS.length + 1)
  })
})

describe('emptySavedData', () => {
  it('現行の version で献立が空のデータを作る', () => {
    expect(emptySavedData([])).toEqual({ version: LATEST_VERSION, dishes: [], weeks: [], rules: [], shopping: [] })
  })
})

describe('parseSavedData', () => {
  it('正しいデータを受け入れる', () => {
    expect(parse(valid)).toEqual({ ok: true, data: valid, migrated: false })
  })

  it('料理と献立が0件でも受け入れる', () => {
    expect(parse({ version: LATEST_VERSION, dishes: [], weeks: [], rules: [], shopping: [] }).ok).toBe(true)
  })

  it('version 1 の保存データは、献立・ルール・買い物メモを空にして version 4 に移す', () => {
    expect(parse({ version: 1, dishes })).toEqual({
      ok: true,
      data: { version: LATEST_VERSION, dishes, weeks: [], rules: [], shopping: [] },
      migrated: true,
    })
  })

  it('version 2 の保存データは、献立を引き継いでルールと買い物メモを空にして version 4 に移す', () => {
    expect(parse({ version: 2, dishes, weeks: [draft, confirmed] })).toEqual({
      ok: true,
      data: { version: LATEST_VERSION, dishes, weeks: [draft, confirmed], rules: [], shopping: [] },
      migrated: true,
    })
  })

  it('version 3 の保存データは、ほかを引き継いで買い物メモを空にして version 4 に移す', () => {
    expect(parse({ version: 3, dishes, weeks: [draft, confirmed], rules })).toEqual({
      ok: true,
      data: { version: LATEST_VERSION, dishes, weeks: [draft, confirmed], rules, shopping: [] },
      migrated: true,
    })
  })

  it('version 3 でもルールが壊れていれば拒否する', () => {
    expect(parse({ version: 3, dishes, weeks: [], rules: [{ id: 'r' }] }).ok).toBe(false)
  })

  it('version 2 でも献立が壊れていれば拒否する', () => {
    expect(parse({ version: 2, dishes, weeks: [{ ...draft, status: 'done' }] }).ok).toBe(false)
    expect(parse({ version: 2, dishes }).ok).toBe(false)
  })

  it('version 1 でも料理が壊れていれば拒否する', () => {
    expect(parse({ version: 1, dishes: [{ id: 'a' }] }).ok).toBe(false)
  })

  it('JSONでない文字列を拒否する', () => {
    expect(parseSavedData('{broken').ok).toBe(false)
  })

  it('version が違うデータを拒否する', () => {
    expect(parse({ ...valid, version: 5 }).ok).toBe(false)
  })

  it('料理名がない料理を拒否する', () => {
    const broken = [{ id: 'a', protein: 'meat', tags: [] }]
    expect(parse({ ...valid, dishes: broken }).ok).toBe(false)
  })

  it('未知の主な食材を拒否する', () => {
    const broken = [{ id: 'a', name: 'x', protein: 'egg', tags: [] }]
    expect(parse({ ...valid, dishes: broken }).ok).toBe(false)
  })

  it('未知のジャンルを拒否する', () => {
    const broken = [{ id: 'a', name: 'x', protein: 'meat', genre: 'thai', tags: [] }]
    expect(parse({ ...valid, dishes: broken }).ok).toBe(false)
  })

  describe('献立', () => {
    const withWeeks = (weeks: unknown) => parse({ version: LATEST_VERSION, dishes, weeks, rules: [], shopping: [] })

    it('weeks がない version 4 を拒否する', () => {
      expect(parse({ version: LATEST_VERSION, dishes, rules: [], shopping: [] }).ok).toBe(false)
    })

    it('未知の status を拒否する', () => {
      expect(withWeeks([{ ...draft, status: 'done' }]).ok).toBe(false)
    })

    it('確定済みで confirmedAt がないものを拒否する', () => {
      const { confirmedAt: _, ...noAt } = confirmed
      expect(withWeeks([noAt]).ok).toBe(false)
    })

    it('日付の形が違う weekStart を拒否する', () => {
      expect(withWeeks([{ ...draft, weekStart: '2026/12/21' }]).ok).toBe(false)
    })

    it('7日でない days を拒否する', () => {
      expect(withWeeks([{ ...draft, days: days.slice(0, 6) }]).ok).toBe(false)
      expect(withWeeks([{ ...draft, days: [...days, days[0]] }]).ok).toBe(false)
    })

    it('壊れた日を拒否する', () => {
      const broken = [...days.slice(0, 6), { kind: 'dish' }]
      expect(withWeeks([{ ...draft, days: broken }]).ok).toBe(false)
      expect(withWeeks([{ ...draft, days: [...days.slice(0, 6), { kind: 'x' }] }]).ok).toBe(false)
    })

    it('同じ weekStart の週が2つあるデータを拒否する', () => {
      expect(withWeeks([draft, { ...confirmed, weekStart: draft.weekStart }]).ok).toBe(false)
    })
  })

  describe('ルール', () => {
    const withRules = (r: unknown) => parse({ ...valid, rules: r })
    const rule = rules[1]

    it('rules がない version 4 を拒否する', () => {
      const { rules: _, ...noRules } = valid
      expect(parse(noRules).ok).toBe(false)
    })

    it('未知の kind を拒否する', () => {
      expect(withRules([{ ...rule, kind: 'maxPerWeek' }]).ok).toBe(false)
    })

    it('回数が1〜7の整数でないものを拒否する', () => {
      for (const minPerWeek of [0, 8, 1.5, '1']) expect(withRules([{ ...rule, minPerWeek }]).ok).toBe(false)
      for (const minPerWeek of [1, 7]) expect(withRules([{ ...rule, minPerWeek }]).ok).toBe(true)
    })

    it('壊れた条件を拒否する', () => {
      for (const condition of [
        { field: 'protein', value: 'egg' },
        { field: 'genre', value: 'thai' },
        { field: 'tag', value: '' },
        { field: 'tag', value: ' ' },
        { field: 'tag', value: '鍋、' },
        { field: 'tag', value: '冬 鍋' },
        { field: 'tag', value: '冬,鍋' },
        { field: 'tag', value: ' 鍋' },
        { field: 'tag', value: 1 },
        { field: 'name', value: 'x' },
      ]) {
        expect(withRules([{ ...rule, condition }]).ok).toBe(false)
      }
    })

    it('範囲外・整数でない月を拒否する', () => {
      for (const months of [{ from: 0, to: 2 }, { from: 11, to: 13 }, { from: 1.5, to: 2 }, { from: 11 }, 'x']) {
        expect(withRules([{ ...rule, months }]).ok).toBe(false)
      }
    })

    it('期間なし（通年）を受け入れる', () => {
      const { months: _, ...allYear } = rule
      expect(withRules([allYear]).ok).toBe(true)
    })

    it('同じ id のルールが2つあるデータを拒否する', () => {
      expect(withRules([rules[0], { ...rules[1], id: 'r1' }]).ok).toBe(false)
    })
  })
})

describe('買い物メモ', () => {
  const withShopping = (v: unknown) => parse({ ...valid, shopping: v })

  it('shopping がない version 4 を拒否する', () => {
    const { shopping: _, ...noShopping } = valid
    expect(parse(noShopping)).toEqual({ ok: false, error: '保存データの買い物メモに壊れた項目があります' })
  })

  it('空の買い物メモを受け入れる', () => {
    expect(withShopping([]).ok).toBe(true)
  })

  it('壊れた項目を拒否する', () => {
    for (const item of [
      { ...shopping[0], text: '' },
      { ...shopping[0], text: '  ' },
      { ...shopping[0], text: 1 },
      { ...shopping[0], checked: 'yes' },
      { text: '牛乳', checked: false },
      { ...shopping[0], id: 1 },
      'x',
    ]) {
      expect(withShopping([item]).ok).toBe(false)
    }
  })

  it('同じ id が2つあるデータを拒否し、同じ品名は受け入れる', () => {
    expect(withShopping([shopping[0], { ...shopping[1], id: 's1' }]).ok).toBe(false)
    expect(withShopping([shopping[0], { ...shopping[0], id: 's9' }]).ok).toBe(true)
  })
})

describe('知らない項目', () => {
  it('検証した項目だけで組み直し、知らない項目は捨てる', () => {
    const raw = JSON.stringify({
      version: 4,
      junk: 'x',
      dishes: [{ id: 'a', name: '生姜焼き', protein: 'meat', tags: [], junk: 'x' }],
      weeks: [
        { status: 'draft', weekStart: '2026-12-21', junk: 'x', days: Array.from({ length: 7 }, () => ({ kind: 'eatOut', junk: 'x' })) },
      ],
      rules: [
        { kind: 'weeklyQuota', id: 'r', minPerWeek: 1, junk: 'x', condition: { field: 'tag', value: '鍋', junk: 'x' }, months: { from: 11, to: 2, junk: 'x' } },
      ],
      shopping: [{ id: 's', text: '牛乳', checked: false, junk: 'x' }],
    })
    const result = parseSavedData(raw)
    expect(result.ok && JSON.stringify(result.data)).not.toContain('junk')
  })

  it('エラー文の主語を変えられる', () => {
    expect(parseSavedData('{broken', 'ファイル')).toEqual({ ok: false, error: 'ファイルがJSONとして読めません' })
  })
})
