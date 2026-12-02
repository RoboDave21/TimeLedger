import { isSegmentStart } from '@shared/calendar'
import { targetKey } from '@shared/projects'
import { getWeekAllocations } from '@shared/rules'
import type { WeekChange } from '@shared/stats'
import type { Allocation, AppData } from '@shared/types'
import { commit } from '../history'
import { allocationRow, assertTarget } from './allocationActions'
import { assertHc } from './validate'
import { withWeekList } from './weekAllocationActions'

/**
 * The "Whole month" card's spread (`planMonthSpread` in @shared/stats): sets
 * a target's Whole week hours in several week segments at once - one undo
 * step, so Undo takes the whole spread back. 0 removes the row; a row keeps
 * its note and its place. Day hours are never touched.
 */
export function applyMonthSpread(key: string, changes: readonly WeekChange[]): boolean {
  for (const c of changes) {
    if (!isSegmentStart(c.start)) throw new Error(`Not the start of a week segment: ${c.start}`)
    assertHc(c.toHc, 'Project hours')
  }
  if (changes.some((c) => c.toHc > 0)) assertTarget(key)
  const mine = (a: Allocation): boolean => targetKey(a) === key
  return commit('spreadMonthHours', (data) =>
    changes.reduce<AppData>((next, c) => {
      const list = getWeekAllocations(next, c.start)
      const index = list.findIndex(mine)
      const others = list.filter((a) => !mine(a))
      if (c.toHc === 0) return index < 0 ? next : withWeekList(next, c.start, others)
      const note = list.find((a) => mine(a) && a.note)?.note
      const rows = [...others]
      rows.splice(index < 0 ? others.length : index, 0, allocationRow(key, c.toHc, note))
      return withWeekList(next, c.start, rows)
    }, data)
  )
}
