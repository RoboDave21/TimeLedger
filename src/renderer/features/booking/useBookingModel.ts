/**
 * The Booking screen's model for the chosen period, recomputed only when the
 * data it reads changes (days, week-level hours, projects, settings,
 * holidays, bookings) or the options change.
 */
import { useMemo } from 'react'
import type { BookingPeriod } from '@shared/booking'
import { useAppStore, useBookedIndex, useToday } from '@renderer/data'
import { bookingModel, type BookingModel } from './logic/bookingModel'
import { useBookingUi } from './state/bookingUi'

export function useBookingModel(period: BookingPeriod): BookingModel {
  const data = useAppStore((s) => s.data)
  const today = useToday()
  const index = useBookedIndex()
  const onlyUnbooked = useBookingUi((s) => s.onlyUnbooked)
  const textOverride = useBookingUi((s) => s.textOverride)
  const { days, weekAllocations, projects, settings, holidays, bookings } = data
  return useMemo(
    () => bookingModel(data, period, { onlyUnbooked, textOverride }, today, index),
    // `data` itself is left out on purpose: only these parts are read.
    [
      days,
      weekAllocations,
      projects,
      settings,
      holidays,
      bookings,
      index,
      period,
      onlyUnbooked,
      textOverride,
      today
    ]
  )
}
