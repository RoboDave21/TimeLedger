/**
 * The collapsed "Whole month" card (owner's decision 4a): one line like a
 * collapsed week - chevron, "Whole month" with the number of projects, a
 * split bar of the month's worked hours by project (the over badge when some
 * week has more on projects than worked), then the month's figures (worked,
 * overtime, share on projects; names in tooltips). A click opens it.
 */
import { ChevronRight } from 'lucide-react'
import { PROJECT_OTHER_COLOR } from '@renderer/common'
import { useFormat, useT } from '@renderer/i18n'
import { cx, SplitBar } from '@renderer/ui'
import type { MonthModel } from '../month/useMonthModel'
import { OverBadge } from '../week/OverBadge'
import { WeekFigures } from '../week/WeekFigures'
import lineStyles from '../week/WeekLine.module.css'
import styles from './MonthCard.module.css'

export interface MonthLineProps {
  model: MonthModel
  rowCount: number
  onToggle: () => void
}

export function MonthLine({ model, rowCount, onToggle }: MonthLineProps) {
  const { summary, colors } = model
  const t = useT()
  const fmt = useFormat()
  const month = fmt.monthName(Number(model.from.slice(5, 7)))
  const count =
    rowCount === 1 ? t('monthCard.projectsOne') : t('monthCard.projects', { count: rowCount })
  const hasHours = summary.workedHc > 0 || summary.assignedHc > 0
  const label = hasHours
    ? t('monthCard.lineLabelShare', { month, share: fmt.percent(summary.sharePct ?? 0) })
    : t('monthCard.lineLabel', { month })
  return (
    <div className={lineStyles.line}>
      <button
        type="button"
        className={cx(lineStyles.cells, lineStyles.cellsAll)}
        aria-expanded={false}
        aria-label={label}
        onClick={onToggle}
      >
        <ChevronRight size={16} className={lineStyles.chevron} aria-hidden />
        <span className={styles.lineTitle}>
          <span className={lineStyles.title}>{t('monthCard.title')}</span>
          {rowCount > 0 && <span className={lineStyles.range}>{count}</span>}
        </span>
        <span className={lineStyles.barCell}>
          {hasHours && (
            <SplitBar
              className={lineStyles.bar}
              total={summary.workedHc}
              segments={summary.byProject.map((p) => ({
                key: p.projectId,
                value: p.totalHc,
                color: colors.get(p.projectId) ?? PROJECT_OTHER_COLOR
              }))}
            />
          )}
          {summary.overAssignedHc > 0 && <OverBadge hc={summary.overAssignedHc} />}
        </span>
        {hasHours ? (
          <WeekFigures summary={summary} />
        ) : (
          <span className={lineStyles.empty}>{t('timesheet.week.noTimes')}</span>
        )}
      </button>
    </div>
  )
}
