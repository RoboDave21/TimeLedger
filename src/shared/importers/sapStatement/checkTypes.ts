import type { CreditReason } from '../../rules/creditReason'
import type {
  AbsenceType,
  ClockMinutes,
  Hc,
  IntervalKind,
  IsoDate,
  Minutes,
  StatementDay,
  StatementTransfer,
  TimeInterval
} from '../../types'

/**
 * Result of comparing the SAP time statement with the app's data, per day and
 * per period. Pure data; the Import screen turns it into sentences. The rules
 * are explained in docs/features/sap-statement-check.md.
 */

/** A clock span; `end` null = no end time. */
export interface Span {
  start: ClockMinutes
  end: ClockMinutes | null
}

/** What a day is on one side. */
export type DayKindName =
  | 'work'
  | 'vacation'
  | 'sick'
  | 'flextime'
  | 'holiday'
  | 'shortTime'
  | 'training'
  | 'other'
  | 'none'

export type IntervalDiff =
  /** SAP has a stamping the app does not have. */
  | { kind: 'extraInSap'; range: Span; sapKind: IntervalKind | null; label: string }
  /** The app has an interval SAP does not have. */
  | { kind: 'extraInApp'; range: Span; appKind: IntervalKind }
  /** The same stamping with other start or end time. */
  | { kind: 'times'; sap: Span; app: Span }
  /** Same times, other kind (home office, business trip, doctor's visit, flextime). */
  | { kind: 'intervalKind'; range: Span; sapKind: IntervalKind; appKind: IntervalKind }

export type DayDiff =
  | IntervalDiff
  /** SAP has stampings, the app has no clock times on this day. */
  | { kind: 'missingTimes'; ranges: Span[] }
  /** The app has clock times, SAP has none on this day. */
  | { kind: 'notInSap'; ranges: Span[] }
  /** SAP shows figures for a day the app has nothing for. */
  | { kind: 'emptyInApp' }
  | { kind: 'dayKind'; sap: DayKindName; app: DayKindName; sapLabel?: string }
  /**
   * The credited time differs. `reason`: why SAP credited differently, found by
   * the rule variants (`rules/creditReason.ts`); only on a day whose clock
   * times agree and that has no taken-over value. `manualMin`: minutes the
   * owner credited by hand on this day (part of appHc), so the row can say so.
   */
  | { kind: 'credited'; appHc: Hc; sapHc: Hc; reason?: CreditReason; manualMin?: Minutes }
  | { kind: 'flextime'; appHc: Hc; sapHc: Hc; transferHc: Hc }
  | { kind: 'target'; appHc: Hc; sapHc: Hc }
  /** SAP reduced the flextime by its core-time violation of that day. */
  | { kind: 'coreTime'; hc: Hc }

/** The new kind of one interval (same start and end in SAP and TimeLedger). */
export interface KindChange {
  start: ClockMinutes
  end: ClockMinutes | null
  kind: IntervalKind
}

/** A fix the user can choose for a day. */
export type DayFix =
  | { kind: 'takeTimes'; intervals: TimeInterval[] }
  /** Stores workedOverrideHc so the app credits what SAP credits. */
  | {
      kind: 'takeValue'
      workedHc: Hc
      /** SAP's core-time violation, kept with the value when it explains the gap. */
      coreTimeHc?: Hc
    }
  /** Only the kind differs (same times, same credited time): change only the kinds. */
  | { kind: 'takeKinds'; changes: KindChange[] }
  /** SAP shows a whole-day absence, TimeLedger none or another one (and no clock times). */
  | { kind: 'takeAbsence'; type: AbsenceType }

/** Why a differing day has no fix (the screen explains it). */
export type NoFixReason =
  'absenceConflict' | 'noStampings' | 'negative' | 'dayKind' | 'target' | 'coreTime' | 'openDay'

export interface DayCheck {
  date: IsoDate
  differs: boolean
  sap: StatementDay | null
  diffs: DayDiff[]
  /** The figure the row shows: credited time, or the flextime change when only that differs. */
  figure: { kind: 'credited' | 'flextime'; appHc: Hc; sapHc: Hc | null }
  fix: DayFix | null
  noFix?: NoFixReason
  /** A core-time violation SAP lists for this day. */
  coreViolationHc: Hc
  /**
   * Time cut off by the frame time on both sides (SAP null without an
   * "Ist.o.pRZ" value); null on a day with a taken-over value (settled).
   */
  frameCut: { appHc: Hc; sapHc: Hc | null } | null
  /**
   * A day with time credited by hand that SAP credits the same: the worked
   * hours SAP's value gives. The check stores it as SAP's value right away,
   * without a click (the hand credit is confirmed).
   */
  confirmsManual?: { workedHc: Hc }
}

export interface DateSpan {
  from: IsoDate
  to: IsoDate
  count: number
}

export interface BalancePair {
  appHc: Hc | null
  sapHc: Hc | null
  differs: boolean
}

/** A flextime transfer of the statement and what TimeLedger has for it. */
export interface TransferCheck {
  transfer: StatementTransfer
  /** A month-end transfer of minus that month's payout (Settings > Flextime > Monthly payout). */
  byPayout: boolean
  /**
   * Id of a flextime correction with the same date and amount, or null. With
   * `byPayout` it counts twice (setting and correction).
   */
  correctionId: string | null
}

/** A month end the payout setting deducts, without a matching transfer in the statement. */
export interface MissingPayout {
  date: IsoDate
  /** Hours the setting takes off (positive). */
  hc: Hc
  /** Id of a correction of +hc on that date that cancels the payout, or null. */
  cancelId: string | null
}

/** What "Adjust carry-over" writes: the carry-over of one vacation year, before and after. */
export interface CarryOverFix {
  /** Calendar year the vacation year starts in (the carry-over key). */
  startYear: number
  /** First and last day of that vacation year. */
  from: IsoDate
  to: IsoDate
  oldHc: Hc
  newHc: Hc
  /** SAP's "Resturlaub" at the period end (what TimeLedger shows afterwards). */
  sapHc: Hc
}

export interface PeriodCheck {
  from: IsoDate
  to: IsoDate
  /** TimeLedger has no day stored in this period: nothing is checked. */
  noAppData: boolean
  /** Statement days before the first day stored in TimeLedger (not checked). */
  before: DateSpan | null
  /** Days with data in TimeLedger before the statement's first or after its last listed day (not checked). */
  notListed: DateSpan | null
  /** Every checked day, equal or not, by date. */
  days: DayCheck[]
  balances: { flexStart: BalancePair; flexEnd: BalancePair; vacation: BalancePair }
  /** Time cut off by the frame time over the checked days ("Gestrichene Zeit"), see frameCut.ts. */
  frameCut: BalancePair
  /** "Adjust carry-over" when the remaining vacation at the end differs (else null). */
  vacationFix: CarryOverFix | null
  transfers: TransferCheck[]
  /** Month ends where the payout setting expects a transfer SAP has not booked. */
  missingPayouts: MissingPayout[]
  coreViolations: { date: IsoDate; hc: Hc; appHint: boolean; appGapHc: Hc }[]
}
