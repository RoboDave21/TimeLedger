/**
 * Header line of an expanded week: chevron, "Week 43", date range (the
 * clickable part that collapses it), "Like last week" and the week menu, then
 * the same figure columns as a collapsed week (worked, overtime, share on
 * projects) and the booking state.
 */
import { ChevronRight } from 'lucide-react'
import { cx } from '@renderer/ui'
import { weekRangeLabel, weekTitle } from '../logic/weekLabel'
import { BookingMark } from './BookingMark'
import { LikeLastWeekButton } from './LikeLastWeekButton'
import type { WeekModel } from './useWeekModel'
import { WeekFigures } from './WeekFigures'
import { WeekMenu } from './WeekMenu'
import styles from './WeekLine.module.css'

export interface WeekHeaderProps {
  model: WeekModel
  onToggle: () => void
}

export function WeekHeader({ model, onToggle }: WeekHeaderProps) {
  const { monday, summary } = model
  const title = weekTitle(monday)
  return (
    <div className={cx(styles.line, styles.open)}>
      <button
        type="button"
        className={cx(styles.cells, styles.cellsTitle)}
        aria-expanded
        aria-label={`${title}, collapse`}
        onClick={onToggle}
      >
        <ChevronRight size={16} className={styles.chevron} aria-hidden />
        <span className={styles.title}>{title}</span>
        <span className={styles.range}>
          {weekRangeLabel(monday, model.saturdayHasData, model.sundayHasData)}
        </span>
      </button>
      <span className={styles.actions}>
        <LikeLastWeekButton model={model} />
        <WeekMenu monday={monday} dates={model.days.map((d) => d.date)} />
      </span>
      <WeekFigures summary={summary} />
      <span className={styles.status}>
        <BookingMark status={summary.booking} showNone={summary.assignedHc > 0} />
      </span>
    </div>
  )
}
