/**
 * The "Without a name" line of the project list preview: how many projects
 * the user has with only their receiver get the list's name (nothing else of
 * them changes), and on request the list "AG100100.010 -> Pump station".
 */
import type { ProjectListPlan } from '@shared/importers'
import { useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import { SummaryRow } from '../excel/SummaryRow'
import { LIST_MAX, More, Toggle } from './ListToggle'
import styles from './ProjectList.module.css'

export function ProjectListNamed({ plan }: { plan: ProjectListPlan }) {
  const t = useT()
  const count = plan.named.length
  if (count === 0) return null
  return (
    <SummaryRow
      label={t('projectList.rows.named')}
      detail={t('projectList.namedDetail')}
      extra={
        <Toggle show={t('projectList.showNamed')} hide={t('projectList.hideNamed')}>
          <ul className={cx(styles.matchList, styles.namedList)}>
            {plan.named.slice(0, LIST_MAX).map((n) => (
              <li key={n.projectId} className={styles.match}>
                <code className={styles.code}>{n.projectCode}</code>
                <span className={styles.muted}>{t('projectList.getsName')}</span>
                <span>{n.item.name}</span>
              </li>
            ))}
          </ul>
          <More count={count - LIST_MAX} />
        </Toggle>
      }
    >
      {count === 1 ? t('projectList.namedValueOne') : t('projectList.namedValue', { count })}
    </SummaryRow>
  )
}
