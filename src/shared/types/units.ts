/**
 * Basic unit types used everywhere. See docs/CONVENTIONS.md ("Units").
 *
 * The app never stores floating point hours. Two integer units exist:
 *  - ClockMinutes: a time of day, minutes since midnight (07:30 -> 450).
 *  - Hc ("hour-cents"): a duration in hundredths of an hour (8.5 h -> 850).
 *    All hour quantities (target, credited, allocations, balances) are Hc.
 */

/** Calendar date as 'YYYY-MM-DD' (local date, no time zone). */
export type IsoDate = string

/** Time of day in minutes since midnight, 0..1439 (07:30 -> 450). */
export type ClockMinutes = number

/** Duration in whole minutes. */
export type Minutes = number

/** Duration in hundredths of an hour (integer). 850 = 8.50 h. May be negative for balances. */
export type Hc = number

/** Weekday index used across the app: 0 = Monday ... 6 = Sunday. */
export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6

/** A tuple with one value per weekday, Monday first. */
export type PerWeekday<T> = [T, T, T, T, T, T, T]

/** Inclusive date range. */
export interface DateRange {
  from: IsoDate
  to: IsoDate
}

/** A span of the day from `start` to `end` (end exclusive), e.g. a core time window 08:30-11:30. */
export interface ClockRange {
  start: ClockMinutes
  end: ClockMinutes
}
