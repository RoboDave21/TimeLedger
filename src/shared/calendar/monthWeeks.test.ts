import { describe, expect, it } from 'vitest'
import { monthKey, monthOfWeek, shiftMonth, weeksOfMonth } from './monthWeeks'

describe('weeksOfMonth', () => {
  it('takes the weeks whose Thursday is in the month', () => {
    // 1 Oct 2026 is a Thursday: weeks 40 to 44 (28 Sep - 1 Nov).
    expect(weeksOfMonth(2026, 10)).toEqual([
      '2026-09-28',
      '2026-10-05',
      '2026-10-12',
      '2026-10-19',
      '2026-10-26'
    ])
  })
  it('leaves a week to the previous month when its Thursday is there', () => {
    // 1 May 2026 is a Friday: that week belongs to April.
    expect(weeksOfMonth(2026, 5)[0]).toBe('2026-05-04')
    expect(weeksOfMonth(2026, 4).at(-1)).toBe('2026-04-27')
  })
  it('handles the turn of the year', () => {
    // 2027-01-01 is a Friday; the week 28 Dec - 3 Jan is ISO week 53 of 2026.
    expect(weeksOfMonth(2026, 12).at(-1)).toBe('2026-12-28')
    expect(weeksOfMonth(2027, 1)[0]).toBe('2027-01-04')
  })
  it('gives every week of a year to exactly one month', () => {
    const all = Array.from({ length: 12 }, (_, i) => weeksOfMonth(2026, i + 1)).flat()
    expect(new Set(all).size).toBe(all.length)
    expect(all.length).toBe(53)
    for (let m = 1; m <= 12; m++) {
      const n = weeksOfMonth(2026, m).length
      expect(n === 4 || n === 5).toBe(true)
    }
  })
})

describe('monthOfWeek', () => {
  it('uses the Thursday of the week', () => {
    expect(monthOfWeek('2026-09-28')).toEqual({ year: 2026, month: 10 })
    expect(monthOfWeek('2026-09-30')).toEqual({ year: 2026, month: 10 })
    expect(monthOfWeek('2027-01-01')).toEqual({ year: 2026, month: 12 })
    expect(monthOfWeek('2026-05-01')).toEqual({ year: 2026, month: 4 })
  })
})

describe('shiftMonth / monthKey', () => {
  it('steps across years', () => {
    expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 })
    expect(shiftMonth({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 })
    expect(shiftMonth({ year: 2026, month: 5 }, -14)).toEqual({ year: 2025, month: 3 })
    expect(monthKey({ year: 2026, month: 3 })).toBe('2026-03')
  })
})
