import { describe, expect, it } from 'vitest'
import {
  formatDateLong,
  formatDateRange,
  joinRange,
  formatDateShort,
  formatDayName,
  formatMonthYear,
  formatWeekdayDay,
  formatWeekLabel,
  monthName,
  monthShort,
  uiMonthName,
  weekdayShort
} from './dateFormat'

describe('date formatting in English (default)', () => {
  it('keeps the output of older callers', () => {
    expect(formatDateShort('2026-11-09')).toBe('Mon 9 Nov')
    expect(formatDateLong('2026-11-09')).toBe('Monday, 9 November 2026')
    expect(monthShort(8)).toBe('Aug')
  })
  it('formats days, ranges and weeks', () => {
    expect(formatWeekdayDay('2026-11-09', 'en')).toBe('Mon 9')
    expect(formatDayName('2026-11-10', 'en')).toBe('Tuesday 10 November')
    expect(formatMonthYear(2026, 10, 'en')).toBe('October 2026')
    expect(formatWeekLabel(46, 'en')).toBe('Week 46')
  })
})

describe('date formatting in German (Austrian usage)', () => {
  it('uses Austrian month names in the UI', () => {
    expect(uiMonthName(1, 'de')).toBe('Jänner')
    expect(monthShort(1, 'de')).toBe('Jän')
    expect(monthShort(10, 'de')).toBe('Okt')
    expect(formatMonthYear(2027, 1, 'de')).toBe('Jänner 2027')
  })
  it('keeps standard German month names for the SAP text', () => {
    expect(monthName(1, 'de')).toBe('Januar')
  })
  it('formats days, ranges and weeks', () => {
    expect(weekdayShort(0, 'de')).toBe('Mo')
    expect(formatWeekdayDay('2026-11-09', 'de')).toBe('Mo 9.')
    expect(formatDateShort('2026-11-09', 'de')).toBe('Mo 9. Nov')
    expect(formatDateLong('2026-11-09', 'de')).toBe('Montag, 9. November 2026')
    expect(formatDayName('2026-11-10', 'de')).toBe('Dienstag, 10. November')
    expect(formatWeekLabel(46, 'de')).toBe('KW 46')
  })
})

describe('formatDateRange (one rule for every range in the UI)', () => {
  it('writes shared parts once, with an en dash', () => {
    expect(formatDateRange('2026-11-01', '2026-11-30', 'de')).toBe('1. – 30. Nov 2026')
    expect(formatDateRange('2026-09-28', '2026-10-04', 'de')).toBe('28. Sep – 4. Okt 2026')
    expect(formatDateRange('2026-10-15', '2027-01-14', 'de')).toBe('15. Okt 2026 – 14. Jän 2027')
    expect(formatDateRange('2026-11-01', '2026-11-30', 'en')).toBe('1 – 30 Nov 2026')
    expect(formatDateRange('2026-09-28', '2026-10-04', 'en')).toBe('28 Sep – 4 Oct 2026')
    expect(formatDateRange('2026-10-15', '2027-01-14', 'en')).toBe('15 Oct 2026 – 14 Jan 2027')
  })

  it('writes one day as a date', () => {
    expect(formatDateRange('2026-11-09', '2026-11-09', 'de')).toBe('9. Nov 2026')
    expect(formatDateRange('2026-11-09', '2026-11-09', 'en', { year: false })).toBe('9 Nov')
  })

  it('leaves the year out on request, but not across years', () => {
    expect(formatDateRange('2026-10-05', '2026-10-09', 'en', { year: false })).toBe('5 – 9 Oct')
    expect(formatDateRange('2026-09-28', '2026-10-02', 'de', { year: false })).toBe(
      '28. Sep – 2. Okt'
    )
    expect(formatDateRange('2026-12-28', '2027-01-01', 'en', { year: false })).toBe(
      '28 Dec 2026 – 1 Jan 2027'
    )
  })

  it('joins other ranges with the same dash', () => {
    expect(joinRange('KW 45', '49')).toBe('KW 45 – 49')
  })
})
