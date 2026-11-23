/**
 * Hours that were booked and later reduced or removed: per project and date
 * the booked value, the current value and the difference. SAP must be
 * corrected by hand; "Accept the current values" then records a correcting
 * entry so TimeLedger and SAP agree again.
 */
import { weekSegmentOf } from '@shared/calendar'
import { targetKey, targetName } from '@shared/projects'
import type { BookingPeriod } from '@shared/booking'
import { goTo } from '@renderer/app/navStore'
import { HoursValue } from '@renderer/common'
import { useProjectsById } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { Banner, Button } from '@renderer/ui'
import type { BookingModel } from '../logic/bookingModel'
import { useBookingCommands } from '../useBookingCommands'
import styles from './Attention.module.css'

export function DifferencesBanner({
  period,
  model
}: {
  period: BookingPeriod
  model: BookingModel
}) {
  const t = useT()
  const fmt = useFormat()
  const projects = useProjectsById()
  const commands = useBookingCommands()
  return (
    <Banner tone="warning" title={t('booking.attention.diffTitle')}>
      <p>{t('booking.attention.diffText')}</p>
      <table className={styles.diffTable}>
        <thead>
          <tr>
            <th scope="col">{t('booking.attention.diffProject')}</th>
            <th scope="col">{t('booking.attention.diffDate')}</th>
            <th scope="col" className={styles.num}>
              {t('booking.attention.diffBooked')}
            </th>
            <th scope="col" className={styles.num}>
              {t('booking.attention.diffNow')}
            </th>
            <th scope="col" className={styles.num}>
              {t('booking.attention.diffDifference')}
            </th>
          </tr>
        </thead>
        <tbody>
          {model.differences.map((d) => {
            const date = fmt.dateShort(d.date)
            return (
              <tr key={`${d.date}|${targetKey(d)}|${d.scope ?? 'day'}`}>
                <td>{targetName(projects, d) ?? t('common.unknownProject')}</td>
                <td>
                  <button
                    type="button"
                    className={styles.dateLink}
                    aria-label={t('booking.table.openDay', { date })}
                    onClick={() => goTo('timesheet', { date: d.date, from: 'booking' })}
                  >
                    {d.scope
                      ? t('booking.table.wholeWeek', {
                          week: fmt.weekLabel(weekSegmentOf(d.date).isoWeek)
                        })
                      : date}
                  </button>
                </td>
                <td className={styles.num}>
                  <HoursValue hc={d.bookedHc} trimZeros />
                </td>
                <td className={styles.num}>
                  <HoursValue hc={d.currentHc} trimZeros dimZero={false} />
                </td>
                <td className={styles.num}>
                  <HoursValue hc={-d.diffHc} trimZeros />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <div className={styles.accept}>
        <Button size="sm" onClick={() => commands.acceptCurrent(model, period)}>
          {t('booking.attention.acceptCurrent')}
        </Button>
        <span className={styles.hint}>{t('booking.attention.acceptHint')}</span>
      </div>
    </Banner>
  )
}
