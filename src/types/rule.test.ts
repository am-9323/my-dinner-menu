import { describe, expect, it } from 'vitest'
import type { Dish, DishId } from '@/types/dish'
import { describeCondition, describeRule, isRuleActive, matchesCondition, type Rule } from '@/types/rule'

const base: Rule = { kind: 'weeklyQuota', id: 'r', minPerWeek: 1, condition: { field: 'tag', value: '鍋' } }

describe('rule', () => {
  it('条件を日本語で説明する', () => {
    expect(describeCondition({ field: 'protein', value: 'fish' })).toBe('魚')
    expect(describeCondition({ field: 'genre', value: 'japanese' })).toBe('「和」のジャンル')
    expect(describeCondition({ field: 'tag', value: '鍋' })).toBe('タグ「鍋」')
  })

  it('料理が条件に合うかを食材・ジャンル・タグで判定する', () => {
    const nabe: Dish = { id: 'n' as DishId, name: '寄せ鍋', protein: 'fish', genre: 'japanese', tags: ['鍋'] }
    expect(matchesCondition(nabe, { field: 'protein', value: 'fish' })).toBe(true)
    expect(matchesCondition(nabe, { field: 'protein', value: 'meat' })).toBe(false)
    expect(matchesCondition(nabe, { field: 'genre', value: 'japanese' })).toBe(true)
    expect(matchesCondition(nabe, { field: 'tag', value: '鍋' })).toBe(true)
    expect(matchesCondition(nabe, { field: 'tag', value: '冬' })).toBe(false)
  })

  it('期間がなければ通年、年をまたぐ範囲も扱う', () => {
    expect(isRuleActive(base, 7)).toBe(true)
    const winter = { ...base, months: { from: 11, to: 2 } }
    expect([10, 11, 12, 1, 2, 3].map((m) => isRuleActive(winter, m))).toEqual([false, true, true, true, true, false])
    const spring = { ...base, months: { from: 3, to: 5 } }
    expect([2, 3, 5, 6].map((m) => isRuleActive(spring, m))).toEqual([false, true, true, false])
    const oneMonth = { ...base, months: { from: 4, to: 4 } }
    expect([3, 4, 5].map((m) => isRuleActive(oneMonth, m))).toEqual([false, true, false])
  })

  it('ルールを1行で説明する', () => {
    expect(describeRule({ ...base, condition: { field: 'protein', value: 'fish' } })).toBe('魚を毎週1回以上')
    expect(describeRule({ ...base, months: { from: 11, to: 2 } })).toBe('タグ「鍋」を毎週1回以上（11〜2月）')
    expect(describeRule({ ...base, minPerWeek: 3, condition: { field: 'genre', value: 'western' } })).toBe(
      '「洋」のジャンルを毎週3回以上',
    )
  })
})
