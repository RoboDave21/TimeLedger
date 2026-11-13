/** Titles of a week card and accessible names of its cells. */
import {
  addDays,
  isoWeekOf,
  monthName,
  monthShort,
  parseIsoDate,
  WEEKDAY_LONG,
  weekdayIndex
} from '@shared/calendar'
import type { IsoDate } from '@shared/types'

/** "Week 46" */
export function weekTitle(monday: IsoDate): string {
  return `Week ${isoWeekOf(monday).week}`
}

/** "9 - 15 Nov 2026", "30 Nov - 6 Dec 2026", "28 Dec 2026 - 3 Jan 2027". */
export function weekRangeLabel(monday: IsoDate): string {
  const a = parseIsoDate(monday)
  const b = parseIsoDate(addDays(monday, 6))
  if (a.year !== b.year) {
    return `${a.day} ${monthShort(a.month)} ${a.year} - ${b.day} ${monthShort(b.month)} ${b.year}`
  }
  if (a.month !== b.month) {
    return `${a.day} ${monthShort(a.month)} - ${b.day} ${monthShort(b.month)} ${b.year}`
  }
  return `${a.day} - ${b.day} ${monthShort(b.month)} ${b.year}`
}

/** "Tuesday 10 November" (for accessible names of cells). */
export function dayName(date: IsoDate): string {
  const { month, day } = parseIsoDate(date)
  return `${WEEKDAY_LONG[weekdayIndex(date)]} ${day} ${monthName(month, 'en')}`
}
