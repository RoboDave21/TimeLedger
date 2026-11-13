/**
 * An empty cell for a weekday that belongs to the neighbouring month. The
 * week segment shows only the days of the selected month; the placeholder
 * keeps the weekday columns aligned with the other weeks.
 */
export interface OtherMonthCellProps {
  className: string
  /** In the day header row (column header role). */
  header?: boolean
}

export function OtherMonthCell({ className, header }: OtherMonthCellProps) {
  return <div role={header ? 'columnheader' : 'gridcell'} aria-hidden className={className} />
}
