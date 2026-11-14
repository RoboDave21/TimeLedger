/**
 * UI state of the Import screen (not saved): which source is shown, the GFOS
 * paste and its ticked days, the Excel workbook result and its options, and
 * the "written" note after an apply. Kept while switching screens during a
 * session, so a paste is not lost.
 */
import { create } from 'zustand'
import type { LegacyImportOptions } from '@shared/importers'
import type { AppData, IsoDate, LegacyImportResult } from '@shared/types'

export type ImportSource = 'gfos' | 'excel'

/**
 * What was written last (shown as a note with "Open in Timesheet" while the
 * import is still in effect, see logic/appliedNote.ts).
 */
export interface AppliedNote {
  source: ImportSource
  /** The days written, sorted. */
  dates: IsoDate[]
  /** The days object right after the import (to tell whether it was undone). */
  days: AppData['days']
}

export type ExcelState =
  | { status: 'idle' }
  | { status: 'reading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; result: LegacyImportResult; options: LegacyImportOptions }

interface ImportUiState {
  source: ImportSource
  gfosText: string
  /** The text field is shown (fallback when the clipboard cannot be read, or to edit). */
  textFieldOpen: boolean
  /** Days the user unticked. */
  deselected: IsoDate[]
  excel: ExcelState
  applied: AppliedNote | null
}

export const useImportUi = create<ImportUiState>()(() => ({
  source: 'gfos',
  gfosText: '',
  textFieldOpen: false,
  deselected: [],
  excel: { status: 'idle' },
  applied: null
}))

export function setSource(source: ImportSource): void {
  useImportUi.setState({ source })
}

/** A new paste starts with every day ticked. */
export function setGfosText(gfosText: string): void {
  useImportUi.setState({ gfosText, deselected: [], applied: null })
}

export function setTextFieldOpen(textFieldOpen: boolean): void {
  useImportUi.setState({ textFieldOpen })
}

export function setDeselected(deselected: IsoDate[]): void {
  useImportUi.setState({ deselected })
}

export function setExcel(excel: ExcelState): void {
  useImportUi.setState({ excel })
}

export function setExcelOptions(patch: Partial<LegacyImportOptions>): void {
  const { excel } = useImportUi.getState()
  if (excel.status === 'ready') setExcel({ ...excel, options: { ...excel.options, ...patch } })
}

export function setApplied(applied: AppliedNote | null): void {
  useImportUi.setState({ applied })
}
