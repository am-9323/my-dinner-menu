import { describe, expect, it } from 'vitest'
import { emptySavedData, parseSavedData } from './saved-data'

const dishes = [
    { id: 'a', name: '生姜焼き', protein: 'meat', genre: 'japanese', tags: ['定番'] },
    { id: 'b', name: '麻婆豆腐', protein: 'other', tags: [] },
]
const days = Array.from({ length: 7 }, (_, i) => (i === 6 ? { kind: 'eatOut' } : { kind: 'dish', dishId: 'a' }))
const draft = { status: 'draft', weekStart: '2026-12-21', days }
const confirmed = { status: 'confirmed', weekStart: '2026-12-14', days, confirmedAt: '2026-12-13T10:00:00.000Z' }
const valid = { version: 2, dishes, weeks: [draft, confirmed] }
const parse = (v: unknown) => parseSavedData(JSON.stringify(v))

describe('emptySavedData', () => {
  it('現行の version で献立が空のデータを作る', () => {
    expect(emptySavedData([])).toEqual({ version: 2, dishes: [], weeks: [] })
  })
})

describe('parseSavedData', () => {
  it('正しいデータを受け入れる', () => {
    expect(parse(valid)).toEqual({ ok: true, data: valid, migrated: false })
  })

  it('料理と献立が0件でも受け入れる', () => {
    expect(parse({ version: 2, dishes: [], weeks: [] }).ok).toBe(true)
  })

  it('version 1 の保存データは、献立を空にして version 2 に移す', () => {
    expect(parse({ version: 1, dishes })).toEqual({
      ok: true,
      data: { version: 2, dishes, weeks: [] },
      migrated: true,
    })
  })

  it('version 1 でも料理が壊れていれば拒否する', () => {
    expect(parse({ version: 1, dishes: [{ id: 'a' }] }).ok).toBe(false)
  })

  it('JSONでない文字列を拒否する', () => {
    expect(parseSavedData('{broken').ok).toBe(false)
  })

  it('version が違うデータを拒否する', () => {
    expect(parse({ ...valid, version: 3 }).ok).toBe(false)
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
    const withWeeks = (weeks: unknown) => parse({ version: 2, dishes, weeks })

    it('weeks がない version 2 を拒否する', () => {
      expect(parse({ version: 2, dishes }).ok).toBe(false)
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
})
