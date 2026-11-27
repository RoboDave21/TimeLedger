/**
 * Which week segments of a month the Timesheet shows. A segment that holds
 * only weekend days (e.g. a month starting on a Sunday) is hidden unless
 * weekends are shown, it holds data or "Whole week" hours, or it has a
 * booking state - "changed after booking" must never be hidden.
 */
import type { DayComputed } from '@shared/rules'
import type { SegmentSummary } from '@shared/stats'

export function isSegmentShown(
  days: readonly DayComputed[],
  summary: Pick<SegmentSummary, 'booking'> | undefined,
  weekAllocationCount: number,
  showWeekends: boolean
): boolean {
  return (
    showWeekends ||
    days.some((d) => !d.isWeekend || d.hasData) ||
    weekAllocationCount > 0 ||
    (summary !== undefined && summary.booking !== 'none')
  )
}
