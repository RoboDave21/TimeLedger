/**
 * Quiet status of the twelve month buttons of a year: everything on projects
 * booked (check), worked hours not booked yet (dot), or no data. Covers the
 * calendar months (week segments, week-level hours included), like the
 * month panel and the SAP booking.
 */
import { useMemo } from 'react'
import { toIsoDate, weekSegmentsOfMonth } from '@shared/calendar'
import {
  combineSegments,
  monthMark,
  summarizeSegmentDays,
  type MonthMark,
  type PeriodSummary
} from '@shared/stats'
import { entryOf, useAppStore, useBookedIndex, useRangeComputed } from '@renderer/data'

export interface MonthStatus {
  month: number
  mark: MonthMark
  summary: PeriodSummary
}

export function useYearMarks(year: number): MonthStatus[] {
  const range = useMemo(
    () => ({ from: toIsoDate(year, 1, 1), to: toIsoDate(year, 12, 31) }),
    [year]
  )
  const computed = useRangeComputed(range)
  const days = useAppStore((s) => s.data.days)
  const weekDoc = useAppStore((s) => s.data.weekAllocations)
  const booked = useBookedIndex()
  return useMemo(() => {
    const byDate = new Map(computed.map((d) => [d.date, d]))
    return Array.from({ length: 12 }, (_, i) => {
      const segments = weekSegmentsOfMonth(year, i + 1).map((segment) =>
        summarizeSegmentDays({
          segment,
          days: segment.dates.map((d) => byDate.get(d)!),
          entries: segment.dates.map((d) => entryOf(days, d)),
          weekAllocations: weekDoc[segment.range.from] ?? [],
          booked
        })
      )
      const summary = combineSegments(segments)
      return { month: i + 1, mark: monthMark(summary), summary }
    })
  }, [computed, days, weekDoc, booked, year])
}
