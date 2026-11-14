import { describe, expect, it } from 'vitest'
import { dayEntry, testData, withDays } from '../demo/fixtures'
import type { AppData, VacationSettings } from '../types'
import { vacationRemainingAt, vacationSummary, vacationSummaryAt } from './vacation'
import {
  isValidYearStart,
  vacationYearOf,
  vacationYearRange,
  vacationYearStart
} from './vacationYear'

const TODAY = '2026-11-20'
const SEP_1 = { month: 9, day: 1 }

describe('vacation year start', () => {
  it('accepts every day that exists each year, never 29 February', () => {
    expect(isValidYearStart({ month: 1, day: 1 })).toBe(true)
    expect(isValidYearStart({ month: 2, day: 28 })).toBe(true)
    expect(isValidYearStart({ month: 12, day: 31 })).toBe(true)
    expect(isValidYearStart({ month: 2, day: 29 })).toBe(false)
    expect(isValidYearStart({ month: 4, day: 31 })).toBe(false)
    expect(isValidYearStart({ month: 13, day: 1 })).toBe(false)
    expect(isValidYearStart({ month: 1.5, day: 1 })).toBe(false)
    expect(isValidYearStart(null)).toBe(false)
    expect(isValidYearStart('09-01')).toBe(false)
  })

  it('falls back to 1 January for a missing or broken stored value', () => {
    const broken = { yearStart: { month: 2, day: 30 } } as unknown as VacationSettings
    expect(vacationYearStart(broken)).toEqual({ month: 1, day: 1 })
    expect(vacationYearStart({} as VacationSettings)).toEqual({ month: 1, day: 1 })
  })

  it('names a vacation year by the calendar year it starts in', () => {
    expect(vacationYearOf('2026-08-31', SEP_1)).toBe(2025)
    expect(vacationYearOf('2026-09-01', SEP_1)).toBe(2026)
    expect(vacationYearOf('2026-12-31', SEP_1)).toBe(2026)
    expect(vacationYearOf('2026-01-01', { month: 1, day: 1 })).toBe(2026)
    expect(vacationYearOf('2026-09-14', { month: 9, day: 15 })).toBe(2025)
  })

  it('runs from the start day to the day before the next start day', () => {
    expect(vacationYearRange(2026, SEP_1)).toEqual({ from: '2026-09-01', to: '2027-08-31' })
    expect(vacationYearRange(2026, { month: 1, day: 1 })).toEqual({
      from: '2026-01-01',
      to: '2026-12-31'
    })
    // Across a leap day: 1 March 2027 - 29 February 2028.
    expect(vacationYearRange(2027, { month: 3, day: 1 })).toEqual({
      from: '2027-03-01',
      to: '2028-02-29'
    })
  })
})

/** Fictitious account: vacation on both sides of 1 September 2026. */
function sample(yearStart?: { month: number; day: number }): AppData {
  const data = withDays(testData(TODAY, [2025, 2026, 2027]), [
    dayEntry('2026-03-02', [], { absence: { type: 'vacation' } }), // Mon, 850
    dayEntry('2026-08-31', [], { absence: { type: 'vacation' } }), // Mon, 850
    dayEntry('2026-09-01', [], { absence: { type: 'vacation' } }), // Tue, 850
    dayEntry('2026-11-30', [], { absence: { type: 'vacation' } }), // Mon, planned
    dayEntry('2027-02-01', [], { absence: { type: 'vacation' } }) // Mon, planned
  ])
  data.settings.vacation = {
    entitlementHcPerYear: 19250,
    carryOverHcByYear: { '2025': 300, '2026': 1700 },
    yearStart: yearStart ?? { month: 1, day: 1 }
  }
  data.adjustments.vacation = [
    { id: 'v1', date: '2026-05-04', hc: 400, note: 'bonus' },
    { id: 'v2', date: '2026-10-05', hc: -100, note: 'correction' }
  ]
  return data
}

describe('vacation account with the default start (1 January)', () => {
  it('is exactly the calendar-year account, also for old data without the field', () => {
    const expected = {
      startYear: 2026,
      from: '2026-01-01',
      to: '2026-12-31',
      entitlementHc: 19250,
      carryOverHc: 1700,
      adjustmentHc: 300,
      takenHc: 2550,
      plannedHc: 850,
      remainingHc: 19250 + 1700 + 300 - 2550 - 850
    }
    expect(vacationSummary(sample(), 2026, TODAY)).toEqual(expected)
    const old = sample()
    delete (old.settings.vacation as Partial<VacationSettings>).yearStart
    expect(vacationSummary(old, 2026, TODAY)).toEqual(expected)
    expect(vacationSummaryAt(old, '2026-07-15', TODAY)).toEqual(expected)
    // 1 Jan - 31 Oct: 19250 + 1700 + 400 - 100 - 3 days
    expect(vacationRemainingAt(old, '2026-10-31', TODAY)).toBe(21250 - 2550)
  })
})

describe('vacation account with a vacation year starting 1 September', () => {
  it('sums carry-over, corrections and vacation days over the vacation year', () => {
    const data = sample(SEP_1)
    expect(vacationSummary(data, 2026, TODAY)).toEqual({
      startYear: 2026,
      from: '2026-09-01',
      to: '2027-08-31',
      entitlementHc: 19250,
      carryOverHc: 1700,
      adjustmentHc: -100,
      takenHc: 850,
      plannedHc: 1700,
      remainingHc: 19250 + 1700 - 100 - 850 - 1700
    })
    expect(vacationSummary(data, 2025, TODAY)).toMatchObject({
      from: '2025-09-01',
      to: '2026-08-31',
      carryOverHc: 300,
      adjustmentHc: 400,
      takenHc: 1700,
      plannedHc: 0
    })
    expect(vacationSummaryAt(data, '2026-08-31', TODAY).startYear).toBe(2025)
    expect(vacationSummaryAt(data, TODAY, TODAY).startYear).toBe(2026)
  })

  it('grants the entitlement in full on the start day', () => {
    const data = sample(SEP_1)
    // End of 31 Aug: 19250 + 300 + 400 - 2 days (2 Mar, 31 Aug)
    expect(vacationRemainingAt(data, '2026-08-31', TODAY)).toBe(19950 - 1700)
    // End of 1 Sep: new year - 19250 + 1700 - 1 day (1 Sep)
    expect(vacationRemainingAt(data, '2026-09-01', TODAY)).toBe(20950 - 850)
    // End of 31 Oct: the correction of 5 Oct counts, planned days after do not.
    expect(vacationRemainingAt(data, '2026-10-31', TODAY)).toBe(20850 - 850)
  })
})
