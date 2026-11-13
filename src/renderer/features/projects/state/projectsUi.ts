/**
 * View state of the Projects screen (search, filter, sort, collapsed groups).
 * Kept in a small store so it survives switching screens during a session;
 * it is not saved to disk.
 */
import { create } from 'zustand'
import { DEFAULT_SORT, type SortState, type StatusFilter } from '../logic/projectList'

interface ProjectsUiState {
  query: string
  status: StatusFilter
  sort: SortState
  /** Category ids of collapsed groups ('' = projects without a known category). */
  collapsed: ReadonlySet<string>
}

export const useProjectsUi = create<ProjectsUiState>()(() => ({
  query: '',
  status: 'active',
  sort: DEFAULT_SORT,
  collapsed: new Set<string>()
}))

export function setQuery(query: string): void {
  useProjectsUi.setState({ query })
}

export function setStatus(status: StatusFilter): void {
  useProjectsUi.setState({ status })
}

export function setSort(sort: SortState): void {
  useProjectsUi.setState({ sort })
}

export function toggleGroup(key: string): void {
  const next = new Set(useProjectsUi.getState().collapsed)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  useProjectsUi.setState({ collapsed: next })
}
