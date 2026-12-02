import type {
  AbsenceType,
  ClockRange,
  Hc,
  Holiday,
  IsoDate,
  Minutes,
  WeekdayIndex,
  WorkedOverrideSource
} from '../types'
import type { AbsenceByKind } from './absenceFigures'
import type { RuleMinutes } from './manualCredit'

/** What the day rules compute for one calendar day (`computeDay`). See docs/features/time-rules.md. */

export type DayIssue =
  'openInterval' | 'overlap' | 'overAllocated' | 'unassigned' | 'noData' | 'invalidInterval'

export interface DayComputed {
  date: IsoDate
  weekday: WeekdayIndex
  isWeekend: boolean
  holiday?: Holiday
  /** settings.targetHcByWeekday[weekday] */
  scheduleHc: Hc
  /** scheduleHc, but 0 on holidays */
  targetHc: Hc
  /** credited-kind interval minutes after frame clipping */
  grossMin: Minutes
  /** minutes lost to frame clipping */
  frameCutMin: Minutes
  /** the pieces cut off by the frame (before its start, after its end), sorted */
  frameCutPieces: ClockRange[]
  /**
   * "Uncredited time": frameCutMin less what was credited by hand
   * (manualCreditByRule), and 0 with a taken-over value (workedOverrideHc) -
   * such a day counts as settled with the time system.
   */
  uncreditedMin: Minutes
  breakTakenMin: Minutes
  breakDeductMin: Minutes
  /** result of the rules (clocked work, plus a whole day of training) */
  ruleWorkedHc: Hc
  /** what each rule took: before the frame start, after the frame end, the break deduction */
  ruleTakenMin: RuleMinutes
  /** minutes credited by hand per rule (capped at ruleTakenMin); all 0 with a taken-over value */
  manualCreditByRule: RuleMinutes
  /** sum of manualCreditByRule */
  manualCreditMin: Minutes
  /** what the manual credit adds to ruleWorkedHc (0 without one or with a taken-over value) */
  manualCreditHc: Hc
  /** hours a whole day of training counts as worked (its target), else 0 */
  trainingDayHc: Hc
  /** entry.workedOverrideHc ?? ruleWorkedHc + manualCreditHc */
  workedHc: Hc
  isOverridden: boolean
  /** Where the taken-over value came from (only when isOverridden and known). */
  overrideSource?: WorkedOverrideSource
  absenceType?: AbsenceType
  /** hours credited toward the target by the absence and by vacation / sick intervals */
  absenceCreditHc: Hc
  /** vacation entitlement consumed (vacation absence + vacation intervals) */
  vacationHc: Hc
  /** change of the flextime balance caused by this day */
  flexDeltaHc: Hc
  /** credited hours of paidAbsence intervals (doctor's visits), after frame clipping */
  doctorHc: Hc
  /** "Worked": workedHc - doctorHc, >= 0. The hours that can be assigned to projects. */
  workOnlyHc: Hc
  /** hours of each absence kind (vacation, sick, flextime off, doctor, other) */
  absenceByKind: AbsenceByKind
  /** "Absence": sum of absenceByKind */
  absenceHc: Hc
  /** "Target": targetHc (schedule, 0 on holidays) - absenceHc, >= 0 */
  effectiveTargetHc: Hc
  /** "Overtime" earned: workOnlyHc - effectiveTargetHc; 0 on a day without time data */
  overtimeHc: Hc
  /** closed valid interval, absence or override (the day counts for flextime and overtime) */
  hasTimeData: boolean
  allocatedHc: Hc
  /** max(0, workOnlyHc - allocatedHc) */
  unassignedHc: Hc
  /** max(0, allocatedHc - workOnlyHc) */
  overAllocatedHc: Hc
  /** any homeoffice interval */
  homeOffice: boolean
  /** every work interval is home office: the whole day worked from home (display only) */
  homeOfficeOnly: boolean
  /** any business trip or passive travel interval */
  businessTrip: boolean
  /** any training interval, or a whole day of training */
  training: boolean
  /** parts of the core time no clocked interval covers (information only, see coreTime.ts) */
  coreGaps: ClockRange[]
  /** any interval, absence, override or allocation */
  hasData: boolean
  issues: DayIssue[]
}
