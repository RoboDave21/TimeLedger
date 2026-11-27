import type {
  Hc,
  IsoDate,
  StatementLabelKind,
  StatementPeriod,
  StatementWarningCode
} from '../../types'

/**
 * Result types of the SAP history analysis (`npm run analyze:sap`): only
 * counts, sums, months and SAP balances - never clock times, names, numbers
 * or label text. See docs/features/sap-history-analysis.md.
 */

/** One statement file as read from disk; the name is used for sorting only, never shown. */
export interface HistoryFile {
  name: string
  text: string
}

export interface FilePeriodSummary {
  from: IsoDate
  to: IsoDate
  printed: IsoDate | null
  layout: 'old' | 'new' | null
  days: number
  stampedDays: number
  provisionalDays: number
}

export interface FileSummary {
  /** 1-based number in file-name order. */
  index: number
  periods: FilePeriodSummary[]
  warnings: Partial<Record<StatementWarningCode, number>>
}

/** A period kept for the analysis, with the file it came from. */
export interface KeptPeriod {
  fileIndex: number
  period: StatementPeriod
  /** Dates with a parser warning (their days are not compared). */
  warnedDates: Set<IsoDate>
}

export interface DuplicatePeriod {
  from: IsoDate
  to: IsoDate
  files: number[]
  kept: number
  /**
   * Why that one: the only print with days (the other is cut off), the later
   * print, fewer planned days, or (same print) the later file.
   */
  reason: 'withDays' | 'laterPrint' | 'fewerProvisional' | 'laterFile'
}

export interface Coverage {
  first: string | null
  last: string | null
  present: string[]
  missing: string[]
  /** Months held by more than one kept period (overlapping ranges). */
  overlapping: string[]
  duplicates: DuplicatePeriod[]
  /** Months whose kept period still has planned ("vorläufige") days. */
  withProvisional: string[]
}

export type DiffReason = 'breakDeduction' | 'beforeFrame' | 'afterFrame' | 'coreTime' | 'other'

/** Days and hours of one side of a difference. */
export interface DaysHc {
  days: number
  hc: Hc
}

export interface ReasonCount {
  /** SAP credited more than TimeLedger would. */
  sapMore: DaysHc
  /** SAP credited less than TimeLedger would. */
  sapLess: DaysHc
}

/** How SAP treated days stamped beyond one edge of the frame time. */
export interface EdgeCount {
  days: number
  /** SAP = TimeLedger without that cut. */
  sapCutNothing: number
  /** SAP = TimeLedger. */
  sapCutSame: number
  /** SAP credited less than TimeLedger (cut more), and not explained otherwise. */
  sapCutMore: number
  other: number
}

/** Days stamped through the break window with less than the minimum break. */
export interface LunchCount {
  days: number
  same: number
  /** SAP credited less (deducted more) than TimeLedger. */
  sapDeductedMore: DaysHc
  sapDeductedLess: DaysHc
}

export interface RuleStats {
  /** Year "2019" or month "2019-03". */
  key: string
  stampedDays: number
  /** Not compared: a parser warning on that day (e.g. an overnight stamping). */
  skipped: number
  agree: number
  reasons: Record<DiffReason, ReasonCount>
  /** "other" days with a business-trip / travel / training label. */
  otherWithLabel: number
  afterFrame: EdgeCount
  beforeFrame: EdgeCount
  lunch: LunchCount
}

export interface TransferRow {
  date: IsoDate
  hc: Hc
  /** Balance right after it (SAP's figures up to that day). */
  balanceAfterHc: Hc | null
  kind: 'payout' | 'resetTo40' | 'other'
}

export interface FlexMonth {
  month: string
  startHc: Hc | null
  endHc: Hc | null
  /** start + day changes + transfers without a day line - end (null when a balance is missing). */
  ownMismatchHc: Hc | null
  transfers: TransferRow[]
  /** To the next month's start; null when the next month is missing. */
  next: { gapHc: Hc; kind: 'continues' | 'resetTo40' | 'other' } | null
}

export interface VacationMonth {
  month: string
  remainingHc: Hc | null
  /** Rise against the month before (new entitlement), when it rose. */
  jumpHc: Hc | null
}

export interface YearCounts {
  year: string
  shortTimeDays: number
  labelDays: Record<StatementLabelKind, number>
}

export interface HistoryReport {
  files: FileSummary[]
  coverage: Coverage
  rulesByYear: RuleStats[]
  rulesByMonth: RuleStats[]
  flex: FlexMonth[]
  vacation: VacationMonth[]
  /** Short-time days and "KUA STD." per month, only months with either. */
  shortTimeByMonth: Record<string, { days: number; kuaHc: Hc | null }>
  shortTimeSince: IsoDate | null
  years: YearCounts[]
}
