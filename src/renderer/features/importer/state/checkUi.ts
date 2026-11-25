/**
 * UI state of the Check screen (not saved): which tab is shown (the SAP time
 * statement, or flextime and vacation over the years), which balance the
 * second tab shows and which years are opened to their months. Kept while
 * switching screens during a session.
 */
import { create } from 'zustand'

export type CheckTab = 'statement' | 'history'
export type HistoryKind = 'flextime' | 'vacation'

export const CHECK_TABS: CheckTab[] = ['statement', 'history']

interface CheckUiState {
  tab: CheckTab
  kind: HistoryKind
  /** Calendar years of the flextime table opened to their months. */
  openYears: number[]
}

export const useCheckUi = create<CheckUiState>()(() => ({
  tab: 'statement',
  kind: 'flextime',
  openYears: []
}))

export function isCheckTab(value: string | undefined): value is CheckTab {
  return (CHECK_TABS as readonly string[]).includes(value ?? '')
}

export function setCheckTab(tab: CheckTab): void {
  useCheckUi.setState({ tab })
}

export function setHistoryKind(kind: HistoryKind): void {
  useCheckUi.setState({ kind })
}

export function toggleHistoryYear(year: number): void {
  const { openYears } = useCheckUi.getState()
  useCheckUi.setState({
    openYears: openYears.includes(year) ? openYears.filter((y) => y !== year) : [...openYears, year]
  })
}
