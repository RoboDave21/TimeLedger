/**
 * The quiet line above the project list when projects have sub-positions
 * with only their number as name (e.g. created by the SAP bookings import
 * while Settings > Sub-positions was empty): how many, and a switch to show
 * only those - their sub-position rows show which ones - or all again. Same
 * rule as the name repair in Settings (`hasUnnamedSubPositions`).
 */
import { hasUnnamedSubPositions } from '@shared/projects'
import type { Project } from '@shared/types'
import { useT } from '@renderer/i18n'
import { Button } from '@renderer/ui'
import { setOnlyUnnamedSubs, useProjectsUi } from '../state/projectsUi'
import styles from '../ProjectsView.module.css'

export function UnnamedSubsLine({ projects }: { projects: readonly Project[] }) {
  const t = useT()
  const only = useProjectsUi((s) => s.onlyUnnamedSubs)
  const count = projects.filter(hasUnnamedSubPositions).length
  if (count === 0 && !only) return null
  return (
    <p className={styles.unnamedLine}>
      <span>
        {count === 1
          ? t('projects.unnamedSubs.countOne')
          : t('projects.unnamedSubs.count', { count })}
      </span>
      <Button size="sm" variant="ghost" onClick={() => setOnlyUnnamedSubs(!only)}>
        {only ? t('projects.unnamed.showAll') : t('projects.unnamed.showOnly')}
      </Button>
    </p>
  )
}
