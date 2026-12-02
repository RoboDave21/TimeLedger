/**
 * Which lines the day panel's result calculation shows (pure, no texts):
 *
 *   Clocked time          11 h 10 min
 *   Outside frame time       − 13 min     only when something was cut
 *   Break                    − 30 min     only when something was deducted
 *   Credited by you          + 30 min     only with time credited by hand
 *   (Credited by the rules  10.45 h)      only with a taken-over value,
 *   (Taken from the SAP ... 5.00 h)       followed by that value, named by its source
 *   Training, whole day     8.50 h        only on a whole day of training (its target)
 *   Doctor's visit          − 1 h         only on a day with doctor's visits
 *   ─────────────────────────
 *   Worked                 10.45 h
 *
 * Stamped time and deductions are durations ("11 h 10 min"); the sums are
 * decimal hours. The stamping lines exist only on a day with clock times
 * of work (office, home office, doctor's visit) - a whole-day absence or a
 * day whose times are all vacation / sick shows "Worked" alone.
 */
import type { DayComputed } from '@shared/rules'
import type { Minutes, TimeInterval, WorkedOverrideSource } from '@shared/types'

/** Where a taken-over value came from; 'unknown' for values stored before the source was kept. */
export type TakenFrom = WorkedOverrideSource | 'unknown'

/** Picks the wording for a day's taken-over value (`day.result.taken.*` and the like). */
export function takenFrom(day: Pick<DayComputed, 'overrideSource'>): TakenFrom {
  return day.overrideSource ?? 'unknown'
}

export type CalcLine =
  | { kind: 'clocked'; min: Minutes }
  | { kind: 'outsideFrame'; min: Minutes }
  | { kind: 'break'; min: Minutes }
  | { kind: 'manual'; min: Minutes }
  | { kind: 'rules' }
  | { kind: 'taken'; from: TakenFrom }
  | { kind: 'doctor'; min: Minutes }
  | { kind: 'trainingDay' }

/** True when a line of the clocked time (and its deductions) is shown. */
export function hasClockedLine(lines: readonly CalcLine[]): boolean {
  return lines.some((l) => l.kind === 'clocked')
}

/** Vacation / sick intervals are credited absence, not clocked work. */
export function hasClockedWork(intervals: readonly TimeInterval[]): boolean {
  return intervals.some((iv) => iv.kind !== 'vacation' && iv.kind !== 'sick')
}

/**
 * Minutes of doctor's visits. `doctorHc` comes from whole minutes
 * (round(min * 100 / 60)), so the way back is exact.
 */
export function doctorMinutes(day: Pick<DayComputed, 'doctorHc'>): Minutes {
  return Math.round((day.doctorHc * 60) / 100)
}

/** The lines above "Worked", in order; empty when there is nothing to calculate. */
export function calculationLines(day: DayComputed, intervals: readonly TimeInterval[]): CalcLine[] {
  const lines: CalcLine[] = []
  if (hasClockedWork(intervals)) {
    lines.push({ kind: 'clocked', min: day.grossMin + day.frameCutMin })
    if (day.frameCutMin > 0) lines.push({ kind: 'outsideFrame', min: day.frameCutMin })
    if (day.breakDeductMin > 0) lines.push({ kind: 'break', min: day.breakDeductMin })
    if (day.manualCreditMin > 0) lines.push({ kind: 'manual', min: day.manualCreditMin })
  }
  // A whole day of training adds its target as worked (part of the rule result).
  if (day.trainingDayHc > 0) lines.push({ kind: 'trainingDay' })
  if (day.isOverridden && (lines.length > 0 || hasClockedWork(intervals)))
    lines.push({ kind: 'rules' })
  if (day.isOverridden) lines.push({ kind: 'taken', from: takenFrom(day) })
  const doctor = doctorMinutes(day)
  if (doctor > 0) lines.push({ kind: 'doctor', min: doctor })
  return lines
}
