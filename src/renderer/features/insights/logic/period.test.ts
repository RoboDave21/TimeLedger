import { describe, expect, it } from 'vitest'
import {
  bucketKindFor,
  containsToday,
  countedRange,
  customPeriod,
  defaultPeriod,
  monthPeriod,
  periodWithToday,
  shiftPeriod,
  switchKind,
  yearPeriod
} from './period'

const TODAY = '2026-11-13'

describe('insights period', () => {
  it('defaults to the current year', () => {
    expect(defaultPeriod(TODAY)).toEqual({
      kind: 'year',
      range: { from: '2026-01-01', to: '2026-12-31' }
    })
  })

  it('moves by years, months and the length of a custom range', () => {
    expect(shiftPeriod(yearPeriod(2026), -1).range.from).toBe('2025-01-01')
    expect(shiftPeriod(monthPeriod(2026, 1), -1).range).toEqual({
      from: '2025-12-01',
      to: '2025-12-31'
    })
    expect(shiftPeriod(monthPeriod(2026, 2), 1).range.to).toBe('2026-03-31')
    expect(shiftPeriod(customPeriod('2026-11-01', '2026-11-10'), 1).range).toEqual({
      from: '2026-11-11',
      to: '2026-11-20'
    })
  })

  it('swaps custom dates given in the wrong order', () => {
    expect(customPeriod('2026-05-10', '2026-05-01').range).toEqual({
      from: '2026-05-01',
      to: '2026-05-10'
    })
  })

  it('keeps the place in time when the kind changes', () => {
    expect(switchKind(yearPeriod(2026), 'month', TODAY)).toEqual(monthPeriod(2026, 11))
    expect(switchKind(yearPeriod(2025), 'month', TODAY)).toEqual(monthPeriod(2025, 12))
    expect(switchKind(yearPeriod(2027), 'month', TODAY)).toEqual(monthPeriod(2027, 1))
    expect(switchKind(monthPeriod(2025, 3), 'year', TODAY)).toEqual(yearPeriod(2025))
    expect(switchKind(monthPeriod(2025, 3), 'custom', TODAY).range).toEqual(
      monthPeriod(2025, 3).range
    )
  })

  it('"Today" returns to the period around today', () => {
    expect(periodWithToday(yearPeriod(2020), TODAY)).toEqual(yearPeriod(2026))
    expect(periodWithToday(monthPeriod(2020, 1), TODAY)).toEqual(monthPeriod(2026, 11))
    expect(periodWithToday(customPeriod('2026-01-01', '2026-01-10'), TODAY).range).toEqual({
      from: '2026-11-04',
      to: TODAY
    })
    expect(containsToday(yearPeriod(2026), TODAY)).toBe(true)
    expect(containsToday(yearPeriod(2025), TODAY)).toBe(false)
  })

  it('never counts days after today', () => {
    expect(countedRange(yearPeriod(2026), TODAY)).toEqual({ from: '2026-01-01', to: TODAY })
    expect(countedRange(yearPeriod(2025), TODAY)?.to).toBe('2025-12-31')
    expect(countedRange(yearPeriod(2027), TODAY)).toBeNull()
  })

  it('uses weeks up to three months, months beyond', () => {
    expect(bucketKindFor(monthPeriod(2026, 11))).toBe('week')
    expect(bucketKindFor(customPeriod('2026-08-01', '2026-10-31'))).toBe('week')
    expect(bucketKindFor(customPeriod('2026-08-01', '2026-11-01'))).toBe('month')
    expect(bucketKindFor(yearPeriod(2026))).toBe('month')
  })
})
