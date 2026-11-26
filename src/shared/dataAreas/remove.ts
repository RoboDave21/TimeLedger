/**
 * Deleting an area, and what goes with it:
 *  - projects: all projects, sub-positions and categories (the built-in
 *    categories come back as new), and with them the hours on those projects
 *    (day and Whole week) and the SAP booking records / items of them. Clock
 *    times, absences and notes stay; the hours go back to the rest.
 *  - times: every day (clock times, absences, taken-over values, notes, day
 *    project hours) and the Whole week hours. Projects and booking records stay.
 *  - bookings: every booking record (the weeks then show "not booked").
 *  - everything: the three areas, flextime / vacation corrections and SAP's
 *    monthly balances. Settings (incl. the holiday list) stay.
 */
import { defaultAdjustments, defaultProjects } from '../defaults'
import type { Allocation, AppData, BookingRecord, DayEntry, YearDays } from '../types'
import type { AreaKind, ProjectImpact } from './types'

export type DeleteScope = AreaKind | 'everything'

/** A day without intervals, absence, taken-over value, note or project hours is not stored. */
export function isEmptyDayEntry(d: DayEntry): boolean {
  return (
    d.intervals.length === 0 &&
    d.allocations.length === 0 &&
    d.absence === undefined &&
    d.workedOverrideHc === undefined &&
    (d.note === undefined || d.note === '')
  )
}

const sum = (rows: readonly Allocation[]): number => rows.reduce((s, a) => s + a.hc, 0)

/** The booking records without the items / lines of `ids`; a record left with no items goes. */
function recordsWithout(
  records: readonly BookingRecord[],
  ids: ReadonlySet<string>
): BookingRecord[] {
  const out: BookingRecord[] = []
  for (const r of records) {
    if (!r.items.some((i) => ids.has(i.projectId)) && !r.lines.some((l) => ids.has(l.projectId))) {
      out.push(r)
      continue
    }
    const items = r.items.filter((i) => !ids.has(i.projectId))
    if (items.length === 0) continue
    out.push({ ...r, items, lines: r.lines.filter((l) => !ids.has(l.projectId)) })
  }
  // A correction's links to records that are gone go too.
  const kept = new Set(out.map((r) => r.id))
  return out.map((r) => {
    if (!r.corrects || r.corrects.every((id) => kept.has(id))) return r
    const corrects = r.corrects.filter((id) => kept.has(id))
    const { corrects: _old, ...rest } = r
    return corrects.length > 0 ? { ...rest, corrects } : rest
  })
}

/** What removing the projects `ids` takes along. */
export function projectImpact(data: AppData, ids: ReadonlySet<string>): ProjectImpact {
  let hoursHc = 0
  for (const year of Object.values(data.days))
    for (const day of Object.values(year))
      hoursHc += sum(day.allocations.filter((a) => ids.has(a.projectId)))
  for (const rows of Object.values(data.weekAllocations))
    hoursHc += sum(rows.filter((a) => ids.has(a.projectId)))
  const after = new Map(recordsWithout(data.bookings.records, ids).map((r) => [r.id, r]))
  let recordsRemoved = 0
  let recordsChanged = 0
  for (const r of data.bookings.records) {
    const next = after.get(r.id)
    if (!next) recordsRemoved++
    else if (next.items !== r.items) recordsChanged++
  }
  return { hoursHc, recordsRemoved, recordsChanged }
}

/**
 * Removes the hours (days, Whole week) and the booking records / items of the
 * projects `ids`; the projects themselves are left to the caller. Unchanged
 * years and documents keep their identity.
 */
export function withoutProjectRefs(data: AppData, ids: ReadonlySet<string>): AppData {
  if (ids.size === 0) return data
  const days: Record<string, YearDays> = {}
  for (const [year, yearDays] of Object.entries(data.days)) {
    let changed = false
    const next: YearDays = {}
    for (const [date, day] of Object.entries(yearDays)) {
      const allocations = day.allocations.filter((a) => !ids.has(a.projectId))
      if (allocations.length === day.allocations.length) {
        next[date] = day
        continue
      }
      changed = true
      const entry = { ...day, allocations }
      if (!isEmptyDayEntry(entry)) next[date] = entry
    }
    if (!changed) days[year] = yearDays
    else if (Object.keys(next).length > 0) days[year] = next
  }
  const weekAllocations: AppData['weekAllocations'] = {}
  for (const [start, rows] of Object.entries(data.weekAllocations)) {
    const kept = rows.filter((a) => !ids.has(a.projectId))
    if (kept.length > 0) weekAllocations[start] = kept.length === rows.length ? rows : kept
  }
  return {
    ...data,
    days,
    weekAllocations,
    bookings: { records: recordsWithout(data.bookings.records, ids) }
  }
}

/** The data after deleting `scope`. */
export function deleteArea(data: AppData, scope: DeleteScope): AppData {
  switch (scope) {
    case 'projects': {
      const ids = new Set(data.projects.projects.map((p) => p.id))
      return { ...withoutProjectRefs(data, ids), projects: defaultProjects() }
    }
    case 'times':
      return { ...data, days: {}, weekAllocations: {} }
    case 'bookings':
      return { ...data, bookings: { records: [] } }
    case 'everything':
      return {
        ...data,
        projects: defaultProjects(),
        days: {},
        weekAllocations: {},
        bookings: { records: [] },
        adjustments: defaultAdjustments(),
        sapBalances: {}
      }
  }
}
