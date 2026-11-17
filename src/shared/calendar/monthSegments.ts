import type { DateRange, IsoDate } from '../types'
import { addDays, daysInMonth, parseIsoDate, toIsoDate } from './dates'
import { isoWeekOf, mondayOf } from './isoWeek'

/**
 * The weeks of a calendar month, cut at the month's edges. A week that spans
 * two months appears in both, each time with only that month's days (a
 * "week segment"). The segments of a month cover every day of it exactly
 * once. A segment is identified by its first date (`range.from`), the
 * "segment start"; week-level project hours are stored under that date.
 * (Booking labels keep their own Thursday rule, see booking/period.ts.)
 */

export interface YearMonth {
  year: number
  /** 1..12 */
  month: number
}

export interface WeekSegment {
  /** Monday of the ISO week this segment is part of. */
  monday: IsoDate
  isoYear: number
  isoWeek: number
  /** The days of that week that lie in the month, Monday-first, 1 to 7 dates. */
  dates: IsoDate[]
  /** First and last date of `dates`. */
  range: DateRange
  /** True when the week also has days in a neighbouring month. */
  partial: boolean
}

/** The segment of the week starting at `monday`, limited to `year`/`month`. */
function segmentIn(monday: IsoDate, year: number, month: number): WeekSegment {
  const dates: IsoDate[] = []
  for (let i = 0; i < 7; i++) {
    const date = addDays(monday, i)
    const p = parseIsoDate(date)
    if (p.year === year && p.month === month) dates.push(date)
  }
  const { year: isoYear, week: isoWeek } = isoWeekOf(monday)
  return {
    monday,
    isoYear,
    isoWeek,
    dates,
    range: { from: dates[0], to: dates[dates.length - 1] },
    partial: dates.length < 7
  }
}

/** The week segments of a calendar month, in order. */
export function weekSegmentsOfMonth(year: number, month: number): WeekSegment[] {
  const last = toIsoDate(year, month, daysInMonth(year, month))
  const out: WeekSegment[] = []
  for (
    let monday = mondayOf(toIsoDate(year, month, 1));
    monday <= last;
    monday = addDays(monday, 7)
  ) {
    out.push(segmentIn(monday, year, month))
  }
  return out
}

/** The segment that contains `date`. */
export function weekSegmentOf(date: IsoDate): WeekSegment {
  const { year, month } = parseIsoDate(date)
  return segmentIn(mondayOf(date), year, month)
}

/**
 * The other part of a week cut by a month boundary: the segment of the same
 * ISO week in the neighbouring month, or null for a whole week.
 */
export function otherSegmentOf(segment: WeekSegment): WeekSegment | null {
  if (!segment.partial) return null
  const { monday, range } = segment
  return weekSegmentOf(range.from > monday ? monday : addDays(range.to, 1))
}

/** Start date of the segment that contains `date`. */
export function segmentStartOf(date: IsoDate): IsoDate {
  return weekSegmentOf(date).range.from
}

/** True when `date` is the first date of its segment (a Monday or the 1st of a month). */
export function isSegmentStart(date: IsoDate): boolean {
  return parseIsoDate(date).day === 1 || mondayOf(date) === date
}

/** The calendar month of a date. */
export function monthOf(date: IsoDate): YearMonth {
  const { year, month } = parseIsoDate(date)
  return { year, month }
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
