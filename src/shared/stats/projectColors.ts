import type { Category, Project } from '../types'

/**
 * The colour of a project, everywhere it is coloured (Timesheet dots and split
 * bars, month panel, Insights charts, legend and table, Projects list). One
 * rule so screens cannot disagree:
 *
 *  - the project's own colour (`Project.color`), when the owner picked one;
 *  - otherwise its category's colour, so changing a category's colour also
 *    recolours its projects that have no own colour;
 *  - `null` when neither exists (category deleted): the renderer shows the
 *    neutral "other" colour.
 *
 * Colours are stored hex values, like `Category.color`.
 */

/** What the rule reads of a project. */
export type ColorProject = Pick<Project, 'id' | 'categoryId' | 'color'>

export function projectColor(
  project: Pick<Project, 'categoryId' | 'color'>,
  categoriesById: ReadonlyMap<string, Pick<Category, 'color'>>
): string | null {
  const own = project.color?.trim()
  if (own) return own
  const fromCategory = categoriesById.get(project.categoryId)?.color?.trim()
  return fromCategory || null
}

/** projectId -> colour for every project that has one (see `projectColor`). */
export function projectColorMap(
  projects: readonly ColorProject[],
  categories: readonly Pick<Category, 'id' | 'color'>[]
): Map<string, string> {
  const byId = new Map(categories.map((c) => [c.id, c]))
  const out = new Map<string, string>()
  for (const p of projects) {
    const color = projectColor(p, byId)
    if (color) out.set(p.id, color)
  }
  return out
}
