import type { WeekSegment } from '../calendar/monthSegments'
import { getDayEntry, getWeekAllocations } from '../rules/context'
import type { Allocation, AppData, DayEntry, IsoDate } from '../types'
import {
  dayBookingStatus,
  weekLevelBookingStatus,
  type BookedIndex,
  type DayBookingStatus
} from './booked'

/**
 * Booking state of a week segment: its days' own allocations plus its
 * week-level allocations. Only parts that have hours or bookings count:
 * 'changed' if any part changed after booking, 'booked' if all of them match
 * the booking exactly, 'partial' if some are booked, else 'none'.
 */

export function combineBookingStatuses(
  parts: readonly { status: DayBookingStatus; hasHours: boolean }[]
): DayBookingStatus {
  let relevant = 0
  let booked = 0
  let touched = 0
  for (const { status, hasHours } of parts) {
    if (status === 'none' && !hasHours) continue
    relevant++
    if (status === 'changed') return 'changed'
    if (status === 'booked') booked++
    if (status !== 'none') touched++
  }
  if (relevant > 0 && booked === relevant) return 'booked'
  return touched > 0 ? 'partial' : 'none'
}

/** Pure core: `dates` / `entries` parallel (the segment's days), `weekAllocations` of the segment. */
export function segmentBookingStatusOf(
  segmentStart: IsoDate,
  dates: readonly IsoDate[],
  entries: readonly (DayEntry | undefined)[],
  weekAllocations: readonly Allocation[],
  index: BookedIndex
): DayBookingStatus {
  const parts = dates.map((date, i) => ({
    status: dayBookingStatus(entries[i], index, date),
    hasHours: entries[i]?.allocations.some((a) => a.hc > 0) ?? false
  }))
  parts.push({
    status: weekLevelBookingStatus(segmentStart, weekAllocations, index),
    hasHours: weekAllocations.some((a) => a.hc > 0)
  })
  return combineBookingStatuses(parts)
}

export function segmentBookingStatus(
  data: AppData,
  segment: WeekSegment,
  index: BookedIndex
): DayBookingStatus {
  const start = segment.range.from
  return segmentBookingStatusOf(
    start,
    segment.dates,
    segment.dates.map((d) => getDayEntry(data, d)),
    getWeekAllocations(data, start),
    index
  )
}
