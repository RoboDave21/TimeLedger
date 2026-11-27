import type { IntervalKind } from './day'
import type { ClockMinutes, Hc, IsoDate } from './units'

/**
 * The SAP time statement ("Zeitnachweisliste", a fixed-width text file) as
 * read by the parser in `@shared/importers` (sapStatement). Holds no name, no
 * personnel number and no other header data - only what the cross-check
 * needs. See docs/features/sap-statement-check.md.
 */

/** One stamping (clock-in / clock-out) of a day in the statement. */
export interface StatementStamping {
  start: ClockMinutes
  /** null when the statement shows a start without an end. */
  end: ClockMinutes | null
  /** The "Text" column of the line as printed ("Homeoffice", "Mo", ""). */
  label: string
  /** Kind told by the label; null = a label the app does not know (kind not compared). */
  kind: IntervalKind | null
  /** A label SAP uses for work away from the desk (business trip, travel, training). */
  labelKind?: StatementLabelKind
}

/**
 * Labels the parser recognises beyond the interval kinds: "Dienstreis" / "DR"
 * (business trip), "Passive RZ" (passive travel time), "Seminar/Ku" (training).
 * Information only - they are not TimeLedger interval kinds.
 */
export type StatementLabelKind = 'businessTrip' | 'passiveTravel' | 'training'

/**
 * What a day without stampings is, told by its label. `shortTime` = short-time
 * work ("Kurzarbeit": "Do  MA nicht anwesend", target kept, nothing credited).
 */
export type StatementWholeDay = 'vacation' | 'sick' | 'flextime' | 'holiday' | 'shortTime' | 'other'

export interface StatementDay {
  date: IsoDate
  /** Line number of the day's first line (1-based). */
  lineNo: number
  stampings: StatementStamping[]
  /** Label of a line without clock times ("Urlaub", "Nat.MA nicht anwesend"). */
  dayLabel?: string
  /** Set when the day has no stampings and its label says what it is. */
  wholeDay?: StatementWholeDay
  /** "Sollz": target of the day. */
  targetHc: Hc | null
  /** "Ist.Z.": credited time incl. credited absences (doctor's visit, vacation, holiday). */
  creditedHc: Hc | null
  /**
   * "Ist.o.pRZ": worked time without the frame cut and without credited absences
   * (a doctor's visit). SAP's cut of the day = this - (Ist.Z. - credited absence
   * stampings), see `sapFrameCutHc`. Empty on whole-day absences and holidays.
   */
  workedUncutHc: Hc | null
  /** "Glz": change of the flextime balance on that day (includes transfers of that day). */
  flexHc: Hc | null
  /**
   * A day of the "Vorläufige Einzelergebnisse" section (a statement printed before
   * the month end): planned, not final. Never compared, never imported.
   */
  provisional?: true
  /** The recognised labels of the day (stampings, whole-day label), each once. */
  labelKinds?: StatementLabelKind[]
}

/** A dated transfer of the flextime balance ("Zeitumbuchungen"). */
export interface StatementTransfer {
  from: IsoDate
  to: IsoDate
  /** Kind code and text as printed ("0005", "Umbuchung: GLZ-Saldo"). */
  code: string
  text: string
  /** Signed: "10,00-" = -1000. */
  hc: Hc
}

/** A dated entry of "Zeitlohnarten" (e.g. "0KZV Kernzeitverletzung"). */
export interface StatementWageType {
  code: string
  text: string
  date: IsoDate
  hc: Hc
}

export interface StatementPeriod {
  /** "Auswertungszeitraum" */
  from: IsoDate
  to: IsoDate
  days: StatementDay[]
  /** "GLZ-Saldo Vorperiode" */
  flexStartHc: Hc | null
  /** "GLZ-Saldo akt. Periode" */
  flexEndHc: Hc | null
  /** "Resturlaub" (assumed to be hours) */
  vacationRemainingHc: Hc | null
  transfers: StatementTransfer[]
  wageTypes: StatementWageType[]
  /**
   * Column layout of the day table: `new` with "Ist.Z." and "Ist.o.pRZ", `old`
   * with "Rahmz" (credited time) and no "Ist.o.pRZ" (up to about 03/2019).
   */
  layout?: 'old' | 'new'
  /** "gedruckt am" of the period's first page (to pick the later print of a month). */
  printed?: IsoDate
  /**
   * A late reprint (printed more than 6 months after the month) showed
   * "Resturlaub 0,00": SAP does not reprint old vacation balances, so
   * `vacationRemainingHc` is null (unknown). See `sapStatement/reprints.ts`.
   */
  vacationNotReprinted?: true
  /**
   * Set when several prints of the month are collected and the remaining
   * vacation comes from another print than `printed` (its print date).
   */
  vacationPrinted?: IsoDate
  /** Start of short-time work ("KUA Kurzarbeit" in "Zeitumbuchungen" - a status, not a transfer). */
  shortTimeSince?: IsoDate
  /** "KUA STD." of the totals. */
  shortTimeHc?: Hc
}

/** Why a line could not be used; the screen translates the code. */
export type StatementWarningCode =
  | 'unreadableLine'
  /** A stamping's clock time does not exist ("25:10"); `value` = the time as printed. */
  | 'invalidClockTime'
  /** A line of "Zeitumbuchungen" / "Zeitlohnarten" that does not fit; `value` = the section title. */
  | 'unreadableListLine'
  | 'dayOutsidePeriod'
  | 'duplicateDay'
  | 'noDayValues'
  | 'weekSumMismatch'
  | 'endBeforeStart'
  | 'noColumnHeader'
  /** "Auswertungszeitraum" with dates that cannot be read: that period's pages are not read. */
  | 'unreadablePeriod'
  /** A figure of "Summenübersicht" the check uses without a readable value; `value` = its label. */
  | 'unreadableFigure'
  /** Lines of a day table before any evaluation period. */
  | 'noPeriod'
  /** A period without any day line (a cut-off print); `text` = its "Auswertungszeitraum". */
  | 'noDayTable'

export interface StatementWarning {
  code: StatementWarningCode
  lineNo: number
  /**
   * The line (only lines of the day table, the totals and the lists; of a
   * header line only "Auswertungszeitraum" and its dates - never name or number).
   */
  text?: string
  date?: IsoDate
  /** The piece that failed (a clock time, a label, a section title). */
  value?: string
}

export interface SapStatement {
  periods: StatementPeriod[]
  warnings: StatementWarning[]
}

/** What the main process returns after the file dialog. */
export interface SapStatementFile {
  /** The file's name; with its folder when another read file has the same name (`mergeReadFiles`). */
  fileName: string
  statement: SapStatement
  /** Where it was read (desktop app only). */
  path?: string
}

/** Error codes of reading a statement file (sent across IPC, translated by the screen). */
export type SapStatementReadErrorCode = 'unreadableFile'

/**
 * Many statements read at once (Import > SAP time statements): the parsed
 * files, and the names of files that could not be read or hold no evaluation
 * period (another text file in the folder). Never any file content.
 */
export interface SapStatementBatch {
  files: SapStatementFile[]
  unreadable: string[]
  /** Files beyond the limit of one import (`MAX_SAP_STATEMENT_FILES`): not read, only named. */
  tooMany?: string[]
}
