/**
 * UI state of Import > SAP time statements (not saved): the read statements
 * (parsed only - never their text), which years are open, which years show
 * their days that SAP calculated differently, and what was taken over last.
 * Kept while switching screens during a session.
 */
import { create } from 'zustand'
import type { SapStatementFile } from '@shared/types'
import type { SapStatementsImported } from '@renderer/data'

export type SapImportState =
  | { status: 'idle' }
  | { status: 'reading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; files: SapStatementFile[]; unreadable: string[] }

interface SapImportUiState {
  state: SapImportState
  /** Years ("2019") whose months are shown. */
  openYears: string[]
  /** Years whose list of days SAP calculated differently is shown. */
  diffYears: string[]
  done: SapStatementsImported | null
}

export const useSapImportUi = create<SapImportUiState>()(() => ({
  state: { status: 'idle' },
  openYears: [],
  diffYears: [],
  done: null
}))

/** New statements (or none): years closed again, no done state. */
export function setSapImport(state: SapImportState): void {
  useSapImportUi.setState({ state, openYears: [], diffYears: [], done: null })
}

/**
 * Files added to the read ones (a file already there by name is read
 * again in its place); open years stay open.
 */
export function addSapImportFiles(files: SapStatementFile[], unreadable: string[]): void {
  const { state } = useSapImportUi.getState()
  if (state.status !== 'ready') return
  const names = new Set([...files.map((f) => f.fileName), ...unreadable])
  useSapImportUi.setState({
    state: {
      status: 'ready',
      files: [...state.files.filter((f) => !names.has(f.fileName)), ...files],
      unreadable: [...state.unreadable.filter((n) => !names.has(n)), ...unreadable]
    },
    done: null
  })
}

/**
 * One file taken out of the preview (`f<i>` = a statement, `u<i>` = a file
 * that is none); the rest stays as it was. The last one gone: the entry again.
 */
export function removeSapImportFile(key: string): void {
  const { state } = useSapImportUi.getState()
  if (state.status !== 'ready') return
  const index = Number(key.slice(1))
  const files = key[0] === 'f' ? state.files.filter((_, i) => i !== index) : state.files
  const unreadable =
    key[0] === 'u' ? state.unreadable.filter((_, i) => i !== index) : state.unreadable
  if (files.length === 0) return setSapImport({ status: 'idle' })
  useSapImportUi.setState({ state: { status: 'ready', files, unreadable } })
}

export function setSapImportDone(done: SapStatementsImported | null): void {
  useSapImportUi.setState({ done })
}

const toggled = (list: readonly string[], year: string): string[] =>
  list.includes(year) ? list.filter((y) => y !== year) : [...list, year]

export function toggleSapImportYear(year: string): void {
  useSapImportUi.setState((s) => ({ openYears: toggled(s.openYears, year) }))
}

export function toggleSapImportDiffs(year: string): void {
  useSapImportUi.setState((s) => ({ diffYears: toggled(s.diffYears, year) }))
}
