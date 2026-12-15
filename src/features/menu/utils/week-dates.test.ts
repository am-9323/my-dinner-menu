import { describe, expect, it } from 'vitest'
import { addDays, dayLabel, nextWeekStart } from './week-dates'

describe('nextWeekStart', () => {
  it('週の途中なら次の月曜を返す', () => {
    expect(nextWeekStart(new Date(2026, 11, 16))).toBe('2026-12-21') // 水
  })

  it('日曜は翌日の月曜を返す', () => {
    expect(nextWeekStart(new Date(2026, 11, 20))).toBe('2026-12-21')
  })

  it('月曜は翌週の月曜を返す', () => {
    expect(nextWeekStart(new Date(2026, 11, 14))).toBe('2026-12-21')
  })

  it('時刻に関わらず端末の日付で数える', () => {
    expect(nextWeekStart(new Date(2026, 11, 20, 23, 59))).toBe('2026-12-21')
    expect(nextWeekStart(new Date(2026, 11, 21, 0, 1))).toBe('2026-12-28')
  })

  it('月や年をまたぐ', () => {
    expect(nextWeekStart(new Date(2026, 11, 29))).toBe('2027-01-04')
  })
})

describe('addDays', () => {
  it('月末・年末・うるう日をまたいで足す', () => {
    expect(addDays('2026-12-28', 6)).toBe('2027-01-03')
    expect(addDays('2028-02-28', 2)).toBe('2028-03-01')
  })

  it('負の数も引ける', () => {
    expect(addDays('2026-12-21', -7)).toBe('2026-12-14')
  })
})

describe('dayLabel', () => {
  it('月/日（曜日）で表す', () => {
    expect(dayLabel('2026-12-21')).toBe('12/21（月）')
    expect(dayLabel('2027-01-03')).toBe('1/3（日）')
  })
})
