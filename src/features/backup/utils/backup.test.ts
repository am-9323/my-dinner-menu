import { describe, expect, it } from 'vitest'
import { LATEST_VERSION, type SavedData } from '@/lib/saved-data'
import { backupFileName, readBackup, serializeBackup, summarize } from './backup'

// 保存データは JSON から読むので、ブランド付きの id は型で作らず JSON 経由で用意する
const days = Array.from({ length: 7 }, () => ({ kind: 'dish', dishId: 'a' }))
const data = {
  version: LATEST_VERSION,
  dishes: [
    { id: 'a', name: '生姜焼き', protein: 'meat', genre: 'japanese', tags: ['定番'] },
    { id: 'b', name: '麻婆豆腐', protein: 'other', tags: [] },
  ],
  weeks: [
    { status: 'draft', weekStart: '2026-12-21', days },
    { status: 'confirmed', weekStart: '2026-12-14', days, confirmedAt: '2026-12-13T10:00:00.000Z' },
  ],
  rules: [{ kind: 'weeklyQuota', id: 'r1', minPerWeek: 1, condition: { field: 'protein', value: 'fish' } }],
  shopping: [
    { id: 's1', text: '牛乳 2本', checked: false },
    { id: 's2', text: '卵', checked: true },
    { id: 's3', text: '牛乳 2本', checked: false },
  ],
} as unknown as SavedData

describe('backupFileName', () => {
  it('端末の日付で、月と日を0埋めした名前にする', () => {
    expect(backupFileName(new Date(2026, 0, 5, 23, 59))).toBe('my-dinner-menu-2026-01-05.json')
  })
})

describe('serializeBackup と readBackup', () => {
  it('書き出したものを読むと、元のデータに戻る', () => {
    expect(readBackup(serializeBackup(data))).toEqual({ ok: true, data })
  })

  it('包み紙のない、保存データそのままの JSON になる', () => {
    expect(JSON.parse(serializeBackup(data))).toEqual(data)
  })

  it('古い version のファイルも受け入れる（移し方は saved-data のテストで確かめる）', () => {
    const v1 = JSON.stringify({ version: 1, dishes: data.dishes })
    expect(readBackup(v1).ok).toBe(true)
  })

  it('version 3 のファイルは、買い物メモを空にして読める', () => {
    const { shopping: _, version: __, ...v3 } = data
    const result = readBackup(JSON.stringify({ ...v3, version: 3 }))
    expect(result.ok && result.data.shopping).toEqual([])
  })

  it('読めないファイルは、ファイルのこととしてエラーを返す', () => {
    expect(readBackup('これは写真です')).toEqual({ ok: false, error: 'ファイルがJSONとして読めません' })
    expect(readBackup(JSON.stringify({ hello: 'world' }))).toEqual({
      ok: false,
      error: 'ファイルのバージョンが想定と違います',
    })
  })
})

describe('summarize', () => {
  it('料理・ルール・確定した週・買い物メモの数を数える（下書きは数えない）', () => {
    expect(summarize(data)).toBe('料理2品・ルール1個・確定した献立1週・買い物メモ3件')
  })
})
