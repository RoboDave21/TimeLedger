/**
 * Types of the plan of an SAP bookings import: per period (one file, or
 * several files of the same period that add up) what taking it over does,
 * and the whole import. See docs/features/sap-bookings-import.md.
 */
import type { WeekSegment } from '../../calendar/monthSegments'
import type { DateRange, Hc } from '../../types'
import type { SapDocumentIssue } from './documents'
import type { SapEdgeWeek } from './edges'
import type {
  SapExistingMode,
  SapExistingRow,
  SapNotEntered,
  SapPeriod,
  SapProjectChanges,
  SapSpreadBasis,
  SapSpreadRow,
  SapUnknownProject
} from './types'

/** One file of a period's plan. */
export interface SapFileSource {
  /** Place of the file in the input. */
  index: number
  file: string
  documentNo?: string
  /** A copy of this earlier file (same document, same lines): shown, counts nothing. */
  copyOf?: string
  /** Same document number as this earlier file but other lines: nothing can be taken over. */
  conflictWith?: string
  /**
   * Imported before and "Keep" (`earlierImports`): its document number - or,
   * without one, its hours - is on a booking record of the period, so it
   * adds nothing; a new document next to it is still taken over.
   */
  known?: boolean
}

/**
 * The plan of one period: one file, or several files booked for the same
 * period (their lines add up per receiver).
 */
export interface SapFilePlan {
  /** The first file's name. */
  file: string
  /** The files of this period (one, or several that add up). */
  sources: SapFileSource[]
  period: SapPeriod | null
  mode: SapExistingMode
  /**
   * The days the period covers (a month, or Monday..Sunday of the week). A
   * month without the days a week of this import keeps (`edgeWeeks`).
   */
  range: DateRange | null
  /** The week parts the hours go to (as in the Timesheet), in order. */
  segments: WeekSegment[]
  rows: SapSpreadRow[]
  /** Hours already on projects in the period (all of them, before the import). */
  existing: SapExistingRow[]
  existingHc: Hc
  /** Hours removed by "Replace with SAP" (0 when kept). */
  removedHc: Hc
  /** Worked hours per week part. */
  istHc: Hc[]
  basis: SapSpreadBasis
  /** On projects per week part after taking over. */
  onProjectsHc: Hc[]
  /** More on projects than worked, per week part (0 = fine). */
  overHc: Hc[]
  /** The hours this file enters (0 when skipped). */
  importedHc: Hc
  /**
   * Booking records of an earlier import of the same booking (same dates and
   * document number, or same hours; `earlierImports`). Replace: they are
   * replaced (no correction). Empty when there is none.
   */
  earlierImports: string[]
  /** Imported before and "Keep": the period is left as it is (nothing added, nothing booked). */
  skipped: boolean
  /**
   * None of the period's files has a readable booking line (an empty or
   * unreadable file): nothing is taken over and nothing removed, even with
   * "Replace with SAP" - only lines read from SAP may replace hours.
   */
  noBookingLines: boolean
  /**
   * Nothing is added or removed: no readable booking line, or only copies
   * of other files of this import (`copyOf`).
   */
  idle: boolean
  unknown: SapUnknownProject[]
  /** Hours of skipped unknown receivers. */
  skippedHc: Hc
  notEntered: SapNotEntered[]
  /** Lines with negative hours (netted per receiver). */
  correctionLines: number
  /** Another period of this import covering some of the same days (its first file). */
  overlapsWith?: string
  /**
   * A month: weeks of this import reaching over its first or last day keep
   * those days; `range` and `segments` are the rest of the month.
   */
  edgeWeeks?: SapEdgeWeek[]
}

export interface SapBookingsPlan {
  /** One plan per period (files of the same period add up), in order of the first file. */
  files: SapFilePlan[]
  changes: SapProjectChanges
  /** Files that repeat an earlier file's document number (a copy, or a conflict). */
  documents: SapDocumentIssue[]
  /**
   * All files with booking lines have a period, none overlap, no document
   * number is in two files with different lines, and something changes.
   */
  ready: boolean
  /**
   * "Only learn the spellings" can be done: every file with booking lines has
   * a period and some project's spellings of its receiver change
   * (`changes.spellings`). Hours stay as they are.
   */
  learnable: boolean
  importedHc: Hc
}
