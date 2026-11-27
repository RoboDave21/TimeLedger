/**
 * View state of the Projects screen (search, filter, sort, collapsed groups,
 * groups that show all their rows).
 * Kept in a small store so it survives switching screens during a session;
 * it is not saved to disk.
 */
import { create } from 'zustand'
import { DEFAULT_SORT, type SortState, type StatusFilter } from '../logic/projectList'

interface ProjectsUiState {
  query: string
  status: StatusFilter
  /** Show only projects without a name ("still to be named"). */
  onlyUnnamed: boolean
  /** Show only projects with sub-positions without a name (only their number). */
  onlyUnnamedSubs: boolean
  sort: SortState
  /** Category ids of collapsed groups ('' = projects without a known category). */
  collapsed: ReadonlySet<string>
  /** Category ids of groups that draw all their rows (see GROUP_ROW_LIMIT). */
  showAll: ReadonlySet<string>
}

export const useProjectsUi = create<ProjectsUiState>()(() => ({
  query: '',
  status: 'active',
  onlyUnnamed: false,
  onlyUnnamedSubs: false,
  sort: DEFAULT_SORT,
  collapsed: new Set<string>(),
  showAll: new Set<string>()
}))

/** A new search or filter draws long groups shortened again ("Show all" is per list). */
export function setQuery(query: string): void {
  useProjectsUi.setState({ query, showAll: new Set<string>() })
}

export function setStatus(status: StatusFilter): void {
  useProjectsUi.setState({ status, showAll: new Set<string>() })
}

/** The two "Show only these" filters exclude each other: switching one on ends the other. */
export function setOnlyUnnamed(onlyUnnamed: boolean): void {
  useProjectsUi.setState({
    onlyUnnamed,
    ...(onlyUnnamed ? { onlyUnnamedSubs: false } : {}),
    showAll: new Set<string>()
  })
}

export function setOnlyUnnamedSubs(onlyUnnamedSubs: boolean): void {
  useProjectsUi.setState({
    onlyUnnamedSubs,
    ...(onlyUnnamedSubs ? { onlyUnnamed: false } : {}),
    showAll: new Set<string>()
  })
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
