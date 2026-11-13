/**
 * Which project rows a week card shows, in which order:
 *  - allocated: the project has hours on a day of this week
 *  - added: picked with "Add project" but no hours yet (UI state of the session)
 *  - suggested: pinned or recently used projects offered as quiet, empty rows
 * Allocated and added rows are sorted by category order, then name.
 */
import type { DayEntry, IsoDate, Project } from '@shared/types'

export type WeekRowKind = 'allocated' | 'added' | 'suggested'

export interface WeekRow {
  projectId: string
  kind: WeekRowKind
}

/** Maximum number of suggested rows per week. */
export const MAX_SUGGESTIONS = 8

export interface WeekRowsInput {
  /** Stored entries of the week's days (undefined = nothing recorded). */
  entries: readonly (DayEntry | undefined)[]
  projectsById: ReadonlyMap<string, Project>
  /** Category id -> sortIndex. */
  categoryOrder: ReadonlyMap<string, number>
  /** Projects added to this week in the UI. */
  addedIds?: readonly string[]
  /** Suggestions the user hid for this week. */
  dismissedIds?: readonly string[]
  /** Recently used project ids, most recent first. */
  recentIds?: readonly string[]
  /** Whether this week offers suggestions at all (see shouldSuggest). */
  showSuggestions: boolean
}

/** Ids of projects with hours > 0 on any day of the week. */
export function allocatedIds(entries: readonly (DayEntry | undefined)[]): Set<string> {
  const ids = new Set<string>()
  for (const e of entries) for (const a of e?.allocations ?? []) if (a.hc > 0) ids.add(a.projectId)
  return ids
}

/** Sort key comparison: category order, then name (case-insensitive); unknown projects last. */
export function compareProjects(
  a: Project | undefined,
  b: Project | undefined,
  categoryOrder: ReadonlyMap<string, number>
): number {
  if (!a || !b) return a ? -1 : b ? 1 : 0
  const missing = Number.MAX_SAFE_INTEGER
  return (
    (categoryOrder.get(a.categoryId) ?? missing) - (categoryOrder.get(b.categoryId) ?? missing) ||
    a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }) ||
    a.id.localeCompare(b.id)
  )
}

export function weekRows(input: WeekRowsInput): WeekRow[] {
  const { projectsById, categoryOrder } = input
  const allocated = allocatedIds(input.entries)
  const shown = new Map<string, WeekRowKind>()
  for (const id of allocated) shown.set(id, 'allocated')
  for (const id of input.addedIds ?? []) {
    const p = projectsById.get(id)
    if (p && !shown.has(id)) shown.set(id, 'added')
  }
  const rows: WeekRow[] = [...shown.entries()]
    .sort(([a], [b]) => compareProjects(projectsById.get(a), projectsById.get(b), categoryOrder))
    .map(([projectId, kind]) => ({ projectId, kind }))

  if (!input.showSuggestions) return rows
  const dismissed = new Set(input.dismissedIds ?? [])
  const pinned = [...projectsById.values()]
    .filter((p) => p.pinned)
    .sort((a, b) => compareProjects(a, b, categoryOrder))
    .map((p) => p.id)
  let suggested = 0
  for (const id of [...pinned, ...(input.recentIds ?? [])]) {
    if (suggested >= MAX_SUGGESTIONS) break
    const p = projectsById.get(id)
    if (!p || p.status !== 'active' || shown.has(id) || dismissed.has(id)) continue
    shown.set(id, 'suggested')
    suggested++
    rows.push({ projectId: id, kind: 'suggested' })
  }
  return rows
}

/** Suggestions are offered for the current and future weeks and weeks with hours to assign. */
export function shouldSuggest(
  monday: IsoDate,
  currentMonday: IsoDate,
  unassignedHc: number
): boolean {
  return monday >= currentMonday || unassignedHc > 0
}

/**
 * Projects used on the given entries (e.g. the 3 weeks before a card), most
 * recently used first; ties by hours (desc), then id. Only ids accepted by
 * `include` (e.g. active projects) are returned.
 */
export function recentIdsFromEntries(
  entries: readonly (DayEntry | undefined)[],
  include: (projectId: string) => boolean
): string[] {
  const last = new Map<string, IsoDate>()
  const total = new Map<string, number>()
  for (const e of entries) {
    if (!e) continue
    for (const a of e.allocations) {
      if (a.hc <= 0 || !include(a.projectId)) continue
      total.set(a.projectId, (total.get(a.projectId) ?? 0) + a.hc)
      const prev = last.get(a.projectId)
      if (!prev || e.date > prev) last.set(a.projectId, e.date)
    }
  }
  return [...last.keys()].sort((a, b) => {
    const la = last.get(a) ?? ''
    const lb = last.get(b) ?? ''
    if (la !== lb) return la < lb ? 1 : -1
    return (total.get(b) ?? 0) - (total.get(a) ?? 0) || a.localeCompare(b)
  })
}
