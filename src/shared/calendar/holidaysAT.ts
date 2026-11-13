import type { Holiday, IsoDate } from '../types'
import { addDays, toIsoDate } from './dates'

/**
 * Built-in Austrian holiday calendar. Used to generate a year in holidays.json
 * the first time it is needed; after that the stored list is authoritative.
 */

/** Easter Sunday (Gregorian computus, "anonymous Gregorian algorithm"). */
export function easterSunday(year: number): IsoDate {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return toIsoDate(year, month, day)
}

export interface AustrianHolidayOptions {
  /** Also include Christmas Eve and New Year's Eve (company days off). Default true. */
  includeCompanyDays?: boolean
}

/** The 13 Austrian public holidays (plus optional company days), sorted by date. */
export function austrianHolidays(year: number, opts: AustrianHolidayOptions = {}): Holiday[] {
  const easter = easterSunday(year)
  const d = (month: number, day: number): IsoDate => toIsoDate(year, month, day)
  const list: Holiday[] = [
    { date: d(1, 1), name: "New Year's Day" },
    { date: d(1, 6), name: 'Epiphany' },
    { date: addDays(easter, 1), name: 'Easter Monday' },
    { date: d(5, 1), name: 'Labour Day' },
    { date: addDays(easter, 39), name: 'Ascension Day' },
    { date: addDays(easter, 50), name: 'Whit Monday' },
    { date: addDays(easter, 60), name: 'Corpus Christi' },
    { date: d(8, 15), name: 'Assumption Day' },
    { date: d(10, 26), name: 'National Day' },
    { date: d(11, 1), name: "All Saints' Day" },
    { date: d(12, 8), name: 'Immaculate Conception' },
    { date: d(12, 25), name: 'Christmas Day' },
    { date: d(12, 26), name: "St. Stephen's Day" }
  ]
  if (opts.includeCompanyDays ?? true) {
    list.push({ date: d(12, 24), name: 'Christmas Eve' }, { date: d(12, 31), name: "New Year's Eve" })
  }
  return list.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
}
