import { isWeekend, weekdayIndex } from '../calendar/dates'
import type { AbsenceType, DayEntry, IsoDate } from '../types'
import { minutesToHc } from '../util/hc'
import { absenceByKind, sumAbsence } from './absenceFigures'
import type { DayContext } from './context'
import { coreTimeGaps } from './coreTime'
import type { DayComputed, DayIssue } from './dayComputed'
import { analyzeIntervals } from './intervals'
import { appliedCredit, NO_RULE_MINUTES, ruleTaken, sumRuleMinutes } from './manualCredit'

/**
 * The core day rules: credited hours, target, absence credit, flextime delta
 * and allocation state of one calendar day, plus the owner's four figures
 * (Worked, Target, Absence, Overtime). See docs/features/time-rules.md.
 */

export type { DayComputed, DayIssue } from './dayComputed'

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
  // Credited by hand: minutes are added before rounding, like the time system sums minutes.
  const ruleTakenMin = ruleTaken(
    iv.frameCutPieces,
    settings.timeRules.frameStart,
    iv.breakDeductMin
  )
  const manualCreditByRule = isOverridden
    ? NO_RULE_MINUTES
    : appliedCredit(entry?.manualCredit, ruleTakenMin)
  const manualCreditMin = sumRuleMinutes(manualCreditByRule)
  const manualCreditHc =
    manualCreditMin > 0
      ? minutesToHc(iv.grossMin - iv.breakDeductMin + manualCreditMin) +
        trainingDayHc -
        ruleWorkedHc
      : 0
  const workedHc = override ?? ruleWorkedHc + manualCreditHc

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
    uncreditedMin: isOverridden
      ? 0
      : iv.frameCutMin - manualCreditByRule.frameStart - manualCreditByRule.frameEnd,
    breakTakenMin: iv.breakTakenMin,
    breakDeductMin: iv.breakDeductMin,
    ruleWorkedHc,
    ruleTakenMin,
    manualCreditByRule,
    manualCreditMin,
    manualCreditHc,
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
