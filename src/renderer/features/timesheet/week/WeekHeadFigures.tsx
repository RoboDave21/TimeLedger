/**
 * The week's own figures in the header rows above the "Whole week" and
 * "Total" columns (spanning both): the column names, then the segment's
 * Worked (large), Overtime and share on projects, each on the line of the
 * matching day values.
 */
import { HoursValue } from '@renderer/common'
import { cx, Tooltip } from '@renderer/ui'
import { overtimeTip } from '../logic/dayTexts'
import { weekOvertimeHc, type WeekSummary } from '../logic/weekSummary'
import { OvertimeValue } from './OvertimeValue'
import grid from './WeekGrid.module.css'
import styles from './DayHeaderRow.module.css'

export const WHOLE_WEEK_TIP = 'Hours for the week without a specific day'

export function WeekHeadFigures({ summary }: { summary: WeekSummary }) {
  const overtime = weekOvertimeHc(summary)
  return (
    <div role="columnheader" className={cx(grid.weekCol, styles.weekHead)}>
      <span className={cx(styles.lineTitle, styles.colNames)}>
        <Tooltip content={WHOLE_WEEK_TIP} describe={false}>
          <span
            className={styles.colName}
            tabIndex={0}
            aria-label={`Whole week: ${WHOLE_WEEK_TIP}`}
          >
            Whole week
          </span>
        </Tooltip>
        <span className={styles.colName}>Total</span>
      </span>
      <span className={cx(styles.lineValue, styles.weekValue)}>
        {summary.workedHc > 0 ? (
          <HoursValue hc={summary.workedHc} trimZeros dimZero={false} />
        ) : (
          <span className={styles.dash}>{summary.offLabel ?? '–'}</span>
        )}
      </span>
      <span className={cx(styles.lineOvertime, styles.weekOvertime)}>
        {overtime !== null && (
          <Tooltip
            content={overtimeTip(summary.workedHc, summary.absenceHc, summary.targetHc)}
            describe={false}
          >
            <span>
              <OvertimeValue hc={overtime} />
            </span>
          </Tooltip>
        )}
      </span>
      <span className={cx(styles.lineBar, styles.weekShare)}>
        {summary.sharePct === null ? '' : `${summary.sharePct}%`}
      </span>
    </div>
  )
}
