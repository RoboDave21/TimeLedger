import { isSegmentStart } from '@shared/calendar'
import { targetKey } from '@shared/projects'
import { getWeekAllocations } from '@shared/rules'
import { fillWeekAmount } from '@shared/stats'
import type { Allocation, AppData, Hc, IsoDate } from '@shared/types'
import { commit } from '../history'
import { useAppStore } from '../store'
import { allocationRow, assertTarget } from './allocationActions'
import { assertDate, assertHc, optionalText, sameJson } from './validate'

/**
 * Actions for week-level project hours: hours assigned to a project for a
 * whole week segment (the days of a week inside one month) without choosing
 * a day. They are stored in `data.weekAllocations` under the segment start
 * date and are never spread over the days. Like the day actions they take a
 * target key (project, or project + sub-position).
 */

function assertSegmentStart(date: IsoDate): void {
  assertDate(date)
  if (!isSegmentStart(date)) throw new Error(`Not the start of a week segment: ${date}`)
}

/** Replaces the list of a segment; an empty list removes the key. Same object when unchanged. */
export function withWeekList(data: AppData, start: IsoDate, list: Allocation[]): AppData {
  const current = data.weekAllocations[start] ?? []
  if (sameJson(current, list)) return data
  const next = { ...data.weekAllocations }
  if (list.length === 0) delete next[start]
  else next[start] = list
  return { ...data, weekAllocations: next }
}

const isTarget = (key: string) => (a: Allocation) => targetKey(a) === key

/** Sets a target's week-level hours; 0 removes the row. The row's note is kept. */
export function setWeekAllocation(segmentStart: IsoDate, key: string, hc: Hc): boolean {
  assertSegmentStart(segmentStart)
  assertHc(hc, 'Project hours')
  if (hc > 0) assertTarget(key)
  const mine = isTarget(key)
  return commit('editWeekHours', (data) => {
    const list = getWeekAllocations(data, segmentStart)
    const index = list.findIndex(mine)
    const others = list.filter((a) => !mine(a))
    if (hc === 0) return index < 0 ? data : withWeekList(data, segmentStart, others)
    const note = list.find((a) => mine(a) && a.note)?.note
    const row = allocationRow(key, hc, note)
    const next = [...others]
    next.splice(index < 0 ? others.length : index, 0, row)
    return withWeekList(data, segmentStart, next)
  })
}

/** Note of a target's week-level row. No-op when the target has no row. */
export function setWeekAllocationNote(segmentStart: IsoDate, key: string, note: string): boolean {
  assertSegmentStart(segmentStart)
  const text = optionalText(note)
  const mine = isTarget(key)
  return commit('editWeekNote', (data) => {
    const list = getWeekAllocations(data, segmentStart)
    if (!list.some(mine)) return data
    const next = list.map((a) => {
      if (!mine(a)) return a
      const { note: _old, ...rest } = a
      return text ? { ...rest, note: text } : rest
    })
    return withWeekList(data, segmentStart, next)
  })
}

/** Removes every week-level row of a segment (day allocations stay). */
export function clearWeekAllocations(segmentStart: IsoDate): boolean {
  assertSegmentStart(segmentStart)
  return commit('clearWeekHours', (data) => withWeekList(data, segmentStart, []))
}

/** Adds the segment's whole rest to a target's week-level hours. Returns the hours added. */
export function fillWeekRemaining(segmentStart: IsoDate, key: string): Hc {
  assertSegmentStart(segmentStart)
  const { data, today } = useAppStore.getState()
  const rest = fillWeekAmount(data, segmentStart, today)
  if (rest <= 0) return 0
  const current = getWeekAllocations(data, segmentStart)
    .filter(isTarget(key))
    .reduce((s, a) => s + a.hc, 0)
  return setWeekAllocation(segmentStart, key, current + rest) ? rest : 0
}
