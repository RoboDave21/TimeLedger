import { segmentStartOf, weekSegmentOf } from '../calendar/monthSegments'
import { mondayOf } from '../calendar/isoWeek'
import type { DayContext } from '../rules/context'
import { computeDay } from '../rules/dayComputation'
import type { AppData, DayEntry, Hc, IsoDate } from '../types'
import { demoAllocations } from './demoAllocations'
import type { Rng } from './rng'

/**
 * Turns a few recent weeks of the demo data into week-level allocations, so
 * the preview shows both kinds: the latest ISO week that spans two months
 * (each of its segments gets week-level hours), one more recent full week
 * with week-level hours only, and one "mixed" week (day hours on Monday and
 * Tuesday, the rest as week-level hours). About 90 % of the worked hours go
 * to projects; the rest stays on the cost center. Only weeks whose working
 * days all lie before `recent` are used.
 */

const SHARE = 0.9
const STEP = 25

/** Mutates `data` (days and weekAllocations); `byDate` holds the day entries of `workDates`. */
export function addDemoWeekAllocations(
  data: AppData,
  workDates: readonly IsoDate[],
  recent: ReadonlySet<IsoDate>,
  byDate: ReadonlyMap<IsoDate, DayEntry>,
  ctx: DayContext,
  today: IsoDate,
  rng: Rng
): void {
  const firstRecent = workDates.find((d) => recent.has(d)) ?? today
  const older = workDates.filter((d) => d < mondayOf(firstRecent))
  const starts = [...new Set(older.map(segmentStartOf))]

  // The latest ISO week before the recent days that has work in two months.
  const spanning = [...new Set(older.map(mondayOf))].reverse().find((monday) => {
    const months = new Set(older.filter((d) => mondayOf(d) === monday).map((d) => d.slice(0, 7)))
    return months.size > 1
  })
  const spanningStarts = spanning ? starts.filter((s) => mondayOf(s) === spanning) : []
  const others = starts.filter((s) => !spanningStarts.includes(s)).slice(-2)

  const convert = (start: IsoDate, keepDays: number): void => {
    const dates = weekSegmentOf(start).dates.filter((d) => byDate.has(d))
    let worked: Hc = 0
    dates.forEach((date, i) => {
      const entry = byDate.get(date) as DayEntry
      const day = computeDay(date, entry, ctx)
      if (i < keepDays) return
      entry.allocations = []
      worked += day.workOnlyHc
    })
    const total = Math.floor((worked * SHARE) / STEP) * STEP
    const list = demoAllocations(start, today, total, rng, false)
    if (list.length > 0) data.weekAllocations[start] = list
  }

  for (const start of spanningStarts) convert(start, 0)
  if (others[1]) convert(others[1], 0)
  if (others[0]) convert(others[0], 2)
}
