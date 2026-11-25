/**
 * Planning a whole-day absence for several days (a vacation week): which
 * days get it, which are skipped and what it costs. One rule for the preview
 * in the day panel and for the store action that applies it, so both always
 * agree.
 *
 * - Only working days count (target above 0): weekends and public holidays
 *   are skipped silently.
 * - A working day with clock times or project hours is skipped and named: a
 *   whole-day absence has no working time, and nothing is deleted on the way.
 *   A whole day of training counts its target as worked, so project hours fit
 *   it; only clock times make it skip a day.
 * - A day that already has another absence (another kind, or a part of the
 *   day) gets the new one; it is listed as replaced.
 */
import { eachDay } from '../calendar/dates'
import type { AbsenceType, AppData, DateRange, DayEntry, Hc, IsoDate } from '../types'
import { getDayEntry, makeDayContext } from './context'
import { computeDay } from './dayComputation'

export interface AbsenceRangePlan {
  /** Working days that get the absence, in date order. */
  days: IsoDate[]
  /** Working days left out because clock times or project hours are entered there. */
  skipped: IsoDate[]
  /** Days of `days` that had another absence before (another kind or a part of the day). */
  replaced: IsoDate[]
  /** Hours the absence covers on `days` (the sum of their targets). */
  hc: Hc
  /**
   * Change of the vacation hours of the year of the range start (new minus
   * what those days already had as vacation), for "remaining afterwards".
   */
  vacationDeltaHc: Hc
}

/**
 * The day has work that a whole-day absence would contradict: clock times or
 * project hours. For a whole day of training (`type`) only clock times: its
 * hours are worked and can stay on projects.
 */
export function hasWorkEntries(entry: DayEntry | undefined, type?: AbsenceType): boolean {
  if (!entry) return false
  if (entry.intervals.length > 0) return true
  return type !== 'training' && entry.allocations.length > 0
}

/** Which days of `range` a whole-day absence of `type` would be set on (see the file comment). */
export function planAbsenceRange(
  data: AppData,
  range: DateRange,
  type: AbsenceType,
  today: IsoDate
): AbsenceRangePlan {
  const ctx = makeDayContext(data, today)
  const year = range.from.slice(0, 4)
  const plan: AbsenceRangePlan = { days: [], skipped: [], replaced: [], hc: 0, vacationDeltaHc: 0 }
  for (const date of eachDay(range)) {
    const entry = getDayEntry(data, date)
    // The target depends only on weekday and holidays, not on the entry.
    const targetHc = computeDay(date, undefined, ctx).targetHc
    if (targetHc <= 0) continue
    if (hasWorkEntries(entry, type)) {
      plan.skipped.push(date)
      continue
    }
    plan.days.push(date)
    plan.hc += targetHc
    const before = entry?.absence
    if (before && (before.type !== type || before.hc !== undefined)) plan.replaced.push(date)
    if (date.slice(0, 4) === year) {
      const oldVacationHc = entry ? computeDay(date, entry, ctx).vacationHc : 0
      plan.vacationDeltaHc += (type === 'vacation' ? targetHc : 0) - oldVacationHc
    }
  }
  return plan
}
