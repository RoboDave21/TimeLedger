/**
 * The category filter of the Projects screen as pure functions: which
 * categories are chosen (several at once; none chosen = all), how many
 * projects each one holds under the other filters, and whether a project
 * passes. Projects whose category no longer exists form "Without category"
 * (key `NO_CATEGORY_KEY`, the same key the collapsed groups use).
 */
import type { Category, Project } from '@shared/types'
import { matchesFilter, matchesSearch, type ProjectFilter } from './projectList'

/** Key of the projects whose category no longer exists ("Without category"). */
export const NO_CATEGORY_KEY = ''

/** The filter key of a project: its category id, or `NO_CATEGORY_KEY` when that category is gone. */
export function categoryKeyOf(project: Project, known: ReadonlySet<string>): string {
  return known.has(project.categoryId) ? project.categoryId : NO_CATEGORY_KEY
}

/**
 * The chosen keys that still mean something: a deleted category drops out
 * (its projects are now "Without category"). Empty = no category filter.
 */
export function activeCategoryKeys(
  chosen: ReadonlySet<string>,
  categories: readonly Category[]
): ReadonlySet<string> {
  const known = new Set(categories.map((c) => c.id))
  return new Set([...chosen].filter((k) => k === NO_CATEGORY_KEY || known.has(k)))
}

/** True when the project passes the category filter (empty `keys` = every project). */
export function matchesCategories(
  project: Project,
  keys: ReadonlySet<string>,
  known: ReadonlySet<string>
): boolean {
  return keys.size === 0 || keys.has(categoryKeyOf(project, known))
}

/** One entry of the category filter menu. */
export interface CategoryFilterEntry {
  key: string
  /** Missing for "Without category". */
  category?: Category
  /** Projects in this category that the other filters (Which projects, search) let through. */
  count: number
}

/**
 * The entries of the category filter, in category order: every category
 * (also one with no matching project, count 0), then "Without category" when
 * such projects match or it is chosen.
 */
export function categoryFilterEntries(input: {
  projects: readonly Project[]
  categories: readonly Category[]
  filter: ProjectFilter
  query: string
  chosen: ReadonlySet<string>
}): CategoryFilterEntry[] {
  const known = new Set(input.categories.map((c) => c.id))
  const counts = new Map<string, number>()
  for (const p of input.projects) {
    if (!matchesFilter(p, input.filter) || !matchesSearch(p, input.query)) continue
    const key = categoryKeyOf(p, known)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  const entries: CategoryFilterEntry[] = input.categories.map((c) => ({
    key: c.id,
    category: c,
    count: counts.get(c.id) ?? 0
  }))
  const orphans = counts.get(NO_CATEGORY_KEY) ?? 0
  if (orphans > 0 || input.chosen.has(NO_CATEGORY_KEY))
    entries.push({ key: NO_CATEGORY_KEY, count: orphans })
  return entries
}

/** The chosen keys with `key` ticked or unticked. */
export function toggleCategoryKey(chosen: ReadonlySet<string>, key: string): ReadonlySet<string> {
  const next = new Set(chosen)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  return next
}
