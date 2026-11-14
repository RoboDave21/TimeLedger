import { addDays, daysInMonth, parseIsoDate, toIsoDate } from '../calendar/dates'
import type { DateRange, IsoDate, MonthDay, VacationSettings } from '../types'

/**
 * The vacation year: it runs from its start day (Settings > Vacation, default
 * 1 January) to the day before the next start day. The yearly entitlement is
 * granted in full on the start day. A vacation year is named by the calendar
 * year it starts in - the key of its carry-over.
 */

export const DEFAULT_VACATION_YEAR_START: MonthDay = { month: 1, day: 1 }

/**
 * A valid start day: month 1-12 and a day that exists in every year. 29 February
 * is not allowed (it would have no start in three of four years).
 */
export function isValidYearStart(value: unknown): value is MonthDay {
  if (typeof value !== 'object' || value === null) return false
  const { month, day } = value as Record<string, unknown>
  if (!Number.isInteger(month) || !Number.isInteger(day)) return false
  const m = month as number
  const d = day as number
  // 2025 is not a leap year: February has 28 days.
  return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(2025, m)
}

/** The start day of the settings; 1 January when the stored value is missing or invalid. */
export function vacationYearStart(vacation: VacationSettings): MonthDay {
  return isValidYearStart(vacation.yearStart) ? vacation.yearStart : DEFAULT_VACATION_YEAR_START
}

/** True when the vacation year is the calendar year (start 1 January). */
export function isCalendarVacationYear(start: MonthDay): boolean {
  return start.month === 1 && start.day === 1
}

/** The calendar year in which the vacation year containing `date` starts. */
export function vacationYearOf(date: IsoDate, start: MonthDay): number {
  const { year, month, day } = parseIsoDate(date)
  const beforeStart = month < start.month || (month === start.month && day < start.day)
  return beforeStart ? year - 1 : year
}

/** First and last day of the vacation year starting in `startYear`. */
export function vacationYearRange(startYear: number, start: MonthDay): DateRange {
  return {
    from: toIsoDate(startYear, start.month, start.day),
    to: addDays(toIsoDate(startYear + 1, start.month, start.day), -1)
  }
}
