/**
 * "Rest, stays on cost center" of the "Whole month" card: per week its rest
 * (worked minus on projects) or the filled "over" badge when the week has
 * more on projects than worked - each week must add up on its own, another
 * week's rest does not make up for it -, in the Month column the month's
 * rest (the sum of the weeks' rests, like the month panel).
 */
import { HoursValue } from '@renderer/common'
import { useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import type { MonthModel } from '../month/useMonthModel'
import { OverBadge } from '../week/OverBadge'
import grid from '../week/WeekGrid.module.css'
import rest from '../week/RestRow.module.css'
import styles from './MonthCard.module.css'

export function MonthRestRow({ model }: { model: MonthModel }) {
  const t = useT()
  const { summary } = model
  return (
    <div role="row" className={cx(grid.row, rest.row)}>
      <div role="rowheader" className={grid.label}>
        <span className={rest.label}>{t('timesheet.figures.restStays')}</span>
      </div>
      {model.segmentSummaries.map((s) => (
        <div key={s.segment.range.from} role="gridcell" className={grid.cell}>
          <span className={grid.cellText}>
            {s.overAssignedHc > 0 ? (
              <OverBadge hc={s.overAssignedHc} />
            ) : (
              s.workedHc > 0 && <HoursValue hc={s.restHc} trimZeros className={rest.value} />
            )}
          </span>
        </div>
      ))}
      <div
        role="gridcell"
        className={cx(grid.cell, styles.monthCol)}
        aria-label={t('monthCard.restOfMonth')}
      >
        <span className={grid.cellText}>
          {summary.workedHc > 0 && (
            <HoursValue hc={summary.restHc} trimZeros className={rest.value} />
          )}
        </span>
      </div>
    </div>
  )
}
