import type { WeekSegment } from '@shared/calendar'
import type { UndoLabel } from '../history'
import { batch } from '../history'
import { setAllocation } from './allocationActions'
import { setWeekAllocation } from './weekAllocationActions'
import { swapRowTarget } from './rowSwapActions'

/**
 * Deletes a target's hours in week segments - each segment's own days (this
 * month's part of a split week) and its week-level hours, notes included -
 * as one undo step: "Clear row" and "Remove row" of a week row (one segment)
 * or of the "Whole month" card (every segment of the month). The other
 * month's days of a split week stay. Booking records are not touched (booked
 * hours then show as "changed after booking"). True when anything changed.
 */
export function clearRowHours(
  segments: readonly WeekSegment[],
  key: string,
  label: Extract<UndoLabel, 'clearRow' | 'removeRow'>
): boolean {
  return batch(label, () => {
    let changed = false
    for (const segment of segments) {
      for (const date of segment.dates) changed = setAllocation(date, key, 0) || changed
      changed = setWeekAllocation(segment.range.from, key, 0) || changed
    }
    return changed
  })
}

/**
 * "Change project" of a row of the "Whole month" card: `swapRowTarget` in
 * every segment of the month, one undo step. True when anything moved.
 */
export function swapRowTargetIn(
  segments: readonly WeekSegment[],
  from: string,
  to: string
): boolean {
  return batch('swapRowProject', () => {
    let changed = false
    for (const segment of segments) changed = swapRowTarget(segment, from, to) || changed
    return changed
  })
}
