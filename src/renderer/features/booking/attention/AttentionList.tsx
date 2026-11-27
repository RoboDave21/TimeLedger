/**
 * Things that need attention before or after booking, shown above the table
 * only when they exist: projects without a receiver, hours on projects that
 * no longer exist, more hours assigned than worked, and hours changed after
 * they were booked.
 */
import { useState } from 'react'
import type { BookingPeriod } from '@shared/booking'
import type { Project } from '@shared/types'
import { ProjectFormDialog } from '@renderer/common'
import { useProjectsById } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { Banner, Button } from '@renderer/ui'
import type { BookingModel } from '../logic/bookingModel'
import { DifferencesBanner } from './DifferencesBanner'
import { OverAssignedBanner } from './OverAssignedBanner'
import { UnknownTargetsBanner } from './UnknownTargetsBanner'
import styles from './Attention.module.css'
import { projectName } from '@shared/projects'

export function AttentionList({ period, model }: { period: BookingPeriod; model: BookingModel }) {
  const t = useT()
  const fmt = useFormat()
  const projects = useProjectsById()
  const [editing, setEditing] = useState<Project | null>(null)
  const { missingReceiver, unknownTargets, overAssigned, differences } = model
  if (
    missingReceiver.length === 0 &&
    unknownTargets.length === 0 &&
    overAssigned.length === 0 &&
    differences.length === 0
  ) {
    return null
  }
  return (
    <section className={styles.list} aria-label={t('booking.attention.label')}>
      {overAssigned.length > 0 && <OverAssignedBanner weeks={overAssigned} />}
      {missingReceiver.map(({ projectId, hc }) => {
        const project = projects.get(projectId)
        if (!project) return null
        return (
          <Banner
            key={projectId}
            tone="warning"
            title={t('booking.attention.missingReceiverTitle')}
            action={
              <Button size="sm" onClick={() => setEditing(project)}>
                {t('booking.attention.editProject')}
              </Button>
            }
          >
            {t('booking.attention.missingReceiverText', {
              name: projectName(project),
              hours: fmt.hours(hc, { trimZeros: true })
            })}
          </Banner>
        )
      })}
      {unknownTargets.length > 0 && (
        <UnknownTargetsBanner period={period} targets={unknownTargets} />
      )}
      {differences.length > 0 && <DifferencesBanner period={period} model={model} />}
      {editing && <ProjectFormDialog project={editing} onClose={() => setEditing(null)} />}
    </section>
  )
}
