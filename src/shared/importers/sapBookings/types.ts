/**
 * Types of the SAP bookings import: a list export of what the user booked in
 * SAP (one line per receiver with the hours), the period it was booked for
 * (a month or a calendar week, always confirmed by the user), and the plan
 * of what taking it over does. See docs/features/sap-bookings-import.md.
 */
import type { Hc, ReceiverSpelling } from '../../types'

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

/**
 * Why a line with digits is no booking line: no unit column ("H" / "STD"),
 * another unit ("MIN"), hours that are no number, hours that read two ways
 * ("7.500"), no receiver before them, or a subtotal line of SAP's list ("*"
 * or "**" in front).
 */
export type SapUnreadReason =
  'noUnit' | 'unknownUnit' | 'invalidHours' | 'ambiguousHours' | 'invalidReceiver' | 'subtotalLine'

/** A line with digits that is not a booking line (lines without any digit are headings). */
export interface SapUnreadLine {
  line: number
  text: string
  reason: SapUnreadReason
  /** The cell that failed (the unit, the hours, the receiver). */
  value?: string
}

/** The period hours were booked for. `month` 1..12; `week` is an ISO week of `year`. */
export type SapPeriod =
  { kind: 'month'; year: number; month: number } | { kind: 'week'; year: number; week: number }

/** Where a period suggestion was found. */
export type SapPeriodSource = 'fileName' | 'text'

export interface SapPeriodGuess {
  period: SapPeriod
  source: SapPeriodSource
  /** The calendar week the file name named when the booking texts named another (theirs won). */
  nameSaid?: SapPeriod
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
  /** The SAP document number (Belegnummer) at the end of the file name. */
  documentNo?: string
}

/** What the user chose for a receiver TimeLedger does not know. */
export interface SapUnknownChoice {
  create: boolean
  /** Name of the new project; empty = a project with only its number (named later). */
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
  /** '' for a new project with only its number. */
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
  /** What taking over changes in the spellings of the project's receiver (with / without "M"). */
  spelling?: SapSpellingNote
}

/**
 * The spellings of a project's receiver after taking over, in a row's words:
 * - `newCode`: the receiver becomes `code` (from the month `from`; none when
 *   no earlier month is known); `earlier` stays for the months before;
 * - `earlier`: the receiver stays; `code` is remembered as the spelling SAP
 *   had until the month `until`.
 */
export type SapSpellingNote =
  | { kind: 'newCode'; code: string; earlier: string; from?: string }
  | { kind: 'earlier'; code: string; until: string }

/** A project whose spellings change (its receiver is the last one of `after`). */
export interface SapSpellingChange {
  projectId: string
  before: ReceiverSpelling[]
  after: ReceiverSpelling[]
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
  /** The spellings SAP had for it when the files show more than one (the last one is `code`). */
  spellings?: ReceiverSpelling[]
  choice: SapUnknownChoice
}

/** Changes to the projects that taking over makes. */
export interface SapProjectChanges {
  newProjects: SapUnknownProject[]
  /** Sub-positions an existing project gets (by ending). */
  newSubPositions: { projectId: string; ending: string; name: string }[]
  /** Projects whose spellings of the receiver change (and with them maybe the receiver). */
  spellings: SapSpellingChange[]
  /** Archived projects that become active. */
  activations: string[]
}

export type * from './planTypes'
export type { SapDocumentIssue } from './documents'
