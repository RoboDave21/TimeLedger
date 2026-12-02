/**
 * UI state of the Insights screen (not saved to disk): the chosen period, the
 * project table's category filter, search and sort, and the project shown
 * in the side panel. Kept in a small store so it survives switching screens
 * during a session.
 */
import { create } from 'zustand'
import { onProjectsMerged } from '@renderer/data'
import { DEFAULT_TABLE_SORT, nextSort, type SortKey, type TableSort } from '../logic/projectTable'
import type { InsightsPeriod } from '../logic/period'

interface InsightsUiState {
  /** null until the screen has picked its first period (the current year). */
  period: InsightsPeriod | null
  /** Category filter of the project table (null = all). */
  categoryId: string | null
  query: string
  sort: TableSort
  /** Project shown in the side panel. */
  panelProjectId: string | null
}

export const useInsightsUi = create<InsightsUiState>()(() => ({
  period: null,
  categoryId: null,
  query: '',
  sort: DEFAULT_TABLE_SORT,
  panelProjectId: null
}))

export function setPeriod(period: InsightsPeriod): void {
  useInsightsUi.setState({ period })
}

export function setCategoryFilter(categoryId: string | null): void {
  useInsightsUi.setState({ categoryId })
}

/** Category click in the chart: filter by it, or clear the filter when it is already set. */
export function toggleCategoryFilter(categoryId: string): void {
  const current = useInsightsUi.getState().categoryId
  useInsightsUi.setState({ categoryId: current === categoryId ? null : categoryId })
}

export function setQuery(query: string): void {
  useInsightsUi.setState({ query })
}

export function sortBy(key: SortKey): void {
  useInsightsUi.setState((s) => ({ sort: nextSort(s.sort, key) }))
}

export function openProjectPanel(projectId: string | null): void {
  useInsightsUi.setState({ panelProjectId: projectId })
}

// Two projects merged (Projects screen): a panel open on the removed one shows the kept one.
onProjectsMerged(({ removedId, keptId }) => {
  if (useInsightsUi.getState().panelProjectId === removedId)
    useInsightsUi.setState({ panelProjectId: keptId })
})
