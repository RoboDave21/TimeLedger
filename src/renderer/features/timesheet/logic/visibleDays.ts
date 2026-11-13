/**
 * Which day columns a week card shows: Monday-Friday always, Saturday and
 * Sunday when the "Weekends" toggle is on or that day holds data. Only days
 * of the week segment (`inSegment`) count as holding data; the other days of
 * the week belong to the neighbouring month and are shown as empty
 * placeholders, so the weekday columns stay aligned.
 */
import type { DayComputed } from '@shared/rules'
import type { IsoDate } from '@shared/types'

const ALL = (): boolean => true

/** Dates of the visible columns, Monday first. `days` = the 7 computed days of the week. */
export function visibleDays(
  days: readonly DayComputed[],
  showWeekends: boolean,
  inSegment: (date: IsoDate) => boolean = ALL
): IsoDate[] {
  return days
    .filter((d) => !d.isWeekend || showWeekends || (d.hasData && inSegment(d.date)))
    .map((d) => d.date)
}

/** True when the week shows a weekend column although the toggle is off. */
export function hasExtraWeekend(
  days: readonly DayComputed[],
  showWeekends: boolean,
  inSegment: (date: IsoDate) => boolean = ALL
): boolean {
  return !showWeekends && days.some((d) => d.isWeekend && d.hasData && inSegment(d.date))
}
