/**
 * The project list of the Projects screen as pure functions: filter ("Which
 * projects": active / archived / all, or one of the special views - without
 * a name, without a receiver, with sub-positions without a name) and search
 * text, the category filter (`categoryFilter.ts`), sort (name, hours or last used; a project without a name sorts by its
 * receiver) and group by category in category order. Components only render
 * the result.
 */
import { fullReceiver, hasUnnamedSubPositions, isUnnamed, projectName } from '@shared/projects'
import type { ProjectUsage } from '@shared/stats'
import type { Category, Hc, IsoDate, Project } from '@shared/types'

export type StatusFilter = 'active' | 'archived' | 'all'
/**
 * The special views of "Which projects": projects that still lack something.
 * They show active and archived projects alike (a project list import makes
 * most projects archived; what is missing is the same either way).
 */
export type SpecialFilter = 'unnamed' | 'noReceiver' | 'unnamedSubs'
export type ProjectFilter = StatusFilter | SpecialFilter

export const SPECIAL_FILTERS: readonly SpecialFilter[] = ['unnamed', 'noReceiver', 'unnamedSubs']

export function isSpecialFilter(filter: ProjectFilter): filter is SpecialFilter {
  return (SPECIAL_FILTERS as readonly string[]).includes(filter)
}
export type SortKey = 'name' | 'hours' | 'lastUsed'
export type SortDir = 'asc' | 'desc'

export interface SortState {
  key: SortKey
  dir: SortDir
}

export const DEFAULT_SORT: SortState = { key: 'name', dir: 'asc' }

export interface ProjectRow {
  project: Project
  totalHc: Hc
  /** Last date with hours on the project, null when never used. */
  lastUsed: IsoDate | null
}

export interface ProjectGroup {
  /** Category id; `null` for projects whose category no longer exists. */
  categoryId: string | null
  category?: Category
  rows: ProjectRow[]
}

/**
 * Search rule of all pickers: every typed word appears in name or code (any
 * order, any case); a project's sub-positions (name, full receiver) count too.
 */
export function matchesSearch(project: Project, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const subs = (project.subPositions ?? []).map((s) => `${s.name} ${fullReceiver(project, s)}`)
  const haystack = [project.name, project.code, ...subs].join(' ').toLowerCase()
  return words.every((w) => haystack.includes(w))
}

/** True when the project belongs to the chosen "Which projects" view. */
export function matchesFilter(project: Project, filter: ProjectFilter): boolean {
  switch (filter) {
    case 'all':
      return true
    case 'unnamed':
      return isUnnamed(project)
    case 'noReceiver':
      return project.code.trim() === ''
    case 'unnamedSubs':
      return hasUnnamedSubPositions(project)
    default:
      return project.status === filter
  }
}

/**
 * Next sort after a click on a column heading: a new column starts with its
 * natural direction (name A-Z, most hours / most recent first), the active
 * column flips.
 */
export function nextSort(current: SortState, key: SortKey): SortState {
  if (current.key === key) return { key, dir: current.dir === 'asc' ? 'desc' : 'asc' }
  return { key, dir: key === 'name' ? 'asc' : 'desc' }
}

const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true })

function compareRows(a: ProjectRow, b: ProjectRow, sort: SortState): number {
  const byName = collator.compare(projectName(a.project), projectName(b.project))
  let primary: number
  if (sort.key === 'hours') primary = a.totalHc - b.totalHc
  else if (sort.key === 'lastUsed') {
    // Never used sorts as the oldest.
    const la = a.lastUsed ?? ''
    const lb = b.lastUsed ?? ''
    primary = la === lb ? 0 : la < lb ? -1 : 1
  } else primary = byName
  if (sort.dir === 'desc') primary = -primary
  return primary || byName || a.project.id.localeCompare(b.project.id)
}

export interface ProjectListInput {
  projects: Project[]
  /** Categories in display order. */
  categories: Category[]
  usage: Map<string, ProjectUsage>
  filter: ProjectFilter
  query: string
  sort: SortState
  /**
   * Category filter: the chosen category ids ('' = without category, see
   * `categoryFilter.ts`); empty or missing = all categories.
   */
  categoryKeys?: ReadonlySet<string>
}

/** Filtered, sorted projects grouped by category (empty groups left out). */
export function buildProjectGroups(input: ProjectListInput): ProjectGroup[] {
  const known = new Set(input.categories.map((c) => c.id))
  const keys = input.categoryKeys ?? new Set<string>()
  const byCategory = new Map<string | null, ProjectRow[]>()
  for (const project of input.projects) {
    if (!matchesFilter(project, input.filter) || !matchesSearch(project, input.query)) continue
    const key = known.has(project.categoryId) ? project.categoryId : null
    // '' is the filter key of "Without category" (NO_CATEGORY_KEY).
    if (keys.size > 0 && !keys.has(key ?? '')) continue
    const u = input.usage.get(project.id)
    const row: ProjectRow = { project, totalHc: u?.totalHc ?? 0, lastUsed: u?.lastDate ?? null }
    const list = byCategory.get(key) ?? []
    list.push(row)
    byCategory.set(key, list)
  }
  const groups: ProjectGroup[] = []
  for (const category of input.categories) {
    const rows = byCategory.get(category.id)
    if (rows) groups.push({ categoryId: category.id, category, rows })
  }
  const orphans = byCategory.get(null)
  if (orphans) groups.push({ categoryId: null, rows: orphans })
  for (const g of groups) g.rows.sort((a, b) => compareRows(a, b, input.sort))
  return groups
}

/** Number of projects per status, for the filter labels. */
export function countByStatus(projects: Project[]): Record<StatusFilter, number> {
  const archived = projects.filter((p) => p.status === 'archived').length
  return { active: projects.length - archived, archived, all: projects.length }
}

/**
 * A group draws at most this many rows until "Show all" is clicked, so a
 * list with ~1000 (mostly archived) projects stays quick. Searching narrows
 * the list anyway.
 */
export const GROUP_ROW_LIMIT = 50

/** The rows a group draws: all of them once `showAll` holds its key, else the first ones. */
export function shownRows(group: ProjectGroup, showAll: ReadonlySet<string>): ProjectRow[] {
  return showAll.has(group.categoryId ?? '') ? group.rows : group.rows.slice(0, GROUP_ROW_LIMIT)
}

/** Ids of the rows that are visible (groups not collapsed, rows drawn), in screen order: for arrow keys. */
export function visibleRowIds(
  groups: ProjectGroup[],
  collapsed: ReadonlySet<string>,
  showAll: ReadonlySet<string> = new Set()
): string[] {
  return groups.flatMap((g) =>
    collapsed.has(g.categoryId ?? '') ? [] : shownRows(g, showAll).map((r) => r.project.id)
  )
}
