import { useMemo } from 'react'
import { computeDay, type DayComputed, type DayContext } from '@shared/rules'
import { sapDifferenceOf, type SapDifferenceDay } from '@shared/stats'
import type { DateRange, DayEntry, IsoDate } from '@shared/types'
import { useAppStore } from '../store'
import { dayContextOf, entryOf, rangeComputed, weekRangeFrom } from './selectors'

/**
 * Hooks for computed days. Each memoises on object identity, so editing one
 * day only recomputes what depends on that day's year.
 */

/** Settings + holiday map + today, as needed by computeDay. */
export function useDayContext(): DayContext {
  const settings = useAppStore((s) => s.data.settings)
  const holidays = useAppStore((s) => s.data.holidays)
  const today = useAppStore((s) => s.today)
  return useMemo(() => dayContextOf(settings, holidays, today), [settings, holidays, today])
}

/** The stored entry of a date (undefined when nothing is recorded). */
export function useDayEntry(date: IsoDate): DayEntry | undefined {
  return useAppStore((s) => entryOf(s.data.days, date))
}

/** One day computed with the time rules (worked, target, flextime delta, issues...). */
export function useDayComputed(date: IsoDate): DayComputed {
  const entry = useDayEntry(date)
  const ctx = useDayContext()
  return useMemo(() => computeDay(date, entry, ctx), [date, entry, ctx])
}

/**
 * The day's value taken from the SAP time statement where it differs from the
 * rules, with the reason (null on every other day). The reason search runs
 * only on such days.
 */
export function useSapDifference(day: DayComputed): SapDifferenceDay | null {
  const entry = useDayEntry(day.date)
  const ctx = useDayContext()
  return useMemo(() => sapDifferenceOf(day, entry, ctx), [day, entry, ctx])
}

/** Every day of a range computed (days without an entry included). */
export function useRangeComputed(range: DateRange): DayComputed[] {
  const { from, to } = range
  const days = useAppStore((s) => s.data.days)
  const ctx = useDayContext()
  return useMemo(() => rangeComputed(days, ctx, { from, to }), [days, ctx, from, to])
}

/** The 7 computed days of the week starting at `monday` (Monday first). */
export function useWeekComputed(monday: IsoDate): DayComputed[] {
  return useRangeComputed(weekRangeFrom(monday))
}
