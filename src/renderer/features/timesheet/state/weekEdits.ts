/**
 * Edits that change a week segment at once: its week-level hours for a
 * project (the Whole week column), filling or clearing a row and clearing
 * the whole week. Each is one undo step. Week-level hours are not stored on
 * the days (in the rest row they cover what the days have open). A split week also shows the neighbouring month's days, but these
 * bulk edits touch only the segment's own days (the selected month): the
 * other month may already be booked, and the week's sums count only this
 * month's part.
 */
import type { WeekSegment } from '@shared/calendar'
import type { Hc, IsoDate } from '@shared/types'
import {
  batch,
  clearAllocations,
  clearWeekAllocations,
  fillSegmentDays,
  setAllocation,
  setWeekAllocation
} from '@renderer/data'
import { addRows } from './timesheetUi'

/** Sets a project's week-level hours of the segment; 0 removes them. The row stays visible. */
export function setWeekHours(segmentStart: IsoDate, projectId: string, hc: Hc): void {
  addRows(segmentStart, [projectId])
  setWeekAllocation(segmentStart, projectId, hc)
}

/** Fills the open rest every day of the segment shows, for a project (one undo step). */
export function fillEveryDay(segment: WeekSegment, projectId: string): void {
  batch('fillEveryDay', () => {
    fillSegmentDays(segment, projectId)
  })
}

/** Removes a project's day hours in the segment and its week-level hours (one undo step). */
export function clearProjectRow(segment: WeekSegment, projectId: string): void {
  addRows(segment.range.from, [projectId])
  batch('clearRow', () => {
    for (const date of segment.dates) setAllocation(date, projectId, 0)
    setWeekAllocation(segment.range.from, projectId, 0)
  })
}

/** Removes every project hour of the segment: its days and its week-level hours (one undo step). */
export function clearWeek(segment: WeekSegment): void {
  batch('clearWeek', () => {
    for (const date of segment.dates) clearAllocations(date)
    clearWeekAllocations(segment.range.from)
  })
}
