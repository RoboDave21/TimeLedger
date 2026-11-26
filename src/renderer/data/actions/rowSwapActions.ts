import type { WeekSegment } from '@shared/calendar'
import { swapInList } from '@shared/projects'
import { getWeekAllocations } from '@shared/rules'
import { batch, commit } from '../history'
import { assertTarget } from './allocationActions'
import { updateDay } from './dayActions'
import { withWeekList } from './weekAllocationActions'

/**
 * "Change project" of a week row: moves a target's hours of a week segment -
 * its own days (this month's part of a split week) and its week-level hours,
 * with their notes - to another target (`swapInList` in @shared/projects:
 * added to the target's cells when it has some). The other month's days stay.
 * Booking records are not touched. One undo step; true when anything moved.
 */
export function swapRowTarget(segment: WeekSegment, from: string, to: string): boolean {
  if (from === to) return false
  assertTarget(to)
  return batch('swapRowProject', () => {
    let changed = false
    for (const date of segment.dates) {
      const moved = updateDay(
        date,
        (e) => {
          const next = swapInList(e.allocations, from, to)
          return next === e.allocations ? e : { ...e, allocations: next }
        },
        'swapRowProject'
      )
      changed = moved || changed
    }
    const start = segment.range.from
    const week = commit('swapRowProject', (data) => {
      const list = getWeekAllocations(data, start)
      const next = swapInList(list, from, to)
      return next === list ? data : withWeekList(data, start, next)
    })
    return week || changed
  })
}
