/**
 * Quiet status of the twelve month buttons of a year: everything on projects
 * booked (check), worked hours not booked yet (dot), or no data. Covers the
 * calendar months, like the month panel and the SAP booking.
 */
import { useMemo } from 'react'
import { toIsoDate } from '@shared/calendar'
import {
  monthMark,
  summarizeAllocations,
  type AllocationSummary,
  type MonthMark
} from '@shared/stats'
import { entryOf, useAppStore, useBookedIndex, useRangeComputed } from '@renderer/data'

export interface MonthStatus {
  month: number
  mark: MonthMark
  summary: AllocationSummary
}

export function useYearMarks(year: number): MonthStatus[] {
  const range = useMemo(
    () => ({ from: toIsoDate(year, 1, 1), to: toIsoDate(year, 12, 31) }),
    [year]
  )
  const computed = useRangeComputed(range)
  const days = useAppStore((s) => s.data.days)
  const booked = useBookedIndex()
  return useMemo(() => {
    const entries = computed.map((d) => entryOf(days, d.date))
    return Array.from({ length: 12 }, (_, i) => {
      const key = `${year}-${String(i + 1).padStart(2, '0')}`
      const idx = computed.flatMap((d, j) => (d.date.startsWith(key) ? [j] : []))
      const summary = summarizeAllocations(
        idx.map((j) => computed[j]),
        idx.map((j) => entries[j]),
        booked
      )
      return { month: i + 1, mark: monthMark(summary), summary }
    })
  }, [computed, days, booked, year])
}
