/**
 * The quiet line above the project list when projects have only their
 * receiver (no name yet, e.g. created by the SAP bookings import): how many,
 * and a switch to show only those - or all again. The switch only sets the
 * "Which projects" filter to "Without a name" (or back).
 */
import { isUnnamed } from '@shared/projects'
import type { Project } from '@shared/types'
import { useT } from '@renderer/i18n'
import { Button } from '@renderer/ui'
import { toggleSpecialFilter, useProjectsUi } from '../state/projectsUi'
import styles from '../ProjectsView.module.css'

export function UnnamedLine({ projects }: { projects: readonly Project[] }) {
  const t = useT()
  const only = useProjectsUi((s) => s.filter === 'unnamed')
  const count = projects.filter(isUnnamed).length
  if (count === 0 && !only) return null
  return (
    <p className={styles.unnamedLine}>
      <span>
        {count === 1 ? t('projects.unnamed.countOne') : t('projects.unnamed.count', { count })}
      </span>
      <Button size="sm" variant="ghost" onClick={() => toggleSpecialFilter('unnamed')}>
        {only ? t('projects.unnamed.showAll') : t('projects.unnamed.showOnly')}
      </Button>
    </p>
  )
}
