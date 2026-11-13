import { bookedOnDate, dayBookingStatus, type BookedIndex } from '../booking/booked'
import type { DayComputed } from '../rules/dayComputation'
import type { DayEntry, Hc } from '../types'

/**
 * How the worked hours of a set of days (a week, a calendar month) are split
 * between projects, and how much of it is booked in SAP. Hours that are not
 * on a project are a normal remainder ("rest", stays on the own cost center),
 * not a problem; the interesting figure is the share on projects.
 */

export interface ProjectHours {
  projectId: string
  hc: Hc
}

export interface AllocationSummary {
  workedHc: Hc
  /** Hours on projects. */
  assignedHc: Hc
  /** Worked minus assigned, never below 0. */
  restHc: Hc
  /** Sum of the days' over-allocation (more on projects than worked). */
  overHc: Hc
  /** assigned / worked in whole percent; null without worked hours. */
  sharePct: number | null
  /** Projects with hours, most hours first (ties by id). */
  byProject: ProjectHours[]
  /** Hours booked in SAP on these days. */
  bookedHc: Hc
  /** Every day with project hours (or bookings) matches its booking exactly. */
  fullyBooked: boolean
}

/** Share in whole percent (half up); null when nothing was worked. */
export function sharePct(assignedHc: Hc, workedHc: Hc): number | null {
  if (workedHc <= 0) return null
  return Math.round((assignedHc * 100) / workedHc)
}

/** `days` and `entries` are parallel arrays (entry undefined = nothing stored). */
export function summarizeAllocations(
  days: readonly DayComputed[],
  entries: readonly (DayEntry | undefined)[],
  booked: BookedIndex
): AllocationSummary {
  let workedHc = 0
  let assignedHc = 0
  let overHc = 0
  let bookedHc = 0
  let relevant = 0
  let bookedDays = 0
  const perProject = new Map<string, Hc>()
  days.forEach((d, i) => {
    const entry = entries[i]
    workedHc += d.workedHc
    assignedHc += d.allocatedHc
    overHc += d.overAllocatedHc
    for (const a of entry?.allocations ?? []) {
      if (a.hc > 0) perProject.set(a.projectId, (perProject.get(a.projectId) ?? 0) + a.hc)
    }
    const onDate = bookedOnDate(booked, d.date)
    for (const hc of onDate.values()) bookedHc += hc
    const status = dayBookingStatus(entry, booked, d.date)
    if (status === 'none' && d.allocatedHc === 0) return
    relevant++
    if (status === 'booked') bookedDays++
  })
  const byProject = [...perProject.entries()]
    .map(([projectId, hc]) => ({ projectId, hc }))
    .sort((a, b) => b.hc - a.hc || a.projectId.localeCompare(b.projectId))
  return {
    workedHc,
    assignedHc,
    restHc: Math.max(0, workedHc - assignedHc),
    overHc,
    sharePct: sharePct(assignedHc, workedHc),
    byProject,
    bookedHc,
    fullyBooked: relevant > 0 && bookedDays === relevant
  }
}

/** Quiet status of a month button: all booked, worked but not all booked, or no data. */
export type MonthMark = 'booked' | 'open' | 'none'

export function monthMark(s: AllocationSummary): MonthMark {
  if (s.assignedHc > 0 && s.fullyBooked) return 'booked'
  return s.workedHc > 0 || s.assignedHc > 0 ? 'open' : 'none'
}
