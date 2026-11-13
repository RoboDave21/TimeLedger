import { describe, expect, it } from 'vitest'
import { isoWeekOf, mondayOf, mondayOfIsoWeek, weekRange, weeksInIsoYear } from './isoWeek'

describe('isoWeekOf', () => {
  it('handles normal weeks', () => {
    expect(isoWeekOf('2026-08-21')).toEqual({ year: 2026, week: 34 })
    expect(isoWeekOf('2026-11-13')).toEqual({ year: 2026, week: 46 })
  })
  it('uses the week-numbering year around New Year', () => {
    expect(isoWeekOf('2027-01-01')).toEqual({ year: 2026, week: 53 })
    expect(isoWeekOf('2027-01-03')).toEqual({ year: 2026, week: 53 })
    expect(isoWeekOf('2027-01-04')).toEqual({ year: 2027, week: 1 })
    expect(isoWeekOf('2024-12-30')).toEqual({ year: 2025, week: 1 })
    expect(isoWeekOf('2025-12-29')).toEqual({ year: 2026, week: 1 })
    expect(isoWeekOf('2021-01-03')).toEqual({ year: 2020, week: 53 })
    expect(isoWeekOf('2026-01-01')).toEqual({ year: 2026, week: 1 })
  })
})

describe('week helpers', () => {
  it('finds Mondays', () => {
    expect(mondayOf('2026-11-15')).toBe('2026-11-09')
    expect(mondayOf('2026-11-09')).toBe('2026-11-09')
    expect(mondayOf('2027-01-01')).toBe('2026-12-28')
    expect(mondayOfIsoWeek(2026, 1)).toBe('2025-12-29')
    expect(mondayOfIsoWeek(2026, 53)).toBe('2026-12-28')
    expect(mondayOfIsoWeek(2025, 1)).toBe('2024-12-30')
  })
  it('counts weeks per ISO year', () => {
    expect(weeksInIsoYear(2026)).toBe(53)
    expect(weeksInIsoYear(2020)).toBe(53)
    expect(weeksInIsoYear(2025)).toBe(52)
    expect(weeksInIsoYear(2027)).toBe(52)
  })
  it('returns Mon..Sun ranges', () => {
    expect(weekRange('2026-12-31')).toEqual({ from: '2026-12-28', to: '2027-01-03' })
  })
})
