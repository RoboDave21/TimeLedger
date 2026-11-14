/**
 * More hours assigned than worked in the period - the one real error. Names
 * each week with the filled danger badge ("0.5 over", as in the Timesheet)
 * and links to it. Copying stays possible; "Mark as booked" repeats the warning.
 */
import { CircleAlert } from 'lucide-react'
import { goTo } from '@renderer/app/navStore'
import { useFormat, useT } from '@renderer/i18n'
import { Badge, Banner, Button } from '@renderer/ui'
import type { OverAssignedWeek } from '../logic/overAssigned'
import styles from './Attention.module.css'

export function OverAssignedBanner({ weeks }: { weeks: OverAssignedWeek[] }) {
  const t = useT()
  const fmt = useFormat()
  return (
    <Banner tone="danger" title={t('booking.attention.overTitle')}>
      <p>{t('booking.attention.overText')}</p>
      <ul className={styles.weeks}>
        {weeks.map(({ segment, overHc }) => (
          <li key={segment.range.from} className={styles.week}>
            <span className={styles.weekName}>{fmt.weekLabel(segment.isoWeek)}</span>
            <span className={styles.weekDates}>
              {fmt.dateRange(segment.range.from, segment.range.to, { year: false })}
            </span>
            <Badge tone="danger" solid icon={CircleAlert}>
              {t('booking.attention.overBadge', { hours: fmt.hours(overHc, { trimZeros: true }) })}
            </Badge>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => goTo('timesheet', { date: segment.range.from, from: 'booking' })}
            >
              {t('booking.attention.showInTimesheet')}
            </Button>
          </li>
        ))}
      </ul>
    </Banner>
  )
}
