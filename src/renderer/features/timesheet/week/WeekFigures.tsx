/**
 * The figure columns shared by a collapsed week line and an expanded week
 * header: worked hours, overtime (tooltip: worked, absences, target) and the
 * share on projects. Columns 5-7 of the WeekLine grid; the SAP mark is
 * column 8 (rendered by the caller).
 */
import { HoursValue } from '@renderer/common'
import { Tooltip } from '@renderer/ui'
import { overtimeTip } from '../logic/dayTexts'
import { weekOvertimeHc, type WeekSummary } from '../logic/weekSummary'
import { OvertimeValue } from './OvertimeValue'
import styles from './WeekLine.module.css'

export function WeekFigures({ summary }: { summary: WeekSummary }) {
  const overtime = weekOvertimeHc(summary)
  return (
    <>
      <span className={styles.hours}>
        {summary.workedHc > 0 && (
          <HoursValue hc={summary.workedHc} trimZeros unit dimZero={false} />
        )}
      </span>
      <span className={styles.overtime}>
        {overtime !== null && (
          <Tooltip
            content={overtimeTip(summary.workedHc, summary.absenceCreditHc, summary.targetHc)}
            describe={false}
          >
            <span>
              <OvertimeValue hc={overtime} />
            </span>
          </Tooltip>
        )}
      </span>
      <span className={styles.share}>
        {summary.sharePct === null ? '' : `${summary.sharePct}%`}
      </span>
    </>
  )
}
