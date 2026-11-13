import { eachDay } from '../calendar/dates'
import { bookedIndex, bookedOnDate } from '../booking/booked'
import { getDayEntry } from '../rules/context'
import { computeRange } from '../rules/range'
import type { AppData, DateRange, Hc, IsoDate } from '../types'
import { addAllocations, byCategoryTotals, orderedCategoryIds } from './allocationTotals'

/** Totals of a date range for the statistics screen. See docs/features/statistics-logic.md. */

export interface RangeSummary {
  range: DateRange
  workedHc: Hc
  /** target of days <= today */
  targetHc: Hc
  flexDeltaHc: Hc
  allocatedHc: Hc
  /** unassigned hours of days <= today */
  unassignedHc: Hc
  vacationHc: Hc
  /** days with an absence of that type on a day with a target (partial absences count as 1) */
  vacationDays: number
  sickDays: number
  flextimeDays: number
  /** holidays that fall on a scheduled working day */
  holidayCount: number
  /** days with workedHc > 0 */
  workedDays: number
  homeOfficeDays: number
  bookedHc: Hc
  /** descending by hours */
  byProject: { projectId: string; hc: Hc }[]
  /** in category order; only categories with hours */
  byCategory: { categoryId: string; hc: Hc }[]
}

export function summarizeRange(data: AppData, range: DateRange, today: IsoDate): RangeSummary {
  const s: RangeSummary = {
    range,
    workedHc: 0,
    targetHc: 0,
    flexDeltaHc: 0,
    allocatedHc: 0,
    unassignedHc: 0,
    vacationHc: 0,
    vacationDays: 0,
    sickDays: 0,
    flextimeDays: 0,
    holidayCount: 0,
    workedDays: 0,
    homeOfficeDays: 0,
    bookedHc: 0,
    byProject: [],
    byCategory: []
  }
  for (const d of computeRange(data, range, today)) {
    s.workedHc += d.workedHc
    s.flexDeltaHc += d.flexDeltaHc
    s.allocatedHc += d.allocatedHc
    s.vacationHc += d.vacationHc
    if (d.date <= today) {
      s.targetHc += d.targetHc
      s.unassignedHc += d.unassignedHc
    }
    if (d.holiday && d.scheduleHc > 0) s.holidayCount++
    if (d.workedHc > 0) s.workedDays++
    if (d.homeOffice) s.homeOfficeDays++
    if (d.absenceType && d.targetHc > 0) {
      if (d.absenceType === 'vacation') s.vacationDays++
      else if (d.absenceType === 'sick') s.sickDays++
      else if (d.absenceType === 'flextime') s.flextimeDays++
    }
  }

  const index = bookedIndex(data.bookings)
  const perProject = new Map<string, Hc>()
  for (const date of eachDay(range)) {
    addAllocations(perProject, getDayEntry(data, date))
    for (const hc of bookedOnDate(index, date).values()) s.bookedHc += hc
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
