import { eachDay } from '../calendar/dates'
import { splitTargetKey } from '../projects/targets'
import { getDayEntry, getWeekAllocations } from '../rules/context'
import type { AppData, BookedItem, DateRange, Hc, IsoDate } from '../types'
import {
  allocatedByTarget,
  bookedOnDate,
  sumByTarget,
  type BookedIndex,
  type BookedScope
} from './booked'

/**
 * The per-(date, target, scope) hours behind a booking (a target is a project
 * or one of its sub-positions): every day
 * allocation of the period, plus the week-level allocations of every segment
 * whose start date lies in the period (dated on that start, scope 'week').
 * With `onlyUnbooked` the already booked hours of the same scope are
 * subtracted; more booked than allocated is reported, never booked negative.
 */

export interface BookingWarning {
  kind: 'missingCode' | 'bookedMoreThanAllocated' | 'unknownProject'
  projectId: string
  /** Set when the hours belong to a sub-position. */
  subPositionId?: string
  date?: IsoDate
  hc?: Hc
  /** Set for week-level hours ('week'); absent for day allocations. */
  scope?: 'week'
}

export interface CollectedItems {
  items: BookedItem[]
  warnings: BookingWarning[]
  /** Booked hours (both scopes) dated inside the period. */
  alreadyBookedHc: Hc
}

export function collectBookingItems(
  data: AppData,
  range: DateRange,
  onlyUnbooked: boolean,
  index: BookedIndex
): CollectedItems {
  const out: CollectedItems = { items: [], warnings: [], alreadyBookedHc: 0 }
  const add = (
    date: IsoDate,
    scope: BookedScope,
    allocated: Map<string, Hc>,
    booked: Map<string, Hc>
  ): void => {
    for (const hc of booked.values()) out.alreadyBookedHc += hc
    const extra = scope === 'week' ? { scope: 'week' as const } : {}
    const keys = new Set([...allocated.keys(), ...(onlyUnbooked ? booked.keys() : [])])
    for (const key of keys) {
      const target = splitTargetKey(key)
      let hc = allocated.get(key) ?? 0
      if (onlyUnbooked) {
        hc -= booked.get(key) ?? 0
        if (hc < 0) {
          out.warnings.push({ kind: 'bookedMoreThanAllocated', ...target, date, hc: -hc, ...extra })
        }
      }
      if (hc > 0) out.items.push({ date, ...target, hc, ...extra })
    }
  }
  for (const date of eachDay(range)) {
    add(date, 'day', allocatedByTarget(getDayEntry(data, date)), bookedOnDate(index, date))
    const week = getWeekAllocations(data, date)
    const weekBooked = bookedOnDate(index, date, 'week')
    if (week.length > 0 || weekBooked.size > 0) add(date, 'week', sumByTarget(week), weekBooked)
  }
  return out
}
