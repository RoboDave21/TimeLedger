/**
 * The header cells of the two right columns, on the lines of the header rows:
 * "Whole week" (an input column: only its name, with a tooltip) and "Total"
 * (read-only sums: its name, then the segment's Worked - large -, Overtime
 * and share on projects, each on the line of the matching day values).
 */
import { HoursValue } from '@renderer/common'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { cx, Tooltip } from '@renderer/ui'
import { overtimeTip } from '../logic/dayTexts'
import { weekOvertimeHc, type WeekSummary } from '../logic/weekSummary'
import { OvertimeValue } from './OvertimeValue'
import grid from './WeekGrid.module.css'
import styles from './DayHeaderRow.module.css'

export function WeekHeadFigures({ summary }: { summary: WeekSummary }) {
  const overtime = weekOvertimeHc(summary)
  const t = useT()
  const lang = useLanguage()
  const fmt = useFormat()
  const tip = t('timesheet.week.wholeWeekTip')
  return (
    <>
      <div role="columnheader" className={cx(grid.weekCol, styles.colHead, styles.weekColHead)}>
        <Tooltip content={tip} describe={false}>
          <span
            className={cx(styles.lineTitle, styles.colName)}
            tabIndex={0}
            aria-label={t('timesheet.week.wholeWeekLabel', { tip })}
          >
            {t('timesheet.figures.wholeWeek')}
          </span>
        </Tooltip>
      </div>
      <div role="columnheader" className={cx(grid.total, styles.colHead)}>
        <span className={cx(styles.lineTitle, styles.colName)}>{t('timesheet.figures.total')}</span>
        <span className={cx(styles.lineValue, styles.weekValue)}>
          {summary.workedHc > 0 && <HoursValue hc={summary.workedHc} trimZeros dimZero={false} />}
        </span>
        <span className={cx(styles.lineOvertime, styles.weekOvertime)}>
          {overtime !== null && (
            <Tooltip
              content={overtimeTip(lang, summary.workedHc, summary.absenceHc, summary.targetHc)}
              describe={false}
            >
              <span>
                <OvertimeValue hc={overtime} />
              </span>
            </Tooltip>
          )}
        </span>
        <span className={cx(styles.lineBar, styles.weekShare)}>
          {summary.sharePct === null ? '' : fmt.percent(summary.sharePct)}
        </span>
      </div>
    </>
  )
}
