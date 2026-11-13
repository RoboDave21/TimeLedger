import { describe, expect, it } from 'vitest'
import {
  formatDateLong,
  formatDateRange,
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
    expect(formatDateRange('2026-10-05', '2026-10-09', 'en')).toBe('5 - 9 Oct')
    expect(formatDateRange('2026-09-28', '2026-10-02', 'en')).toBe('28 Sep - 2 Oct')
    expect(formatDateRange('2026-11-01', '2026-11-01', 'en')).toBe('1 Nov')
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
    expect(formatDateRange('2026-11-09', '2026-11-13', 'de')).toBe('9. - 13. Nov')
    expect(formatDateRange('2026-09-28', '2026-10-02', 'de')).toBe('28. Sep - 2. Okt')
    expect(formatWeekLabel(46, 'de')).toBe('KW 46')
  })
})
