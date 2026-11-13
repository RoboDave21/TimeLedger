/**
 * The period the Insights screen shows: a calendar year (default), a
 * calendar month or a custom range. Days after today never count, so every
 * figure works on the "counted range" (the period cut at today). Charts use
 * weeks for periods of up to three months and months for longer ones.
 */
import {
  addDays,
  addMonths,
  diffDays,
  endOfMonth,
  parseIsoDate,
  toIsoDate,
  yearOf
} from '@shared/calendar'
import type { BucketKind } from '@shared/stats'
import type { DateRange, IsoDate } from '@shared/types'

export type InsightsPeriodKind = 'year' | 'month' | 'custom'

export interface InsightsPeriod {
  kind: InsightsPeriodKind
  range: DateRange
}

/** Longest period (in days) still shown in weeks: three months. */
export const WEEK_BUCKETS_MAX_DAYS = 92

export function yearPeriod(year: number): InsightsPeriod {
  return { kind: 'year', range: { from: toIsoDate(year, 1, 1), to: toIsoDate(year, 12, 31) } }
}

export function monthPeriod(year: number, month: number): InsightsPeriod {
  const from = toIsoDate(year, month, 1)
  return { kind: 'month', range: { from, to: endOfMonth(from) } }
}

/** A custom range; dates in the wrong order are swapped. */
export function customPeriod(a: IsoDate, b: IsoDate): InsightsPeriod {
  return { kind: 'custom', range: a <= b ? { from: a, to: b } : { from: b, to: a } }
}

/** The default: the current year. */
export function defaultPeriod(today: IsoDate): InsightsPeriod {
  return yearPeriod(yearOf(today))
}

/** Number of days of a range (inclusive). */
export function rangeDays(range: DateRange): number {
  return diffDays(range.from, range.to) + 1
}

/**
 * Switches the kind and keeps the place in time: the month or year that
 * contains the last counted day of the current period (or its start, when
 * the period lies in the future); a custom range starts as the current range.
 */
export function switchKind(
  current: InsightsPeriod,
  kind: InsightsPeriodKind,
  today: IsoDate
): InsightsPeriod {
  if (kind === current.kind) return current
  if (kind === 'custom') return customPeriod(current.range.from, current.range.to)
  let anchor = today
  if (current.range.from > today) anchor = current.range.from
  else if (current.range.to < today) anchor = current.range.to
  const { year, month } = parseIsoDate(anchor)
  return kind === 'year' ? yearPeriod(year) : monthPeriod(year, month)
}

/** The period n steps earlier (negative) or later; a custom range moves by its own length. */
export function shiftPeriod(p: InsightsPeriod, n: number): InsightsPeriod {
  if (p.kind === 'year') return yearPeriod(yearOf(p.range.from) + n)
  if (p.kind === 'month') {
    const from = addMonths(p.range.from, n)
    return monthPeriod(yearOf(from), parseIsoDate(from).month)
  }
  const days = rangeDays(p.range) * n
  return customPeriod(addDays(p.range.from, days), addDays(p.range.to, days))
}

/** "Today": the same kind of period around today (a custom range keeps its length and ends today). */
export function periodWithToday(p: InsightsPeriod, today: IsoDate): InsightsPeriod {
  const { year, month } = parseIsoDate(today)
  if (p.kind === 'year') return yearPeriod(year)
  if (p.kind === 'month') return monthPeriod(year, month)
  return customPeriod(addDays(today, 1 - rangeDays(p.range)), today)
}

/** True when the period contains today. */
export function containsToday(p: InsightsPeriod, today: IsoDate): boolean {
  return p.range.from <= today && today <= p.range.to
}

/** The period cut at today; null when it starts after today (nothing counts yet). */
export function countedRange(p: InsightsPeriod, today: IsoDate): DateRange | null {
  if (p.range.from > today) return null
  return { from: p.range.from, to: p.range.to < today ? p.range.to : today }
}

/** Weeks for periods of up to three months, months for longer ones. */
export function bucketKindFor(p: InsightsPeriod): BucketKind {
  return rangeDays(p.range) <= WEEK_BUCKETS_MAX_DAYS ? 'week' : 'month'
}
