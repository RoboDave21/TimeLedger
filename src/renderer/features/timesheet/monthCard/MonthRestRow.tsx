/**
 * "Rest, stays on cost center" of the "Whole month" card, built like a
 * week's rest row (GridRow, RestRow.module.css): per week its rest (worked
 * minus on projects) or the filled "over" badge when the week has more on
 * projects than worked - each week must add up on its own, another week's
 * rest does not make up for it. Under "Whole month" (where a week shows the
 * open rest that Whole week could still take) what a new month total could
 * still spread without any week going over: the weeks' free rest added up.
 * In Total the month's rest (like the month panel), or the over badge.
 */
import { HoursValue } from '@renderer/common'
import { useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import type { MonthModel } from '../month/useMonthModel'
import { GridRow } from '../week/GridRow'
import { OverBadge } from '../week/OverBadge'
import grid from '../week/WeekGrid.module.css'
import rest from '../week/RestRow.module.css'

export function MonthRestRow({ model }: { model: MonthModel }) {
  const t = useT()
  const { summary, segmentSummaries } = model
  const freeHc = segmentSummaries.reduce((sum, s) => sum + Math.max(0, s.restHc), 0)
  const worked = summary.workedHc > 0
  return (
    <GridRow
      label={<span className={rest.label}>{t('timesheet.figures.restStays')}</span>}
      className={rest.row}
      week={
        <div
          role="gridcell"
          className={cx(grid.cell, grid.weekCol)}
          aria-label={t('monthCard.restOpenMonth')}
        >
          <span className={grid.cellText}>
            {worked && <HoursValue hc={freeHc} trimZeros className={rest.value} />}
          </span>
        </div>
      }
      total={
        summary.overAssignedHc > 0 ? (
          <OverBadge hc={summary.overAssignedHc} />
        ) : (
          worked && <HoursValue hc={summary.restHc} trimZeros className={rest.value} />
        )
      }
      totalLabel={t('monthCard.restOfMonth')}
    >
      {segmentSummaries.map((s) => (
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
    </GridRow>
  )
}
