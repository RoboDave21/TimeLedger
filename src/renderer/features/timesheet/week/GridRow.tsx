/** One row of the week grid: label, one cell per visible day, total. */
import type { ReactNode } from 'react'
import { cx } from '@renderer/ui'
import styles from './WeekGrid.module.css'

export interface GridRowProps {
  label: ReactNode
  /** One element per visible day (each already carries its column classes). */
  children: ReactNode
  total?: ReactNode
  className?: string
  /** Label of the total cell for screen readers. */
  totalLabel?: string
}

export function GridRow({ label, children, total, className, totalLabel }: GridRowProps) {
  return (
    <div role="row" className={cx(styles.row, className)}>
      <div role="rowheader" className={styles.label}>
        {label}
      </div>
      {children}
      <div role="gridcell" className={styles.total} aria-label={totalLabel}>
        {total}
      </div>
    </div>
  )
}
