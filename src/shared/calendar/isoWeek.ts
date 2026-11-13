import type { DateRange, IsoDate } from '../types'
import { addDays, diffDays, toIsoDate, weekdayIndex, yearOf } from './dates'

/**
 * ISO 8601 weeks: weeks start on Monday, week 1 is the week containing Jan 4.
 * The week-numbering year can differ from the calendar year around New Year
 * (e.g. 2027-01-01 belongs to 2026-W53).
 */

export function mondayOf(date: IsoDate): IsoDate {
  return addDays(date, -weekdayIndex(date))
}

export function isoWeekOf(date: IsoDate): { year: number; week: number } {
  // The Thursday of the week decides the week-numbering year.
  const thursday = addDays(mondayOf(date), 3)
  const year = yearOf(thursday)
  const week = Math.floor(diffDays(toIsoDate(year, 1, 1), thursday) / 7) + 1
  return { year, week }
}

export function mondayOfIsoWeek(year: number, week: number): IsoDate {
  return addDays(mondayOf(toIsoDate(year, 1, 4)), (week - 1) * 7)
}

/** 52 or 53. Dec 28 is always in the last ISO week of its year. */
export function weeksInIsoYear(year: number): number {
  return isoWeekOf(toIsoDate(year, 12, 28)).week
}

/** Monday..Sunday of the week containing `date`. */
export function weekRange(date: IsoDate): DateRange {
  const from = mondayOf(date)
  return { from, to: addDays(from, 6) }
}
