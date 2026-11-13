import type { Holiday, HolidaysDoc, IsoDate } from '../types'
import { austrianHolidays } from './holidaysAT'

/** Access to the stored holiday list (holidays.json). */

/**
 * Returns `doc` unchanged if `year` is present (even as an empty list the user
 * cleared on purpose), otherwise a new doc with that year generated.
 */
export function ensureHolidayYear(doc: HolidaysDoc, year: number): HolidaysDoc {
  const key = String(year)
  if (doc[key]) return doc
  return { ...doc, [key]: austrianHolidays(year) }
}

/** All stored holidays of all years by date. */
export function holidayMap(doc: HolidaysDoc): Map<IsoDate, Holiday> {
  const map = new Map<IsoDate, Holiday>()
  for (const list of Object.values(doc)) {
    for (const h of list) map.set(h.date, h)
  }
  return map
}
