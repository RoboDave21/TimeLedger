import { isWeekend, weekdayIndex } from '../calendar/dates'
import type { AbsenceType, DayEntry, Hc, Holiday, IsoDate, Minutes, WeekdayIndex } from '../types'
import { minutesToHc } from '../util/hc'
import type { DayContext } from './context'
import { analyzeIntervals } from './intervals'

/**
 * The core day rules: credited hours, target, absence credit, flextime delta
 * and allocation state of one calendar day. See docs/features/time-rules.md.
 */

export type DayIssue =
  | 'openInterval'
  | 'overlap'
  | 'overAllocated'
  | 'unassigned'
  | 'noData'
  | 'invalidInterval'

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
  breakTakenMin: Minutes
  breakDeductMin: Minutes
  /** result of the rules */
  ruleWorkedHc: Hc
  /** entry.workedOverrideHc ?? ruleWorkedHc */
  workedHc: Hc
  isOverridden: boolean
  absenceType?: AbsenceType
  /** hours credited toward the target by the absence */
  absenceCreditHc: Hc
  /** vacation entitlement consumed */
  vacationHc: Hc
  /** change of the flextime balance caused by this day */
  flexDeltaHc: Hc
  allocatedHc: Hc
  /** >= 0 */
  unassignedHc: Hc
  /** >= 0 */
  overAllocatedHc: Hc
  /** any homeoffice interval */
  homeOffice: boolean
  /** any interval, absence, override or allocation */
  hasData: boolean
  issues: DayIssue[]
}

export function computeDay(date: IsoDate, entry: DayEntry | undefined, ctx: DayContext): DayComputed {
  const { settings } = ctx
  const weekday = weekdayIndex(date)
  const holiday = ctx.holidays.get(date)
  const scheduleHc = settings.targetHcByWeekday[weekday] ?? 0
  const targetHc = holiday ? 0 : scheduleHc

  const intervals = entry?.intervals ?? []
  const minBreak = settings.timeRules.minBreakByWeekday[weekday] ?? 0
  const iv = analyzeIntervals(intervals, settings.timeRules, minBreak)
  const issues: DayIssue[] = [...iv.issues]

  const ruleWorkedHc = minutesToHc(iv.grossMin - iv.breakDeductMin)
  const override = entry?.workedOverrideHc
  const isOverridden = override !== undefined
  const workedHc = override ?? ruleWorkedHc

  // Rule 8: absences cover the target (full day) or a given number of hours.
  const absence = entry?.absence
  const coveredHc = absence ? (absence.hc ?? targetHc) : 0
  const absenceCreditHc = absence && absence.type !== 'flextime' ? coveredHc : 0
  const vacationHc = absence?.type === 'vacation' ? coveredHc : 0

  // Rule 9: days without any time data do not move the balance.
  const hasTimeData = iv.validCount > 0 || absence !== undefined || isOverridden
  const flexDeltaHc = hasTimeData ? workedHc + absenceCreditHc - targetHc : 0
  if (!hasTimeData && !holiday && targetHc > 0 && date < ctx.today) issues.push('noData')

  // Rule 10: allocation state.
  const allocations = entry?.allocations ?? []
  let allocatedHc = 0
  for (const a of allocations) allocatedHc += a.hc
  const unassignedHc = Math.max(0, workedHc - allocatedHc)
  const overAllocatedHc = Math.max(0, allocatedHc - workedHc)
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
    breakTakenMin: iv.breakTakenMin,
    breakDeductMin: iv.breakDeductMin,
    ruleWorkedHc,
    workedHc,
    isOverridden,
    ...(absence ? { absenceType: absence.type } : {}),
    absenceCreditHc,
    vacationHc,
    flexDeltaHc,
    allocatedHc,
    unassignedHc,
    overAllocatedHc,
    homeOffice: iv.homeOffice,
    hasData: intervals.length > 0 || absence !== undefined || isOverridden || allocations.length > 0,
    issues
  }
}
