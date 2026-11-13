import type { Allocation, AppData, Hc } from '../types'

/** Helpers that sum allocations (day or week-level) per project and per category. */

export function addAllocationList(
  target: Map<string, Hc>,
  allocations: readonly Allocation[] | undefined
): void {
  for (const a of allocations ?? []) {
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
  const known = [...data.projects.categories]
    .sort((a, b) => a.sortIndex - b.sortIndex)
    .map((c) => c.id)
  const extra = [...totals.keys()].filter((id) => !known.includes(id)).sort()
  return [...known, ...extra]
}
