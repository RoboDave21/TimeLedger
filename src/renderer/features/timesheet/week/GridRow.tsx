/**
 * One row of the week grid: label, one cell per visible day, the "Whole week"
 * cell and the read-only "Total". The two right columns are set apart from the
 * days by a subtle tint (`weekCol`) and a hairline.
 */
import type { ReactNode } from 'react'
import { cx } from '@renderer/ui'
import styles from './WeekGrid.module.css'

export interface GridRowProps {
  label: ReactNode
  /** One element per visible day (each already carries its column classes). */
  children: ReactNode
  /** The "Whole week" cell element (default: an empty cell). */
  week?: ReactNode
  /** Content of the "Total" cell. */
  total?: ReactNode
  className?: string
  /** Label of the total cell for screen readers. */
  totalLabel?: string
}

export function GridRow({ label, children, week, total, className, totalLabel }: GridRowProps) {
  return (
    <div role="row" className={cx(styles.row, className)}>
      <div role="rowheader" className={styles.label}>
        {label}
      </div>
      {children}
      {week ?? <div role="gridcell" className={cx(styles.cell, styles.weekCol)} />}
      <div role="gridcell" className={cx(styles.total, styles.weekCol)} aria-label={totalLabel}>
        {total}
      </div>
    </div>
  )
}
