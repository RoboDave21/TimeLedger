import { getDayEntry } from '@shared/rules'
import { fillDayAmount } from '@shared/stats'
import type { Allocation, Hc, IsoDate } from '@shared/types'
import { getData, useAppStore } from '../store'
import { updateDay } from './dayActions'
import { assertDate, assertHc, optionalText } from './validate'

/**
 * Actions for the project hours ("allocations") of a day. A project has at
 * most one row per day; setting a project merges any duplicate rows (e.g. from
 * an import) into one.
 */

function assertProject(projectId: string): void {
  if (!getData().projects.projects.some((p) => p.id === projectId)) {
    throw new Error(`Unknown project: ${projectId}`)
  }
}

/** Sets the hours of a project on a day; 0 removes the row. The row's note is kept. */
export function setAllocation(date: IsoDate, projectId: string, hc: Hc): boolean {
  assertHc(hc, 'Project hours')
  if (hc > 0) assertProject(projectId)
  return updateDay(
    date,
    (e) => {
      const index = e.allocations.findIndex((a) => a.projectId === projectId)
      const others = e.allocations.filter((a) => a.projectId !== projectId)
      if (hc === 0) return index < 0 ? e : { ...e, allocations: others }
      const note = e.allocations.find((a) => a.projectId === projectId && a.note)?.note
      const row: Allocation = note ? { projectId, hc, note } : { projectId, hc }
      const allocations = [...others]
      // Keep the row where it was; new projects go to the end.
      allocations.splice(index < 0 ? others.length : index, 0, row)
      return { ...e, allocations }
    },
    'Edit project hours'
  )
}

/** Note of a project's row on a day. No-op when the project has no row that day. */
export function setAllocationNote(date: IsoDate, projectId: string, note: string): boolean {
  const text = optionalText(note)
  return updateDay(
    date,
    (e) => {
      const index = e.allocations.findIndex((a) => a.projectId === projectId)
      if (index < 0) return e
      const allocations = e.allocations.map((a, i) => {
        if (i !== index) return a
        const { note: _old, ...rest } = a
        return text ? { ...rest, note: text } : rest
      })
      return { ...e, allocations }
    },
    'Edit project note'
  )
}

/**
 * Adds the day's still unassigned hours to a project, but never more than its
 * week segment's rest (week-level hours already cover part of the segment).
 * Returns the hours added (0 = nothing to do).
 */
export function fillRemaining(date: IsoDate, projectId: string): Hc {
  assertDate(date)
  const { data, today } = useAppStore.getState()
  const entry = getDayEntry(data, date)
  const remaining = fillDayAmount(data, date, today)
  if (remaining <= 0) return 0
  const current =
    entry?.allocations.filter((a) => a.projectId === projectId).reduce((s, a) => s + a.hc, 0) ?? 0
  return setAllocation(date, projectId, current + remaining) ? remaining : 0
}

/** Removes every project row of a day. */
export function clearAllocations(date: IsoDate): boolean {
  return updateDay(
    date,
    (e) => (e.allocations.length === 0 ? e : { ...e, allocations: [] }),
    'Clear project hours'
  )
}
