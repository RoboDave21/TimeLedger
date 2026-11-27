import type { Absence, TimeInterval } from './day'
import type { Holiday } from './ledger'
import type { Profile } from './settings'
import type { Hc, IsoDate } from './units'

/**
 * Result of reading the user's old Excel workbook. Produced in the main
 * process (src/main/legacy/), previewed and applied in the renderer.
 * Projects are referenced by a temporary `key` because real ids are assigned
 * on apply. Layout of the workbook: docs/features/legacy-import.md.
 */

export type LegacyCategoryKey = 'costCenter' | 'development' | 'execution' | 'offer' | 'other'

export interface LegacyImportProject {
  /** Temporary key (the column, e.g. "col-43"), used by day allocations. */
  key: string
  name: string
  /** Empty when the workbook says "noch nicht ..." (no code yet). */
  code: string
  categoryKey: LegacyCategoryKey
  /** Hidden column in the workbook. */
  archived: boolean
}

export interface LegacyImportDay {
  date: IsoDate
  intervals: TimeInterval[]
  absence?: Absence
  workedOverrideHc?: Hc
  note?: string
  allocations: { projectKey: string; hc: Hc }[]
}

/**
 * Something that could not be read cleanly. Structured (code + values) so the
 * renderer can show it in the UI language.
 */
export type LegacyImportWarning =
  /** Column 4 held a text that is not URL / GLZ / FEI. */
  | { code: 'unknownMarker'; date: IsoDate; marker: string }
  /** Hours in a column without a project name (skipped); `days` = how many rows. */
  | { code: 'hoursWithoutProject'; column: string; days: number }
  /** An interval ending before it starts (skipped). */
  | { code: 'endBeforeStart'; date: IsoDate }
  /** An end time without a start time (skipped). */
  | { code: 'endWithoutStart'; date: IsoDate }
  /** A time cell that is neither a time nor empty (skipped); `cell` like "F12". */
  | { code: 'unreadableTime'; date: IsoDate; cell: string; value?: string }
  /** A project-hours cell with text instead of a number (skipped). */
  | { code: 'unreadableHours'; date: IsoDate; cell: string; value: string }
  /** A project-hours cell with negative hours (skipped). */
  | { code: 'negativeHours'; date: IsoDate; cell: string; value: string }
  /** A date-column cell with text that looks like a date but is none (the row is no day). */
  | { code: 'unreadableDate'; cell: string; value: string }
  /** The flextime start balance (U3) holds something that is no number (not set). */
  | { code: 'unreadableFlextimeStart'; cell: string; value: string }
  /** A row of "Feiertage" with a date but no name (skipped). */
  | { code: 'holidayWithoutName'; date: IsoDate }
  /**
   * A second row of a date (`cell` its date cell, `otherRow` the first row):
   * the same content is read once (`merged` false), other content becomes one
   * day with both rows' clock times and hours (`merged` true).
   */
  | { code: 'duplicateDate'; date: IsoDate; cell: string; otherRow: number; merged: boolean }
  /** A time or hours cell whose formula gives an Excel error (skipped); `value` = "#DIV/0!". */
  | { code: 'formulaError'; date: IsoDate; cell: string; value: string }
  /** A time or hours cell whose formula has no saved result (skipped). */
  | { code: 'formulaWithoutResult'; date: IsoDate; cell: string }

export type LegacyImportWarningCode = LegacyImportWarning['code']

export interface LegacyImportResult {
  fileName: string
  year: number
  profile: Partial<Profile>
  /** Flextime balance at the start (cell U3), if found. */
  flextimeStartBalanceHc?: Hc
  /** The date the start balance belongs to: the first date row of the sheet. */
  flextimeStartDate?: IsoDate
  projects: LegacyImportProject[]
  days: LegacyImportDay[]
  holidays: Holiday[]
  warnings: LegacyImportWarning[]
}

/** Why a workbook could not be read at all (sent from the main process as an error). */
export type LegacyReadErrorCode = 'notAWorkbook' | 'noHoursSheet' | 'tooLarge'
