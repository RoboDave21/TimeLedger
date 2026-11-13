import { addAbsence, NO_ABSENCE, type AbsenceByKind } from '../rules/absenceFigures'
import type { DayComputed } from '../rules/dayComputation'
import type { Hc } from '../types'

/**
 * The owner's four figures summed over a set of days (a week segment, a
 * month, any range): Worked, Target, Absence (with the per-kind breakdown)
 * and Overtime. Only days with time data count for the target, like for the
 * overtime, so Worked - Target = Overtime always adds up. See
 * docs/features/time-rules.md ("Worked, Target, Absence, Overtime").
 */

export interface TimeFigures {
  /** Sum of workOnlyHc (worked without doctor's visits). */
  workedHc: Hc
  /** Sum of effectiveTargetHc of the days with time data. */
  targetHc: Hc
  /** Sum of absenceHc. */
  absenceHc: Hc
  absenceByKind: AbsenceByKind
  /** Sum of overtimeHc (= workedHc - targetHc). */
  overtimeHc: Hc
  /** Days with time data (0 = nothing to show yet). */
  countedDays: number
}

export function timeFigures(days: readonly DayComputed[]): TimeFigures {
  let workedHc = 0
  let targetHc = 0
  let absenceHc = 0
  let absenceByKind: AbsenceByKind = { ...NO_ABSENCE }
  let overtimeHc = 0
  let countedDays = 0
  for (const d of days) {
    workedHc += d.workOnlyHc
    overtimeHc += d.overtimeHc
    if (d.absenceHc > 0) {
      absenceHc += d.absenceHc
      absenceByKind = addAbsence(absenceByKind, d.absenceByKind)
    }
    if (!d.hasTimeData) continue
    countedDays++
    targetHc += d.effectiveTargetHc
  }
  return { workedHc, targetHc, absenceHc, absenceByKind, overtimeHc, countedDays }
}

/** Sum of several TimeFigures (e.g. the segments of a month). */
export function addTimeFigures(list: readonly TimeFigures[]): TimeFigures {
  let sum: TimeFigures = {
    workedHc: 0,
    targetHc: 0,
    absenceHc: 0,
    absenceByKind: { ...NO_ABSENCE },
    overtimeHc: 0,
    countedDays: 0
  }
  for (const t of list) {
    sum = {
      workedHc: sum.workedHc + t.workedHc,
      targetHc: sum.targetHc + t.targetHc,
      absenceHc: sum.absenceHc + t.absenceHc,
      absenceByKind: addAbsence(sum.absenceByKind, t.absenceByKind),
      overtimeHc: sum.overtimeHc + t.overtimeHc,
      countedDays: sum.countedDays + t.countedDays
    }
  }
  return sum
}
