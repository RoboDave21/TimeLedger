import { eachDay, weekdayIndex } from '../calendar/dates'
import type { AbsenceType, DayEntry, Holiday, IsoDate, TimeInterval } from '../types'
import { BUSINESS_TRIP_DAY, longDay, shortDay } from './demoDays'
import type { Rng } from './rng'

/**
 * Fictitious days of old years for the browser preview's example of
 * Import > SAP time statements (demoSapHistory.ts): clock times like the demo
 * data, a little longer (office and home office, Fridays short), two weeks of vacation in
 * August and the days around New Year, now and then a single day of
 * vacation, sick or flextime off, a business trip or a whole day of training
 * every few months, short-time work on the Fridays of one spring, and a few
 * long evenings past 19:00 (SAP credited those - the rules cut them).
 */

/** Days SAP credited past the frame end: the import keeps SAP's value there. */
export const LATE_EVENING_END = 19 * 60 + 30

export interface HistoryDays {
  entries: DayEntry[]
  /** Dates of the long evenings (they get SAP's credit in the statement). */
  lateDays: IsoDate[]
}

const absence = (date: IsoDate, type: AbsenceType): DayEntry => ({
  date,
  intervals: [],
  absence: { type },
  allocations: []
})

const withTimes = (date: IsoDate, intervals: TimeInterval[]): DayEntry => ({
  date,
  intervals: intervals.map((iv) => ({ ...iv })),
  allocations: []
})

/** A long day that runs on past 19:00 (the lunch break as usual). */
function lateDay(rng: Rng): TimeInterval[] {
  const start = 8 * 60 + rng.int(0, 30)
  return [
    { start, end: 12 * 60, kind: 'office' },
    { start: 12 * 60 + 30, end: LATE_EVENING_END, kind: 'office' }
  ]
}

/** A usual long day, a little longer: old years were busy (the overtime went into monthly payouts). */
function busyDay(rng: Rng): TimeInterval[] {
  const intervals = longDay(rng)
  const lastIv = intervals[intervals.length - 1]!
  const end = Math.min(18 * 60 + 55, (lastIv.end ?? lastIv.start) + rng.int(30, 60))
  return [...intervals.slice(0, -1), { ...lastIv, end }]
}

/** In the Christmas / New Year week or the first two weeks of August. */
function inVacationWeeks(date: IsoDate): boolean {
  const md = date.slice(5)
  return md >= '12-24' || md <= '01-06' || (md >= '08-01' && md <= '08-14')
}

export function historyDays(
  from: IsoDate,
  to: IsoDate,
  holidays: Map<IsoDate, Holiday>,
  rng: Rng,
  shortTimeSpring: string
): HistoryDays {
  const entries: DayEntry[] = []
  const lateDays: IsoDate[] = []
  let sinceSpecial = 0
  for (const date of eachDay({ from, to })) {
    const weekday = weekdayIndex(date)
    if (weekday > 4 || holidays.has(date)) continue
    sinceSpecial++
    const month = date.slice(0, 7)
    if (inVacationWeeks(date)) entries.push(absence(date, 'vacation'))
    else if (weekday === 4 && month >= `${shortTimeSpring}-04` && month <= `${shortTimeSpring}-05`)
      entries.push(absence(date, 'shortTime'))
    else if (rng.chance(0.02)) entries.push(absence(date, 'vacation'))
    else if (rng.chance(0.015)) entries.push(absence(date, 'sick'))
    else if (rng.chance(0.02)) entries.push(absence(date, 'flextime'))
    else if (weekday < 4 && sinceSpecial > 60) {
      // Every few months: a business trip, then a whole day of training.
      sinceSpecial = 0
      entries.push(rng.chance(0.5) ? withTimes(date, BUSINESS_TRIP_DAY) : absence(date, 'training'))
    } else if (weekday < 4 && rng.chance(0.012)) {
      entries.push(withTimes(date, lateDay(rng)))
      lateDays.push(date)
    } else entries.push(withTimes(date, weekday === 4 ? shortDay(rng) : busyDay(rng)))
  }
  return { entries, lateDays }
}
