import { describe, expect, it } from 'vitest'
import {
  absenceRangeProblem,
  latestUntil,
  MAX_ABSENCE_RANGE_DAYS,
  rangeDayList,
  rangeDayText
} from './absenceRange'

describe('absence range', () => {
  it('reaches at most six weeks from the open day', () => {
    expect(MAX_ABSENCE_RANGE_DAYS).toBe(42)
    expect(latestUntil('2026-12-07')).toBe('2027-01-17')
  })

  it('accepts the open day itself and any day up to the limit', () => {
    expect(absenceRangeProblem('2026-12-07', '2026-12-07')).toBeNull()
    expect(absenceRangeProblem('2026-12-07', '2026-12-11')).toBeNull()
    expect(absenceRangeProblem('2026-12-07', '2027-01-17')).toBeNull()
  })

  it('rejects a day before the open day and a range that is too long', () => {
    expect(absenceRangeProblem('2026-12-07', '2026-12-06')).toBe('before')
    expect(absenceRangeProblem('2026-12-07', '2027-01-18')).toBe('tooLong')
    expect(absenceRangeProblem('2026-12-07', '2027-12-11')).toBe('tooLong')
  })

  it('names days short, in both languages', () => {
    expect(rangeDayText('de', '2026-11-09', true)).toBe('Mo, 9. Nov')
    expect(rangeDayText('en', '2026-11-09', true)).toBe('Mon, 9 Nov')
    expect(rangeDayList('de', ['2026-11-10', '2026-11-11'])).toBe('Di 10. Nov, Mi 11. Nov')
  })
})
