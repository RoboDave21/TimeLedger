/**
 * The booked state of a week in SAP (owner's decisions 1A / 3A, 2026-11-26):
 * a quiet word with an icon, no box - "✓ Booked", "◐ Partly booked", amber
 * "Changed" (changed after booking). Not booked shows nothing. Forms:
 *  - `line`: the short word, in the collapsed week line;
 *  - `header`: the long word plus an addition after "·" ("· 4.5 h not yet",
 *    "· rebook in SAP"), in the expanded week header. With `speak` (the focus
 *    is in a cell of a booked or partly booked week) the addition says that a
 *    change must be rebooked in SAP, on a soft green tint, in the same place -
 *    the label has the tint's padding always, so nothing moves;
 *  - `icon`: the icon only (the word in the tooltip and the accessible name).
 * Where space is tight the line / header hide the word or the addition
 * (`data-part`, see useFit.ts and WeekLine.module.css). The tooltip lists what
 * lies behind the state (BookingStateTip).
 */
import { Check, CircleAlert } from 'lucide-react'
import type { DayBookingStatus } from '@shared/booking'
import type { IsoDate } from '@shared/types'
import { useFormat, useT, type Translate } from '@renderer/i18n'
import { cx, Tooltip } from '@renderer/ui'
import type { WeekBookingDetails } from '../logic/weekBooking'
import { BookingStateTip } from './BookingStateTip'
import styles from './BookingState.module.css'

export interface BookingStateProps {
  status: DayBookingStatus
  details: WeekBookingDetails
  /** Segment start (the Whole week cells' booking date). */
  start: IsoDate
  form: 'line' | 'header' | 'icon'
  /** Header: the focus is in a cell of this week - say that changes must be rebooked. */
  speak?: boolean
  className?: string
}

/** ◐ - a circle half filled (lucide has none like it). */
function HalfCircle() {
  return (
    <svg width={13} height={13} viewBox="0 0 16 16" aria-hidden>
      <circle cx="8" cy="8" r="5.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 2.4a5.6 5.6 0 0 1 0 11.2z" fill="currentColor" />
    </svg>
  )
}

function StateIcon({ status }: { status: DayBookingStatus }) {
  if (status === 'booked') return <Check size={13} strokeWidth={2.75} aria-hidden />
  if (status === 'partial') return <HalfCircle />
  return <CircleAlert size={14} aria-hidden />
}

/**
 * The state's icon and short word ("✓ Booked") in its colour, without a
 * tooltip: a week of the "Whole month" card names its state in its own
 * tooltip. Nothing when not booked.
 */
export function BookingMark(p: { status: DayBookingStatus; className?: string }) {
  const t = useT()
  if (p.status === 'none') return null
  return (
    <span className={cx(styles.state, styles[p.status], p.className)} data-booking-state={p.status}>
      <StateIcon status={p.status} />
      <span>{bookingWord(t, p.status)}</span>
    </span>
  )
}

/** The word of a state: short ("Booked") or long ("Booked in SAP"). */
export function bookingWord(t: Translate, status: DayBookingStatus, long = false): string {
  if (status === 'booked')
    return t(long ? 'timesheet.booking.bookedLong' : 'timesheet.booking.booked')
  if (status === 'partial') return t('timesheet.booking.partial')
  if (status === 'changed')
    return t(long ? 'timesheet.booking.changedShort' : 'timesheet.booking.changedWord')
  return ''
}

export function BookingState(p: BookingStateProps) {
  const { status, details, form } = p
  const t = useT()
  const fmt = useFormat()
  if (status === 'none') return null
  const speak = p.speak === true && form === 'header' && status !== 'changed'
  const word = bookingWord(t, status, form === 'header')
  let more: string | null = null
  if (form === 'header') {
    if (speak) more = t('timesheet.booking.speak')
    else if (status === 'partial')
      more = t('timesheet.booking.openMore', {
        hours: fmt.hours(details.openHc, { trimZeros: true })
      })
    else if (status === 'changed') more = t('timesheet.booking.changedMore')
  }
  return (
    <Tooltip
      content={<BookingStateTip status={status} details={details} start={p.start} />}
      describe={false}
    >
      <span
        className={cx(
          styles.state,
          styles[status],
          form === 'header' && styles.header,
          speak && styles.speak,
          p.className
        )}
        data-booking-state={status}
        {...(form === 'icon' ? { role: 'img', 'aria-label': word } : {})}
      >
        <StateIcon status={status} />
        {form !== 'icon' && <span data-part="word">{word}</span>}
        {more && (
          <span className={styles.more} data-part="more">
            {more}
          </span>
        )}
      </span>
    </Tooltip>
  )
}
