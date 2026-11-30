/**
 * The squares of "The year in days". A long period: one column per ISO week,
 * one row per weekday (labels Mo / We / Fr), the month named above the week
 * of its first day - like a wall calendar turned on its side. A month or a
 * short range (up to six weeks): the days in one row, grouped by week ("KW
 * 46" above), each square with its day number. Colours by mark (and the
 * place of a worked day) in Days.module.css. One mouse handler for all
 * squares (`data-date`); the squares are decorative for screen readers (the
 * counts carry the numbers).
 */
import type { MouseEvent } from 'react'
import type { IsoDate } from '@shared/types'
import { useFormat } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import { cellsInOrder, type PeriodDay, type PeriodDays } from '../../logic/periodDays'
import styles from './Days.module.css'

export interface DayCellsProps {
  days: PeriodDays
  today: IsoDate
  onHover: (date: IsoDate | null, el: HTMLElement | null) => void
  onOpen: (date: IsoDate) => void
}

/** Days that can be opened (not after today, not outside the schedule). */
export function canOpen(cell: PeriodDay): boolean {
  return cell.mark !== 'future'
}

function Cell({ cell, today, number }: { cell: PeriodDay; today: IsoDate; number?: boolean }) {
  return (
    <span
      data-date={cell.date}
      className={cx(
        styles.cell,
        styles[cell.mark],
        cell.place && styles[cell.place],
        cell.homeOfficePart && !cell.part && styles.homePart,
        cell.part && styles.part,
        cell.part && styles[`part-${cell.part}`],
        cell.date === today && styles.today,
        canOpen(cell) && styles.open
      )}
    >
      {number && Number(cell.date.slice(8))}
    </span>
  )
}

export function DayCells({ days, today, onHover, onOpen }: DayCellsProps) {
  const fmt = useFormat()
  const target = (e: MouseEvent): HTMLElement | null =>
    (e.target as HTMLElement).closest<HTMLElement>('[data-date]')
  const handlers = {
    onMouseOver: (e: MouseEvent) => {
      const el = target(e)
      onHover((el?.dataset.date as IsoDate | undefined) ?? null, el)
    },
    onMouseLeave: () => onHover(null, null),
    onClick: (e: MouseEvent) => {
      const date = target(e)?.dataset.date as IsoDate | undefined
      if (date) onOpen(date)
    }
  }

  if (days.layout === 'row') {
    return (
      <div className={styles.row} aria-hidden {...handlers}>
        {days.weeks.map((w) => {
          const cells = w.cells.filter((c): c is PeriodDay => c !== null)
          if (cells.length === 0) return null
          return (
            <div key={w.monday} className={styles.rowWeek}>
              <span className={styles.weekLabel}>{fmt.weekLabel(w.isoWeek)}</span>
              <div className={styles.rowCells}>
                {cells.map((c) => (
                  <Cell key={c.date} cell={c} today={today} number />
                ))}
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  const rows = days.rows.length
  return (
    <div
      className={styles.grid}
      style={{ gridTemplateRows: `auto repeat(${rows}, auto)` }}
      aria-hidden
      {...handlers}
    >
      <span />
      {days.rows.map((wd, i) => (
        <span key={wd} className={styles.dayName}>
          {i % 2 === 0 ? fmt.weekdayShort(wd) : ''}
        </span>
      ))}
      {days.weeks.map((w) => [
        <span key={`${w.monday}-m`} className={styles.monthLabel}>
          {w.month ? fmt.monthShort(w.month) : ''}
        </span>,
        ...w.cells.map((c, i) =>
          c ? (
            <Cell key={c.date} cell={c} today={today} />
          ) : (
            <span key={`${w.monday}-${i}`} className={styles.empty} />
          )
        )
      ])}
    </div>
  )
}

/** The shown cells by date, for the hover text. */
export function cellMap(days: PeriodDays): Map<IsoDate, PeriodDay> {
  return new Map(cellsInOrder(days).map((c) => [c.date, c]))
}
