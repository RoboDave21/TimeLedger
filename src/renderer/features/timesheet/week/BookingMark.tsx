/**
 * The SAP booking state of a week as a small mark: check = fully booked,
 * dashed circle = partly booked, amber = changed after booking. Nothing (or
 * a quiet "not booked" when `showNone`) when nothing is booked.
 */
import { CircleAlert, CircleCheck, CircleDashed } from 'lucide-react'
import type { DayBookingStatus } from '@shared/booking'
import { useT, type MessageKey } from '@renderer/i18n'
import { Tooltip } from '@renderer/ui'
import styles from './WeekLine.module.css'

const TEXTS: Record<Exclude<DayBookingStatus, 'none'>, MessageKey> = {
  booked: 'timesheet.booking.booked',
  partial: 'timesheet.booking.partial',
  changed: 'timesheet.booking.changed'
}

export interface BookingMarkProps {
  status: DayBookingStatus
  /** Show "not booked" text when nothing is booked (expanded header). */
  showNone?: boolean
}

export function BookingMark({ status, showNone }: BookingMarkProps) {
  const t = useT()
  if (status === 'none') {
    return showNone ? (
      <span className={styles.notBooked}>{t('timesheet.booking.notBooked')}</span>
    ) : null
  }
  const text = t(TEXTS[status])
  const Icon = status === 'booked' ? CircleCheck : status === 'partial' ? CircleDashed : CircleAlert
  return (
    <Tooltip content={text} describe={false}>
      <span className={styles[`booking-${status}`]} role="img" aria-label={text}>
        <Icon size={14} aria-hidden />
      </span>
    </Tooltip>
  )
}
