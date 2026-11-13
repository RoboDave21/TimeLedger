/**
 * Worked, target and overtime of a calendar month for the month panel.
 * Overtime = sum of the days' flextime deltas (credited hours + absence
 * credit - target). Days without time data (future days, today before
 * clocking, a forgotten day) count 0 for the overtime, so their target is
 * left out of "Target" too: worked + absences - target = overtime, always.
 */
import type { DayComputed } from '@shared/rules'
import type { Hc } from '@shared/types'

export interface MonthTime {
  workedHc: Hc
  absenceCreditHc: Hc
  /** Target of the days that count (days with times, an absence or an override). */
  targetHc: Hc
  overtimeHc: Hc
  /** Nothing to show yet (no day of the month counts). */
  empty: boolean
}

/**
 * A day counts for the overtime when it has time data (rule 9 of the time
 * rules). Such a day either has credited hours, an absence, an override, or
 * a non-zero delta (e.g. only flextime intervals: delta = -target).
 */
export function countsForOvertime(d: DayComputed): boolean {
  return d.workedHc > 0 || d.absenceType !== undefined || d.isOverridden || d.flexDeltaHc !== 0
}

/** `days`: the calendar days of the month. */
export function monthTime(days: readonly DayComputed[]): MonthTime {
  let workedHc = 0
  let absenceCreditHc = 0
  let targetHc = 0
  let overtimeHc = 0
  let counted = 0
  for (const d of days) {
    if (!countsForOvertime(d)) continue
    counted++
    workedHc += d.workedHc
    absenceCreditHc += d.absenceCreditHc
    targetHc += d.targetHc
    overtimeHc += d.flexDeltaHc
  }
  return { workedHc, absenceCreditHc, targetHc, overtimeHc, empty: counted === 0 }
}
