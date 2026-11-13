/**
 * Hours per category: project hours added up by the project's category, in
 * the user's category order. Projects whose category no longer exists are
 * collected under NO_CATEGORY, so categories plus rest always add up to the
 * worked hours (unlike `byCategory` of summarizeRange, which skips them).
 */
import { sharePct, type SegmentProjectHours } from '@shared/stats'
import type { Category, Hc, Project } from '@shared/types'

/** Category key of projects without a known category. */
export const NO_CATEGORY = ''

export interface CategoryHours {
  categoryId: string
  hc: Hc
  /** Share of the worked hours in whole percent; null without worked hours. */
  sharePct: number | null
}

/** The category id of a project, NO_CATEGORY when the project or its category is unknown. */
export function categoryKeyOf(
  projectId: string,
  projectsById: ReadonlyMap<string, Project>,
  knownCategories: ReadonlySet<string>
): string {
  const id = projectsById.get(projectId)?.categoryId
  return id !== undefined && knownCategories.has(id) ? id : NO_CATEGORY
}

/** Category id -> hours (only categories with hours). */
export function hoursByCategory(
  byProject: readonly SegmentProjectHours[],
  projectsById: ReadonlyMap<string, Project>,
  categories: readonly Category[]
): Map<string, Hc> {
  const known = new Set(categories.map((c) => c.id))
  const out = new Map<string, Hc>()
  for (const p of byProject) {
    const key = categoryKeyOf(p.projectId, projectsById, known)
    out.set(key, (out.get(key) ?? 0) + p.totalHc)
  }
  return out
}

/** Categories with hours, in category order (`categories` sorted), unknown last. */
export function categoryHours(
  byProject: readonly SegmentProjectHours[],
  projectsById: ReadonlyMap<string, Project>,
  categories: readonly Category[],
  workedHc: Hc
): CategoryHours[] {
  const totals = hoursByCategory(byProject, projectsById, categories)
  const order = [...categories.map((c) => c.id), NO_CATEGORY]
  return order
    .filter((id) => (totals.get(id) ?? 0) > 0)
    .map((categoryId) => {
      const hc = totals.get(categoryId) ?? 0
      return { categoryId, hc, sharePct: sharePct(hc, workedHc) }
    })
}
