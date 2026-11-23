import { splitTargetKey, subPositionPart, targetKey } from '@shared/projects'
import { getDayEntry } from '@shared/rules'
import { fillDayAmount } from '@shared/stats'
import type { Allocation, Hc, IsoDate } from '@shared/types'
import { getData, useAppStore } from '../store'
import { updateDay } from './dayActions'
import { assertDate, assertHc, optionalText } from './validate'

/**
 * Actions for the project hours ("allocations") of a day. They take a target
 * key: a project id, or project id + sub-position id (`targetKey` in
 * @shared/projects). A target has at most one row per day; setting it merges
 * any duplicate rows (e.g. from an import) into one.
 */

/** Throws unless the key names a known project (and, if given, one of its sub-positions). */
export function assertTarget(key: string): void {
  const { projectId, subPositionId } = splitTargetKey(key)
  const project = getData().projects.projects.find((p) => p.id === projectId)
  if (!project) throw new Error(`Unknown project: ${projectId}`)
  if (subPositionId && !project.subPositions?.some((s) => s.id === subPositionId)) {
    throw new Error(`Unknown sub-position: ${subPositionId}`)
  }
}

/** A stored row for the target. */
export function allocationRow(key: string, hc: Hc, note?: string): Allocation {
  const { projectId, subPositionId } = splitTargetKey(key)
  const row: Allocation = { projectId, ...subPositionPart({ projectId, subPositionId }), hc }
  if (note) row.note = note
  return row
}

const isTarget = (key: string) => (a: Allocation) => targetKey(a) === key

/** Sets the hours of a target on a day; 0 removes the row. The row's note is kept. */
export function setAllocation(date: IsoDate, key: string, hc: Hc): boolean {
  assertHc(hc, 'Project hours')
  if (hc > 0) assertTarget(key)
  const mine = isTarget(key)
  return updateDay(
    date,
    (e) => {
      const index = e.allocations.findIndex(mine)
      const others = e.allocations.filter((a) => !mine(a))
      if (hc === 0) return index < 0 ? e : { ...e, allocations: others }
      const note = e.allocations.find((a) => mine(a) && a.note)?.note
      const row = allocationRow(key, hc, note)
      const allocations = [...others]
      // Keep the row where it was; new projects go to the end.
      allocations.splice(index < 0 ? others.length : index, 0, row)
      return { ...e, allocations }
    },
    'editProjectHours'
  )
}

/** Note of a target's row on a day. No-op when the target has no row that day. */
export function setAllocationNote(date: IsoDate, key: string, note: string): boolean {
  const text = optionalText(note)
  return updateDay(
    date,
    (e) => {
      const index = e.allocations.findIndex(isTarget(key))
      if (index < 0) return e
      const allocations = e.allocations.map((a, i) => {
        if (i !== index) return a
        const { note: _old, ...rest } = a
        return text ? { ...rest, note: text } : rest
      })
      return { ...e, allocations }
    },
    'editProjectNote'
  )
}

/**
 * Adds the day's still unassigned hours to a target, but never more than its
 * week segment's rest (week-level hours already cover part of the segment).
 * Returns the hours added (0 = nothing to do).
 */
export function fillRemaining(date: IsoDate, key: string): Hc {
  assertDate(date)
  const { data, today } = useAppStore.getState()
  const entry = getDayEntry(data, date)
  const remaining = fillDayAmount(data, date, today)
  if (remaining <= 0) return 0
  const current = entry?.allocations.filter(isTarget(key)).reduce((s, a) => s + a.hc, 0) ?? 0
  return setAllocation(date, key, current + remaining) ? remaining : 0
}

/** Removes every project row of a day. */
export function clearAllocations(date: IsoDate): boolean {
  return updateDay(
    date,
    (e) => (e.allocations.length === 0 ? e : { ...e, allocations: [] }),
    'clearProjectHours'
  )
}
