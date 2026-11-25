/**
 * Which project rows an expanded week shows and which projects the "Add
 * project" picker offers as "Recent". A row is a target: a project, or one of
 * its sub-positions (row id = `targetKey` from @shared/projects):
 *  - rows: every project with hours this week - day or week-level - (most
 *    hours first), then
 *    projects added from the picker that have no hours yet;
 *  - the order is kept stable while the week stays open (stableOrder), so a
 *    row does not jump away while the user types in it;
 *  - recent: the five projects used most recently up to the week that are
 *    not rows yet (pickerRecentIds).
 */
import { findSubPosition, splitTargetKey, targetKey } from '@shared/projects'
import type { Allocation, DayEntry, Project } from '@shared/types'
import { projectName } from '@shared/projects'

/** Hours per target key over the entries and week-level rows (duplicates summed, zeros dropped). */
export function hoursByProject(
  entries: readonly (DayEntry | undefined)[],
  weekAllocations: readonly Allocation[] = []
): Map<string, number> {
  const out = new Map<string, number>()
  const lists = [...entries.map((e) => e?.allocations ?? []), weekAllocations]
  for (const list of lists) {
    for (const a of list) {
      if (a.hc <= 0) continue
      const key = targetKey(a)
      out.set(key, (out.get(key) ?? 0) + a.hc)
    }
  }
  return out
}

/** Row ids: targets with hours (most first, ties by name), then added ones. */
export function weekRowIds(
  entries: readonly (DayEntry | undefined)[],
  addedIds: readonly string[],
  projectsById: ReadonlyMap<string, Project>,
  weekAllocations: readonly Allocation[] = []
): string[] {
  const hours = hoursByProject(entries, weekAllocations)
  const name = (key: string): string => {
    const { projectId, subPositionId } = splitTargetKey(key)
    const project = projectsById.get(projectId)
    const sub = findSubPosition(project, subPositionId)
    return project ? `${projectName(project)} ${sub?.name ?? ''}` : '￿'
  }
  const allocated = [...hours.keys()].sort(
    (a, b) =>
      (hours.get(b) ?? 0) - (hours.get(a) ?? 0) ||
      name(a).localeCompare(name(b), undefined, { sensitivity: 'base' }) ||
      a.localeCompare(b)
  )
  const added = addedIds.filter(
    (id) => !hours.has(id) && projectsById.has(splitTargetKey(id).projectId)
  )
  return [...allocated, ...added]
}

/**
 * Keeps the previous order for rows that are still there and appends new
 * rows in their sorted order; rows that disappeared are dropped.
 */
export function stableOrder(previous: readonly string[], sorted: readonly string[]): string[] {
  const now = new Set(sorted)
  const kept = previous.filter((id) => now.has(id))
  const keptSet = new Set(kept)
  const next = [...kept, ...sorted.filter((id) => !keptSet.has(id))]
  const same = next.length === previous.length && next.every((id, i) => id === previous[i])
  return same ? (previous as string[]) : next
}

/** Number of projects in the "Recent" group of the "Add project" picker. */
export const MAX_RECENT = 5

/**
 * The "Recent" group of the "Add project" picker: the most recently used
 * projects (`recentIds`, most recent first, active only) that are not rows of
 * the week yet, at most `max`.
 */
export function pickerRecentIds(
  recentIds: readonly string[],
  shownIds: readonly string[],
  max = MAX_RECENT
): string[] {
  const shown = new Set(shownIds)
  return recentIds.filter((id) => !shown.has(id)).slice(0, max)
}
