import type { CreditReason } from '../../rules/creditReason'
import type {
  AbsenceType,
  DayEntry,
  FlextimePayout,
  Hc,
  IsoDate,
  MonthDay,
  SapMonthBalance,
  StatementLabelKind
} from '../../types'
import type { DuplicatePeriod } from '../sapHistory/types'
import type { SapImportPreview } from './previewTypes'

/**
 * The import of old years from many SAP time statements: what will be written
 * (`SapImportPlan`, applied by `applySapImport`) and what the screen shows
 * before (`SapImportPreview`). Pure data; texts come from the dictionaries.
 * See docs/features/sap-old-years-import.md.
 */

/** Why a statement day is not filled. */
export type SkipReason =
  /** "Vorläufige Einzelergebnisse": planned, not final. */
  | 'provisional'
  /** The parser warned about the day (e.g. a stamping over midnight). */
  | 'warning'
  /** A whole-day label TimeLedger does not know and SAP does not credit with its target. */
  | 'unknownLabel'
  /** No stampings and no label, but SAP shows figures (credited time or flextime). */
  | 'noLabel'

/** A day SAP credits differently from TimeLedger's rules (tolerance 0,01 h). */
export interface RuleDifference {
  date: IsoDate
  /** SAP's credited time ("Ist.Z." / "Rahmz"). */
  sapHc: Hc
  /** What TimeLedger's rules credit with SAP's stampings (worked + credited absences). */
  rulesHc: Hc
  reason: CreditReason
  /** SAP's value is kept (`workedOverrideHc`); false when that would be negative. */
  taken: boolean
}

/** What happens with one statement day. */
export type DayOutcome =
  /** Empty in TimeLedger: clock times from SAP's stampings (maybe with SAP's value). */
  | { kind: 'times'; date: IsoDate; entry: DayEntry; labels: StatementLabelKind[] }
  /**
   * Empty in TimeLedger: a whole-day absence (or a whole day of training). An
   * "other paid absence" names SAP's label in full words ("Präsenz-/Zivildienst"),
   * stored as the day's note `SapImportTexts.sapLabelNote`.
   */
  | { kind: 'absence'; date: IsoDate; entry: DayEntry; type: AbsenceType; sapLabel?: string }
  /** Nothing to write: a free weekend day or a public holiday. */
  | { kind: 'free'; date: IsoDate }
  /**
   * Already in TimeLedger (any data), or inside TimeLedger's own flextime
   * period: never changed, only compared.
   */
  | { kind: 'existing'; date: IsoDate; differs: boolean }
  | { kind: 'skipped'; date: IsoDate; reason: SkipReason; label?: string }

/** Public holidays of one year, as SAP has them (changes against the stored or built-in list). */
export interface HolidayChange {
  year: number
  /** The year has no stored list yet: the built-in calendar is written with the changes. */
  newYear: boolean
  /** SAP shows a public holiday the list does not have (with SAP's day label). */
  add: { date: IsoDate; label: string }[]
  /**
   * The list has a holiday on a day SAP shows as a normal working day (a
   * target, no holiday): only company days (24 / 31 Dec) or holidays the user
   * added - a statutory Austrian holiday is never removed.
   */
  remove: IsoDate[]
}

export type FlexCorrectionReason =
  /** "Zurücksetzen auf 40 h": SAP's balance after it is 40,00 h. */
  | 'resetTo40'
  /** "<Monat> fehlt": no statement for these months; SAP's next start explains them. */
  | 'missingMonth'
  /** "Nachberechnung laut SAP": SAP starts a month differently than TimeLedger ends the one before. */
  | 'recalculation'
  /** A transfer SAP prints ("Umbuchung") that is no monthly payout (its text kept). */
  | 'transfer'
  /** "Angleich an bisherigen Startwert": SAP's chain meets TimeLedger's old start balance. */
  | 'junction'

export interface FlexCorrectionPlan {
  date: IsoDate
  hc: Hc
  reason: FlexCorrectionReason
  /** missingMonth: the months ("YYYY-MM") without a statement. */
  months?: string[]
  /** transfer: SAP's text ("Umbuchung: GLZ-Saldo"). */
  text?: string
}

/** One month of the flextime chain, as it will be after the import. */
export interface FlexMonthStep {
  month: string
  /** Hours paid out at its end by the monthly payout rows (0 = none). */
  payoutHc: Hc
  /** The month is in "months without payout". */
  skipped: boolean
  /** New corrections dated in the month. */
  corrections: FlexCorrectionPlan[]
  /** SAP's balances (null = not in the files). */
  sapStartHc: Hc | null
  sapEndHc: Hc | null
  /** TimeLedger's balance at the month end after the import (payout included). */
  appEndHc: Hc
}

export interface FlextimePlan {
  old: { startDate: IsoDate; startBalanceHc: Hc }
  /** New start date (first imported period) and balance (its "GLZ-Saldo Vorperiode"). */
  startDate: IsoDate
  startBalanceHc: Hc
  /** All payout rows and months without payout after the import (old ones from the junction on kept). */
  payouts: FlextimePayout[]
  payoutSkips: string[]
  corrections: FlexCorrectionPlan[]
  months: FlexMonthStep[]
  /**
   * First date whose balance must stay as it was (the old start date), or
   * null when TimeLedger had nothing there to keep.
   */
  protectedFrom: IsoDate | null
  /** SAP's balance at the end of the day before `protectedFrom` (null = not in the files). */
  sapAtJunctionHc: Hc | null
}

export interface VacationYearPlan {
  startYear: number
  from: IsoDate
  to: IsoDate
  /**
   * set: carry-over (and maybe an extra credit) written; protected: the year
   * already has TimeLedger days or a stored carry-over - only compared;
   * noValue: SAP prints no remaining vacation in this year.
   */
  status: 'set' | 'protected' | 'noValue'
  oldCarryOverHc: Hc | null
  /** The carry-over after the import (status 'set'). */
  carryOverHc: Hc | null
  /** SAP's credit beyond the entitlement on the year's first day ("laut SAP"); 0 = none. */
  extraHc: Hc
  /** What SAP granted at the year start (rise against the day before), when both months are in the files. */
  grantedHc: Hc | null
  /** Month ends where TimeLedger's remaining vacation (after the import) differs from SAP's. */
  differences: { month: string; appHc: Hc; sapHc: Hc }[]
}

export interface VacationPlan {
  /** The change of the vacation year start the user confirmed (`chosenStart`), or null. */
  yearStart: { old: MonthDay; new: MonthDay } | null
  /**
   * The start SAP's figures suggest (`suggestedYearStart`) when it differs
   * from the user's setting - shown in the preview, applied only when confirmed.
   */
  suggestedStart: MonthDay | null
  entitlementHc: Hc
  years: VacationYearPlan[]
  /** Vacation corrections "laut SAP" (one per year with an extra credit). */
  corrections: { date: IsoDate; hc: Hc; startYear: number }[]
}

export interface SapImportPlan {
  /** One outcome per statement day of the kept prints, by date. */
  days: DayOutcome[]
  ruleDifferences: RuleDifference[]
  holidays: HolidayChange[]
  /** null: no imported period lies before TimeLedger's own flextime period. */
  flextime: FlextimePlan | null
  vacation: VacationPlan
  /** SAP's balances of every kept period (also the months already in TimeLedger). */
  balances: SapMonthBalance[]
  /** Months ("YYYY-MM") between the first and last statement without one. */
  missingMonths: string[]
  /** Periods in several files: the later print is used. */
  duplicates: DuplicatePeriod[]
  preview: SapImportPreview
}

/**
 * Texts of what the import stores (correction notes, names of holidays SAP
 * adds). The caller passes them from the dictionaries (`useT()`), so the
 * shared logic stays free of user-visible text.
 */
export interface SapImportTexts {
  flexNote: (c: FlexCorrectionPlan) => string
  /** Note of a vacation correction for SAP's extra credit ("laut SAP"). */
  vacationExtraNote: (startYear: number) => string
  /** Name of a public holiday SAP has and the list does not. */
  holidayName: (date: IsoDate, sapLabel: string) => string
  /** Note of a whole day of "other paid absence" with SAP's label ("SAP: Präsenz-/Zivildienst"). */
  sapLabelNote: (label: string) => string
}
