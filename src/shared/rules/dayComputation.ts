import { isWeekend, weekdayIndex } from '../calendar/dates'
import type {
  AbsenceType,
  ClockRange,
  DayEntry,
  Hc,
  Holiday,
  IsoDate,
  Minutes,
  WeekdayIndex,
  WorkedOverrideSource
} from '../types'
import { minutesToHc } from '../util/hc'
import { absenceByKind, sumAbsence, type AbsenceByKind } from './absenceFigures'
import type { DayContext } from './context'
import { coreTimeGaps } from './coreTime'
import { analyzeIntervals } from './intervals'

/**
 * The core day rules: credited hours, target, absence credit, flextime delta
 * and allocation state of one calendar day, plus the owner's four figures
 * (Worked, Target, Absence, Overtime). See docs/features/time-rules.md.
 */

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
   * "Uncredited time": frameCutMin, but 0 when worked hours were entered by
   * hand (workedOverrideHc) - such a day counts as settled with the time system.
   */
  uncreditedMin: Minutes
  breakTakenMin: Minutes
  breakDeductMin: Minutes
  /** result of the rules (clocked work, plus a whole day of training) */
  ruleWorkedHc: Hc
  /** hours a whole day of training counts as worked (its target), else 0 */
  trainingDayHc: Hc
  /** entry.workedOverrideHc ?? ruleWorkedHc */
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

/**
 * Absences that fill the target without costing flextime. Flextime off and
 * short-time work do not (the balance drops by the day's target); a whole day
 * of training counts as worked instead.
 */
const FILLS_TARGET: ReadonlySet<AbsenceType> = new Set(['vacation', 'sick', 'otherPaid'])

export function computeDay(
  date: IsoDate,
  entry: DayEntry | undefined,
  ctx: DayContext
): DayComputed {
  const { settings } = ctx
  const weekday = weekdayIndex(date)
  const holiday = ctx.holidays.get(date)
  const scheduleHc = settings.targetHcByWeekday[weekday] ?? 0
  const targetHc = holiday ? 0 : scheduleHc

  const intervals = entry?.intervals ?? []
  const minBreak = settings.timeRules.minBreakByWeekday[weekday] ?? 0
  const iv = analyzeIntervals(intervals, settings.timeRules, minBreak)
  const issues: DayIssue[] = [...iv.issues]

  // Rule 8: absences cover the target (full day) or a given number of hours;
  // vacation / sick intervals add their hours exactly like a partial absence.
  // A whole day of training is no absence: its hours count as worked (rule 6).
  const absence = entry?.absence
  const coveredHc = absence ? (absence.hc ?? targetHc) : 0
  const trainingDayHc = absence?.type === 'training' ? coveredHc : 0

  const ruleWorkedHc = minutesToHc(iv.grossMin - iv.breakDeductMin) + trainingDayHc
  const override = entry?.workedOverrideHc
  const isOverridden = override !== undefined
  const workedHc = override ?? ruleWorkedHc

  const intervalAbsence = {
    vacation: minutesToHc(iv.vacationMin),
    sick: minutesToHc(iv.sickMin)
  }
  const absenceCreditHc =
    (absence && FILLS_TARGET.has(absence.type) ? coveredHc : 0) +
    intervalAbsence.vacation +
    intervalAbsence.sick
  const vacationHc = (absence?.type === 'vacation' ? coveredHc : 0) + intervalAbsence.vacation

  // Rule 9: days without any time data do not move the balance.
  const hasTimeData = iv.validCount > 0 || absence !== undefined || isOverridden
  const flexDeltaHc = hasTimeData ? workedHc + absenceCreditHc - targetHc : 0
  if (!hasTimeData && !holiday && targetHc > 0 && date < ctx.today) issues.push('noData')

  // Rule 11: the owner's figures. Doctor's visits count as absence, not as work.
  const doctorHc = minutesToHc(iv.paidAbsenceMin)
  const workOnlyHc = Math.max(0, workedHc - doctorHc)
  const byKind = absenceByKind(absence, targetHc, iv.flextimeMin, doctorHc, intervalAbsence)
  const absenceHc = sumAbsence(byKind)
  const effectiveTargetHc = Math.max(0, targetHc - absenceHc)
  const overtimeHc = hasTimeData ? workOnlyHc - effectiveTargetHc : 0

  // Rule 10: allocation state (only "Worked" hours can go to projects).
  const allocations = entry?.allocations ?? []
  let allocatedHc = 0
  for (const a of allocations) allocatedHc += a.hc
  const unassignedHc = Math.max(0, workOnlyHc - allocatedHc)
  const overAllocatedHc = Math.max(0, allocatedHc - workOnlyHc)
  if (unassignedHc > 0 && date <= ctx.today) issues.push('unassigned')
  if (overAllocatedHc > 0) issues.push('overAllocated')

  return {
    date,
    weekday,
    isWeekend: isWeekend(date),
    ...(holiday ? { holiday } : {}),
    scheduleHc,
    targetHc,
    grossMin: iv.grossMin,
    frameCutMin: iv.frameCutMin,
    frameCutPieces: iv.frameCutPieces,
    uncreditedMin: isOverridden ? 0 : iv.frameCutMin,
    breakTakenMin: iv.breakTakenMin,
    breakDeductMin: iv.breakDeductMin,
    ruleWorkedHc,
    trainingDayHc,
    workedHc,
    isOverridden,
    ...(isOverridden && entry?.workedOverrideSource
      ? { overrideSource: entry.workedOverrideSource }
      : {}),
    ...(absence ? { absenceType: absence.type } : {}),
    absenceCreditHc,
    vacationHc,
    flexDeltaHc,
    doctorHc,
    workOnlyHc,
    absenceByKind: byKind,
    absenceHc,
    effectiveTargetHc,
    overtimeHc,
    hasTimeData,
    allocatedHc,
    unassignedHc,
    overAllocatedHc,
    homeOffice: iv.homeOffice,
    homeOfficeOnly: iv.homeOfficeOnly,
    businessTrip: iv.businessTrip,
    training: iv.training || absence?.type === 'training',
    coreGaps: coreTimeGaps({
      entry,
      windows: settings.timeRules.coreTimeByWeekday[weekday] ?? [],
      targetHc
    }),
    hasData:
      intervals.length > 0 || absence !== undefined || isOverridden || allocations.length > 0,
    issues
  }
}
