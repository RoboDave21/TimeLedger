/**
 * A collapsed week: one line with chevron, "Week 40", the working-day range,
 * a split bar of the worked hours by project (and the filled over-assignment
 * badge when more is on projects than worked), then the figure columns
 * (worked, overtime, share on projects) and the SAP booking mark. The line
 * up to the share is a button that expands it.
 */
import { ChevronRight } from 'lucide-react'
import { PROJECT_OTHER_COLOR } from '@renderer/common'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { cx, SplitBar } from '@renderer/ui'
import { segmentRangeLabel, weekTitle } from '../logic/weekLabel'
import { BookingMark } from './BookingMark'
import { OverBadge } from './OverBadge'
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
  const lang = useLanguage()
  const t = useT()
  const fmt = useFormat()
  const title = weekTitle(lang, monday)
  const range = segmentRangeLabel(lang, model.segment, model.saturdayHasData, model.sundayHasData)
  const hasHours = summary.workedHc > 0 || summary.assignedHc > 0
  const label = hasHours
    ? t('timesheet.week.lineLabelShare', {
        week: title,
        range,
        share: fmt.percent(summary.sharePct ?? 0)
      })
    : t('timesheet.week.lineLabel', { week: title, range })
  const off = summary.offKinds?.map((k) => t(`days.${k}`)).join(', ')
  return (
    <div className={styles.line} data-week={start}>
      <button
        type="button"
        className={cx(styles.cells, styles.cellsAll)}
        aria-expanded={false}
        onClick={onToggle}
        aria-label={label}
      >
        <ChevronRight size={16} className={styles.chevron} aria-hidden />
        <span className={styles.title}>{title}</span>
        <span className={styles.range}>{range}</span>
        {hasHours ? (
          <span className={styles.barCell}>
            <SplitBar
              className={styles.bar}
              total={summary.workedHc}
              segments={summary.byProject.map((p) => ({
                key: p.projectId,
                value: p.totalHc,
                color: colors.get(p.projectId) ?? PROJECT_OTHER_COLOR
              }))}
            />
            {summary.overAssignedHc > 0 && <OverBadge hc={summary.overAssignedHc} />}
          </span>
        ) : (
          <span className={styles.empty}>{off ?? '–'}</span>
        )}
        <WeekFigures summary={summary} />
      </button>
      <span className={styles.status}>
        <BookingMark status={summary.booking} />
      </span>
    </div>
  )
}
