/**
 * The figures of a collapsed week line - only the numbers, "40.45 h   +1.95
 * 70%", each with a tooltip that names it: "Worked", "Overtime" (with
 * worked, absences, target) and "On projects". Columns 5-7 of the WeekLine
 * grid; fixed widths, so the numbers line up from week to week. The line's
 * accessible name (WeekLine) says the same in words.
 */
import { HoursValue } from '@renderer/common'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { Tooltip } from '@renderer/ui'
import { overtimeTip } from '../logic/dayTexts'
import { weekOvertimeHc } from '../logic/weekSummary'
import type { TimeFigures } from '@shared/stats'
import { OvertimeValue } from './OvertimeValue'
import styles from './WeekLine.module.css'

/** A week's summary, or the month's (the collapsed "Whole month" line). */
export type LineFigures = TimeFigures & { sharePct: number | null }

export function WeekFigures({ summary }: { summary: LineFigures }) {
  const overtime = weekOvertimeHc(summary)
  const lang = useLanguage()
  const t = useT()
  const fmt = useFormat()
  return (
    <>
      <span className={styles.hours}>
        {summary.workedHc > 0 && (
          <Tooltip content={t('timesheet.figures.worked')} describe={false}>
            <span>
              <HoursValue hc={summary.workedHc} trimZeros unit dimZero={false} />
            </span>
          </Tooltip>
        )}
      </span>
      <span className={styles.overtime}>
        {overtime !== null && (
          <Tooltip
            content={t('timesheet.figures.overtimeNamed', {
              tip: overtimeTip(lang, summary.workedHc, summary.absenceHc, summary.targetHc)
            })}
            describe={false}
          >
            <span>
              <OvertimeValue hc={overtime} />
            </span>
          </Tooltip>
        )}
      </span>
      <span className={styles.share}>
        {summary.sharePct !== null && (
          <Tooltip content={t('timesheet.figures.onProjects')} describe={false}>
            <span>{fmt.percent(summary.sharePct)}</span>
          </Tooltip>
        )}
      </span>
    </>
  )
}
