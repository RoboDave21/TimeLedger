/**
 * Column headings of the project table. Name, Hours and Last used sort the
 * list on click (again: reverse); the active one shows an arrow and aria-sort.
 */
import { ArrowDown, ArrowUp } from 'lucide-react'
import { useT, type MessageKey } from '@renderer/i18n'
import { Tooltip, cx } from '@renderer/ui'
import { nextSort, type SortKey } from '../logic/projectList'
import { setSort, useProjectsUi } from '../state/projectsUi'
import styles from './ProjectList.module.css'

function SortHeading({
  sortKey,
  labelKey,
  tipKey,
  numeric
}: {
  sortKey: SortKey
  labelKey: MessageKey
  tipKey?: MessageKey
  numeric?: boolean
}) {
  const t = useT()
  const sort = useProjectsUi((s) => s.sort)
  const active = sort.key === sortKey
  const Arrow = sort.dir === 'asc' ? ArrowUp : ArrowDown
  const button = (
    <button
      type="button"
      className={cx(styles.sortButton, active && styles.sortActive)}
      onClick={() => setSort(nextSort(sort, sortKey))}
    >
      {t(labelKey)}
      {active && <Arrow size={12} aria-hidden />}
      {active && (
        <span className="sr-only">
          {sort.dir === 'asc' ? t('projects.sortedAsc') : t('projects.sortedDesc')}
        </span>
      )}
    </button>
  )
  return (
    <th
      scope="col"
      className={cx(styles.th, numeric && styles.thNumeric)}
      aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
    >
      {tipKey ? <Tooltip content={t(tipKey)}>{button}</Tooltip> : button}
    </th>
  )
}

export function ListHeader() {
  const t = useT()
  return (
    <thead>
      <tr>
        <SortHeading sortKey="name" labelKey="projects.columns.name" />
        <th scope="col" className={styles.th}>
          <Tooltip content={t('projects.columns.codeTip')}>
            <span className={styles.plainHeading}>{t('projects.columns.code')}</span>
          </Tooltip>
        </th>
        <SortHeading
          sortKey="hours"
          labelKey="projects.columns.hours"
          tipKey="projects.columns.hoursTip"
          numeric
        />
        <SortHeading
          sortKey="lastUsed"
          labelKey="projects.columns.lastUsed"
          tipKey="projects.columns.lastUsedTip"
        />
        <th scope="col" className={styles.th}>
          <span className="sr-only">{t('projects.columns.actions')}</span>
        </th>
      </tr>
    </thead>
  )
}
