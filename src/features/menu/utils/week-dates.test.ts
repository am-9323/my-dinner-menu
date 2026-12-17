import { describe, expect, it } from 'vitest'
import { addDays, dayLabel, neighborDay, nextWeekStart, thisWeekStart, todayString } from './week-dates'

describe('thisWeekStart', () => {
  it('週の途中ならその週の土曜を返す', () => {
    expect(thisWeekStart(new Date(2026, 11, 16))).toBe('2026-12-12') // 水
  })

  it('土曜はその日を返す', () => {
    expect(thisWeekStart(new Date(2026, 11, 12))).toBe('2026-12-12')
  })

  it('金曜は前の土曜から始まった週に入る', () => {
    expect(thisWeekStart(new Date(2026, 11, 18, 23, 59))).toBe('2026-12-12')
    expect(thisWeekStart(new Date(2026, 11, 19, 0, 1))).toBe('2026-12-19')
  })

  it('月や年をまたぐ', () => {
    expect(thisWeekStart(new Date(2027, 0, 1))).toBe('2026-12-26')
  })
})

describe('todayString', () => {
  it('端末の日付を YYYY-MM-DD にする', () => {
    expect(todayString(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
})

describe('nextWeekStart', () => {
  it('週の途中なら次の土曜を返す', () => {
    expect(nextWeekStart(new Date(2026, 11, 16))).toBe('2026-12-19') // 水
  })

  it('金曜は翌日の土曜を返す', () => {
    expect(nextWeekStart(new Date(2026, 11, 18))).toBe('2026-12-19')
  })

  it('土曜は翌週の土曜を返す', () => {
    expect(nextWeekStart(new Date(2026, 11, 12))).toBe('2026-12-19')
  })

  it('時刻に関わらず端末の日付で数える', () => {
    expect(nextWeekStart(new Date(2026, 11, 18, 23, 59))).toBe('2026-12-19')
    expect(nextWeekStart(new Date(2026, 11, 19, 0, 1))).toBe('2026-12-26')
  })

  it('月や年をまたぐ', () => {
    expect(nextWeekStart(new Date(2026, 11, 29))).toBe('2027-01-02')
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

describe('neighborDay', () => {
  it('前後の日を返し、週の外は undefined', () => {
    expect(neighborDay(0, 1)).toBe(1)
    expect(neighborDay(3, -1)).toBe(2)
    expect(neighborDay(0, -1)).toBeUndefined()
    expect(neighborDay(6, 1)).toBeUndefined()
  })
})
