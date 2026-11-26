/**
 * Bringing projects from a file into this TimeLedger. Identity: a project by
 * id, else by receiver (with / without the leading "M", like the project list
 * import), else by name (only when one of the two has no receiver); a
 * category by id, else by name; a sub-position by id, else by ending, else by
 * name. A matched project keeps its own id here, so hours already on it stay;
 * the returned maps translate the file's ids into the ids used here.
 *
 *  - 'update' (the projects file): matched projects and categories take the
 *    file's values, the rest is added. Sub-positions are only ever added.
 *  - 'addMissing' (the projects a times / bookings file carries): only missing
 *    projects, categories and sub-positions are added; nothing else changes.
 */
import { matchKey } from '../importers/projectList/plan'
import { normalizeEnding } from '../projects/targets'
import type { Category, Project, ProjectsDoc, SubPosition } from '../types'
import { newId } from '../util/id'
import { sameJson } from '../util/sameJson'

export type MergeMode = 'update' | 'addMissing'

export interface ProjectMerge {
  doc: ProjectsDoc
  /** File project id -> project id here. */
  projectIds: Map<string, string>
  /** `subKey(fileProjectId, fileSubId)` -> sub-position id here. */
  subIds: Map<string, string>
  /** File category id -> category id here. */
  categoryIds: Map<string, string>
  added: number
  updated: number
  unchanged: number
  categoriesAdded: number
}

export const subKey = (projectId: string, subId: string): string => `${projectId}\u0000${subId}`

const nameKey = (name: string): string => name.trim().toLowerCase().replace(/\s+/g, ' ')

/** `id` when it is free, else a new one. */
const freeId = (id: string, taken: ReadonlySet<string>, prefix: string): string =>
  taken.has(id) ? newId(prefix) : id

function matchProject(p: Project, free: readonly Project[]): Project | undefined {
  const byId = free.find((l) => l.id === p.id)
  if (byId) return byId
  const code = matchKey(p.code)
  if (code) {
    const byCode = free.find((l) => matchKey(l.code) === code)
    if (byCode) return byCode
  }
  const name = nameKey(p.name)
  if (!name) return undefined
  return free.find((l) => nameKey(l.name) === name && (!code || !matchKey(l.code)))
}

function matchSub(s: SubPosition, free: readonly SubPosition[]): SubPosition | undefined {
  return (
    free.find((l) => l.id === s.id) ??
    free.find((l) => normalizeEnding(l.ending) === normalizeEnding(s.ending)) ??
    free.find((l) => nameKey(l.name) === nameKey(s.name))
  )
}

/** The sub-positions after the merge; fills `subIds` for the file's ones. */
function mergeSubs(
  local: readonly SubPosition[],
  incoming: readonly SubPosition[],
  mode: MergeMode,
  fileProjectId: string,
  subIds: Map<string, string>
): SubPosition[] {
  const free = [...local]
  const taken = new Set(local.map((s) => s.id))
  const matched = new Map<string, SubPosition>()
  const added: SubPosition[] = []
  for (const s of incoming) {
    const hit = matchSub(s, free)
    if (hit) {
      free.splice(free.indexOf(hit), 1)
      matched.set(hit.id, mode === 'update' ? { ...s, id: hit.id } : hit)
      subIds.set(subKey(fileProjectId, s.id), hit.id)
    } else {
      const id = freeId(s.id, taken, 'sub')
      taken.add(id)
      added.push({ ...s, id })
      subIds.set(subKey(fileProjectId, s.id), id)
    }
  }
  return [...local.map((s) => matched.get(s.id) ?? s), ...added]
}

function withSubs(p: Project, subs: SubPosition[]): Project {
  const { subPositions: _old, ...rest } = p
  return subs.length > 0 ? { ...rest, subPositions: subs } : rest
}

function mergeCategories(
  local: readonly Category[],
  incoming: readonly Category[],
  mode: MergeMode
): { categories: Category[]; ids: Map<string, string>; added: number } {
  const categories = [...local]
  const ids = new Map<string, string>()
  const taken = new Set(local.map((c) => c.id))
  let added = 0
  let sortIndex = Math.max(-1, ...local.map((c) => c.sortIndex))
  for (const c of incoming) {
    const i =
      categories.findIndex((l) => l.id === c.id) >= 0
        ? categories.findIndex((l) => l.id === c.id)
        : categories.findIndex((l) => nameKey(l.name) === nameKey(c.name))
    if (i >= 0) {
      ids.set(c.id, categories[i].id)
      if (mode === 'update')
        categories[i] = { ...c, id: categories[i].id, sortIndex: categories[i].sortIndex }
      continue
    }
    const id = freeId(c.id, taken, 'cat')
    taken.add(id)
    ids.set(c.id, id)
    categories.push({ ...c, id, sortIndex: ++sortIndex })
    added++
  }
  return { categories, ids, added }
}

export function mergeProjects(
  local: ProjectsDoc,
  incoming: ProjectsDoc,
  mode: MergeMode
): ProjectMerge {
  const free = [...local.projects]
  const taken = new Set(local.projects.map((p) => p.id))
  const projectIds = new Map<string, string>()
  const subIds = new Map<string, string>()
  const changed = new Map<string, Project>()
  const added: Project[] = []
  let updated = 0
  let unchanged = 0

  // Which file projects match, first: 'addMissing' adds only the categories of the others.
  const pairs = incoming.projects.map((p) => {
    const hit = matchProject(p, free)
    if (hit) free.splice(free.indexOf(hit), 1)
    return { p, hit }
  })
  const neededCategories =
    mode === 'update'
      ? incoming.categories
      : incoming.categories.filter((c) => pairs.some(({ p, hit }) => !hit && p.categoryId === c.id))
  const cats = mergeCategories(local.categories, neededCategories, mode)
  const fallbackCategory = cats.categories[0]?.id ?? ''
  const categoryOf = (p: Project): string => cats.ids.get(p.categoryId) ?? fallbackCategory

  for (const { p, hit } of pairs) {
    if (hit) {
      projectIds.set(p.id, hit.id)
      const subs = mergeSubs(hit.subPositions ?? [], p.subPositions ?? [], mode, p.id, subIds)
      const next =
        mode === 'update'
          ? withSubs(
              { ...p, id: hit.id, categoryId: categoryOf(p), createdAt: hit.createdAt },
              subs
            )
          : withSubs(hit, subs)
      if (sameJson(next, hit)) unchanged++
      else {
        updated++
        changed.set(hit.id, next)
      }
    } else {
      const id = freeId(p.id, taken, 'prj')
      taken.add(id)
      projectIds.set(p.id, id)
      const subs = mergeSubs([], p.subPositions ?? [], mode, p.id, subIds)
      added.push(withSubs({ ...p, id, categoryId: categoryOf(p) }, subs))
    }
  }
  return {
    doc: {
      categories: cats.categories,
      projects: [...local.projects.map((p) => changed.get(p.id) ?? p), ...added]
    },
    projectIds,
    subIds,
    categoryIds: cats.ids,
    added: added.length,
    updated,
    unchanged,
    categoriesAdded: cats.added
  }
}
