/**
 * A collapsed week: one line with chevron, "Week 40", the working-day range,
 * a split bar of the worked hours by project, the worked hours, the share on
 * projects and the booking mark. The whole line is a button that expands it.
 */
import { ChevronRight } from 'lucide-react'
import { HoursValue, PROJECT_OTHER_COLOR } from '@renderer/common'
import { SplitBar } from '@renderer/ui'
import { weekRangeLabel, weekTitle } from '../logic/weekLabel'
import { BookingMark } from './BookingMark'
import type { WeekModel } from './useWeekModel'
import styles from './WeekLine.module.css'

export interface WeekLineProps {
  model: WeekModel
  colors: ReadonlyMap<string, string>
  onToggle: () => void
}

export function WeekLine({ model, colors, onToggle }: WeekLineProps) {
  const { monday, summary } = model
  const title = weekTitle(monday)
  const range = weekRangeLabel(monday, model.saturdayHasData, model.sundayHasData)
  const hasHours = summary.workedHc > 0 || summary.assignedHc > 0
  return (
    <div className={styles.line} data-week={monday}>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={false}
        onClick={onToggle}
        aria-label={`${title}, ${range}${hasHours ? `, ${summary.sharePct ?? 0}% on projects` : ''}`}
      >
        <ChevronRight size={16} className={styles.chevron} aria-hidden />
        <span className={styles.title}>{title}</span>
        <span className={styles.range}>{range}</span>
        {hasHours ? (
          <>
            <SplitBar
              className={styles.bar}
              total={summary.workedHc}
              segments={summary.byProject.map((p) => ({
                key: p.projectId,
                value: p.hc,
                color: colors.get(p.projectId) ?? PROJECT_OTHER_COLOR
              }))}
            />
            <span className={styles.hours}>
              <HoursValue hc={summary.workedHc} trimZeros unit dimZero={false} />
            </span>
            <span className={styles.share}>
              {summary.sharePct === null ? '' : `${summary.sharePct}%`}
            </span>
          </>
        ) : (
          <span className={styles.empty}>{summary.offLabel ?? '–'}</span>
        )}
      </button>
      <span className={styles.status}>
        <BookingMark status={summary.booking} />
      </span>
    </div>
  )
}
