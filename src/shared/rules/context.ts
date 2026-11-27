import { holidayMap } from '../calendar/holidayLookup'
import type { Allocation, AppData, DayEntry, Holiday, IsoDate, Settings } from '../types'

/**
 * Everything the day rules need besides the day itself. Build it once per
 * computation (holiday map creation is not free) and pass it to computeDay.
 */
export interface DayContext {
  settings: Settings
  /**
   * Stored holidays; a year without a stored list falls back to its generated
   * list (`holidayMap` with the company days). The store still generates the
   * years it shows, so they can be edited.
   */
  holidays: Map<IsoDate, Holiday>
  /** Reference "today" for issues like noData/unassigned (never read from the clock here). */
  today: IsoDate
}

export function makeDayContext(data: AppData, today: IsoDate): DayContext {
  return {
    settings: data.settings,
    holidays: holidayMap(data.holidays, data.settings.companyDays),
    today
  }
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

const NO_ALLOCATIONS: Allocation[] = []

/** Week-level allocations of the segment starting at `segmentStart` (empty when none). */
export function getWeekAllocations(data: AppData, segmentStart: IsoDate): Allocation[] {
  return data.weekAllocations[segmentStart] ?? NO_ALLOCATIONS
}

/** Week-level allocations whose segment start lies inside [from, to], sorted by date. */
export function weekAllocationsInRange(
  data: AppData,
  from: IsoDate,
  to: IsoDate
): { date: IsoDate; allocations: Allocation[] }[] {
  return Object.entries(data.weekAllocations)
    .filter(([date, list]) => date >= from && date <= to && list.length > 0)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([date, allocations]) => ({ date, allocations }))
}
