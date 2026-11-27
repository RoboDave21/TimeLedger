/**
 * Hours on a project (or a sub-position) that is no longer in the project
 * list: SAP Booking leaves them out of the table, because there is no
 * receiver to book them on. One warning names each such target with its
 * hours and links to the Timesheet, where they can be moved to a project.
 */
import type { BookingPeriod } from '@shared/booking'
import { projectName } from '@shared/projects'
import { goTo } from '@renderer/app/navStore'
import { useProjectsById } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { Banner, Button } from '@renderer/ui'
import type { UnknownTarget } from '../logic/bookingModel'

export function UnknownTargetsBanner({
  period,
  targets
}: {
  period: BookingPeriod
  targets: UnknownTarget[]
}) {
  const t = useT()
  const fmt = useFormat()
  const projects = useProjectsById()
  return (
    <Banner
      tone="warning"
      title={t('booking.attention.unknownTitle')}
      action={
        <Button
          size="sm"
          onClick={() => goTo('timesheet', { date: period.range.from, from: 'booking' })}
        >
          {t('booking.attention.showInTimesheet')}
        </Button>
      }
    >
      <p>{t('booking.attention.unknownText')}</p>
      <ul>
        {targets.map(({ projectId, subPositionId, hc }) => {
          const project = projects.get(projectId)
          const hours = fmt.hours(hc, { trimZeros: true })
          return (
            <li key={`${projectId}/${subPositionId ?? ''}`}>
              {project
                ? t('booking.attention.unknownSub', { name: projectName(project), hours })
                : t('booking.attention.unknownProject', { hours })}
            </li>
          )
        })}
      </ul>
    </Banner>
  )
}
