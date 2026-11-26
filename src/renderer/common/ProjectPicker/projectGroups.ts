import {
  fullReceiver,
  hasSubPositions,
  projectName,
  splitTargetKey,
  targetKey
} from '@shared/projects'
import type { Category, Language, Project, SubPosition } from '@shared/types'
import { categoryDisplayName, translate } from '@renderer/i18n'
import type { ComboboxGroup } from '@renderer/ui/Combobox/ComboboxPanel'
import { matchesAllWords, queryWords } from '@renderer/ui/Combobox/matchWords'

/**
 * Builds the groups of the project picker (pure, tested in projectGroups.test.ts):
 * "Pinned" (unless `hidePinned`), then "Recent" (target keys in the given
 * order), then one group per category in category order (names A-Z inside),
 * then "Other" for projects whose category is missing. Each target appears
 * once. A project with sub-positions is a heading (not pickable) with its
 * sub-positions indented below - you always pick a sub-position then; in
 * "Recent" a sub-position stands alone as "Project · Sub-position". Search
 * matches name and receiver (a sub-position also by its name and full
 * receiver); every typed word must match. With `searchArchived`, a search
 * also finds archived projects.
 */

export type PickerItem =
  | { kind: 'project'; key: string; project: Project; current?: boolean }
  | { kind: 'heading'; key: string; project: Project }
  /** `alone`: shown without its heading (Recent), so the project name goes with it. */
  | {
      kind: 'sub'
      key: string
      project: Project
      sub: SubPosition
      alone: boolean
      current?: boolean
    }

export interface ProjectGroupsInput {
  projects: Project[]
  categories: Category[]
  query: string
  /** Target keys (project, or project + sub-position) for "Recent". */
  recentIds?: string[]
  /** Target keys to hide (e.g. the week's rows). */
  excludeIds?: Iterable<string>
  includeArchived?: boolean
  /** Archived projects are found by a search (not listed without one). */
  searchArchived?: boolean
  /** Leave out the "Pinned" group (pinned projects then appear in their category). */
  hidePinned?: boolean
  /** The target chosen now: a "Now" group on top (empty query only), hidden elsewhere. */
  currentKey?: string
  /** Language of the group names (default English). */
  language?: Language
}

const byName = (a: Project, b: Project): number =>
  projectName(a).localeCompare(projectName(b), undefined, { sensitivity: 'base' })

export function buildProjectGroups(input: ProjectGroupsInput): ComboboxGroup<PickerItem>[] {
  const words = queryWords(input.query)
  const lang = input.language ?? 'en'
  const excluded = new Set(input.excludeIds ?? [])
  if (input.currentKey) excluded.add(input.currentKey)
  const archivedOk = input.includeArchived || (input.searchArchived && words.length > 0)
  const candidates = input.projects.filter((p) => p.status === 'active' || archivedOk)
  const byId = new Map(candidates.map((p) => [p.id, p]))
  const used = new Set<string>()

  const projectText = (p: Project): string => `${p.name} ${p.code}`
  const subMatches = (p: Project, s: SubPosition): boolean =>
    matchesAllWords(`${p.name} ${s.name} ${fullReceiver(p, s)}`, words)
  const free = (key: string): boolean => !used.has(key) && !excluded.has(key)

  /** The items of one project: itself, or its heading + the sub-positions still free. */
  const itemsOf = (p: Project, prefix: string): PickerItem[] => {
    if (!hasSubPositions(p)) {
      if (!free(p.id) || !matchesAllWords(projectText(p), words)) return []
      used.add(p.id)
      return [{ kind: 'project', key: p.id, project: p }]
    }
    const all = matchesAllWords(projectText(p), words)
    const subs: PickerItem[] = []
    for (const s of p.subPositions ?? []) {
      const key = targetKey({ projectId: p.id, subPositionId: s.id })
      if (!free(key) || !(all || subMatches(p, s))) continue
      used.add(key)
      subs.push({ kind: 'sub', key, project: p, sub: s, alone: false })
    }
    if (subs.length === 0) return []
    return [{ kind: 'heading', key: `${prefix}:${p.id}`, project: p }, ...subs]
  }

  const groups: ComboboxGroup<PickerItem>[] = []
  const now = words.length === 0 && input.currentKey ? currentItem(input) : null
  if (now) groups.push({ key: 'now', label: translate(lang, 'ui.projects.now'), items: [now] })
  if (!input.hidePinned) {
    const pinned = candidates.filter((p) => p.pinned).sort(byName)
    groups.push({
      key: 'pinned',
      label: translate(lang, 'ui.projects.pinned'),
      items: pinned.flatMap((p) => itemsOf(p, 'pinned'))
    })
  }

  const recent: PickerItem[] = []
  for (const key of input.recentIds ?? []) {
    const { projectId, subPositionId } = splitTargetKey(key)
    const p = byId.get(projectId)
    if (!p || !free(key)) continue
    if (!subPositionId) {
      // A project that has sub-positions now is picked by its sub-position, not by itself.
      if (!hasSubPositions(p) && matchesAllWords(projectText(p), words)) {
        used.add(key)
        recent.push({ kind: 'project', key, project: p })
      }
      continue
    }
    const sub = p.subPositions?.find((s) => s.id === subPositionId)
    if (!sub || !subMatches(p, sub)) continue
    used.add(key)
    recent.push({ kind: 'sub', key, project: p, sub, alone: true })
  }
  groups.push({ key: 'recent', label: translate(lang, 'ui.projects.recent'), items: recent })

  const categories = [...input.categories].sort((a, b) => a.sortIndex - b.sortIndex)
  for (const c of categories) {
    const list = candidates.filter((p) => p.categoryId === c.id).sort(byName)
    groups.push({
      key: `cat-${c.id}`,
      label: categoryDisplayName(c, lang),
      items: list.flatMap((p) => itemsOf(p, c.id))
    })
  }
  groups.push({
    key: 'other',
    label: translate(lang, 'ui.projects.noCategory'),
    items: [...candidates].sort(byName).flatMap((p) => itemsOf(p, 'other'))
  })
  return groups.filter((g) => g.items.length > 0)
}

/** The "Now" item: the current target, also when archived (the row exists). */
function currentItem(input: ProjectGroupsInput): PickerItem | null {
  const key = input.currentKey ?? ''
  const { projectId, subPositionId } = splitTargetKey(key)
  const project = input.projects.find((p) => p.id === projectId)
  if (!project) return null
  if (!subPositionId) return { kind: 'project', key: `now:${key}`, project, current: true }
  const sub = project.subPositions?.find((s) => s.id === subPositionId)
  if (!sub) return null
  return { kind: 'sub', key: `now:${key}`, project, sub, alone: true, current: true }
}
