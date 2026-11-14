/**
 * The figures of a collapsed week line, each with its own small muted label
 * so they are understood without a column heading: "Worked 40.45 h",
 * "Overtime +1.95" (tooltip: worked, absences, target), "70% on projects".
 * Columns 5-7 of the WeekLine grid; fixed widths, so the numbers line up from
 * week to week. Where the weeks are narrow the first two labels drop out
 * (WeekLine.module.css); the numbers stay.
 */
import { HoursValue } from '@renderer/common'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { cx, Tooltip } from '@renderer/ui'
import { overtimeTip } from '../logic/dayTexts'
import { weekOvertimeHc, type WeekSummary } from '../logic/weekSummary'
import { OvertimeValue } from './OvertimeValue'
import styles from './WeekLine.module.css'

export function WeekFigures({ summary }: { summary: WeekSummary }) {
  const overtime = weekOvertimeHc(summary)
  const lang = useLanguage()
  const t = useT()
  const fmt = useFormat()
  return (
    <>
      <span className={styles.hours}>
        {summary.workedHc > 0 && (
          <>
            <span className={cx(styles.figLabel, styles.dropLabel)}>
              {t('timesheet.figures.worked')}
            </span>
            <HoursValue hc={summary.workedHc} trimZeros unit dimZero={false} />
          </>
        )}
      </span>
      <span className={styles.overtime}>
        {overtime !== null && (
          <>
            <span className={cx(styles.figLabel, styles.dropLabel)}>
              {t('timesheet.figures.overtime')}
            </span>
            <Tooltip
              content={overtimeTip(lang, summary.workedHc, summary.absenceHc, summary.targetHc)}
              describe={false}
            >
              <span>
                <OvertimeValue hc={overtime} />
              </span>
            </Tooltip>
          </>
        )}
      </span>
      <span className={styles.share}>
        {summary.sharePct !== null && (
          <>
            {fmt.percent(summary.sharePct)}
            <span className={cx(styles.figLabel, styles.figLabelAfter)}>
              {t('timesheet.figures.onProjectsAfter')}
            </span>
          </>
        )}
      </span>
    </>
  )
}
