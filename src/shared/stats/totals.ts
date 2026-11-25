import { bookedIndex, bookedOnDate } from '../booking/booked'
import { periodTotalsOf } from '../booking/periodTotals'
import { eachDay } from '../calendar/dates'
import { getDayEntry, weekAllocationsInRange } from '../rules/context'
import { computeRange } from '../rules/range'
import type { AppData, DateRange, Hc, IsoDate } from '../types'
import { addAllocationList, byCategoryTotals, orderedCategoryIds } from './allocationTotals'
import { timeFigures, type TimeFigures } from './timeFigures'

/**
 * Totals of a date range for the statistics screen. Week-level allocations
 * count on their segment start date. See docs/features/statistics-logic.md.
 */

export interface RangeSummary {
  range: DateRange
  /** "Worked" (without doctor's visits) of all days */
  workedHc: Hc
  /** credited by the time rules (incl. doctor's visits) of all days */
  creditedHc: Hc
  /** schedule target (0 on holidays) of days <= today */
  targetHc: Hc
  /** the owner's Worked / Target / Absence / Overtime (days with time data) */
  time: TimeFigures
  flexDeltaHc: Hc
  /** day allocations + week-level allocations dated in the range */
  allocatedHc: Hc
  /** rest per week segment of days <= today (see booking/periodTotals.ts) */
  unassignedHc: Hc
  vacationHc: Hc
  /** days with an absence of that type on a day with a target (partial absences count as 1) */
  vacationDays: number
  sickDays: number
  flextimeDays: number
  /** holidays that fall on a scheduled working day */
  holidayCount: number
  /** days with worked hours > 0 */
  workedDays: number
  homeOfficeDays: number
  /** days with a business trip or passive travel interval */
  businessTripDays: number
  /** days with a training interval or a whole day of training */
  trainingDays: number
  /** working days of short-time work (whole day) */
  shortTimeDays: number
  bookedHc: Hc
  /** descending by hours */
  byProject: { projectId: string; hc: Hc }[]
  /** in category order; only categories with hours */
  byCategory: { categoryId: string; hc: Hc }[]
}

export function summarizeRange(data: AppData, range: DateRange, today: IsoDate): RangeSummary {
  const days = computeRange(data, range, today)
  const totals = periodTotalsOf(data, range, days, today)
  const s: RangeSummary = {
    range,
    workedHc: totals.workedHc,
    creditedHc: 0,
    targetHc: 0,
    time: timeFigures(days),
    flexDeltaHc: 0,
    allocatedHc: totals.allocatedHc,
    unassignedHc: totals.unassignedHc,
    vacationHc: 0,
    vacationDays: 0,
    sickDays: 0,
    flextimeDays: 0,
    holidayCount: 0,
    workedDays: 0,
    homeOfficeDays: 0,
    businessTripDays: 0,
    trainingDays: 0,
    shortTimeDays: 0,
    bookedHc: 0,
    byProject: [],
    byCategory: []
  }
  for (const d of days) {
    s.creditedHc += d.workedHc
    s.flexDeltaHc += d.flexDeltaHc
    s.vacationHc += d.vacationHc
    if (d.date <= today) s.targetHc += d.targetHc
    if (d.holiday && d.scheduleHc > 0) s.holidayCount++
    if (d.workOnlyHc > 0) s.workedDays++
    if (d.homeOffice) s.homeOfficeDays++
    if (d.businessTrip) s.businessTripDays++
    if (d.training) s.trainingDays++
    if (d.targetHc > 0) {
      // A vacation / sick interval makes it a vacation / sick day, like a partial absence.
      if (d.absenceType === 'vacation' || d.absenceByKind.vacation > 0) s.vacationDays++
      if (d.absenceType === 'sick' || d.absenceByKind.sick > 0) s.sickDays++
      if (d.absenceType === 'flextime') s.flextimeDays++
      if (d.absenceType === 'shortTime') s.shortTimeDays++
    }
  }

  const index = bookedIndex(data.bookings)
  const perProject = new Map<string, Hc>()
  for (const date of eachDay(range)) {
    addAllocationList(perProject, getDayEntry(data, date)?.allocations)
    for (const hc of bookedOnDate(index, date).values()) s.bookedHc += hc
    for (const hc of bookedOnDate(index, date, 'week').values()) s.bookedHc += hc
  }
  for (const w of weekAllocationsInRange(data, range.from, range.to)) {
    addAllocationList(perProject, w.allocations)
  }
  s.byProject = [...perProject]
    .map(([projectId, hc]) => ({ projectId, hc }))
    .sort((a, b) => b.hc - a.hc || a.projectId.localeCompare(b.projectId))
  const cats = byCategoryTotals(data, perProject)
  s.byCategory = orderedCategoryIds(data, cats)
    .filter((id) => cats.has(id))
    .map((categoryId) => ({ categoryId, hc: cats.get(categoryId) ?? 0 }))
  return s
}
