import { isCorrectionRecord } from '../../booking/links'
import { addDays, diffDays, weekdayIndex } from '../../calendar/dates'
import { isoWeekOf } from '../../calendar/isoWeek'
import type { WeekSegment } from '../../calendar/monthSegments'
import type { BookingRecord, DateRange } from '../../types'
import { isValidPeriod, periodRange, periodSegments } from './period'
import type { SapPeriod } from './types'

/**
 * A week file and a month file of the same import at the switch from weekly
 * to monthly booking (or back): the week reaches over the month's first or
 * last day ("KW39 2021" = 27 Sep - 3 Oct next to "Oktober 2021"). The week
 * keeps its days inside the month, and the month spreads its hours over the
 * rest of its days. The same holds for a week booked before (a stored
 * booking record of a calendar week, e.g. imported in an earlier import):
 * the month imported later gets the same days as when both came together,
 * so "Replace" leaves the week's days alone and a re-import is recognised.
 * Any other overlap (a week inside the month, two months) stays refused
 * (`markOverlaps`). Doc: docs/features/sap-bookings-import.md.
 */

/** A week of the import holding some edge days of a month. */
export interface SapEdgeWeek {
  /** The week's first file; for a stored week its period label. */
  file: string
  /** A week booked before (a stored booking record), not a file of this import. */
  stored?: boolean
  year: number
  week: number
  /** The month's days that belong to the week. */
  days: DateRange
  /** At the month's start or end. */
  edge: 'start' | 'end'
}

/** A month without its edge days: its remaining days and week parts. */
export interface SapMonthEdge {
  range: DateRange
  segments: WeekSegment[]
  weeks: SapEdgeWeek[]
}

interface Group {
  file: string
  period: SapPeriod | null
}

function edgeWeek(month: DateRange, g: Group): SapEdgeWeek | null {
  if (g.period?.kind !== 'week' || !isValidPeriod(g.period)) return null
  const week = periodRange(g.period)
  const base = { file: g.file, year: g.period.year, week: g.period.week }
  if (week.from < month.from && week.to >= month.from)
    return { ...base, days: { from: month.from, to: week.to }, edge: 'start' }
  if (week.from <= month.to && week.to > month.to)
    return { ...base, days: { from: week.from, to: month.to }, edge: 'end' }
  return null
}

/** Ordinary booking records of one calendar week (Monday to Sunday) as groups of their own. */
function storedWeeks(records: readonly BookingRecord[]): (Group & { stored: true })[] {
  return records.flatMap((r) => {
    if (isCorrectionRecord(r) || weekdayIndex(r.from) !== 0 || diffDays(r.from, r.to) !== 6)
      return []
    const { year, week } = isoWeekOf(r.from)
    return [{ file: r.periodLabel, period: { kind: 'week', year, week } as const, stored: true }]
  })
}

/**
 * Per group (same order): the month without the days of a week at its edge
 * (a week of this import, or one booked before: `records`), else null.
 */
export function monthEdges(
  groups: readonly Group[],
  records: readonly BookingRecord[] = []
): (SapMonthEdge | null)[] {
  const stored = storedWeeks(records)
  return groups.map((g) => {
    if (g.period?.kind !== 'month' || !isValidPeriod(g.period)) return null
    const month = periodRange(g.period)
    const own = groups.flatMap((w) => edgeWeek(month, w) ?? [])
    const before = stored.flatMap((w) => {
      const edge = edgeWeek(month, w)
      const dup = own.some((o) => o.year === edge?.year && o.week === edge?.week)
      return edge && !dup ? [{ ...edge, stored: true }] : []
    })
    const weeks = [...own, ...before]
    if (weeks.length === 0) return null
    const start = weeks.find((w) => w.edge === 'start')
    const end = weeks.find((w) => w.edge === 'end')
    const range = {
      from: start ? addDays(start.days.to, 1) : month.from,
      to: end ? addDays(end.days.from, -1) : month.to
    }
    const segments = periodSegments(g.period).filter(
      (s) => s.range.from >= range.from && s.range.to <= range.to
    )
    return { range, segments, weeks }
  })
}
