import { isSegmentStart, weekSegmentOf } from '@shared/calendar'
import { getWeekAllocations } from '@shared/rules'
import {
  fillWeekAmount,
  likeLastWeekSource,
  planLikeLastWeek,
  summarizeSegment
} from '@shared/stats'
import type { Allocation, AppData, Hc, IsoDate } from '@shared/types'
import { commit } from '../history'
import { getData, useAppStore } from '../store'
import { assertDate, assertHc, optionalText, sameJson } from './validate'

/**
 * Actions for week-level project hours: hours assigned to a project for a
 * whole week segment (the days of a week inside one month) without choosing
 * a day. They are stored in `data.weekAllocations` under the segment start
 * date and are never spread over the days.
 */

function assertSegmentStart(date: IsoDate): void {
  assertDate(date)
  if (!isSegmentStart(date)) throw new Error(`Not the start of a week segment: ${date}`)
}

function assertProject(projectId: string): void {
  if (!getData().projects.projects.some((p) => p.id === projectId)) {
    throw new Error(`Unknown project: ${projectId}`)
  }
}

/** Replaces the list of a segment; an empty list removes the key. Same object when unchanged. */
function withWeekList(data: AppData, start: IsoDate, list: Allocation[]): AppData {
  const current = data.weekAllocations[start] ?? []
  if (sameJson(current, list)) return data
  const next = { ...data.weekAllocations }
  if (list.length === 0) delete next[start]
  else next[start] = list
  return { ...data, weekAllocations: next }
}

/** Sets a project's week-level hours; 0 removes the row. The row's note is kept. */
export function setWeekAllocation(segmentStart: IsoDate, projectId: string, hc: Hc): boolean {
  assertSegmentStart(segmentStart)
  assertHc(hc, 'Project hours')
  if (hc > 0) assertProject(projectId)
  return commit('Edit week hours', (data) => {
    const list = getWeekAllocations(data, segmentStart)
    const index = list.findIndex((a) => a.projectId === projectId)
    const others = list.filter((a) => a.projectId !== projectId)
    if (hc === 0) return index < 0 ? data : withWeekList(data, segmentStart, others)
    const note = list.find((a) => a.projectId === projectId && a.note)?.note
    const row: Allocation = note ? { projectId, hc, note } : { projectId, hc }
    const next = [...others]
    next.splice(index < 0 ? others.length : index, 0, row)
    return withWeekList(data, segmentStart, next)
  })
}

/** Note of a project's week-level row. No-op when the project has no row. */
export function setWeekAllocationNote(
  segmentStart: IsoDate,
  projectId: string,
  note: string
): boolean {
  assertSegmentStart(segmentStart)
  const text = optionalText(note)
  return commit('Edit week note', (data) => {
    const list = getWeekAllocations(data, segmentStart)
    if (!list.some((a) => a.projectId === projectId)) return data
    const next = list.map((a) => {
      if (a.projectId !== projectId) return a
      const { note: _old, ...rest } = a
      return text ? { ...rest, note: text } : rest
    })
    return withWeekList(data, segmentStart, next)
  })
}

/** Removes every week-level row of a segment (day allocations stay). */
export function clearWeekAllocations(segmentStart: IsoDate): boolean {
  assertSegmentStart(segmentStart)
  return commit('Clear week hours', (data) => withWeekList(data, segmentStart, []))
}

/** Adds the segment's whole rest to a project's week-level hours. Returns the hours added. */
export function fillWeekRemaining(segmentStart: IsoDate, projectId: string): Hc {
  assertSegmentStart(segmentStart)
  const { data, today } = useAppStore.getState()
  const rest = fillWeekAmount(data, segmentStart, today)
  if (rest <= 0) return 0
  const current = getWeekAllocations(data, segmentStart)
    .filter((a) => a.projectId === projectId)
    .reduce((s, a) => s + a.hc, 0)
  return setWeekAllocation(segmentStart, projectId, current + rest) ? rest : 0
}

/**
 * "Like last week" for a segment: replaces its week-level hours with the
 * previous ISO week's project shares applied to its worked hours (day
 * allocations stay and reduce what may be assigned). One undo step.
 * Returns the planned hours per project (empty = nothing to do).
 */
export function applyLikeLastWeek(segmentStart: IsoDate): Map<string, Hc> {
  assertSegmentStart(segmentStart)
  const { data, today } = useAppStore.getState()
  const segment = weekSegmentOf(segmentStart)
  const summary = summarizeSegment(data, segment, today)
  const source = likeLastWeekSource(data, segment, today)
  const plan = planLikeLastWeek({
    ...source,
    thisWorkedHc: summary.workedHc,
    capHc: summary.workedHc - summary.dayAssignedHc
  })
  if (plan.size === 0) return plan
  const list: Allocation[] = [...plan].map(([projectId, hc]) => ({ projectId, hc }))
  commit('Like last week', (d) => withWeekList(d, segmentStart, list))
  return plan
}
