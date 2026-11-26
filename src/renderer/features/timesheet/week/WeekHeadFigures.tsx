/**
 * The header cells of the two right columns, on the lines of the header rows:
 * "Whole week" (an input column: only its name, with a tooltip) and "Total"
 * (read-only sums: its name, then the segment's Worked - large -, Overtime
 * and share on projects, each on the line of the matching day values). In a
 * split week Whole week names its part right in the head: the range ("1 – 4
 * Oct") on the next line, smaller and quieter (the Worked line, empty in
 * this column - so the head grows no taller), and both
 * names get a tooltip saying they cover this month's part only ("Total of 1
 * – 2 Oct"); the shown days of the neighbouring month count in their own
 * month.
 */
import { HoursValue } from '@renderer/common'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { cx, Tooltip } from '@renderer/ui'
import { overtimeTip } from '../logic/dayTexts'
import { weekOvertimeHc, type WeekSummary } from '../logic/weekSummary'
import { OvertimeValue } from './OvertimeValue'
import grid from './WeekGrid.module.css'
import styles from './DayHeaderRow.module.css'

export interface WeekHeadFiguresProps {
  summary: WeekSummary
  /** A split week: the range of this month's part ("1 – 2 Oct"), else null. */
  part: string | null
}

export function WeekHeadFigures({ summary, part }: WeekHeadFiguresProps) {
  const overtime = weekOvertimeHc(summary)
  const t = useT()
  const lang = useLanguage()
  const fmt = useFormat()
  const tip = part
    ? t('timesheet.week.wholeWeekPartTip', { range: part })
    : t('timesheet.week.wholeWeekTip')
  const totalName = t('timesheet.figures.total')
  const totalTip = part ? t('timesheet.week.totalPartTip', { range: part }) : null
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
        {part && (
          <span className={cx(styles.lineValue, styles.partRange)} aria-hidden>
            {part}
          </span>
        )}
      </div>
      <div role="columnheader" className={cx(grid.total, styles.colHead)}>
        {totalTip ? (
          <Tooltip content={totalTip} describe={false}>
            <span
              className={cx(styles.lineTitle, styles.colName)}
              tabIndex={0}
              aria-label={totalTip}
            >
              {totalName}
            </span>
          </Tooltip>
        ) : (
          <span className={cx(styles.lineTitle, styles.colName)}>{totalName}</span>
        )}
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
