import type { Category, Project } from '@shared/types'
import type { ComboboxGroup } from '@renderer/ui/Combobox/ComboboxPanel'
import { matchesAllWords, queryWords } from '@renderer/ui/Combobox/matchWords'

/**
 * Builds the groups of the project picker (pure, tested in projectGroups.test.ts):
 * "Pinned" (unless `hidePinned`), then "Recent" (ids in the given order), then one group per category
 * in category order (names A-Z inside), then "Other" for projects whose category
 * is missing. Each project appears once. Search matches name and code; every
 * typed word must match.
 */

export interface ProjectGroupsInput {
  projects: Project[]
  categories: Category[]
  query: string
  recentIds?: string[]
  excludeIds?: Iterable<string>
  includeArchived?: boolean
  /** Leave out the "Pinned" group (pinned projects then appear in their category). */
  hidePinned?: boolean
}

const byName = (a: Project, b: Project): number =>
  a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })

export function buildProjectGroups(input: ProjectGroupsInput): ComboboxGroup<Project>[] {
  const words = queryWords(input.query)
  const excluded = new Set(input.excludeIds ?? [])
  const candidates = input.projects.filter(
    (p) =>
      !excluded.has(p.id) &&
      (input.includeArchived || p.status === 'active') &&
      matchesAllWords(`${p.name} ${p.code}`, words)
  )
  const byId = new Map(candidates.map((p) => [p.id, p]))
  const used = new Set<string>()
  const take = (list: Project[]): Project[] => {
    const out = list.filter((p) => !used.has(p.id))
    for (const p of out) used.add(p.id)
    return out
  }

  const groups: ComboboxGroup<Project>[] = []
  if (!input.hidePinned) {
    groups.push({
      key: 'pinned',
      label: 'Pinned',
      items: take(candidates.filter((p) => p.pinned).sort(byName))
    })
  }
  const recent = (input.recentIds ?? []).map((id) => byId.get(id)).filter((p): p is Project => !!p)
  groups.push({ key: 'recent', label: 'Recent', items: take(recent) })

  const categories = [...input.categories].sort((a, b) => a.sortIndex - b.sortIndex)
  for (const c of categories) {
    const items = candidates.filter((p) => p.categoryId === c.id).sort(byName)
    groups.push({ key: `cat-${c.id}`, label: c.name, items: take(items) })
  }
  groups.push({ key: 'other', label: 'Other', items: take([...candidates].sort(byName)) })
  return groups.filter((g) => g.items.length > 0)
}
