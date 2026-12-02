import { targetKey } from '../projects/targets'
import type { Allocation, DayEntry, Hc, IsoDate } from '../types'

/**
 * The rows of the Timesheet's "Whole month" card: per target (project, or
 * project + sub-position; `targetKey`) its hours in each week segment of the
 * month - day hours of the segment's own days plus its Whole week hours - and
 * the month total. Only this month's days of a split week count.
 */

export interface MonthTargetHours {
  key: string
  /** Parallel to the segments: day hours on the segment's days. */
  dayHc: Hc[]
  /** Parallel to the segments: Whole week hours. */
  weekHc: Hc[]
  /** Parallel to the segments: dayHc + weekHc. */
  segmentHc: Hc[]
  /** The month total. */
  totalHc: Hc
}

export interface MonthRowsSegment {
  /** Segment start: the key of its Whole week hours. */
  start: IsoDate
  /** The segment's days (this month's part of a split week). */
  dates: readonly IsoDate[]
}

/** Every target with hours in the segments, most hours first (ties by key). */
export function monthTargetHours(
  segments: readonly MonthRowsSegment[],
  entryOf: (date: IsoDate) => DayEntry | undefined,
  weekListOf: (start: IsoDate) => readonly Allocation[]
): MonthTargetHours[] {
  const rows = new Map<string, MonthTargetHours>()
  const row = (key: string): MonthTargetHours => {
    let r = rows.get(key)
    if (!r) {
      const zeros = (): Hc[] => segments.map(() => 0)
      r = { key, dayHc: zeros(), weekHc: zeros(), segmentHc: zeros(), totalHc: 0 }
      rows.set(key, r)
    }
    return r
  }
  segments.forEach((segment, i) => {
    for (const date of segment.dates) {
      for (const a of entryOf(date)?.allocations ?? []) {
        if (a.hc > 0) row(targetKey(a)).dayHc[i] += a.hc
      }
    }
    for (const a of weekListOf(segment.start)) {
      if (a.hc > 0) row(targetKey(a)).weekHc[i] += a.hc
    }
  })
  for (const r of rows.values()) {
    r.segmentHc = r.dayHc.map((hc, i) => hc + r.weekHc[i])
    r.totalHc = r.segmentHc.reduce((s, hc) => s + hc, 0)
  }
  return [...rows.values()].sort((a, b) => b.totalHc - a.totalHc || a.key.localeCompare(b.key))
}
