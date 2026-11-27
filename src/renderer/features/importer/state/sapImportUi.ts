/**
 * UI state of Import > SAP time statements (not saved): the read statements
 * (parsed only - never their text), which years are open, which years show
 * their days that SAP calculated differently, and what was taken over last.
 * Kept while switching screens during a session.
 */
import { create } from 'zustand'
import { mergeReadFiles, originOf } from '@shared/importers'
import type { MonthDay, SapStatementBatch, SapStatementFile } from '@shared/types'
import type { SapStatementsImported } from '@renderer/data'

export type SapImportState =
  | { status: 'idle' }
  | { status: 'reading' }
  | { status: 'error'; message: string }
  | {
      status: 'ready'
      files: SapStatementFile[]
      unreadable: string[]
      /** Files beyond the limit of one import: not read, listed as problems. */
      tooMany: string[]
    }

interface SapImportUiState {
  state: SapImportState
  /** Years ("2019") whose months are shown. */
  openYears: string[]
  /** Years whose list of days SAP calculated differently is shown. */
  diffYears: string[]
  /** The vacation year start the user confirmed (SAP's suggestion); null = their setting stays. */
  vacationYearStart: MonthDay | null
  done: SapStatementsImported | null
}

export const useSapImportUi = create<SapImportUiState>()(() => ({
  state: { status: 'idle' },
  openYears: [],
  diffYears: [],
  vacationYearStart: null,
  done: null
}))

/** New statements (or none): years closed again, no confirmed choice, no done state. */
export function setSapImport(state: SapImportState): void {
  useSapImportUi.setState({
    state,
    openYears: [],
    diffYears: [],
    vacationYearStart: null,
    done: null
  })
}

/** Confirms SAP's vacation year start for this import (null: keep the setting). */
export function setSapImportYearStart(start: MonthDay | null): void {
  useSapImportUi.setState({ vacationYearStart: start })
}

/**
 * The read statements merged into the ones before (`mergeReadFiles`): a
 * file from the same place is read again in its place, one of the same name
 * from another folder is kept and both are named with their folder.
 */
function mergedFiles(
  before: readonly SapStatementFile[],
  added: readonly SapStatementFile[]
): SapStatementFile[] {
  return mergeReadFiles(
    before,
    added,
    (f) => originOf(f.fileName, f.path),
    (f, fileName) => ({ ...f, fileName })
  )
}

/** A read batch as the ready state. */
export function readyState(batch: SapStatementBatch): SapImportState {
  return {
    status: 'ready',
    files: mergedFiles([], batch.files),
    unreadable: batch.unreadable,
    tooMany: batch.tooMany ?? []
  }
}

/** Files added to the read ones (see `mergedFiles`); open years stay open. */
export function addSapImportFiles(batch: SapStatementBatch): void {
  const { state } = useSapImportUi.getState()
  if (state.status !== 'ready') return
  const names = new Set(batch.unreadable)
  useSapImportUi.setState({
    state: {
      status: 'ready',
      files: mergedFiles(state.files, batch.files),
      unreadable: [...state.unreadable.filter((n) => !names.has(n)), ...batch.unreadable],
      tooMany: batch.tooMany ?? []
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
  useSapImportUi.setState({ state: { ...state, files, unreadable } })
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
