import { describe, expect, it } from 'vitest'
import { parseSavedData } from './saved-data'

const valid = {
  version: 1,
  dishes: [
    { id: 'a', name: '生姜焼き', protein: 'meat', genre: 'japanese', tags: ['定番'] },
    { id: 'b', name: '麻婆豆腐', protein: 'other', tags: [] },
  ],
}
const parse = (v: unknown) => parseSavedData(JSON.stringify(v))

describe('parseSavedData', () => {
  it('正しいデータを受け入れる', () => {
    expect(parse(valid)).toEqual({ ok: true, data: valid })
  })

  it('料理が0件でも受け入れる', () => {
    expect(parse({ version: 1, dishes: [] }).ok).toBe(true)
  })

  it('JSONでない文字列を拒否する', () => {
    expect(parseSavedData('{broken').ok).toBe(false)
  })

  it('version が違うデータを拒否する', () => {
    expect(parse({ ...valid, version: 2 }).ok).toBe(false)
  })

  it('料理名がない料理を拒否する', () => {
    const dishes = [{ id: 'a', protein: 'meat', tags: [] }]
    expect(parse({ version: 1, dishes }).ok).toBe(false)
  })

  it('未知の主な食材を拒否する', () => {
    const dishes = [{ id: 'a', name: 'x', protein: 'egg', tags: [] }]
    expect(parse({ version: 1, dishes }).ok).toBe(false)
  })

  it('未知のジャンルを拒否する', () => {
    const dishes = [{ id: 'a', name: 'x', protein: 'meat', genre: 'thai', tags: [] }]
    expect(parse({ version: 1, dishes }).ok).toBe(false)
  })
})
