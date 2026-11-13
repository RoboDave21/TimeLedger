/** Titles of weeks and months on the timesheet and accessible names of its cells. */
import {
  addDays,
  isoWeekOf,
  monthName,
  monthShort,
  parseIsoDate,
  WEEKDAY_LONG,
  weekdayIndex,
  weeksOfMonth
} from '@shared/calendar'
import type { IsoDate } from '@shared/types'

/** "Week 46" */
export function weekTitle(monday: IsoDate): string {
  return `Week ${isoWeekOf(monday).week}`
}

/** "5 - 9 Oct", "28 Sep - 2 Oct" (no year; the month header says it). */
export function rangeLabel(from: IsoDate, to: IsoDate): string {
  const a = parseIsoDate(from)
  const b = parseIsoDate(to)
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

/** "October 2026" */
export function monthTitle(year: number, month: number): string {
  return `${monthName(month, 'en')} ${year}`
}

/** "Weeks 40 - 44" */
export function monthWeeksLabel(year: number, month: number): string {
  const mondays = weeksOfMonth(year, month)
  const first = isoWeekOf(mondays[0]).week
  const last = isoWeekOf(mondays[mondays.length - 1]).week
  return `Weeks ${first} - ${last}`
}

/** "Tuesday 10 November" (for accessible names of cells). */
export function dayName(date: IsoDate): string {
  const { month, day } = parseIsoDate(date)
  return `${WEEKDAY_LONG[weekdayIndex(date)]} ${day} ${monthName(month, 'en')}`
}
