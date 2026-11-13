/**
 * Edits that change a week segment at once: its week-level hours for a
 * project (the week total column), clearing a row, and "Like last week".
 * Each is one undo step. Week-level hours are not spread over the days.
 */
import type { WeekSegment } from '@shared/calendar'
import type { Hc, IsoDate } from '@shared/types'
import { applyLikeLastWeek, batch, setAllocation, setWeekAllocation } from '@renderer/data'
import { currentT, formatFor, getLanguage } from '@renderer/i18n'
import { confirm, toast } from '@renderer/ui'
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

/**
 * Applies last week's project shares to this segment as week-level hours;
 * asks first when the segment already has week-level hours (they are replaced;
 * day hours stay).
 */
export async function runLikeLastWeek(segment: WeekSegment, weekAssignedHc: Hc): Promise<void> {
  const t = currentT()
  const fmt = formatFor(getLanguage())
  const week = fmt.weekLabel(segment.isoWeek)
  if (weekAssignedHc > 0) {
    const ok = await confirm({
      title: t('timesheet.week.replaceTitle', { week }),
      message: t('timesheet.week.replaceMessage', {
        hours: fmt.hours(weekAssignedHc, { trimZeros: true })
      }),
      confirmLabel: t('common.replace')
    })
    if (!ok) return
  }
  const plan = applyLikeLastWeek(segment.range.from)
  if (plan.size === 0) toast.info(t('timesheet.week.nothingToAssign', { week }))
}
