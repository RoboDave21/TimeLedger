/**
 * An empty cell for a weekday that belongs to the neighbouring month. The
 * week segment shows only the days of the selected month; the placeholder
 * keeps the weekday columns aligned with the other weeks. It carries the
 * read-only tint, so it does not look like part of the white input block.
 */
import { cx } from '@renderer/ui'
import styles from './WeekGrid.module.css'

export interface OtherMonthCellProps {
  className: string
  /** In the day header row (column header role). */
  header?: boolean
}

export function OtherMonthCell({ className, header }: OtherMonthCellProps) {
  return (
    <div
      role={header ? 'columnheader' : 'gridcell'}
      aria-hidden
      className={cx(className, styles.otherMonth)}
    />
  )
}
