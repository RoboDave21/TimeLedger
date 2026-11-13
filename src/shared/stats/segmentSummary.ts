import {
  bookedIndex,
  bookedOnDate,
  type BookedIndex,
  type DayBookingStatus
} from '../booking/booked'
import { segmentBookingStatusOf } from '../booking/segmentStatus'
import type { WeekSegment } from '../calendar/monthSegments'
import { getDayEntry, getWeekAllocations, makeDayContext } from '../rules/context'
import { computeDay, type DayComputed } from '../rules/dayComputation'
import type { Allocation, AppData, DayEntry, Hc, IsoDate } from '../types'
import { timeFigures, type TimeFigures } from './timeFigures'

/**
 * Everything about one week segment (the days of an ISO week inside one
 * calendar month): the owner's time figures, how its worked hours split
 * between projects - day allocations plus week-level allocations, which are
 * not tied to a day - and its SAP booking state.
 */

export interface SegmentProjectHours {
  projectId: string
  /** Day allocations of the project in the segment. */
  dayHc: Hc
  /** Week-level allocation of the project. */
  weekHc: Hc
  totalHc: Hc
}

export interface SegmentSummary extends TimeFigures {
  segment: WeekSegment
  /** Sum of the day allocations in the segment. */
  dayAssignedHc: Hc
  /** Sum of the segment's week-level allocations. */
  weekAssignedHc: Hc
  /** dayAssignedHc + weekAssignedHc */
  assignedHc: Hc
  /** max(0, worked - assigned): stays on the own cost center */
  restHc: Hc
  /** max(0, assigned - worked): more on projects than worked (must not happen) */
  overAssignedHc: Hc
  /** assigned / worked in whole percent; null when nothing was worked */
  sharePct: number | null
  /** Projects with hours, total descending (ties by id). */
  byProject: SegmentProjectHours[]
  /** Booked hours of the segment's days (day scope) and its week-level hours (week scope). */
  bookedHc: Hc
  booking: DayBookingStatus
}

/** Share in whole percent (half up); null when nothing was worked. */
export function sharePct(assignedHc: Hc, workedHc: Hc): number | null {
  if (workedHc <= 0) return null
  return Math.round((assignedHc * 100) / workedHc)
}

export interface SegmentDaysInput {
  segment: WeekSegment
  /** The segment's days computed, same order as segment.dates. */
  days: readonly DayComputed[]
  /** Stored entries of those days (parallel to `days`). */
  entries: readonly (DayEntry | undefined)[]
  weekAllocations: readonly Allocation[]
  booked: BookedIndex
}

/** Pure core for callers that already have the computed days (hooks). */
export function summarizeSegmentDays(input: SegmentDaysInput): SegmentSummary {
  const { segment, days, entries, weekAllocations, booked } = input
  const start = segment.range.from
  const per = new Map<string, SegmentProjectHours>()
  const row = (projectId: string): SegmentProjectHours => {
    let r = per.get(projectId)
    if (!r) per.set(projectId, (r = { projectId, dayHc: 0, weekHc: 0, totalHc: 0 }))
    return r
  }
  let dayAssignedHc = 0
  let weekAssignedHc = 0
  let bookedHc = 0
  days.forEach((d, i) => {
    dayAssignedHc += d.allocatedHc
    for (const a of entries[i]?.allocations ?? []) if (a.hc !== 0) row(a.projectId).dayHc += a.hc
    for (const hc of bookedOnDate(booked, d.date).values()) bookedHc += hc
  })
  for (const a of weekAllocations) {
    weekAssignedHc += a.hc
    if (a.hc !== 0) row(a.projectId).weekHc += a.hc
  }
  for (const hc of bookedOnDate(booked, start, 'week').values()) bookedHc += hc
  const byProject = [...per.values()]
    .map((r) => ({ ...r, totalHc: r.dayHc + r.weekHc }))
    .filter((r) => r.totalHc > 0)
    .sort((a, b) => b.totalHc - a.totalHc || a.projectId.localeCompare(b.projectId))

  const time = timeFigures(days)
  const assignedHc = dayAssignedHc + weekAssignedHc
  return {
    segment,
    ...time,
    dayAssignedHc,
    weekAssignedHc,
    assignedHc,
    restHc: Math.max(0, time.workedHc - assignedHc),
    overAssignedHc: Math.max(0, assignedHc - time.workedHc),
    sharePct: sharePct(assignedHc, time.workedHc),
    byProject,
    bookedHc,
    booking: segmentBookingStatusOf(
      start,
      days.map((d) => d.date),
      entries,
      weekAllocations,
      booked
    )
  }
}

export function summarizeSegment(
  data: AppData,
  segment: WeekSegment,
  today: IsoDate,
  booked: BookedIndex = bookedIndex(data.bookings)
): SegmentSummary {
  const ctx = makeDayContext(data, today)
  const entries = segment.dates.map((d) => getDayEntry(data, d))
  return summarizeSegmentDays({
    segment,
    days: segment.dates.map((d, i) => computeDay(d, entries[i], ctx)),
    entries,
    weekAllocations: getWeekAllocations(data, segment.range.from),
    booked
  })
}
