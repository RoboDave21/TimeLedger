import type { AbsenceType, Hc, IsoDate, MonthDay, StatementLabelKind } from '../../types'
import type { LateReprint } from './source'
import type {
  FlexCorrectionReason,
  FlexMonthStep,
  RuleDifference,
  SkipReason,
  VacationYearPlan
} from './types'

/**
 * What the import screen shows before anything is written (sketches s2a /
 * s2b of docs/design/old-years-import): per year and per month the counts,
 * the days that differ from the rules with their reasons, the flextime step
 * of each month and the vacation entitlement per September; totals and the
 * changes of the settings. Data only - the screen words it.
 */

export interface DayCounts {
  /** Days that get clock times from SAP. */
  timesDays: number
  /** Whole days by the absence written (vacation, sick, flextime off, short-time work, training, other). */
  absenceDays: Partial<Record<AbsenceType, number>>
  /** Days already in TimeLedger (or in its own flextime period): only compared. */
  existingDays: number
  /** ... of which differ from SAP. */
  existingDiffer: number
  skipped: Record<SkipReason, number>
  /** Imported days where SAP credits differently from the rules (they keep SAP's value). */
  ruleDiffDays: number
  /**
   * Imported days with a business-trip / passive-travel / training stamping.
   * businessTrip counts every day on a business trip, days with only passive
   * travel included (the app shows passive travel as a business trip);
   * passiveTravel counts the days with a passive-travel stamping.
   */
  labelDays: Record<StatementLabelKind, number>
}

/**
 * imported: every listed day is filled from SAP; existing: every day is
 * already in TimeLedger; mixed: both; missing: no statement for the month.
 */
export type MonthState = 'imported' | 'existing' | 'mixed' | 'missing'

export interface MonthPreview extends DayCounts {
  /** "YYYY-MM" */
  month: string
  state: MonthState
  /** The month is in several files (the later print is used). */
  duplicate: boolean
  /** Days with SAP's value and why SAP credits them differently. */
  ruleDiffs: RuleDifference[]
  /** The flextime chain at this month's end (null: outside the imported flextime chain). */
  flex: FlexMonthStep | null
  /** The vacation year starting in this month (each September). */
  vacationYear: VacationYearPlan | null
}

export interface YearPreview extends DayCounts {
  /** "2019" */
  year: string
  months: MonthPreview[]
}

export interface SapImportPreview {
  fileCount: number
  firstMonth: string | null
  lastMonth: string | null
  years: YearPreview[]
  totals: DayCounts
  /** Days the import writes (clock times + whole days). */
  daysToWrite: number
  missingMonths: string[]
  /** Months ("YYYY-MM") whose period was in several files. */
  duplicateMonths: string[]
  /** The flextime start, before and after (null: unchanged). */
  flextimeStart: {
    old: { date: IsoDate; balanceHc: Hc }
    new: { date: IsoDate; balanceHc: Hc }
  } | null
  /** New flextime corrections per reason. */
  flexCorrections: Record<FlexCorrectionReason, number>
  /** The amounts of the payout rows after the import, in order (e.g. 15, 20, 25, 10 h). */
  payoutAmounts: Hc[]
  /** Months without payout after the import. */
  payoutSkips: number
  /** "Angleich an bisherigen Startwert" (0 = SAP's chain meets the old start balance). */
  junctionHc: Hc
  holidays: {
    added: number
    removed: number
    /**
     * The removed days: company days (24 / 31 Dec) or holidays the user added
     * where SAP shows a working day (stampings, or vacation with a target).
     * A statutory holiday is never removed.
     */
    removedDates: IsoDate[]
    yearsWritten: number
  }
  vacation: {
    yearStartChange: { old: MonthDay; new: MonthDay } | null
    entitlementHc: Hc
    /** Years whose carry-over is set. */
    yearsSet: number
    /** Extra credits "laut SAP" (count and hours). */
    extraCount: number
    extraHc: Hc
    /** Years that keep their values (TimeLedger data) but differ from SAP somewhere. */
    protectedWithDifferences: number
    /**
     * Years where SAP granted less than the setting's entitlement on 1 September
     * (rest forfeited or another entitlement); more is an extra credit (above).
     */
    otherEntitlementYears: number[]
    /**
     * Late reprints whose "Resturlaub 0,00" counts as unknown: the remaining
     * vacation comes from the prints made back then, where there are any.
     */
    lateReprints: LateReprint[]
  }
}
