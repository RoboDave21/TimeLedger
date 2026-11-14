/**
 * The SAP Booking screen: pick a period, see exactly the lines that go into
 * SAP, copy them, and tick the period off once it is entered. Rules:
 * docs/features/booking-logic.md; the screen: docs/features/booking.md.
 */
import { useLayoutEffect, useRef } from 'react'
import { bookedIndex, type BookingPeriod } from '@shared/booking'
import { goTo, useNav, useNavSnapshot } from '@renderer/app/navStore'
import { ProfileGapNote } from '@renderer/common'
import { getData, useToday } from '@renderer/data'
import { AttentionList } from './attention/AttentionList'
import { BookingTopBar } from './BookingTopBar'
import { BookingHistory } from './history/BookingHistory'
import { initialPeriod } from './logic/periodNav'
import { BookingFigures } from './parts/BookingFigures'
import { BookingHeader } from './parts/BookingHeader'
import { PeriodNotes } from './parts/PeriodNotes'
import {
  openPeriod,
  reopen,
  restoreBooking,
  scrollApplied,
  snapshotBooking,
  trackScroll,
  useBookingUi,
  type BookingSnapshot
} from './state/bookingUi'
import { BookingTableCard } from './table/BookingTableCard'
import { useBookingModel } from './useBookingModel'
import styles from './BookingView.module.css'

export function BookingView() {
  const period = useBookingUi((s) => s.period)
  const params = useNav((s) => s.params)
  const today = useToday()

  useNavSnapshot('booking', () => {
    const snapshot = snapshotBooking()
    return snapshot ? { restore: snapshot } : {}
  })

  // Back / Forward bring the screen back as it was left then; a link that asks
  // for a date opens that period from the top with the default options; the
  // first visit picks the period to book; otherwise everything stays as it was
  // left. Before paint, so nothing else flashes.
  useLayoutEffect(() => {
    if (params.restore) {
      restoreBooking(params.restore as BookingSnapshot)
    } else if (params.date || !useBookingUi.getState().period) {
      const data = getData()
      const request = { date: params.date, kind: params.periodKind }
      openPeriod(initialPeriod(request, data, today, bookedIndex(data.bookings)))
    } else {
      reopen()
    }
    // `today` is left out: a new day must not jump away from the chosen period.
  }, [params])

  if (!period) return null
  return <BookingScreen period={period} />
}

function BookingScreen({ period }: { period: BookingPeriod }) {
  const model = useBookingModel(period)
  const root = useRef<HTMLDivElement>(null)
  const pendingScroll = useBookingUi((s) => s.pendingScroll)

  // The scroll position is read when the screen is left (snapshotBooking) ...
  useLayoutEffect(() => {
    const scroller = root.current?.closest('main')
    return scroller ? trackScroll(() => scroller.scrollTop) : undefined
  }, [])

  // ... and applied once the restored period and rows are drawn.
  useLayoutEffect(() => {
    if (pendingScroll === null) return
    const scroller = root.current?.closest('main')
    if (scroller) scroller.scrollTop = pendingScroll
    scrollApplied()
  }, [pendingScroll])

  return (
    <>
      <BookingTopBar period={period} />
      <div className={styles.view} ref={root}>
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
