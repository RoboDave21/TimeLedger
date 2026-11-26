import { weekSegmentOf } from '../calendar/monthSegments'
import { spreadHc } from '../importers/sapBookings/spread'
import { getDayEntry, getWeekAllocations, makeDayContext } from '../rules/context'
import { computeDay } from '../rules/dayComputation'
import type { Allocation, AppData, Hc, IsoDate } from '../types'

/**
 * "The week covers the days" (owner's decision 2026-11-26) - display only,
 * nothing is stored or moved. Week-level hours of a week segment are not tied
 * to a day, but they do cover what the days have open, so the rest row shows
 * what is really still open:
 *
 * 1. Each day's own rest = worked - the day's own project hours (an
 *    over-assigned day has no rest and stays over by its own hours only).
 * 2. The segment's week-level hours (all projects together) cover the
 *    positive rests: first the days without any own project hours, then -
 *    if hours are left - the other days' rests. Within each group in
 *    proportion to the rests (largest remainder, no hundredth lost).
 * 3. What a day still shows = its rest - what the week covered.
 * Week-level hours beyond all open rests are the week's own over-assignment.
 */

/** What the cover needs of a day. */
export interface CoverDay {
  /** "Worked": the hours that can be assigned. */
  workOnlyHc: Hc
  /** The day's own project hours. */
  allocatedHc: Hc
}

export interface WeekCover {
  /** Per day (parallel to the input): hours of its rest covered by week-level hours. */
  coveredHc: Hc[]
  /** Per day: the rest still open after the cover (>= 0). */
  openHc: Hc[]
  /** Sum of openHc: the segment's open rest as the rest row shows it. */
  openTotalHc: Hc
  /** Week-level hours beyond what the days had open (>= 0). */
  weekOverHc: Hc
}

const sum = (values: readonly Hc[]): Hc => values.reduce((s, v) => s + v, 0)

/** The cover of one week segment: its days and its week-level hours (all projects). */
export function weekCover(days: readonly CoverDay[], weekHc: Hc): WeekCover {
  const rests = days.map((d) => Math.max(0, d.workOnlyHc - d.allocatedHc))
  // First the days with no own project hours, then the others.
  const groups = [
    rests.map((r, i) => (days[i].allocatedHc > 0 ? 0 : r)),
    rests.map((r, i) => (days[i].allocatedHc > 0 ? r : 0))
  ]
  const coveredHc = rests.map(() => 0)
  let left = Math.max(0, weekHc)
  for (const weights of groups) {
    const open = sum(weights)
    if (open === 0 || left === 0) continue
    const amount = Math.min(left, open)
    spreadHc(amount, weights).forEach((c, i) => (coveredHc[i] += c))
    left -= amount
  }
  const openHc = rests.map((r, i) => r - coveredHc[i])
  return { coveredHc, openHc, openTotalHc: sum(openHc), weekOverHc: left }
}

/** Sum of week-level allocations (all projects). */
export function weekHcOf(allocations: readonly Allocation[]): Hc {
  return sum(allocations.map((a) => a.hc))
}

export interface DayCover {
  /** Hours of the day's rest covered by its segment's week-level hours. */
  coveredHc: Hc
  /** The day's rest still open (what the rest row shows). */
  openHc: Hc
}

/** The cover of one day, within the week segment it belongs to. */
export function dayCoverOf(data: AppData, date: IsoDate, today: IsoDate): DayCover {
  const segment = weekSegmentOf(date)
  const ctx = makeDayContext(data, today)
  const days = segment.dates.map((d) => computeDay(d, getDayEntry(data, d), ctx))
  const cover = weekCover(days, weekHcOf(getWeekAllocations(data, segment.range.from)))
  const i = segment.dates.indexOf(date)
  return { coveredHc: cover.coveredHc[i] ?? 0, openHc: cover.openHc[i] ?? 0 }
}
