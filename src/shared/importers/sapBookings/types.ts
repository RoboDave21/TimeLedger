/**
 * Types of the SAP bookings import: a list export of what the user booked in
 * SAP (one line per receiver with the hours), the period it was booked for
 * (a month or a calendar week, always confirmed by the user), and the plan
 * of what taking it over does. See docs/features/sap-bookings-import.md.
 */
import type { WeekSegment } from '../../calendar/monthSegments'
import type { DateRange, Hc } from '../../types'

/** One line of the export with hours on a receiver. */
export interface SapBookingLine {
  /** Line number in the file, from 1. */
  line: number
  /** The receiver as SAP writes it ("AG100100.010", "MAG100100.010", "AF100100.3.00.07", "4711"). */
  code: string
  /** Negative for a correction line. */
  hc: Hc
  /** 'H' or, in older files, 'STD'. */
  unit: string
  personnelNo: string
  /** The free booking text typed in SAP ("Muster: September 2026"). */
  text: string
}

/** A non-empty line that is not a booking line (a heading, a cut line). */
export interface SapUnreadLine {
  line: number
  text: string
}

/** The period hours were booked for. `month` 1..12; `week` is an ISO week of `year`. */
export type SapPeriod =
  { kind: 'month'; year: number; month: number } | { kind: 'week'; year: number; week: number }

/** Where a period suggestion was found. */
export type SapPeriodSource = 'fileName' | 'text'

export interface SapPeriodGuess {
  period: SapPeriod
  source: SapPeriodSource
}

/** One file (or the pasted text) after reading. */
export interface ParsedSapBookings {
  /** File name ('' = pasted text). */
  file: string
  lines: SapBookingLine[]
  unread: SapUnreadLine[]
  /** Sum of all lines (corrections included). */
  totalHc: Hc
  /** Personnel numbers in the file (leading zeros dropped), in order of appearance. */
  personnelNos: string[]
  guess: SapPeriodGuess | null
}

/** What the user chose for a receiver TimeLedger does not know. */
export interface SapUnknownChoice {
  create: boolean
  /** Name of the new project; empty = the receiver is the name. */
  name: string
}

export type SapExistingMode = 'replace' | 'keep'

export interface SapBookingsFileInput {
  parsed: ParsedSapBookings
  /** null while the user has not chosen one (nothing can be taken over). */
  period: SapPeriod | null
  mode: SapExistingMode
}

export interface SapBookingsInput {
  files: SapBookingsFileInput[]
  /** Per receiver key (`receiverKey`); missing = create, named by the receiver. */
  unknown: Record<string, SapUnknownChoice>
}

/** Where one SAP receiver goes. */
export interface SapTarget {
  /** `receiverKey` of the SAP receiver. */
  key: string
  /** The receiver as written in the newest file. */
  receiver: string
  /** Undefined = a new project (created on take-over, see `projectKey`). */
  projectId?: string
  /** `receiverKey` of the project number: which new project it belongs to. */
  projectKey: string
  projectName: string
  /** Undefined with `subPositionName` set = a new sub-position. */
  subPositionId?: string
  subPositionName?: string
  /** The sub-position's ending (".3.00.07") when the receiver is one. */
  ending?: string
  newProject: boolean
  newSubPosition: boolean
  /** The project is archived and becomes active. */
  activates: boolean
  /** The project's receiver is changed to the SAP spelling (with / without "M"). */
  codeChange?: { from: string; to: string }
  /** The SAP spelling differs, but the project keeps its own (it has later hours). */
  codeKept?: { sap: string }
}

/** One row of a file's spread: a target and its hours per week part. */
export interface SapSpreadRow {
  target: SapTarget
  /** Parallel to the file's `segments`. */
  perSegmentHc: Hc[]
  /** = the SAP total of the receiver (exactly the sum of perSegmentHc). */
  totalHc: Hc
}

/** Hours already on a project in the period (day and week level), per week part. */
export interface SapExistingRow {
  /** Target key (project, or project + sub-position). */
  key: string
  perSegmentHc: Hc[]
  totalHc: Hc
}

/** What the week parts are weighted by: worked hours, else target hours, else days. */
export type SapSpreadBasis = 'worked' | 'target' | 'days'

/** A receiver whose lines add up to 0 or less: nothing can be entered. */
export interface SapNotEntered {
  receiver: string
  hc: Hc
}

/**
 * A project TimeLedger does not have yet (several receivers when SAP has
 * hours on more than one sub-position of it).
 */
export interface SapUnknownProject {
  /** `receiverKey` of the project number (the choice is stored under it). */
  key: string
  /** The receiver the new project gets: the project number of an execution project, else the receiver. */
  code: string
  /** The full receivers in SAP. */
  receivers: string[]
  /** Hours on it (in a file plan: of that file). */
  hc: Hc
  /** An execution project: it gets the default sub-positions + the endings booked. */
  withSubPositions: boolean
  /** Names of the sub-positions booked ("Plant design", else the ending). */
  subPositionNames: string[]
  choice: SapUnknownChoice
}

/** Changes to the projects that taking over makes. */
export interface SapProjectChanges {
  newProjects: SapUnknownProject[]
  /** Sub-positions an existing project gets (by ending). */
  newSubPositions: { projectId: string; ending: string; name: string }[]
  codeChanges: { projectId: string; from: string; to: string }[]
  /** Archived projects that become active. */
  activations: string[]
}

export interface SapFilePlan {
  file: string
  period: SapPeriod | null
  mode: SapExistingMode
  /** The days the period covers (a month, or Monday..Sunday of the week). */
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
  /** The hours this file enters. */
  importedHc: Hc
  unknown: SapUnknownProject[]
  /** Hours of skipped unknown receivers. */
  skippedHc: Hc
  notEntered: SapNotEntered[]
  /** Lines with negative hours (netted per receiver). */
  correctionLines: number
  /** Another file of this import covering some of the same days. */
  overlapsWith?: string
}

export interface SapBookingsPlan {
  files: SapFilePlan[]
  changes: SapProjectChanges
  /** All files have a period and none overlap. */
  ready: boolean
  importedHc: Hc
}
