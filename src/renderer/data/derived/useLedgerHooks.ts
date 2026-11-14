import { useMemo } from 'react'
import {
  bookedIndex,
  dayBookingStatus,
  type BookedIndex,
  type DayBookingStatus
} from '@shared/booking'
import {
  flextimeBalance,
  vacationSummary,
  vacationYearOf,
  vacationYearStart,
  type VacationSummary
} from '@shared/rules'
import type { Allocation, Hc, IsoDate } from '@shared/types'
import { useAppStore } from '../store'
import { useDayEntry } from './useDayHooks'

/**
 * Hooks for balances (flextime, vacation) and the SAP booking state. The
 * balance memos list only the parts of AppData the calculation reads, so
 * editing projects or bookings does not recompute them.
 */

/** Flextime balance at the end of `upTo` (default: today). */
export function useFlextimeBalance(upTo?: IsoDate): Hc {
  const data = useAppStore((s) => s.data)
  const today = useAppStore((s) => s.today)
  const until = upTo ?? today
  const { days, settings, holidays, adjustments } = data
  return useMemo(
    () => flextimeBalance(data, until, today),
    [days, settings, holidays, adjustments, until, today]
  )
}

/**
 * Vacation account of the vacation year starting in `startYear` (default: the
 * vacation year containing today) - entitlement, taken, planned, remaining.
 */
export function useVacationSummary(startYear?: number): VacationSummary {
  const data = useAppStore((s) => s.data)
  const today = useAppStore((s) => s.today)
  const { days, settings, holidays, adjustments } = data
  const year = startYear ?? vacationYearOf(today, vacationYearStart(settings.vacation))
  return useMemo(
    () => vacationSummary(data, year, today),
    [days, settings, holidays, adjustments, year, today]
  )
}

/** Hours already booked in SAP per (date, project). */
export function useBookedIndex(): BookedIndex {
  const bookings = useAppStore((s) => s.data.bookings)
  return useMemo(() => bookedIndex(bookings), [bookings])
}

const NO_ALLOCATIONS: Allocation[] = []

/** Week-level project hours of the segment starting at `segmentStart` (stable empty list when none). */
export function useWeekAllocations(segmentStart: IsoDate): Allocation[] {
  return useAppStore((s) => s.data.weekAllocations[segmentStart] ?? NO_ALLOCATIONS)
}

/** 'none' | 'partial' | 'booked' | 'changed' for one day. */
export function useDayBookingStatus(date: IsoDate): DayBookingStatus {
  const entry = useDayEntry(date)
  const index = useBookedIndex()
  return useMemo(() => dayBookingStatus(entry, index, date), [entry, index, date])
}
