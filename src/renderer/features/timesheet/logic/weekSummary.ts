/**
 * Figures of one week segment (the days of a week inside the shown month):
 * the shared segment summary (@shared/stats summarizeSegment: Worked, Target,
 * Absence, Overtime, day + week-level hours on projects, rest, share, SAP
 * booking state) plus a label for weeks that are entirely vacation / holiday,
 * and small helpers for project hours of a day.
 */
import type { BookedIndex } from '@shared/booking'
import type { WeekSegment } from '@shared/calendar'
import type { DayComputed } from '@shared/rules'
import { summarizeSegmentDays, type SegmentSummary } from '@shared/stats'
import type { Allocation, DayEntry, Hc } from '@shared/types'
import { ABSENCE_LABELS } from './dayTexts'

export interface WeekSummary extends SegmentSummary {
  /** "Vacation", "Holiday", "Vacation, Holiday" when the week has no worked hours because of them. */
  offLabel: string | null
}

/** `days` and `entries`: the segment's days (parallel), `weekAllocations`: its week-level hours. */
export function summarizeWeek(
  segment: WeekSegment,
  days: readonly DayComputed[],
  entries: readonly (DayEntry | undefined)[],
  weekAllocations: readonly Allocation[],
  booked: BookedIndex
): WeekSummary {
  const base = summarizeSegmentDays({ segment, days, entries, weekAllocations, booked })
  return { ...base, offLabel: base.workedHc === 0 ? offLabel(days) : null }
}

/** Overtime shown for a week, or null for a week without worked hours and without effect. */
export function weekOvertimeHc(s: SegmentSummary): Hc | null {
  return s.workedHc > 0 || s.overtimeHc !== 0 ? s.overtimeHc : null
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

/** Hours of one project in a list of allocations (duplicate rows summed). */
export function projectHcIn(list: readonly Allocation[] | undefined, projectId: string): Hc {
  let hc = 0
  for (const a of list ?? []) if (a.projectId === projectId) hc += a.hc
  return hc
}

/** Hours of one project on one day (duplicate rows summed). */
export function projectHcOn(entry: DayEntry | undefined, projectId: string): Hc {
  return projectHcIn(entry?.allocations, projectId)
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
