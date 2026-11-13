/**
 * Which day columns a week card shows: Monday-Friday always, Saturday and
 * Sunday when the "Weekends" toggle is on or that day holds data.
 */
import type { DayComputed } from '@shared/rules'
import type { IsoDate } from '@shared/types'

/** Dates of the visible columns, Monday first. `days` = the 7 computed days of the week. */
export function visibleDays(days: readonly DayComputed[], showWeekends: boolean): IsoDate[] {
  return days.filter((d) => !d.isWeekend || showWeekends || d.hasData).map((d) => d.date)
}

/** True when the week shows a weekend column although the toggle is off. */
export function hasExtraWeekend(days: readonly DayComputed[], showWeekends: boolean): boolean {
  return !showWeekends && days.some((d) => d.isWeekend && d.hasData)
}
