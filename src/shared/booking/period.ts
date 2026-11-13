import { formatDateDe, monthName } from '../calendar/dateFormat'
import {
  addDays,
  addMonths,
  diffDays,
  endOfMonth,
  parseIsoDate,
  startOfMonth,
  weekdayIndex
} from '../calendar/dates'
import { isoWeekOf, weekRange } from '../calendar/isoWeek'
import type { DateRange, IsoDate } from '../types'

/**
 * Booking periods (day / week / month / custom range) and their human readable
 * labels as used in the SAP booking text ("KW34 August 2026", "Oktober 2026").
 */

export type PeriodKind = 'day' | 'week' | 'month' | 'custom'

export interface BookingPeriod {
  kind: PeriodKind
  range: DateRange
}

export function periodForDay(date: IsoDate): BookingPeriod {
  return { kind: 'day', range: { from: date, to: date } }
}

/** Monday..Sunday of the ISO week containing `date`. */
export function periodForWeek(date: IsoDate): BookingPeriod {
  return { kind: 'week', range: weekRange(date) }
}

export function periodForMonth(date: IsoDate): BookingPeriod {
  return { kind: 'month', range: { from: startOfMonth(date), to: endOfMonth(date) } }
}

/** Custom range; from/to are swapped if given in the wrong order. */
export function customPeriod(from: IsoDate, to: IsoDate): BookingPeriod {
  return { kind: 'custom', range: from <= to ? { from, to } : { from: to, to: from } }
}

/** Number of whole calendar months a range spans, or 0 if it does not start/end on month borders. */
export function wholeMonthCount(range: DateRange): number {
  if (range.from !== startOfMonth(range.from) || range.to !== endOfMonth(range.to)) return 0
  const a = parseIsoDate(range.from)
  const b = parseIsoDate(range.to)
  return (b.year - a.year) * 12 + (b.month - a.month) + 1
}

/** Next/previous period of the same kind. Custom ranges of whole months shift by months. */
export function shiftPeriod(period: BookingPeriod, step: 1 | -1): BookingPeriod {
  const { from, to } = period.range
  switch (period.kind) {
    case 'day':
      return periodForDay(addDays(from, step))
    case 'week':
      return periodForWeek(addDays(from, 7 * step))
    case 'month':
      return periodForMonth(addMonths(from, step))
    case 'custom': {
      const months = wholeMonthCount(period.range)
      if (months > 0) {
        const start = addMonths(from, months * step)
        return customPeriod(start, endOfMonth(addMonths(start, months - 1)))
      }
      const len = diffDays(from, to) + 1
      return customPeriod(addDays(from, len * step), addDays(to, len * step))
    }
  }
}

/** The simplest kind that describes the range exactly (custom ranges may equal a day/week/month). */
export function effectiveKind(period: BookingPeriod): PeriodKind {
  if (period.kind !== 'custom') return period.kind
  const { from, to } = period.range
  if (from === to) return 'day'
  const week = weekRange(from)
  if (week.from === from && week.to === to) return 'week'
  if (wholeMonthCount(period.range) === 1) return 'month'
  return 'custom'
}

function monthYear(date: IsoDate, lang: 'de' | 'en'): string {
  const { year, month } = parseIsoDate(date)
  return `${monthName(month, lang)} ${year}`
}

function weekLabel(monday: IsoDate, lang: 'de' | 'en'): string {
  // Month and year come from the Thursday, which decides the ISO week's year.
  const { week } = isoWeekOf(monday)
  return `KW${week} ${monthYear(addDays(monday, 3), lang)}`
}

function customLabel(range: DateRange, lang: 'de' | 'en'): string {
  const { from, to } = range
  if (wholeMonthCount(range) > 1) {
    const a = parseIsoDate(from)
    const b = parseIsoDate(to)
    if (a.year === b.year) return `${monthName(a.month, lang)}-${monthName(b.month, lang)} ${a.year}`
    return `${monthYear(from, lang)}-${monthYear(to, lang)}`
  }
  const endsFriOrSun = weekdayIndex(to) === 4 || weekdayIndex(to) === 6
  if (weekdayIndex(from) === 0 && endsFriOrSun && diffDays(from, to) >= 7) {
    const a = isoWeekOf(from)
    const b = isoWeekOf(to)
    if (a.year === b.year) return `KW${a.week}-${b.week} ${a.year}`
    return `KW${a.week} ${a.year}-KW${b.week} ${b.year}`
  }
  return `${formatDateDe(from)}-${formatDateDe(to)}`
}

/** Label for booking texts and record names. `lang` only affects month names. */
export function periodLabel(period: BookingPeriod, lang: 'de' | 'en'): string {
  const { range } = period
  switch (effectiveKind(period)) {
    case 'day':
      return formatDateDe(range.from)
    case 'week':
      return weekLabel(range.from, lang)
    case 'month':
      return monthYear(range.from, lang)
    case 'custom':
      return customLabel(range, lang)
  }
}
