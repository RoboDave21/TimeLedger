/**
 * Planning a whole-day absence for several days (a vacation week): which
 * days get it, which are skipped and what it costs. One rule for the preview
 * in the day panel and for the store action that applies it, so both always
 * agree.
 *
 * - Only working days count (target above 0): weekends and public holidays
 *   are skipped silently.
 * - A working day with clock times, worked hours taken over or project hours
 *   is skipped and named: a whole-day absence has no working time, and
 *   nothing is deleted on the way. A whole day of training counts its target
 *   as worked, so project hours fit it; clock times or taken-over hours make
 *   it skip a day.
 * - A day that already has another absence (another kind, or a part of the
 *   day) gets the new one; it is listed as replaced.
 */
import { eachDay } from '../calendar/dates'
import type { AbsenceType, AppData, DateRange, DayEntry, Hc, IsoDate } from '../types'
import { getDayEntry, makeDayContext } from './context'
import { computeDay } from './dayComputation'
import { vacationYearOf, vacationYearStart } from './vacationYear'

/** How the vacation hours of one vacation year change (new minus what those days had). */
export interface VacationYearDelta {
  /** Calendar year in which the vacation year starts (as `vacationYearOf`). */
  startYear: number
  deltaHc: Hc
}

export interface AbsenceRangePlan {
  /** Working days that get the absence, in date order. */
  days: IsoDate[]
  /** Working days left out because clock times, taken-over hours or project hours are entered there. */
  skipped: IsoDate[]
  /** Days of `days` that had another absence before (another kind or a part of the day). */
  replaced: IsoDate[]
  /** Hours the absence covers on `days` (the sum of their targets). */
  hc: Hc
  /**
   * Change of the vacation hours per vacation year the range touches (new
   * minus what those days already had as vacation), in date order, for
   * "remaining afterwards". A range across the start of the vacation year
   * (1 September) has two entries; only vacation years with a working day.
   */
  vacationYears: VacationYearDelta[]
}

/**
 * The day has work that a whole-day absence would contradict: clock times,
 * worked hours taken over (old workbook, time statement) or project hours.
 * For a whole day of training (`type`) not the project hours: its hours are
 * worked and can stay on projects.
 */
export function hasWorkEntries(entry: DayEntry | undefined, type?: AbsenceType): boolean {
  if (!entry) return false
  if (entry.intervals.length > 0 || entry.workedOverrideHc !== undefined) return true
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
  const yearStart = vacationYearStart(data.settings.vacation)
  const plan: AbsenceRangePlan = { days: [], skipped: [], replaced: [], hc: 0, vacationYears: [] }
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
    const startYear = vacationYearOf(date, yearStart)
    let year = plan.vacationYears.at(-1)
    if (year?.startYear !== startYear) plan.vacationYears.push((year = { startYear, deltaHc: 0 }))
    const oldVacationHc = entry ? computeDay(date, entry, ctx).vacationHc : 0
    year.deltaHc += (type === 'vacation' ? targetHc : 0) - oldVacationHc
  }
  return plan
}
