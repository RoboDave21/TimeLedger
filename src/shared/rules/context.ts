import { holidayMap } from '../calendar/holidayLookup'
import type { AppData, DayEntry, Holiday, IsoDate, Settings } from '../types'

/**
 * Everything the day rules need besides the day itself. Build it once per
 * computation (holiday map creation is not free) and pass it to computeDay.
 */
export interface DayContext {
  settings: Settings
  /** Stored holidays only; the store must call ensureHolidayYear for shown years. */
  holidays: Map<IsoDate, Holiday>
  /** Reference "today" for issues like noData/unassigned (never read from the clock here). */
  today: IsoDate
}

export function makeDayContext(data: AppData, today: IsoDate): DayContext {
  return { settings: data.settings, holidays: holidayMap(data.holidays), today }
}

/** The stored entry of a date (looked up in data.days[year]), if any. */
export function getDayEntry(data: AppData, date: IsoDate): DayEntry | undefined {
  return data.days[date.slice(0, 4)]?.[date]
}

/** All stored entries with a date inside [from, to], sorted by date. */
export function entriesInRange(data: AppData, from: IsoDate, to: IsoDate): DayEntry[] {
  const out: DayEntry[] = []
  const fromYear = Number(from.slice(0, 4))
  const toYear = Number(to.slice(0, 4))
  for (const [yearKey, days] of Object.entries(data.days)) {
    const y = Number(yearKey)
    if (y < fromYear || y > toYear) continue
    for (const [date, entry] of Object.entries(days)) {
      if (date >= from && date <= to) out.push(entry)
    }
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
}
