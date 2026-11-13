/**
 * Which project rows an expanded week shows and which projects are offered as
 * "+ project" chips below them:
 *  - rows: every project with hours this week (most hours first), then
 *    projects added from a chip or the picker that have no hours yet;
 *  - the order is kept stable while the week stays open (stableOrder), so a
 *    row does not jump away while the user types in it;
 *  - chips: pinned projects, then projects used in the three weeks before,
 *    not already shown, active only, at most MAX_CHIPS.
 */
import type { DayEntry, IsoDate, Project } from '@shared/types'

/** Maximum number of suggestion chips per week (plus the "Other project" chip). */
export const MAX_CHIPS = 6

/** Hours per project over the entries (duplicate rows summed, zeros dropped). */
export function hoursByProject(entries: readonly (DayEntry | undefined)[]): Map<string, number> {
  const out = new Map<string, number>()
  for (const e of entries) {
    for (const a of e?.allocations ?? []) {
      if (a.hc > 0) out.set(a.projectId, (out.get(a.projectId) ?? 0) + a.hc)
    }
  }
  return out
}

/** Row ids: projects with hours (most first, ties by name), then added ones. */
export function weekRowIds(
  entries: readonly (DayEntry | undefined)[],
  addedIds: readonly string[],
  projectsById: ReadonlyMap<string, Project>
): string[] {
  const hours = hoursByProject(entries)
  const name = (id: string) => projectsById.get(id)?.name ?? '￿'
  const allocated = [...hours.keys()].sort(
    (a, b) =>
      (hours.get(b) ?? 0) - (hours.get(a) ?? 0) ||
      name(a).localeCompare(name(b), undefined, { sensitivity: 'base' }) ||
      a.localeCompare(b)
  )
  const added = addedIds.filter((id) => !hours.has(id) && projectsById.has(id))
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

export interface ChipInput {
  projectsById: ReadonlyMap<string, Project>
  /** Projects already shown as rows. */
  shownIds: readonly string[]
  /** Recently used project ids, most recent first. */
  recentIds: readonly string[]
  max?: number
}

/** Suggested projects for the chips: pinned (by name), then recent. */
export function suggestionChips(input: ChipInput): string[] {
  const shown = new Set(input.shownIds)
  const pinned = [...input.projectsById.values()]
    .filter((p) => p.pinned)
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
    .map((p) => p.id)
  const out: string[] = []
  for (const id of [...pinned, ...input.recentIds]) {
    if (out.length >= (input.max ?? MAX_CHIPS)) break
    const p = input.projectsById.get(id)
    if (!p || p.status !== 'active' || shown.has(id) || out.includes(id)) continue
    out.push(id)
  }
  return out
}

/**
 * Projects used on the given entries (e.g. the 3 weeks before a week), most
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
