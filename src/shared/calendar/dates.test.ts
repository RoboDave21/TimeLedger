import { describe, expect, it } from 'vitest'
import {
  addDays,
  addMonths,
  clampRange,
  daysInMonth,
  diffDays,
  eachDay,
  endOfMonth,
  fromDayNumber,
  isValidIsoDate,
  isWeekend,
  parseIsoDate,
  startOfMonth,
  toDayNumber,
  toIsoDate,
  todayIso,
  weekdayIndex,
  yearOf
} from './dates'
import { formatDateDe, formatDateLong, formatDateShort, monthName, WEEKDAY_LONG } from './dateFormat'

describe('basic conversions', () => {
  it('builds and parses IsoDates', () => {
    expect(toIsoDate(2026, 3, 7)).toBe('2026-03-07')
    expect(parseIsoDate('2026-11-09')).toEqual({ year: 2026, month: 11, day: 9 })
    expect(yearOf('2027-01-01')).toBe(2027)
  })
  it('validates dates including leap years', () => {
    expect(isValidIsoDate('2024-02-29')).toBe(true)
    expect(isValidIsoDate('2026-02-29')).toBe(false)
    expect(isValidIsoDate('2000-02-29')).toBe(true)
    expect(isValidIsoDate('1900-02-29')).toBe(false)
    expect(isValidIsoDate('2026-13-01')).toBe(false)
    expect(isValidIsoDate('2026-04-31')).toBe(false)
    expect(isValidIsoDate('2026-4-01')).toBe(false)
    expect(isValidIsoDate('')).toBe(false)
    expect(daysInMonth(2024, 2)).toBe(29)
  })
  it('round-trips day numbers', () => {
    expect(toDayNumber('1970-01-01')).toBe(0)
    expect(toDayNumber('1969-12-31')).toBe(-1)
    for (const d of ['1900-03-01', '2000-02-29', '2026-12-31', '2100-01-01', '1600-01-01']) {
      expect(fromDayNumber(toDayNumber(d))).toBe(d)
    }
  })
})

describe('day arithmetic', () => {
  it('adds days across months, years and leap days', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29')
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01')
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31')
    // DST switch dates in Europe do not matter
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30')
    expect(addDays('2026-10-24', 2)).toBe('2026-10-26')
  })
  it('computes differences', () => {
    expect(diffDays('2026-01-01', '2026-12-31')).toBe(364)
    expect(diffDays('2024-01-01', '2025-01-01')).toBe(366)
    expect(diffDays('2026-03-30', '2026-03-28')).toBe(-2)
  })
  it('knows weekdays', () => {
    expect(weekdayIndex('2026-11-09')).toBe(0)
    expect(weekdayIndex('2026-11-13')).toBe(4)
    expect(weekdayIndex('2026-11-15')).toBe(6)
    expect(weekdayIndex('1970-01-01')).toBe(3)
    expect(weekdayIndex('1969-12-29')).toBe(0)
    expect(isWeekend('2026-11-14')).toBe(true)
    expect(isWeekend('2026-11-13')).toBe(false)
  })
  it('lists days of a range', () => {
    expect(eachDay({ from: '2026-12-30', to: '2027-01-02' })).toEqual([
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02'
    ])
    expect(eachDay({ from: '2026-01-02', to: '2026-01-01' })).toEqual([])
  })
})

describe('months and ranges', () => {
  it('handles month starts and ends', () => {
    expect(startOfMonth('2026-02-17')).toBe('2026-02-01')
    expect(endOfMonth('2026-02-17')).toBe('2026-02-28')
    expect(endOfMonth('2024-02-01')).toBe('2024-02-29')
    expect(endOfMonth('2026-12-05')).toBe('2026-12-31')
  })
  it('adds months with clamping', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
    expect(addMonths('2024-01-31', 1)).toBe('2024-02-29')
    expect(addMonths('2026-11-15', 2)).toBe('2027-01-15')
    expect(addMonths('2026-01-15', -1)).toBe('2025-12-15')
    expect(addMonths('2026-03-31', -13)).toBe('2025-02-28')
  })
  it('clamps ranges', () => {
    const limit = { from: '2026-01-01', to: '2026-12-31' }
    expect(clampRange({ from: '2025-12-01', to: '2026-01-10' }, limit)).toEqual({
      from: '2026-01-01',
      to: '2026-01-10'
    })
    expect(clampRange({ from: '2027-01-01', to: '2027-01-10' }, limit)).toBeNull()
  })
  it('reads today as a valid local date', () => {
    expect(isValidIsoDate(todayIso())).toBe(true)
  })
})

describe('formatting', () => {
  it('formats dates', () => {
    expect(formatDateShort('2026-11-09')).toBe('Mon 9 Nov')
    expect(formatDateLong('2026-11-09')).toBe('Monday, 9 November 2026')
    expect(formatDateDe('2026-11-09')).toBe('09.11.2026')
    expect(monthName(3, 'de')).toBe('März')
    expect(monthName(10, 'en')).toBe('October')
    expect(WEEKDAY_LONG[6]).toBe('Sunday')
  })
})
