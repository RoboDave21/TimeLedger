import { CATEGORY_IDS, defaultCategories } from '../../defaults'
import { listNameForEnding } from '../../projects/subPositionLists'
import { targetKey } from '../../projects/targets'
import type { AppData, Category, Project, ProjectsDoc, SubPosition } from '../../types'
import { newId } from '../../util/id'
import { suggestedCategory } from '../projectList/apply'
import { matchKey } from '../projectList/plan'
import { projectWithSpellings } from './spellings'
import type { SapProjectChanges, SapTarget } from './types'

/**
 * The project side of taking over SAP bookings: new projects (active, with
 * only the sub-positions booked, named from the list in Settings, see match.ts),
 * new sub-positions of existing projects, the spellings of receivers SAP
 * had (and with them the receiver: the newest spelling, see spellings.ts),
 * archived projects made active. Returns the new projects document
 * and a function that turns a plan target into a target key.
 */
export function applyProjectChanges(
  data: AppData,
  changes: SapProjectChanges,
  createdAt: string
): { projects: ProjectsDoc; keyOf: (target: SapTarget) => string } {
  const doc = data.projects
  const spellingTo = new Map(changes.spellings.map((c) => [c.projectId, c.after]))
  const activate = new Set(changes.activations)
  const addSubs = new Map<string, SubPosition[]>()
  for (const s of changes.newSubPositions) {
    const list = addSubs.get(s.projectId) ?? []
    if (!list.some((x) => x.ending === s.ending))
      list.push({ id: newId('sub'), name: s.name, ending: s.ending })
    addSubs.set(s.projectId, list)
  }

  const projects: Project[] = doc.projects.map((p) => {
    if (!spellingTo.has(p.id) && !activate.has(p.id) && !addSubs.has(p.id)) return p
    const spellings = spellingTo.get(p.id)
    const next: Project = spellings ? projectWithSpellings(p, spellings) : { ...p }
    if (activate.has(p.id)) next.status = 'active'
    if (addSubs.has(p.id)) next.subPositions = [...(p.subPositions ?? []), ...addSubs.get(p.id)!]
    return next
  })

  /** New project per project key. */
  const created = new Map<string, Project>()
  for (const u of changes.newProjects) {
    const project: Project = {
      id: newId('prj'),
      // Empty = a project with only its number, to be named later.
      name: u.choice.name.trim(),
      code: u.code,
      categoryId: categoryFor(doc, u.code, u.withSubPositions),
      status: 'active',
      pinned: false,
      createdAt
    }
    if (u.spellings) project.spellings = u.spellings
    if (u.withSubPositions) {
      // Only the sub-positions booked, named from the list entry with that ending.
      const subs: SubPosition[] = []
      for (const receiver of u.receivers) {
        const dot = receiver.indexOf('.')
        if (dot < 0) continue
        const ending = receiver.slice(dot)
        if (subs.some((s) => s.ending === ending)) continue
        const name = listNameForEnding(data.settings.subPositions, receiver, ending)
        subs.push({ id: newId('sub'), name, ending })
      }
      if (subs.length > 0) project.subPositions = subs
    }
    created.set(u.key, project)
    projects.push(project)
  }

  const keyOf = (target: SapTarget): string => {
    const project = target.projectId
      ? projects.find((p) => p.id === target.projectId)
      : created.get(target.projectKey)
    if (!project) throw new Error(`No project for ${target.receiver}`)
    if (!target.ending) return project.id
    const sub = project.subPositions?.find((s) => s.ending === target.ending)
    if (!sub) throw new Error(`No sub-position for ${target.receiver}`)
    return targetKey({ projectId: project.id, subPositionId: sub.id })
  }
  const categories = withCategories(doc.categories, [...created.values()])
  return { projects: { categories, projects }, keyOf }
}

/**
 * The category of a new project: like the user's other offer / execution
 * projects (as the project list import picks it), a cost center for a
 * number only, else "Other".
 */
function categoryFor(doc: ProjectsDoc, code: string, execution: boolean): string {
  const key = matchKey(code)
  if (execution || key.startsWith('AF')) return suggestedCategory(doc, 'execution')
  if (key.startsWith('AG')) return suggestedCategory(doc, 'offer')
  const exists = (id: string) => doc.categories.some((c) => c.id === id)
  if (/^\d+$/.test(key) && exists(CATEGORY_IDS.costCenter)) return CATEGORY_IDS.costCenter
  if (exists(CATEGORY_IDS.other)) return CATEGORY_IDS.other
  return doc.categories[0]?.id ?? CATEGORY_IDS.other
}

/** A built-in category a new project needs but that was deleted is created again. */
function withCategories(categories: Category[], projects: Project[]): Category[] {
  const result = [...categories]
  for (const id of new Set(projects.map((p) => p.categoryId))) {
    if (result.some((c) => c.id === id)) continue
    const builtIn = defaultCategories().find((c) => c.id === id)
    if (!builtIn) continue
    const sortIndex = Math.max(-1, ...result.map((c) => c.sortIndex)) + 1
    result.push({ ...builtIn, sortIndex })
  }
  return result
}
