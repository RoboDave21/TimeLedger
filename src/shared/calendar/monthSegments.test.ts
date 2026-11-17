import { describe, expect, it } from 'vitest'
import { eachDay } from './dates'
import {
  isSegmentStart,
  monthKey,
  monthOf,
  otherSegmentOf,
  segmentStartOf,
  shiftMonth,
  weekSegmentOf,
  weekSegmentsOfMonth
} from './monthSegments'

describe('weekSegmentsOfMonth', () => {
  it('cuts the first and last week at the month edges', () => {
    // 1 Oct 2026 is a Thursday.
    const oct = weekSegmentsOfMonth(2026, 10)
    expect(oct.map((s) => s.range)).toEqual([
      { from: '2026-10-01', to: '2026-10-04' },
      { from: '2026-10-05', to: '2026-10-11' },
      { from: '2026-10-12', to: '2026-10-18' },
      { from: '2026-10-19', to: '2026-10-25' },
      { from: '2026-10-26', to: '2026-10-31' }
    ])
    expect(oct[0]).toMatchObject({
      monday: '2026-09-28',
      isoYear: 2026,
      isoWeek: 40,
      dates: ['2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04'],
      partial: true
    })
    expect(oct[1].partial).toBe(false)
    expect(oct[4].partial).toBe(true)
    const sep = weekSegmentsOfMonth(2026, 9)
    expect(sep.at(-1)).toMatchObject({
      isoWeek: 40,
      dates: ['2026-09-28', '2026-09-29', '2026-09-30'],
      partial: true
    })
  })
  it('covers every day of every month exactly once', () => {
    for (let m = 1; m <= 12; m++) {
      const dates = weekSegmentsOfMonth(2026, m).flatMap((s) => s.dates)
      const from = `2026-${String(m).padStart(2, '0')}-01`
      const all = eachDay({ from, to: dates.at(-1) as string })
      expect(dates).toEqual(all)
      expect(dates[0]).toBe(from)
    }
  })
  it('handles the turn of the year (ISO week 53)', () => {
    const dec = weekSegmentsOfMonth(2026, 12).at(-1)
    expect(dec).toMatchObject({
      isoYear: 2026,
      isoWeek: 53,
      range: { from: '2026-12-28', to: '2026-12-31' }
    })
    const jan = weekSegmentsOfMonth(2027, 1)[0]
    expect(jan).toMatchObject({
      isoYear: 2026,
      isoWeek: 53,
      range: { from: '2027-01-01', to: '2027-01-03' }
    })
  })
  it('has a full first week when the month starts on a Monday', () => {
    // 1 Jun 2026 is a Monday.
    expect(weekSegmentsOfMonth(2026, 6)[0].range).toEqual({ from: '2026-06-01', to: '2026-06-07' })
  })
})

describe('weekSegmentOf / segmentStartOf / isSegmentStart', () => {
  it('finds the segment of a date', () => {
    expect(weekSegmentOf('2026-09-30').range).toEqual({ from: '2026-09-28', to: '2026-09-30' })
    expect(weekSegmentOf('2026-10-03').range).toEqual({ from: '2026-10-01', to: '2026-10-04' })
    expect(weekSegmentOf('2026-10-07').range.from).toBe('2026-10-05')
    expect(segmentStartOf('2026-10-04')).toBe('2026-10-01')
  })
  it('knows segment starts', () => {
    expect(isSegmentStart('2026-10-01')).toBe(true)
    expect(isSegmentStart('2026-10-05')).toBe(true)
    expect(isSegmentStart('2026-10-06')).toBe(false)
    expect(isSegmentStart('2026-09-28')).toBe(true)
  })
})

describe('otherSegmentOf', () => {
  it('finds the part of a split week in the neighbouring month', () => {
    expect(otherSegmentOf(weekSegmentOf('2026-10-02'))?.range).toEqual({
      from: '2026-09-28',
      to: '2026-09-30'
    })
    expect(otherSegmentOf(weekSegmentOf('2026-09-29'))?.range).toEqual({
      from: '2026-10-01',
      to: '2026-10-04'
    })
    expect(otherSegmentOf(weekSegmentOf('2026-10-07'))).toBeNull()
  })
})

describe('monthOf / shiftMonth / monthKey', () => {
  it('works with calendar months', () => {
    expect(monthOf('2026-09-30')).toEqual({ year: 2026, month: 9 })
    expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 })
    expect(shiftMonth({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 })
    expect(shiftMonth({ year: 2026, month: 5 }, -14)).toEqual({ year: 2025, month: 3 })
    expect(monthKey({ year: 2026, month: 3 })).toBe('2026-03')
  })
})
