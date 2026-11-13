/**
 * Figures of one week: how its worked hours split between projects (the
 * collapsed line and the header show them), the overtime of the week (worked
 * + absence credit - target, the sum of the days' flextime deltas), the SAP
 * booking state, and a label for weeks that are entirely vacation / holiday.
 */
import { dayBookingStatus, type BookedIndex, type DayBookingStatus } from '@shared/booking'
import type { DayComputed } from '@shared/rules'
import { summarizeAllocations, type AllocationSummary } from '@shared/stats'
import type { DayEntry, Hc, IsoDate } from '@shared/types'
import { ABSENCE_LABELS } from './dayTexts'
import { countsForOvertime } from './monthTime'

export interface WeekSummary extends AllocationSummary {
  /** Target of the days that count for the overtime (days with time data). */
  targetHc: Hc
  /** Hours credited by absences (vacation, sick, paid leave). */
  absenceCreditHc: Hc
  /** Overtime: sum of the days' flextime deltas. */
  flexDeltaHc: Hc
  booking: DayBookingStatus
  /** "Vacation", "Holiday", "Vacation, Holiday" when the week has no worked hours because of them. */
  offLabel: string | null
}

/** `days` and `entries`: the 7 days of the week, Monday first. */
export function summarizeWeek(
  days: readonly DayComputed[],
  entries: readonly (DayEntry | undefined)[],
  booked: BookedIndex
): WeekSummary {
  let targetHc = 0
  let absenceCreditHc = 0
  let flexDeltaHc = 0
  for (const d of days) {
    if (countsForOvertime(d)) targetHc += d.targetHc
    absenceCreditHc += d.absenceCreditHc
    flexDeltaHc += d.flexDeltaHc
  }
  const base = summarizeAllocations(days, entries, booked)
  return {
    ...base,
    targetHc,
    absenceCreditHc,
    flexDeltaHc,
    booking: weekBookingStatus(
      days.map((d) => d.date),
      entries,
      booked
    ),
    offLabel: base.workedHc === 0 ? offLabel(days) : null
  }
}

/** Overtime shown for a week, or null for a week without worked hours and without effect. */
export function weekOvertimeHc(s: WeekSummary): Hc | null {
  return s.workedHc > 0 || s.flexDeltaHc !== 0 ? s.flexDeltaHc : null
}

/**
 * When every working day of the week is covered by a holiday or a whole-day
 * absence, the names of those ("Vacation", "Holiday"); otherwise null.
 */
export function offLabel(days: readonly DayComputed[]): string | null {
  const working = days.filter((d) => d.scheduleHc > 0)
  if (working.length === 0) return null
  const labels: string[] = []
  for (const d of working) {
    const label = d.absenceType ? ABSENCE_LABELS[d.absenceType] : d.holiday ? 'Holiday' : null
    if (!label) return null
    if (!labels.includes(label)) labels.push(label)
  }
  return labels.join(', ')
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
