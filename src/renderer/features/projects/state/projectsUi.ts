/**
 * View state of the Projects screen (search, "Which projects" filter, category
 * filter, sort, collapsed groups, groups that show all their rows).
 * Kept in a small store so it survives switching screens during a session;
 * it is not saved to disk.
 */
import { create } from 'zustand'
import {
  DEFAULT_SORT,
  isSpecialFilter,
  type ProjectFilter,
  type SortState,
  type SpecialFilter,
  type StatusFilter
} from '../logic/projectList'

interface ProjectsUiState {
  query: string
  /** "Which projects": active / archived / all, or a special view (without a name, ...). */
  filter: ProjectFilter
  /** The status view to go back to when a special view is left ("Show all again"). */
  statusBefore: StatusFilter
  /** Category filter: the chosen category ids ('' = without category); empty = all. */
  categoryKeys: ReadonlySet<string>
  sort: SortState
  /** Category ids of collapsed groups ('' = projects without a known category). */
  collapsed: ReadonlySet<string>
  /** Category ids of groups that draw all their rows (see GROUP_ROW_LIMIT). */
  showAll: ReadonlySet<string>
}

export const useProjectsUi = create<ProjectsUiState>()(() => ({
  query: '',
  filter: 'active',
  statusBefore: 'active',
  categoryKeys: new Set<string>(),
  sort: DEFAULT_SORT,
  collapsed: new Set<string>(),
  showAll: new Set<string>()
}))

/** A new search or filter draws long groups shortened again ("Show all" is per list). */
export function setQuery(query: string): void {
  useProjectsUi.setState({ query, showAll: new Set<string>() })
}

/**
 * Picks a "Which projects" view. Leaving a status view for a special one
 * remembers it, so "Show all again" returns there.
 */
export function setFilter(filter: ProjectFilter): void {
  const { filter: current, statusBefore } = useProjectsUi.getState()
  useProjectsUi.setState({
    filter,
    statusBefore: isSpecialFilter(current) ? statusBefore : current,
    showAll: new Set<string>()
  })
}

/** The category filter: the chosen categories (empty = all). Long groups are drawn shortened again. */
export function setCategoryKeys(categoryKeys: ReadonlySet<string>): void {
  useProjectsUi.setState({ categoryKeys, showAll: new Set<string>() })
}

/** "Show all projects" of the empty state: no search, all projects, all categories. */
export function resetProjectFilters(): void {
  setQuery('')
  setFilter('all')
  setCategoryKeys(new Set<string>())
}

/** The quiet lines' "Show only these" / "Show all again": a special view on or off. */
export function toggleSpecialFilter(filter: SpecialFilter): void {
  const { filter: current, statusBefore } = useProjectsUi.getState()
  setFilter(current === filter ? statusBefore : filter)
}

export function setSort(sort: SortState): void {
  useProjectsUi.setState({ sort })
}

export function showAllRows(key: string): void {
  useProjectsUi.setState({ showAll: new Set([...useProjectsUi.getState().showAll, key]) })
}

export function toggleGroup(key: string): void {
  const next = new Set(useProjectsUi.getState().collapsed)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  useProjectsUi.setState({ collapsed: next })
}
