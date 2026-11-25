/**
 * The project list of the month panel: colour dot, name, hours (day and
 * week-level hours together) and a proportional bar.
 */
import type { PeriodSummary } from '@shared/stats'
import { isUnnamed, projectName } from '@shared/projects'
import type { Project } from '@shared/types'
import { CategoryDot, HoursValue, PROJECT_OTHER_COLOR } from '@renderer/common'
import { useT } from '@renderer/i18n'
import { cx, SplitBar } from '@renderer/ui'
import styles from './MonthPanel.module.css'

export interface MonthProjectListProps {
  summary: PeriodSummary
  colors: ReadonlyMap<string, string>
  projectsById: ReadonlyMap<string, Project>
}

export function MonthProjectList({ summary, colors, projectsById }: MonthProjectListProps) {
  const { byProject } = summary
  const t = useT()
  if (byProject.length === 0) {
    return <p className={styles.empty}>{t('timesheet.month.noProjectHours')}</p>
  }
  const max = byProject[0].totalHc
  return (
    <ul className={styles.projects}>
      {byProject.map(({ projectId, totalHc: hc }) => {
        const p = projectsById.get(projectId)
        const color = colors.get(projectId) ?? PROJECT_OTHER_COLOR
        return (
          <li key={projectId} className={styles.project}>
            <span
              className={styles.projectName}
              title={p ? `${projectName(p)} ${isUnnamed(p) ? '' : p.code}`.trim() : undefined}
            >
              <CategoryDot color={color} />
              <span className={cx(styles.ellipsis, p && isUnnamed(p) && styles.unnamed)}>
                {p ? projectName(p) : t('common.unknownProject')}
              </span>
            </span>
            <HoursValue hc={hc} trimZeros className={styles.projectHours} />
            <SplitBar
              size="xs"
              total={max}
              segments={[{ key: projectId, value: hc, color }]}
              className={styles.projectBar}
            />
          </li>
        )
      })}
    </ul>
  )
}
