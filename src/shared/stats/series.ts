import { periodTotalsOf } from '../booking/periodTotals'
import { monthShort } from '../calendar/dateFormat'
import { clampRange, endOfMonth, startOfMonth } from '../calendar/dates'
import { isoWeekOf, weekRange } from '../calendar/isoWeek'
import { getDayEntry, getWeekAllocations } from '../rules/context'
import type { DayComputed } from '../rules/dayComputation'
import { computeRange } from '../rules/range'
import type { AppData, DateRange, Hc, IsoDate } from '../types'
import { addAllocationList, byCategoryTotals } from './allocationTotals'

/**
 * Per-week or per-month totals for charts. Week-level allocations count in
 * the bucket that contains their segment start date.
 */

export type BucketKind = 'week' | 'month'

export interface BucketSummary {
  /** "2026-W34" or "2026-08" */
  key: string
  /** "KW 34" or "Aug 2026" */
  label: string
  /** bucket range clipped to the requested range */
  range: DateRange
  /** "Worked" (without doctor's visits) */
  workedHc: Hc
  /** schedule target of days <= today */
  targetHc: Hc
  /** rest per week segment of days <= today, week-level hours included */
  unassignedHc: Hc
  /** allocated hours (day + week-level) per category id */
  byCategory: Record<string, Hc>
}

function bucketOf(
  date: IsoDate,
  bucket: BucketKind
): { key: string; label: string; full: DateRange } {
  if (bucket === 'week') {
    const { year, week } = isoWeekOf(date)
    return {
      key: `${year}-W${String(week).padStart(2, '0')}`,
      label: `KW ${week}`,
      full: weekRange(date)
    }
  }
  const month = Number(date.slice(5, 7))
  return {
    key: date.slice(0, 7),
    label: `${monthShort(month)} ${date.slice(0, 4)}`,
    full: { from: startOfMonth(date), to: endOfMonth(date) }
  }
}

export function seriesByBucket(
  data: AppData,
  range: DateRange,
  bucket: BucketKind,
  today: IsoDate
): BucketSummary[] {
  const out: BucketSummary[] = []
  let current: BucketSummary | null = null
  let days: DayComputed[] = []
  let perProject = new Map<string, Hc>()

  const close = (): void => {
    if (!current) return
    current.unassignedHc = periodTotalsOf(data, current.range, days, today).unassignedHc
    for (const [id, hc] of byCategoryTotals(data, perProject)) current.byCategory[id] = hc
    out.push(current)
  }

  for (const d of computeRange(data, range, today)) {
    const b = bucketOf(d.date, bucket)
    if (!current || current.key !== b.key) {
      close()
      perProject = new Map()
      days = []
      current = {
        key: b.key,
        label: b.label,
        range: clampRange(b.full, range) ?? b.full,
        workedHc: 0,
        targetHc: 0,
        unassignedHc: 0,
        byCategory: {}
      }
    }
    days.push(d)
    current.workedHc += d.workOnlyHc
    if (d.date <= today) current.targetHc += d.targetHc
    addAllocationList(perProject, getDayEntry(data, d.date)?.allocations)
    addAllocationList(perProject, getWeekAllocations(data, d.date))
  }
  close()
  return out
}
