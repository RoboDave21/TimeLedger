import type { AppData, DayEntry, Hc } from '../types'

/** Helpers that sum allocations per project and per category. */

export function addAllocations(target: Map<string, Hc>, entry: DayEntry | undefined): void {
  for (const a of entry?.allocations ?? []) {
    if (a.hc === 0) continue
    target.set(a.projectId, (target.get(a.projectId) ?? 0) + a.hc)
  }
}

/** Project totals -> category totals (projects without a known category are skipped). */
export function byCategoryTotals(data: AppData, perProject: Map<string, Hc>): Map<string, Hc> {
  const categoryOf = new Map(data.projects.projects.map((p) => [p.id, p.categoryId]))
  const out = new Map<string, Hc>()
  for (const [projectId, hc] of perProject) {
    const categoryId = categoryOf.get(projectId)
    if (categoryId === undefined) continue
    out.set(categoryId, (out.get(categoryId) ?? 0) + hc)
  }
  return out
}

/** Category ids in display order (sortIndex), followed by unknown ids found in `totals`. */
export function orderedCategoryIds(data: AppData, totals: Map<string, Hc>): string[] {
  const known = [...data.projects.categories].sort((a, b) => a.sortIndex - b.sortIndex).map((c) => c.id)
  const extra = [...totals.keys()].filter((id) => !known.includes(id)).sort()
  return [...known, ...extra]
}
