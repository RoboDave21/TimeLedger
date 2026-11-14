/**
 * Foot of the month panel: how much of the month is booked in SAP and the
 * "Book October" button. Honest about changes: when some week was changed
 * after booking (the amber mark of the week lines), it says so in amber, and
 * "121 h of 120 h booked" (more booked than now exists) is not shown. With no
 * hours on projects (and nothing booked) the button is disabled and says why.
 */
import { CircleAlert } from 'lucide-react'
import type { PeriodSummary } from '@shared/stats'
import type { IsoDate } from '@shared/types'
import { goTo } from '@renderer/app/navStore'
import { useFormat, useT } from '@renderer/i18n'
import { Button, Tooltip } from '@renderer/ui'
import styles from './MonthBookingFooter.module.css'

export interface MonthBookingFooterProps {
  summary: PeriodSummary
  /** Some week of the month was changed after booking. */
  changed: boolean
  /** First day of the month (opens Booking there). */
  from: IsoDate
  /** "October" */
  monthLabel: string
}

export function MonthBookingFooter({
  summary,
  changed,
  from,
  monthLabel
}: MonthBookingFooterProps) {
  const t = useT()
  const fmt = useFormat()
  const nothing = summary.assignedHc === 0 && summary.bookedHc === 0
  const showBookedOf = !nothing && summary.bookedHc <= summary.assignedHc
  const button = (
    <Button size="sm" disabled={nothing} onClick={() => goTo('booking', { date: from })}>
      {t('timesheet.month.bookMonth', { month: monthLabel })}
    </Button>
  )
  return (
    <div className={styles.booking}>
      <span className={styles.bookingState}>
        {changed && (
          <span className={styles.changed}>
            <CircleAlert size={14} aria-hidden />
            {t('timesheet.booking.changed')}
          </span>
        )}
        {showBookedOf && (
          <span className="num">
            {t('timesheet.month.bookedOf', {
              booked: fmt.hours(summary.bookedHc, { trimZeros: true }),
              assigned: fmt.hours(summary.assignedHc, { trimZeros: true })
            })}
          </span>
        )}
      </span>
      {nothing ? (
        <Tooltip content={t('timesheet.month.nothingToBook')}>
          <span className={styles.tipWrap}>{button}</span>
        </Tooltip>
      ) : (
        button
      )}
    </div>
  )
}
