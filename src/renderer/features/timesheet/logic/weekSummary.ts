/**
 * Figures of one week card: worked vs target, flextime change, hours still to
 * assign or over-allocated, the hours per project row and the SAP booking state.
 */
import { dayBookingStatus, type BookedIndex, type DayBookingStatus } from '@shared/booking'
import type { DayComputed } from '@shared/rules'
import type { DayEntry, Hc, IsoDate } from '@shared/types'

export interface WeekSummary {
  workedHc: Hc
  targetHc: Hc
  /** Sum of the days' flextime deltas. */
  flexDeltaHc: Hc
  allocatedHc: Hc
  /** Sum over the days (a day over-allocated does not cancel another day's open hours). */
  unassignedHc: Hc
  overAllocatedHc: Hc
}

export function summarizeWeek(days: readonly DayComputed[]): WeekSummary {
  const s: WeekSummary = {
    workedHc: 0,
    targetHc: 0,
    flexDeltaHc: 0,
    allocatedHc: 0,
    unassignedHc: 0,
    overAllocatedHc: 0
  }
  for (const d of days) {
    s.workedHc += d.workedHc
    s.targetHc += d.targetHc
    s.flexDeltaHc += d.flexDeltaHc
    s.allocatedHc += d.allocatedHc
    s.unassignedHc += d.unassignedHc
    s.overAllocatedHc += d.overAllocatedHc
  }
  return s
}

/** Hours of one project on one day (duplicate rows summed). */
export function projectHcOn(entry: DayEntry | undefined, projectId: string): Hc {
  let hc = 0
  for (const a of entry?.allocations ?? []) if (a.projectId === projectId) hc += a.hc
  return hc
}

/** Note of a project's row on a day, if any. */
export function projectNoteOn(entry: DayEntry | undefined, projectId: string): string | undefined {
  return entry?.allocations.find((a) => a.projectId === projectId && a.note)?.note
}

/** Total hours of a project over the given entries (e.g. the visible days of the week). */
export function projectWeekHc(entries: readonly (DayEntry | undefined)[], projectId: string): Hc {
  let hc = 0
  for (const e of entries) hc += projectHcOn(e, projectId)
  return hc
}

/**
 * Booking state of a week. Only days that have hours or bookings count:
 * 'changed' if any day changed after booking, 'booked' if all of them match
 * the booking exactly, 'partial' if some are booked, else 'none'.
 */
export function weekBookingStatus(
  dates: readonly IsoDate[],
  entries: readonly (DayEntry | undefined)[],
  index: BookedIndex
): DayBookingStatus {
  let relevant = 0
  let booked = 0
  let touched = 0
  let changed = false
  dates.forEach((date, i) => {
    const entry = entries[i]
    const status = dayBookingStatus(entry, index, date)
    const hasHours = (entry?.allocations.length ?? 0) > 0
    if (status === 'none' && !hasHours) return
    relevant++
    if (status === 'changed') changed = true
    if (status === 'booked') booked++
    if (status !== 'none') touched++
  })
  if (changed) return 'changed'
  if (relevant > 0 && booked === relevant) return 'booked'
  return touched > 0 ? 'partial' : 'none'
}

/** Balance at the end of each week (Sunday), from a daily flextime series. Keyed by Monday. */
export function weekEndBalances(
  series: readonly { date: IsoDate; balanceHc: Hc }[]
): Map<IsoDate, Hc> {
  const out = new Map<IsoDate, Hc>()
  // Every 7th entry, counted from the series' first day (a Monday), is a Sunday.
  for (let i = 6; i < series.length; i += 7) out.set(series[i - 6].date, series[i].balanceHc)
  return out
}
