/**
 * Edits that change a week segment at once: its week-level hours for a
 * project (the Whole week column) and clearing a row. Each is one undo
 * step. Week-level hours are not spread over the days.
 */
import type { WeekSegment } from '@shared/calendar'
import type { Hc, IsoDate } from '@shared/types'
import { batch, setAllocation, setWeekAllocation } from '@renderer/data'
import { addRows } from './timesheetUi'

/** Sets a project's week-level hours of the segment; 0 removes them. The row stays visible. */
export function setWeekHours(segmentStart: IsoDate, projectId: string, hc: Hc): void {
  addRows(segmentStart, [projectId])
  setWeekAllocation(segmentStart, projectId, hc)
}

/** Removes a project's day hours in the segment and its week-level hours (one undo step). */
export function clearProjectRow(segment: WeekSegment, projectId: string): void {
  addRows(segment.range.from, [projectId])
  batch('clearRow', () => {
    for (const date of segment.dates) setAllocation(date, projectId, 0)
    setWeekAllocation(segment.range.from, projectId, 0)
  })
}
