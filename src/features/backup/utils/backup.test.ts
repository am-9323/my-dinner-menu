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
} as unknown as SavedData

describe('backupFileName', () => {
  it('端末の日付で、月と日を0埋めした名前にする', () => {
    expect(backupFileName(new Date(2026, 0, 5, 23, 59))).toBe('my-dinner-menu-2026-01-05.json')
  })
})

describe('serializeBackup と readBackup', () => {
  it('書き出したものを読むと、元のデータに戻る', () => {
    expect(readBackup(serializeBackup(data))).toEqual({ ok: true, data, migrated: false })
  })

  it('包み紙のない、保存データそのままの JSON になる', () => {
    expect(JSON.parse(serializeBackup(data))).toEqual(data)
  })

  it('古い version 1 のファイルも受け入れ、現行の形に移す', () => {
    const v1 = JSON.stringify({ version: 1, dishes: data.dishes })
    expect(readBackup(v1)).toEqual({
      ok: true,
      data: { version: LATEST_VERSION, dishes: data.dishes, weeks: [], rules: [] },
      migrated: true,
    })
  })

  it('古い version 2 のファイルは、献立を引き継いで受け入れる', () => {
    const v2 = JSON.stringify({ version: 2, dishes: data.dishes, weeks: data.weeks })
    const result = readBackup(v2)
    expect(result.ok && result.data.weeks).toEqual(data.weeks)
  })

  it('壊れた中身や別のアプリの JSON は拒否する', () => {
    expect(readBackup(JSON.stringify({ ...data, dishes: [{ id: 1 }] })).ok).toBe(false)
    expect(readBackup(JSON.stringify({ hello: 'world' })).ok).toBe(false)
    expect(readBackup('[]').ok).toBe(false)
  })

  it('JSON でないテキストは拒否する', () => {
    expect(readBackup('これは写真です').ok).toBe(false)
    expect(readBackup('').ok).toBe(false)
  })
})

describe('summarize', () => {
  it('料理・ルール・確定した週の数を数える（下書きは数えない）', () => {
    expect(summarize(data)).toBe('料理2品・ルール1個・確定した献立1週')
  })
})
