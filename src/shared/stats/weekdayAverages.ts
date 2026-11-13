import type { DayComputed } from '../rules/dayComputation'
import type { Hc, WeekdayIndex } from '../types'

/**
 * "A typical week": the average worked hours per weekday, next to the
 * schedule of that weekday. Only normal working days count - days with
 * worked hours, no absence (vacation, sick, flextime off, doctor's visit)
 * and no public holiday - so a half day of vacation does not pull the
 * average down. Saturday and Sunday appear only when they have a schedule
 * or counted days.
 */

export interface WeekdayAverage {
  weekday: WeekdayIndex
  /** Normal working days of this weekday that were counted. */
  days: number
  /** Sum of their worked hours. */
  workedHc: Hc
  /** workedHc / days, rounded to whole Hc; 0 without days. */
  averageHc: Hc
  /** The schedule of this weekday (settings). */
  scheduleHc: Hc
}

export function weekdayAverages(
  days: readonly DayComputed[],
  scheduleByWeekday: readonly Hc[]
): WeekdayAverage[] {
  const rows: WeekdayAverage[] = [0, 1, 2, 3, 4, 5, 6].map((i) => ({
    weekday: i as WeekdayIndex,
    days: 0,
    workedHc: 0,
    averageHc: 0,
    scheduleHc: scheduleByWeekday[i] ?? 0
  }))
  for (const d of days) {
    if (d.workOnlyHc <= 0 || d.absenceHc > 0 || d.holiday) continue
    const row = rows[d.weekday]
    row.days++
    row.workedHc += d.workOnlyHc
  }
  for (const row of rows) row.averageHc = row.days > 0 ? Math.round(row.workedHc / row.days) : 0
  return rows.filter((r) => r.weekday < 5 || r.scheduleHc > 0 || r.days > 0)
}
