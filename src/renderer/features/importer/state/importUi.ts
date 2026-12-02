/**
 * UI state of the Import and Check screens (not saved): which Import tab is
 * shown, the GFOS paste and its ticked days, the Excel workbook result and its
 * options, the checked SAP time statement (parsed only - never its raw text),
 * and the "written" note after an apply. The project list and the SAP
 * bookings have their own stores (projectListUi.ts, sapBookingsUi.ts). Kept
 * while switching screens during a session, so a paste is not lost.
 */
import { create } from 'zustand'
import type { DayDiff, LegacyImportOptions } from '@shared/importers'
import type { AppData, IsoDate, LegacyImportResult, SapStatement } from '@shared/types'

/** The tabs of the Import screen (the SAP check is its own screen, Check). */
export type ImportSource = 'gfos' | 'sapStatements' | 'sapBookings' | 'projectList' | 'excel'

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

export type SapState =
  | { status: 'idle' }
  | { status: 'reading' }
  | { status: 'error'; message: string }
  | {
      status: 'ready'
      /** null = pasted text */
      fileName: string | null
      statement: SapStatement
      /**
       * Days that differed when the statement was loaded, with their differences,
       * per period (`from|to`): shown as fixed (struck through) once they agree.
       */
      initial: Record<string, Record<IsoDate, DayDiff[]>>
      /**
       * Days whose time credited by hand SAP credits the same: stored as SAP's
       * value when the statement was loaded (one undo step), counted per period.
       */
      confirmed: IsoDate[]
    }

interface ImportUiState {
  source: ImportSource
  gfosText: string
  /** The text field is shown (fallback when the clipboard cannot be read, or to edit). */
  textFieldOpen: boolean
  /** Days whose tick the user changed (new / changed days start ticked, conflicts unticked). */
  toggled: IsoDate[]
  excel: ExcelState
  sap: SapState
  applied: AppliedNote | null
}

export const useImportUi = create<ImportUiState>()(() => ({
  source: 'gfos',
  gfosText: '',
  textFieldOpen: false,
  toggled: [],
  excel: { status: 'idle' },
  sap: { status: 'idle' },
  applied: null
}))

export function setSource(source: ImportSource): void {
  useImportUi.setState({ source })
}

/** A new paste starts with the default ticks. */
export function setGfosText(gfosText: string): void {
  useImportUi.setState({ gfosText, toggled: [], applied: null })
}

export function setTextFieldOpen(textFieldOpen: boolean): void {
  useImportUi.setState({ textFieldOpen })
}

export function setToggled(toggled: IsoDate[]): void {
  useImportUi.setState({ toggled })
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

export function setSap(sap: SapState): void {
  useImportUi.setState({ sap })
}
