import { describe, expect, it } from 'vitest'
import { formatFor } from './format'

const en = formatFor('en')
const de = formatFor('de')

describe('number formatting by language', () => {
  it('uses the decimal point in English and the decimal comma in German', () => {
    expect(en.hours(850)).toBe('8.50')
    expect(de.hours(850)).toBe('8,50')
    expect(de.hours(850, { trimZeros: true })).toBe('8,5')
    expect(de.hours(1925, { decimals: 1 })).toBe('19,3')
    expect(en.hours(700, { trimZeros: true, unit: true })).toBe('7 h')
  })

  it('writes signed hours and percentages', () => {
    expect(en.signedHours(70, { trimZeros: true })).toBe('+0.7')
    expect(de.signedHours(-30, { trimZeros: true })).toBe('-0,3')
    expect(en.percent(42)).toBe('42%')
    expect(de.percent(42)).toBe('42 %')
  })

  it('keeps clock times and durations the same in both', () => {
    expect(de.clock(450)).toBe('07:30')
    expect(en.clock(450)).toBe('07:30')
    expect(de.duration(65)).toBe('1:05')
    expect(en.minutes(13)).toBe('13 min')
    expect(en.minutes(360)).toBe('6 h')
    expect(de.minutes(75)).toBe('1 h 15 min')
    expect(en.minutes(670)).toBe('11 h 10 min')
    expect(de.minutes(670)).toBe('11 h 10 min')
    expect(en.minutes(0)).toBe('0 min')
  })
})

describe('date formatting by language', () => {
  it('formats weeks, days and ranges', () => {
    expect(en.weekLabel(46)).toBe('Week 46')
    expect(de.weekLabel(46)).toBe('KW 46')
    expect(en.weekdayDay('2026-11-09')).toBe('Mon 9')
    expect(de.weekdayDay('2026-11-09')).toBe('Mo 9.')
    expect(en.dateRange('2026-11-09', '2026-11-13')).toBe('9 – 13 Nov 2026')
    expect(de.dateRange('2026-11-09', '2026-11-13', { year: false })).toBe('9. – 13. Nov')
    expect(de.dateRange('2026-10-15', '2027-01-14')).toBe('15. Okt 2026 – 14. Jän 2027')
    expect(de.range(de.weekLabel(45), '49')).toBe('KW 45 – 49')
    expect(de.dayAndMonth('2026-01-06')).toBe('6. Jän')
    expect(de.dayMonthYear('2026-01-06')).toBe('6. Jän 2026')
    expect(en.dayMonthYear('2026-11-09')).toBe('9 Nov 2026')
  })

  it('uses Austrian month names in German', () => {
    expect(de.monthName(1)).toBe('Jänner')
    expect(de.monthShort(1)).toBe('Jän')
    expect(en.monthName(1)).toBe('January')
    expect(de.monthYear(2026, 10)).toBe('Oktober 2026')
    expect(de.monthShortYear(2024, 1)).toBe('Jän 2024')
    expect(en.monthNumeric(2025, 3)).toBe('03/2025')
    expect(de.dateLong('2027-01-04')).toBe('Montag, 4. Jänner 2027')
    expect(en.dateShort('2026-11-09')).toBe('Mon 9 Nov')
  })
})
