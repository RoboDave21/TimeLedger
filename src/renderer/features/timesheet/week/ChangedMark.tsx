/**
 * The one SAP booking state a week line or week header still shows: an amber
 * mark when hours of the week changed after they were booked (book again).
 * Booked / not booked is not shown per week - the owner books and checks
 * that himself; the month panel and the year strip carry the month's state.
 * `withText` adds the short text next to the icon (expanded week header).
 */
import { CircleAlert } from 'lucide-react'
import type { DayBookingStatus } from '@shared/booking'
import { useT } from '@renderer/i18n'
import { Tooltip } from '@renderer/ui'
import styles from './WeekLine.module.css'

export interface ChangedMarkProps {
  status: DayBookingStatus
  withText?: boolean
}

export function ChangedMark({ status, withText }: ChangedMarkProps) {
  const t = useT()
  if (status !== 'changed') return null
  const text = t('timesheet.booking.changed')
  return (
    <Tooltip content={text} describe={false}>
      {withText ? (
        <span className={styles.changed}>
          <CircleAlert size={14} aria-hidden />
          <span className={styles.changedText}>{t('timesheet.booking.changedShort')}</span>
        </span>
      ) : (
        <span className={styles.changed} role="img" aria-label={text}>
          <CircleAlert size={14} aria-hidden />
        </span>
      )}
    </Tooltip>
  )
}
