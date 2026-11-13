/**
 * A column header that sorts the table: a real button inside the <th>
 * (keyboard: Tab + Enter), `aria-sort` on the active column and an arrow
 * showing the direction.
 */
import { ArrowDown, ArrowUp } from 'lucide-react'
import { useT } from '@renderer/i18n'
import { Th } from '@renderer/ui'
import type { SortKey, TableSort } from '../logic/projectTable'
import { sortBy } from '../state/insightsUi'
import styles from './ProjectTable.module.css'

export interface SortableThProps {
  column: SortKey
  label: string
  sort: TableSort
  numeric?: boolean
  className?: string
}

export function SortableTh({ column, label, sort, numeric, className }: SortableThProps) {
  const t = useT()
  const active = sort.key === column
  const Icon = sort.dir === 'asc' ? ArrowUp : ArrowDown
  return (
    <Th
      numeric={numeric}
      className={className}
      aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
    >
      <button
        type="button"
        className={styles.sortButton}
        onClick={() => sortBy(column)}
        title={t('insights.table.sortBy', { column: label })}
      >
        <span>{label}</span>
        <Icon size={12} aria-hidden className={active ? styles.sortIcon : styles.sortIconIdle} />
      </button>
    </Th>
  )
}
