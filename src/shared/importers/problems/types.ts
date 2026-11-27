import type { IsoDate } from '../../types'

/**
 * One shared shape for everything an import (or the SAP check) could not
 * read or does not take over: which file, where in it, what was found and
 * why - so the screen can list it and the owner can repair the file. The
 * screen translates `reason` and `consequence` (dictionary area
 * `importProblems`); `text` and string `params` are the user's own text and
 * are never translated. See docs/features/import-problems.md.
 */
export interface ImportProblem {
  /** File name; '' = pasted text. */
  file: string
  /** Line number in the file, from 1 (text files). */
  line?: number
  /** Column or cell ("F12", "column K"), when known (Excel). */
  column?: string
  /** The day it concerns, when known. */
  date?: IsoDate
  /** Last day, when it concerns several days (`date` .. `dateTo`). */
  dateTo?: IsoDate
  /** The original line or cell value, shortened (`shortText`). Never translated. */
  text?: string
  reason: ImportProblemReason
  /** Values for the reason sentence ("value", "unit", "label", ...). */
  params?: Record<string, string | number>
  consequence: ImportProblemConsequence
}

/** Why: one sentence per reason in the dictionaries (`importProblems.reasons`). */
export type ImportProblemReason =
  // Text lines (GFOS, SAP bookings, SAP time statement)
  | 'noDate'
  | 'dateFormat'
  | 'invalidDate'
  | 'noClockTime'
  | 'invalidClockTime'
  | 'endBeforeStart'
  | 'unrecognisedLine'
  // SAP bookings
  | 'noUnit'
  | 'unknownUnit'
  | 'invalidHours'
  | 'invalidReceiver'
  | 'ambiguousHours'
  | 'subtotalLine'
  | 'noBookingLines'
  | 'documentCopy'
  | 'documentConflict'
  // Many files at once (import of old years)
  | 'tooManyFiles'
  // SAP time statement
  | 'noDayTable'
  | 'unreadableListLine'
  | 'dayOutsidePeriod'
  | 'duplicateDay'
  | 'noDayValues'
  | 'weekSumMismatch'
  | 'noColumnHeader'
  | 'unreadablePeriod'
  | 'unreadableFigure'
  | 'noPeriod'
  // Import of old years (many statements)
  | 'noStatement'
  | 'provisionalDays'
  | 'unknownLabel'
  | 'noLabel'
  | 'periodInOtherFile'
  // Old Excel workbook
  | 'unknownMarker'
  | 'hoursWithoutProject'
  | 'endWithoutStart'
  | 'unreadableTime'
  | 'unreadableHours'
  | 'negativeHours'
  | 'unreadableDate'
  | 'unreadableFlextimeStart'
  | 'holidayWithoutName'
  | 'duplicateDate'
  | 'formulaError'
  | 'formulaWithoutResult'

/** What the app did about it (`importProblems.consequences`). */
export type ImportProblemConsequence =
  | 'lineSkipped'
  | 'daySkipped'
  | 'daysSkipped'
  | 'stampingSkipped'
  | 'readWithoutValues'
  | 'checkWeek'
  | 'readByOrder'
  | 'periodSkipped'
  | 'valueMissing'
  | 'fileSkipped'
  | 'periodNotUsed'
  /** A month in two prints: only this print's remaining vacation is used (the later reprint shows none). */
  | 'onlyVacationUsed'
  | 'cellSkipped'
  | 'markerIgnored'
  | 'hoursSkipped'
  | 'startNotSet'
  | 'holidaySkipped'
  /** SAP bookings: a period whose files have no readable booking line. */
  | 'nothingRemoved'
  /** SAP bookings: a copy of a document read in another file. */
  | 'countedOnce'
  /** SAP bookings: one document number with two contents. */
  | 'nothingTakenOver'
  /** Old Excel workbook: two rows of one date. */
  | 'rowsMerged'
