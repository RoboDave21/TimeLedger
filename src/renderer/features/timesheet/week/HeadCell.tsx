/**
 * The frame of one column head in the header rows (CSS subgrid, five lines):
 * a day of a week (DayHeadCell) or a week of the "Whole month" card
 * (monthCard/MonthWeekHead) - the same cell, so both look and work alike.
 * The whole cell is one quiet button with a tooltip (one line per item);
 * the caller puts the five lines inside (title, value, overtime, bar line,
 * badges - the line classes of DayHeaderRow.module.css).
 */
import type { MouseEvent, ReactNode } from 'react'
import type { IsoDate } from '@shared/types'
import { cx, Tooltip } from '@renderer/ui'
import grid from './WeekGrid.module.css'
import cell from './DayHeadCell.module.css'
import styles from './DayHeaderRow.module.css'

/** Tooltip text with one line per item. */
export function TipLines({ lines }: { lines: readonly string[] }) {
  return (
    <span className={cell.tip}>
      {lines.map((l) => (
        <span key={l}>{l}</span>
      ))}
    </span>
  )
}

export interface HeadCellProps {
  /** The column's classes (columnClasses) or the cell classes of a month week. */
  className: string
  tip: readonly string[]
  /** While a small mark inside is hovered, its own tooltip replaces this one. */
  tipDisabled?: boolean
  onClick: () => void
  onContextMenu?: (e: MouseEvent<HTMLButtonElement>) => void
  ariaLabel: string
  /** A day's date (scrolling the day of the panel into view, tests). */
  date?: IsoDate
  children: ReactNode
}

export function HeadCell(p: HeadCellProps) {
  return (
    <div role="columnheader" className={cx(p.className, styles.headCell)} data-day={p.date}>
      <Tooltip
        content={<TipLines lines={p.tip} />}
        describe={false}
        disabled={p.tipDisabled}
        placement="bottom"
      >
        <button
          type="button"
          className={cx(grid.cellButton, styles.head)}
          onClick={p.onClick}
          onContextMenu={p.onContextMenu}
          aria-label={p.ariaLabel}
        >
          {p.children}
        </button>
      </Tooltip>
    </div>
  )
}
