/**
 * Hours on a project itself ("Without sub-position") - day and "Whole week"
 * hours whose target is the project without a sub-position. When a project
 * gets its first sub-positions, the screens ask where such hours should go;
 * `withBareHoursMoved` moves them to one sub-position (cell by cell, added
 * to hours the sub-position already has, notes kept - like "Change project"
 * of a week row, `swapInList`). Booking records are never touched: hours
 * that were booked on the project itself then show as "changed after
 * booking", the moved ones as not booked yet.
 */
import { bookedHc, type BookedIndex } from '../booking/booked'
import type { Allocation, AppData, DayEntry, Hc } from '../types'
import { swapInList } from './rowSwap'
import { targetKey } from './targets'

export interface BareHours {
  /** Day and week-level hours on the project itself. */
  hc: Hc
  /** Of these, hours marked as booked in SAP. */
  bookedHc: Hc
}

const bareOf = (list: readonly Allocation[], projectId: string): Hc =>
  list.reduce((sum, a) => (a.projectId === projectId && !a.subPositionId ? sum + a.hc : sum), 0)

/** The hours on `projectId` itself (without a sub-position), and how many of them are booked. */
export function bareHoursOf(data: AppData, projectId: string, booked: BookedIndex): BareHours {
  const out: BareHours = { hc: 0, bookedHc: 0 }
  for (const days of Object.values(data.days)) {
    for (const entry of Object.values(days)) {
      const hc = bareOf(entry.allocations, projectId)
      if (hc === 0) continue
      out.hc += hc
      out.bookedHc += Math.min(hc, bookedHc(booked, entry.date, projectId))
    }
  }
  for (const [start, list] of Object.entries(data.weekAllocations)) {
    const hc = bareOf(list, projectId)
    if (hc === 0) continue
    out.hc += hc
    out.bookedHc += Math.min(hc, bookedHc(booked, start, projectId, 'week'))
  }
  return out
}

/** All hours on `projectId` itself moved to its sub-position `subPositionId` (same data when none). */
export function withBareHoursMoved(
  data: AppData,
  projectId: string,
  subPositionId: string
): AppData {
  const to = targetKey({ projectId, subPositionId })
  let daysChanged = false
  const days: AppData['days'] = {}
  for (const [year, yearDays] of Object.entries(data.days)) {
    let changed = false
    const next: Record<string, DayEntry> = {}
    for (const [date, entry] of Object.entries(yearDays)) {
      const allocations = swapInList(entry.allocations, projectId, to)
      changed ||= allocations !== entry.allocations
      next[date] = allocations === entry.allocations ? entry : { ...entry, allocations }
    }
    days[year] = changed ? next : yearDays
    daysChanged ||= changed
  }
  let weekChanged = false
  const weekAllocations: AppData['weekAllocations'] = {}
  for (const [start, list] of Object.entries(data.weekAllocations)) {
    const next = swapInList(list, projectId, to)
    weekChanged ||= next !== list
    weekAllocations[start] = next
  }
  if (!daysChanged && !weekChanged) return data
  return {
    ...data,
    days: daysChanged ? days : data.days,
    weekAllocations: weekChanged ? weekAllocations : data.weekAllocations
  }
}
