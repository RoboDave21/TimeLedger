import { endOfMonth } from '../calendar/dates'
import type { AppData, IsoDate } from '../types'
import {
  allocatedByProject,
  bookedIndex,
  bookedOnDate,
  sumByProject,
  type BookedIndex
} from './booked'
import { periodForMonth, type BookingPeriod } from './period'

/**
 * Which period the Booking screen opens with: the most recent month that has
 * project hours not booked yet (day hours or week-level hours dated on their
 * segment start), otherwise the current month. Months after the current one
 * are ignored (hours planned ahead are not booked yet anyway).
 */

function hasUnbooked(
  allocated: ReadonlyMap<string, number>,
  booked: ReadonlyMap<string, number>
): boolean {
  for (const [projectId, hc] of allocated) if (hc > (booked.get(projectId) ?? 0)) return true
  return false
}

/** Latest date up to `until` with project hours not booked yet, or null. */
export function latestUnbookedDate(
  data: AppData,
  until: IsoDate,
  index: BookedIndex = bookedIndex(data.bookings)
): IsoDate | null {
  // '' sorts before every date, so it stands for "none found yet".
  let latest: IsoDate = ''
  for (const days of Object.values(data.days)) {
    for (const [date, entry] of Object.entries(days)) {
      if (date <= latest || date > until) continue
      if (hasUnbooked(allocatedByProject(entry), bookedOnDate(index, date))) latest = date
    }
  }
  for (const [start, list] of Object.entries(data.weekAllocations)) {
    if (start <= latest || start > until) continue
    if (hasUnbooked(sumByProject(list), bookedOnDate(index, start, 'week'))) latest = start
  }
  return latest === '' ? null : latest
}

export function defaultBookingPeriod(
  data: AppData,
  today: IsoDate,
  index: BookedIndex = bookedIndex(data.bookings)
): BookingPeriod {
  return periodForMonth(latestUnbookedDate(data, endOfMonth(today), index) ?? today)
}
