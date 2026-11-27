import type { CompanyDaySettings, Holiday, HolidaysDoc, IsoDate } from '../types'
import { DEFAULT_COMPANY_DAYS, generatedHolidays } from './companyDays'

/** Access to the stored holiday list (holidays.json). */

/**
 * Returns `doc` unchanged if `year` is present, otherwise a new doc with that
 * year generated: the statutory holidays and 24 / 31 Dec as `companyDays`
 * say (default: both free).
 */
export function ensureHolidayYear(
  doc: HolidaysDoc,
  year: number,
  companyDays: CompanyDaySettings = DEFAULT_COMPANY_DAYS
): HolidaysDoc {
  const key = String(year)
  if (doc[key]) return doc
  return { ...doc, [key]: generatedHolidays(year, companyDays) }
}

/** All stored holidays of all years by date. */
export function holidayMap(doc: HolidaysDoc): Map<IsoDate, Holiday> {
  const map = new Map<IsoDate, Holiday>()
  for (const list of Object.values(doc)) {
    for (const h of list) map.set(h.date, h)
  }
  return map
}
