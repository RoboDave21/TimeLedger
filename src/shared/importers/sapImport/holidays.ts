import { austrianHolidays } from '../../calendar/holidaysAT'
import type { AppData, Holiday, HolidaysDoc, IsoDate } from '../../types'
import type { ImportSource } from './source'
import type { HolidayChange, SapImportTexts } from './types'

/**
 * Public holidays as SAP has them. Per year of the imported days, the stored
 * list (or, for a year without one, the built-in Austrian calendar) is
 * compared with SAP's final days: a day SAP marks as holiday ("Nat.MA nicht
 * anwesend") that the list lacks is added; a listed holiday SAP treats as a
 * working day (a target, no holiday label) is removed. Only days before
 * `limit` (TimeLedger's own flextime period) are looked at. A year without a
 * stored list is always written, so the imported days get their holidays.
 */

function calendarOf(holidays: HolidaysDoc, year: number): Holiday[] {
  return holidays[String(year)] ?? austrianHolidays(year)
}

export function planHolidays(
  data: AppData,
  source: ImportSource,
  limit: IsoDate | null
): HolidayChange[] {
  const byYear = new Map<number, HolidayChange>()
  for (const [date, { day }] of source.days) {
    if (day.provisional || (limit !== null && date >= limit)) continue
    const year = Number(date.slice(0, 4))
    let change = byYear.get(year)
    if (!change) {
      change = { year, newYear: data.holidays[String(year)] === undefined, add: [], remove: [] }
      byYear.set(year, change)
    }
    const listed = calendarOf(data.holidays, year).some((h) => h.date === date)
    if (day.wholeDay === 'holiday' && !listed)
      change.add.push({ date, label: (day.dayLabel ?? '').trim() })
    else if (day.wholeDay !== 'holiday' && listed && (day.targetHc ?? 0) > 0)
      change.remove.push(date)
  }
  return [...byYear.values()]
    .filter((c) => c.newYear || c.add.length > 0 || c.remove.length > 0)
    .sort((a, b) => a.year - b.year)
}

/** The holiday lists with the changes written (a built-in holiday SAP adds back keeps its key). */
export function applyHolidayChanges(
  holidays: HolidaysDoc,
  changes: readonly HolidayChange[],
  texts: Pick<SapImportTexts, 'holidayName'> | null
): HolidaysDoc {
  if (changes.length === 0) return holidays
  const next: HolidaysDoc = { ...holidays }
  for (const c of changes) {
    const builtIn = austrianHolidays(c.year)
    const removed = new Set(c.remove)
    const list = calendarOf(holidays, c.year).filter((h) => !removed.has(h.date))
    for (const a of c.add) {
      const known = builtIn.find((h) => h.date === a.date)
      const name = texts ? texts.holidayName(a.date, a.label) : a.label
      list.push(known ?? { date: a.date, name })
    }
    next[String(c.year)] = list.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
  }
  return next
}
