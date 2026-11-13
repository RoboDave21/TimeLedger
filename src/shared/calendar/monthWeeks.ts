import type { IsoDate } from '../types'
import { addDays, parseIsoDate, toIsoDate } from './dates'
import { mondayOf } from './isoWeek'

/**
 * Which weeks belong to a month: a week belongs to the month that contains its
 * Thursday (the ISO rule, also used for week labels of bookings). So every
 * week belongs to exactly one month, and a month has 4 or 5 weeks.
 */

export interface YearMonth {
  year: number
  /** 1..12 */
  month: number
}

/** Month that owns the week starting at (or containing) `date`. */
export function monthOfWeek(date: IsoDate): YearMonth {
  const { year, month } = parseIsoDate(addDays(mondayOf(date), 3))
  return { year, month }
}

/** Mondays of the weeks that belong to the month, in order. */
export function weeksOfMonth(year: number, month: number): IsoDate[] {
  // The first Thursday of the month decides the first week.
  const first = toIsoDate(year, month, 1)
  let monday = mondayOf(first)
  if (parseIsoDate(addDays(monday, 3)).month !== month) monday = addDays(monday, 7)
  const out: IsoDate[] = []
  while (parseIsoDate(addDays(monday, 3)).month === month) {
    out.push(monday)
    monday = addDays(monday, 7)
  }
  return out
}

/** The month before / after (n months away). */
export function shiftMonth(ym: YearMonth, n: number): YearMonth {
  const index = ym.year * 12 + (ym.month - 1) + n
  return { year: Math.floor(index / 12), month: (index % 12) + 1 }
}

/** "2026-10" - a stable key for maps. */
export function monthKey(ym: YearMonth): string {
  return `${ym.year}-${String(ym.month).padStart(2, '0')}`
}
