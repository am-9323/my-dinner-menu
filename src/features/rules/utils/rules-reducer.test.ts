import { describe, expect, it } from 'vitest'
import type { Rule } from '@/types/rule'
import { rulesReducer } from './rules-reducer'

const rule = (id: string): Rule => ({
  kind: 'weeklyQuota',
  id,
  minPerWeek: 1,
  condition: { field: 'protein', value: 'fish' },
})

describe('rulesReducer', () => {
  const a = rule('a')
  const b = rule('b')

  it('add は末尾に追加する', () => {
    expect(rulesReducer([a], { type: 'add', rule: b })).toEqual([a, b])
  })

  it('add は同じ id のルールがあれば重複させない', () => {
    expect(rulesReducer([a], { type: 'add', rule: { ...a, minPerWeek: 3 } })).toEqual([a])
  })

  it('remove は id が合うルールだけを外し、順番を保つ', () => {
    expect(rulesReducer([a, b, rule('c')], { type: 'remove', id: 'b' }).map((r) => r.id)).toEqual(['a', 'c'])
  })

  it('remove は無い id なら何も変えない', () => {
    expect(rulesReducer([a], { type: 'remove', id: 'x' })).toEqual([a])
  })
})
