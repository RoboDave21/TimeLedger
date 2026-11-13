/**
 * Choosing the booking period: the period the screen opens with, switching
 * between Month / Week / Day / Custom range, and the dates derived from a
 * period (posting date, "reaches into today").
 */
import {
  customPeriod,
  defaultBookingPeriod,
  periodForDay,
  periodForMonth,
  periodForWeek,
  type BookedIndex,
  type BookingPeriod,
  type PeriodKind
} from '@shared/booking'
import { inRange } from '@shared/calendar'
import type { AppData, IsoDate } from '@shared/types'

/** What another screen asked for: a date and optionally the kind of period around it. */
export interface PeriodRequest {
  date?: IsoDate
  kind?: 'day' | 'week' | 'month'
}

export function periodOfKind(kind: PeriodKind, date: IsoDate): BookingPeriod {
  switch (kind) {
    case 'day':
      return periodForDay(date)
    case 'week':
      return periodForWeek(date)
    case 'month':
      return periodForMonth(date)
    case 'custom':
      return customPeriod(date, date)
  }
}

/** The requested period, or the most recent month with unbooked hours (else the current month). */
export function initialPeriod(
  request: PeriodRequest,
  data: AppData,
  today: IsoDate,
  index: BookedIndex
): BookingPeriod {
  if (request.date) return periodOfKind(request.kind ?? 'month', request.date)
  return defaultBookingPeriod(data, today, index)
}

/**
 * Switching the kind keeps the user near the same dates: today if the current
 * period contains it, else its first day. A custom range starts as the
 * current period's range.
 */
export function switchPeriodKind(
  period: BookingPeriod,
  kind: PeriodKind,
  today: IsoDate
): BookingPeriod {
  if (kind === period.kind) return period
  if (kind === 'custom') return customPeriod(period.range.from, period.range.to)
  const anchor = inRange(today, period.range) ? today : period.range.from
  return periodOfKind(kind, anchor)
}

/** Suggested SAP posting date: the last day of the period. */
export function postingDate(period: BookingPeriod): IsoDate {
  return period.range.to
}

/** True when hours of the period may still change (it ends today or later). */
export function reachesToday(period: BookingPeriod, today: IsoDate): boolean {
  return period.range.to >= today
}
