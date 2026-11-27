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

/**
 * All stored holidays of all years by date. With `companyDays`, a year that
 * has no stored list at all falls back to its generated list (statutory
 * holidays, 24 / 31 Dec per switch) the first time one of its dates is
 * looked up - a safety net, so a year that came in by an import counts its
 * holidays even before the store generated that year. A stored year (also
 * an empty one) is always taken as it is.
 */
export function holidayMap(
  doc: HolidaysDoc,
  companyDays?: CompanyDaySettings
): Map<IsoDate, Holiday> {
  const map = companyDays ? new HolidayLookup(doc, companyDays) : new Map<IsoDate, Holiday>()
  for (const list of Object.values(doc)) {
    for (const h of list) map.set(h.date, h)
  }
  return map
}

/** The map of `holidayMap` that generates a year missing in the stored list on first use. */
class HolidayLookup extends Map<IsoDate, Holiday> {
  private readonly filled = new Set<string>()

  constructor(
    private readonly doc: HolidaysDoc,
    private readonly companyDays: CompanyDaySettings
  ) {
    super()
  }

  override get(date: IsoDate): Holiday | undefined {
    this.fillYearOf(date)
    return super.get(date)
  }

  override has(date: IsoDate): boolean {
    this.fillYearOf(date)
    return super.has(date)
  }

  private fillYearOf(date: IsoDate): void {
    const year = date.slice(0, 4)
    if (this.doc[year] || this.filled.has(year) || !/^\d{4}$/.test(year)) return
    this.filled.add(year)
    for (const h of generatedHolidays(Number(year), this.companyDays)) super.set(h.date, h)
  }
}
