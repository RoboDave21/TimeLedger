/**
 * The SAP booking state of a week as a small mark: check = fully booked,
 * dashed circle = partly booked, amber = changed after booking. Nothing (or
 * a quiet "not booked" when `showNone`) when nothing is booked.
 */
import { CircleAlert, CircleCheck, CircleDashed } from 'lucide-react'
import type { DayBookingStatus } from '@shared/booking'
import { Tooltip } from '@renderer/ui'
import styles from './WeekLine.module.css'

const TEXTS: Record<Exclude<DayBookingStatus, 'none'>, string> = {
  booked: 'Booked in SAP',
  partial: 'Partly booked in SAP',
  changed: 'Changed after booking - book again'
}

export interface BookingMarkProps {
  status: DayBookingStatus
  /** Show "not booked" text when nothing is booked (expanded header). */
  showNone?: boolean
}

export function BookingMark({ status, showNone }: BookingMarkProps) {
  if (status === 'none') {
    return showNone ? <span className={styles.notBooked}>not booked</span> : null
  }
  const Icon = status === 'booked' ? CircleCheck : status === 'partial' ? CircleDashed : CircleAlert
  return (
    <Tooltip content={TEXTS[status]} describe={false}>
      <span className={styles[`booking-${status}`]} role="img" aria-label={TEXTS[status]}>
        <Icon size={14} aria-hidden />
      </span>
    </Tooltip>
  )
}
