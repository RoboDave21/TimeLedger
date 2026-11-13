/**
 * A collapsed week: one line with chevron, "Week 40", the working-day range,
 * a split bar of the worked hours by project, then the figure columns
 * (worked, overtime, share on projects) and the SAP booking mark. The line
 * up to the share is a button that expands it.
 */
import { ChevronRight } from 'lucide-react'
import { PROJECT_OTHER_COLOR } from '@renderer/common'
import { cx, SplitBar } from '@renderer/ui'
import { segmentRangeLabel, weekTitle } from '../logic/weekLabel'
import { BookingMark } from './BookingMark'
import type { WeekModel } from './useWeekModel'
import { WeekFigures } from './WeekFigures'
import styles from './WeekLine.module.css'

export interface WeekLineProps {
  model: WeekModel
  colors: ReadonlyMap<string, string>
  onToggle: () => void
}

export function WeekLine({ model, colors, onToggle }: WeekLineProps) {
  const { monday, start, summary } = model
  const title = weekTitle(monday)
  const range = segmentRangeLabel(model.segment, model.saturdayHasData, model.sundayHasData)
  const hasHours = summary.workedHc > 0 || summary.assignedHc > 0
  const share = hasHours ? `, ${summary.sharePct ?? 0}% on projects` : ''
  return (
    <div className={styles.line} data-week={start}>
      <button
        type="button"
        className={cx(styles.cells, styles.cellsAll)}
        aria-expanded={false}
        onClick={onToggle}
        aria-label={`${title}, ${range}${share}`}
      >
        <ChevronRight size={16} className={styles.chevron} aria-hidden />
        <span className={styles.title}>{title}</span>
        <span className={styles.range}>{range}</span>
        {hasHours ? (
          <SplitBar
            className={styles.bar}
            total={summary.workedHc}
            segments={summary.byProject.map((p) => ({
              key: p.projectId,
              value: p.totalHc,
              color: colors.get(p.projectId) ?? PROJECT_OTHER_COLOR
            }))}
          />
        ) : (
          <span className={styles.empty}>{summary.offLabel ?? '–'}</span>
        )}
        <WeekFigures summary={summary} />
      </button>
      <span className={styles.status}>
        <BookingMark status={summary.booking} />
      </span>
    </div>
  )
}
