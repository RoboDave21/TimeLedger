import { describe, expect, it } from 'vitest'
import { austrianHolidays, builtInHolidayKey, easterSunday } from './holidaysAT'
import { ensureHolidayYear, holidayMap } from './holidayLookup'

describe('easterSunday', () => {
  it('matches known dates', () => {
    expect(easterSunday(2000)).toBe('2000-04-23')
    expect(easterSunday(2019)).toBe('2019-04-21')
    expect(easterSunday(2024)).toBe('2024-03-31')
    expect(easterSunday(2025)).toBe('2025-04-20')
    expect(easterSunday(2026)).toBe('2026-04-05')
    expect(easterSunday(2027)).toBe('2027-03-28')
  })
})

describe('austrianHolidays', () => {
  it('computes the movable feasts of 2026', () => {
    const byName = new Map(austrianHolidays(2026).map((h) => [h.name, h.date]))
    expect(byName.get('Easter Monday')).toBe('2026-04-06')
    expect(byName.get('Ascension Day')).toBe('2026-05-14')
    expect(byName.get('Whit Monday')).toBe('2026-05-25')
    expect(byName.get('Corpus Christi')).toBe('2026-06-04')
    expect(byName.get('National Day')).toBe('2026-10-26')
  })
  it('has 15 entries with company days, 13 without, sorted', () => {
    const all = austrianHolidays(2026)
    expect(all).toHaveLength(15)
    expect(austrianHolidays(2026, { includeCompanyDays: false })).toHaveLength(13)
    const dates = all.map((h) => h.date)
    expect([...dates].sort()).toEqual(dates)
    expect(dates[0]).toBe('2026-01-01')
    expect(dates[dates.length - 1]).toBe('2026-12-31')
  })
})

describe('holiday lookup', () => {
  it('generates missing years only', () => {
    const doc = { '2026': [] }
    expect(ensureHolidayYear(doc, 2026)).toBe(doc)
    const next = ensureHolidayYear(doc, 2027)
    expect(next).not.toBe(doc)
    expect(next['2027']).toHaveLength(15)
    expect(doc).not.toHaveProperty('2027')
  })
  it('maps all years by date', () => {
    const doc = ensureHolidayYear(ensureHolidayYear({}, 2026), 2027)
    const map = holidayMap(doc)
    expect(map.get('2026-12-25')?.name).toBe('Christmas Day')
    expect(map.get('2027-01-06')?.name).toBe('Epiphany')
    expect(map.has('2026-11-13')).toBe(false)
  })
})

describe('builtInHolidayKey', () => {
  it('gives generated holidays a stable key', () => {
    const easterMonday = austrianHolidays(2026).find((h) => h.date === '2026-04-06')
    expect(easterMonday?.key).toBe('easterMonday')
    expect(builtInHolidayKey(easterMonday!)).toBe('easterMonday')
  })
  it('recognises older stored holidays without a key by date and English name', () => {
    expect(builtInHolidayKey({ date: '2026-12-25', name: 'Christmas Day' })).toBe('christmas')
  })
  it('returns null for renamed or added holidays', () => {
    expect(builtInHolidayKey({ date: '2026-12-25', name: 'Xmas', key: 'christmas' })).toBeNull()
    expect(builtInHolidayKey({ date: '2026-03-03', name: 'Company outing' })).toBeNull()
    expect(builtInHolidayKey({ date: '2026-12-26', name: 'Christmas Day' })).toBeNull()
  })
})
