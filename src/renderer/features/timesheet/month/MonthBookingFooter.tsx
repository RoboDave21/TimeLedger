/**
 * Foot of the month panel: how much of the month is booked in SAP and the
 * "Book October" button. Honest about changes: when weeks were changed after
 * booking (the amber label of the week lines), it names them in amber
 * ("Week 46 changed after booking - book again"; owner's decision 4A,
 * 2026-11-26) - a click on a week opens it - and "121 h of 120 h booked"
 * (more booked than now exists) is not shown. With no hours on projects (and
 * nothing booked) the button is disabled and says why.
 */
import { Fragment } from 'react'
import { CircleAlert } from 'lucide-react'
import { mondayOf, monthKey, monthOf } from '@shared/calendar'
import type { PeriodSummary } from '@shared/stats'
import type { IsoDate } from '@shared/types'
import { goTo } from '@renderer/app/navStore'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { Button, Tooltip } from '@renderer/ui'
import { weekTitle } from '../logic/weekLabel'
import { expandWeek } from '../state/timesheetUi'
import styles from './MonthBookingFooter.module.css'

/** Opens the week of the month and brings it into view. */
function showWeek(start: IsoDate): void {
  expandWeek(monthKey(monthOf(start)), start)
  window.setTimeout(() => {
    document.querySelector(`section[data-week="${start}"]`)?.scrollIntoView({ block: 'nearest' })
  }, 50)
}

export interface MonthBookingFooterProps {
  summary: PeriodSummary
  /** Starts of the weeks changed after booking. */
  changedWeeks: IsoDate[]
  /** First day of the month (opens Booking there). */
  from: IsoDate
  /** "October" */
  monthLabel: string
}

export function MonthBookingFooter({
  summary,
  changedWeeks,
  from,
  monthLabel
}: MonthBookingFooterProps) {
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()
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
        {changedWeeks.length > 0 && (
          <span className={styles.changed}>
            <CircleAlert size={14} aria-hidden />
            <span>
              {changedWeeks.map((start, i) => {
                const week = weekTitle(lang, mondayOf(start))
                return (
                  <Fragment key={start}>
                    {i > 0 && ', '}
                    <button
                      type="button"
                      className={styles.weekLink}
                      aria-label={t('timesheet.booking.openWeek', { week })}
                      onClick={() => showWeek(start)}
                    >
                      {week}
                    </button>
                  </Fragment>
                )
              })}{' '}
              {t('timesheet.booking.changedWeeks')}
            </span>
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
