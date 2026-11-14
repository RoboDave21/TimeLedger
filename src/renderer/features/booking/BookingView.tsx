/**
 * The SAP Booking screen: pick a period, see exactly the lines that go into
 * SAP, copy them, and tick the period off once it is entered. Rules:
 * docs/features/booking-logic.md; the screen: docs/features/booking.md.
 */
import { useLayoutEffect } from 'react'
import { bookedIndex, type BookingPeriod } from '@shared/booking'
import { goTo, useNav } from '@renderer/app/navStore'
import { ProfileGapNote } from '@renderer/common'
import { getData, useToday } from '@renderer/data'
import { AttentionList } from './attention/AttentionList'
import { BookingTopBar } from './BookingTopBar'
import { BookingHistory } from './history/BookingHistory'
import { initialPeriod } from './logic/periodNav'
import { BookingFigures } from './parts/BookingFigures'
import { BookingHeader } from './parts/BookingHeader'
import { PeriodNotes } from './parts/PeriodNotes'
import { resetOptions, setPeriod, useBookingUi } from './state/bookingUi'
import { BookingTableCard } from './table/BookingTableCard'
import { useBookingModel } from './useBookingModel'
import styles from './BookingView.module.css'

export function BookingView() {
  const period = useBookingUi((s) => s.period)
  const params = useNav((s) => s.params)
  const today = useToday()

  // Each time the screen opens (or another screen asks for a date) the period
  // is chosen anew and the options start from their defaults; before paint, so
  // the state of an earlier visit never flashes.
  useLayoutEffect(() => {
    const data = getData()
    const request = { date: params.date, kind: params.periodKind }
    setPeriod(initialPeriod(request, data, today, bookedIndex(data.bookings)))
    resetOptions()
    // `today` is left out: a new day must not jump away from the chosen period.
  }, [params])

  if (!period) return null
  return <BookingScreen period={period} />
}

function BookingScreen({ period }: { period: BookingPeriod }) {
  const model = useBookingModel(period)
  return (
    <>
      <BookingTopBar period={period} />
      <div className={styles.view}>
        <BookingHeader period={period} model={model} />
        <BookingFigures model={model} />
        <AttentionList period={period} model={model} />
        <ProfileGapNote onOpenProfile={() => goTo('settings', { section: 'profile' })} />
        <PeriodNotes model={model} />
        <BookingTableCard period={period} model={model} />
        <BookingHistory />
      </div>
    </>
  )
}
