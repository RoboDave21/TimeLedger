import { bookedIndex, type BookedIndex } from '../booking/booked'
import { weekSegmentsOfMonth } from '../calendar/monthSegments'
import type { AppData, Hc, IsoDate } from '../types'
import {
  sharePct,
  summarizeSegment,
  type SegmentProjectHours,
  type SegmentSummary
} from './segmentSummary'
import { addTimeFigures, type TimeFigures } from './timeFigures'

/**
 * How the worked hours of several week segments (normally the segments of a
 * calendar month) split between projects - day allocations plus week-level
 * allocations - and how much of it is booked in SAP. Hours that are not on a
 * project are a normal remainder ("rest", stays on the own cost center), not
 * a problem; the interesting figure is the share on projects.
 */

export interface PeriodSummary extends TimeFigures {
  dayAssignedHc: Hc
  weekAssignedHc: Hc
  /** Hours on projects (day + week-level). */
  assignedHc: Hc
  /** Sum of the segments' rest (worked minus assigned, never below 0 per segment). */
  restHc: Hc
  /** Sum of the segments' over-assignment (more on projects than worked). */
  overAssignedHc: Hc
  /** assigned / worked in whole percent; null without worked hours. */
  sharePct: number | null
  /** Projects with hours, total descending (ties by id). */
  byProject: SegmentProjectHours[]
  /** Hours booked in SAP for these segments (both scopes). */
  bookedHc: Hc
  /** Every segment with project hours (or bookings) matches its booking exactly. */
  fullyBooked: boolean
}

export interface MonthSummary extends PeriodSummary {
  /** The month's week segments, in order. */
  segments: SegmentSummary[]
}

export function combineSegments(list: readonly SegmentSummary[]): PeriodSummary {
  const time = addTimeFigures(list)
  const per = new Map<string, SegmentProjectHours>()
  let dayAssignedHc = 0
  let weekAssignedHc = 0
  let restHc = 0
  let overAssignedHc = 0
  let bookedHc = 0
  let relevant = 0
  let booked = 0
  for (const s of list) {
    dayAssignedHc += s.dayAssignedHc
    weekAssignedHc += s.weekAssignedHc
    restHc += s.restHc
    overAssignedHc += s.overAssignedHc
    bookedHc += s.bookedHc
    for (const p of s.byProject) {
      const r = per.get(p.projectId) ?? { projectId: p.projectId, dayHc: 0, weekHc: 0, totalHc: 0 }
      per.set(p.projectId, {
        projectId: p.projectId,
        dayHc: r.dayHc + p.dayHc,
        weekHc: r.weekHc + p.weekHc,
        totalHc: r.totalHc + p.totalHc
      })
    }
    if (s.booking === 'none' && s.assignedHc === 0) continue
    relevant++
    if (s.booking === 'booked') booked++
  }
  const assignedHc = dayAssignedHc + weekAssignedHc
  return {
    ...time,
    dayAssignedHc,
    weekAssignedHc,
    assignedHc,
    restHc,
    overAssignedHc,
    sharePct: sharePct(assignedHc, time.workedHc),
    byProject: [...per.values()].sort(
      (a, b) => b.totalHc - a.totalHc || a.projectId.localeCompare(b.projectId)
    ),
    bookedHc,
    fullyBooked: relevant > 0 && booked === relevant
  }
}

/** The calendar month: its segments and their combined figures. */
export function summarizeMonth(
  data: AppData,
  year: number,
  month: number,
  today: IsoDate,
  booked: BookedIndex = bookedIndex(data.bookings)
): MonthSummary {
  const segments = weekSegmentsOfMonth(year, month).map((s) =>
    summarizeSegment(data, s, today, booked)
  )
  return { ...combineSegments(segments), segments }
}

/** Quiet status of a month button: all booked, worked but not all booked, or no data. */
export type MonthMark = 'booked' | 'open' | 'none'

export function monthMark(
  s: Pick<PeriodSummary, 'assignedHc' | 'workedHc' | 'fullyBooked'>
): MonthMark {
  if (s.assignedHc > 0 && s.fullyBooked) return 'booked'
  return s.workedHc > 0 || s.assignedHc > 0 ? 'open' : 'none'
}
