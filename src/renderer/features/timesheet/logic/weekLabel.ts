/** Titles of weeks and months on the timesheet and accessible names of its cells. */
import {
  addDays,
  isoWeekOf,
  minDate,
  monthName,
  monthShort,
  parseIsoDate,
  WEEKDAY_LONG,
  weekdayIndex,
  weekSegmentsOfMonth,
  type WeekSegment
} from '@shared/calendar'
import type { IsoDate } from '@shared/types'

/** "Week 46" */
export function weekTitle(monday: IsoDate): string {
  return `Week ${isoWeekOf(monday).week}`
}

/** "5 - 9 Oct", "28 Sep - 2 Oct", "1 Nov" (no year; the month header says it). */
export function rangeLabel(from: IsoDate, to: IsoDate): string {
  const a = parseIsoDate(from)
  const b = parseIsoDate(to)
  if (from === to) return `${a.day} ${monthShort(a.month)}`
  if (a.month !== b.month)
    return `${a.day} ${monthShort(a.month)} - ${b.day} ${monthShort(b.month)}`
  return `${a.day} - ${b.day} ${monthShort(b.month)}`
}

/** Working-day range of a week: Monday to Friday, through Sunday / Saturday when the weekend has data. */
export function weekRangeLabel(
  monday: IsoDate,
  saturdayHasData = false,
  sundayHasData = false
): string {
  const lastOffset = sundayHasData ? 6 : saturdayHasData ? 5 : 4
  return rangeLabel(monday, addDays(monday, lastOffset))
}

/**
 * Range of a week segment: its first date to its last working day (through
 * the weekend only when it has data), never past the month's end.
 */
export function segmentRangeLabel(
  segment: WeekSegment,
  saturdayHasData = false,
  sundayHasData = false
): string {
  const lastOffset = sundayHasData ? 6 : saturdayHasData ? 5 : 4
  const end = minDate(segment.range.to, addDays(segment.monday, lastOffset))
  return end < segment.range.from
    ? rangeLabel(segment.range.from, segment.range.to)
    : rangeLabel(segment.range.from, end)
}

/** "October 2026" */
export function monthTitle(year: number, month: number): string {
  return `${monthName(month, 'en')} ${year}`
}

/** "Weeks 40 - 44" */
export function monthWeeksLabel(year: number, month: number): string {
  const segments = weekSegmentsOfMonth(year, month)
  const first = segments[0].isoWeek
  const last = segments[segments.length - 1].isoWeek
  return `Weeks ${first} - ${last}`
}

/** "Tuesday 10 November" (for accessible names of cells). */
export function dayName(date: IsoDate): string {
  const { month, day } = parseIsoDate(date)
  return `${WEEKDAY_LONG[weekdayIndex(date)]} ${day} ${monthName(month, 'en')}`
}

/** The part of a split week that lies in the neighbouring month. */
export interface OtherHalf {
  /** First day of that part (the date to open, also its segment start). */
  from: IsoDate
  /** "28 - 30 Sep in September" */
  label: string
}

/**
 * For a week segment cut by the month boundary: the other part of the week
 * (working days only), or null when the week is whole or the other part is
 * only a weekend.
 */
export function otherHalf(segment: WeekSegment): OtherHalf | null {
  const { monday } = segment
  const sunday = addDays(monday, 6)
  const [from, to] =
    segment.range.from > monday
      ? [monday, addDays(segment.range.from, -1)]
      : segment.range.to < sunday
        ? [addDays(segment.range.to, 1), sunday]
        : [null, null]
  if (!from || !to) return null
  const lastWorkday = minDate(to, addDays(monday, 4))
  if (lastWorkday < from) return null
  return {
    from,
    label: `${rangeLabel(from, lastWorkday)} in ${monthName(parseIsoDate(from).month, 'en')}`
  }
}
