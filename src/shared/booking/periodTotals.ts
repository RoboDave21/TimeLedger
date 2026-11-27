import { inRange } from '../calendar/dates'
import { segmentStartOf } from '../calendar/monthSegments'
import { getWeekAllocations, weekAllocationsInRange } from '../rules/context'
import type { DayComputed } from '../rules/dayComputation'
import { computeRange } from '../rules/range'
import type { AppData, DateRange, Hc, IsoDate } from '../types'

/**
 * Worked / allocated / unassigned figures of a booking period. "Worked" is
 * the owner's figure (without doctor's visits). Week-level hours count for
 * the period that contains their segment start. Unassigned hours are
 * computed per week segment: worked minus day allocations minus the
 * segment's week-level hours (if its start is in the period), so week-level
 * hours fill the rest of the days they belong to. Days after today count
 * like the others (a planned whole day of training is worked time), the same
 * way as the rest of a week in the Timesheet (`summarizeSegment`), so both
 * screens show the same figures.
 */

export interface PeriodTotals {
  workedHc: Hc
  allocatedHc: Hc
  unassignedHc: Hc
  /** Days with hours not on a project, in segments that still have a rest. */
  unassignedDates: IsoDate[]
}

export function periodTotals(data: AppData, range: DateRange, today: IsoDate): PeriodTotals {
  return periodTotalsOf(data, range, computeRange(data, range, today))
}

/** Same, for callers that already computed the days of `range` (in order). */
export function periodTotalsOf(
  data: AppData,
  range: DateRange,
  days: readonly DayComputed[]
): PeriodTotals {
  const out: PeriodTotals = { workedHc: 0, allocatedHc: 0, unassignedHc: 0, unassignedDates: [] }
  for (const w of weekAllocationsInRange(data, range.from, range.to)) {
    for (const a of w.allocations) out.allocatedHc += a.hc
  }
  const segments = new Map<IsoDate, { restHc: Hc; dates: IsoDate[] }>()
  for (const d of days) {
    out.workedHc += d.workOnlyHc
    out.allocatedHc += d.allocatedHc
    const start = segmentStartOf(d.date)
    let seg = segments.get(start)
    if (!seg) {
      let weekHc = 0
      if (inRange(start, range)) for (const a of getWeekAllocations(data, start)) weekHc += a.hc
      seg = { restHc: -weekHc, dates: [] }
      segments.set(start, seg)
    }
    seg.restHc += d.workOnlyHc - d.allocatedHc
    if (d.unassignedHc > 0) seg.dates.push(d.date)
  }
  for (const seg of segments.values()) {
    if (seg.restHc <= 0) continue
    out.unassignedHc += seg.restHc
    out.unassignedDates.push(...seg.dates)
  }
  return out
}
