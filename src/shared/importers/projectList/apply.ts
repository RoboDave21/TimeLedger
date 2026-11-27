import { CATEGORY_IDS, defaultCategories } from '../../defaults'
import { isUnnamed, kindForReceiver, withDefaultSubPositions } from '../../projects'
import type { AppData, Category, Project, ProjectsDoc } from '../../types'
import type { ListKind, ProjectListPlan } from './types'
import { matchKey } from './plan'

/**
 * Creating the planned projects: all archived (found by search, active again
 * once they get hours), in the category chosen per kind; the ones whose
 * receiver belongs to a list of Settings > Sub-positions get that list's
 * sub-positions when the user answered "Yes" for it (`subPositionAnswers`).
 * Existing projects without a name get the list's name (other names of the
 * number into their notes) and nothing else; a project with a name is never
 * touched.
 */

export interface ProjectListApplyOptions {
  /** Category of the new projects per kind. */
  categoryByKind: Record<ListKind, string>
  newId: () => string
  createdAt: string
  /** The notes text for other names the same number has in the list (UI language). */
  otherNamesNote: (names: string[]) => string
  /**
   * Per list of Settings > Sub-positions (kind id): true = its new projects
   * get the list's sub-positions. Missing or false = none.
   */
  subPositionAnswers: Readonly<Record<string, boolean>>
}

/** The new projects of the plan. */
export function projectsFromPlan(
  data: AppData,
  plan: ProjectListPlan,
  options: ProjectListApplyOptions
): Project[] {
  return plan.newProjects.map(({ item, otherNames }) => {
    const project: Project = {
      id: options.newId(),
      name: item.name,
      code: item.code,
      categoryId: options.categoryByKind[item.kind],
      status: 'archived',
      pinned: false,
      createdAt: options.createdAt
    }
    if (otherNames.length > 0) project.notes = options.otherNamesNote(otherNames)
    const kind = kindForReceiver(project.code, data.settings.subPositions)
    if (!kind || options.subPositionAnswers[kind.id] !== true) return project
    return withDefaultSubPositions(project, data.settings.subPositions)
  })
}

/**
 * The data with the plan's new projects added and the planned names given
 * (one change, so one undo step - also when there are only names). A
 * built-in category chosen for the new ones that was deleted is created
 * again.
 */
export function applyProjectListPlan(
  data: AppData,
  plan: ProjectListPlan,
  options: ProjectListApplyOptions
): AppData {
  const created = projectsFromPlan(data, plan, options)
  const names = new Map(plan.named.map((n) => [n.projectId, n]))
  if (created.length === 0 && names.size === 0) return data
  const kept = data.projects.projects.map((p) => {
    const n = names.get(p.id)
    // Checked again on the data it is applied to: a name is never overwritten.
    if (!n || !isUnnamed(p)) return p
    const project: Project = { ...p, name: n.item.name }
    if (n.otherNames.length > 0)
      project.notes = [p.notes?.trim(), options.otherNamesNote(n.otherNames)]
        .filter(Boolean)
        .join('\n')
    return project
  })
  const categories = withCategories(data.projects.categories, created)
  return { ...data, projects: { categories, projects: [...kept, ...created] } }
}

function withCategories(categories: Category[], created: Project[]): Category[] {
  const result = [...categories]
  for (const id of new Set(created.map((p) => p.categoryId))) {
    if (result.some((c) => c.id === id)) continue
    const builtIn = defaultCategories().find((c) => c.id === id)
    if (!builtIn) throw new Error(`Unknown category: ${id}`)
    const sortIndex = Math.max(-1, ...result.map((c) => c.sortIndex)) + 1
    result.push({ ...builtIn, sortIndex })
  }
  return result
}

/**
 * The category to preselect for new projects of a kind: the one most of the
 * user's projects of that kind are in, else the built-in one (Offers /
 * Execution, also when it was renamed), else one named like it, else the
 * first. When there is no category at all, the built-in id (created again
 * on import).
 */
export function suggestedCategory(doc: ProjectsDoc, kind: ListKind): string {
  const prefix = kind === 'offer' ? 'AG' : 'AF'
  const exists = (id: string) => doc.categories.some((c) => c.id === id)
  const counts = new Map<string, number>()
  for (const p of doc.projects) {
    if (matchKey(p.code).startsWith(prefix) && exists(p.categoryId))
      counts.set(p.categoryId, (counts.get(p.categoryId) ?? 0) + 1)
  }
  let best: string | undefined
  for (const [id, count] of counts) if (best === undefined || count > counts.get(best)!) best = id
  if (best) return best
  const builtIn = kind === 'offer' ? CATEGORY_IDS.offer : CATEGORY_IDS.execution
  if (exists(builtIn) || doc.categories.length === 0) return builtIn
  const pattern = kind === 'offer' ? /angebot|offer/i : /ausf(ü|ue)hrung|execution/i
  const sorted = [...doc.categories].sort((a, b) => a.sortIndex - b.sortIndex)
  return (sorted.find((c) => pattern.test(c.name)) ?? sorted[0]!).id
}
