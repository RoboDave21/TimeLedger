/**
 * The header cells of the two right columns, on the lines of the header rows:
 * the input column (InputColHead: only its name, with a tooltip) and "Total"
 * (TotalHead: read-only sums - its name, then Worked - large -, Overtime and
 * the share on projects, each on the line of the matching day values). A
 * week shows "Whole week" and the segment's Total (WeekHeadFigures); the
 * "Whole month" card the same two cells with "Whole month" and the month's
 * figures, so both look exactly alike. In a split week Whole week names its
 * part right in the head: the range ("1 – 4 Oct") on the next line, smaller
 * and quieter (the Worked line, empty in this column - so the head grows no
 * taller), and both names get a tooltip saying they cover this month's part
 * only ("Total of 1 – 2 Oct"); the shown days of the neighbouring month
 * count in their own month.
 */
import { HoursValue } from '@renderer/common'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { cx, Tooltip } from '@renderer/ui'
import { overtimeTip } from '../logic/dayTexts'
import { weekOvertimeHc, type WeekSummary } from '../logic/weekSummary'
import { OvertimeValue } from './OvertimeValue'
import type { LineFigures } from './WeekFigures'
import grid from './WeekGrid.module.css'
import styles from './DayHeaderRow.module.css'

export interface InputColHeadProps {
  /** "Whole week" / "Whole month". */
  name: string
  tip: string
  /** Accessible name of the name (it carries the tooltip). */
  label: string
  /** Second line, quieter: the range of a split week's part. */
  part?: string | null
}

export function InputColHead({ name, tip, label, part }: InputColHeadProps) {
  return (
    <div role="columnheader" className={cx(grid.weekCol, styles.colHead, styles.weekColHead)}>
      <Tooltip content={tip} describe={false}>
        <span className={cx(styles.lineTitle, styles.colName)} tabIndex={0} aria-label={label}>
          {name}
        </span>
      </Tooltip>
      {part && (
        <span className={cx(styles.lineValue, styles.partRange)} aria-hidden>
          {part}
        </span>
      )}
    </div>
  )
}

export interface TotalHeadProps {
  figures: LineFigures
  /** Tooltip of the name (a split week: "Total of 1 – 2 Oct"); none: a plain name. */
  tip?: string | null
}

export function TotalHead({ figures, tip }: TotalHeadProps) {
  const overtime = weekOvertimeHc(figures)
  const t = useT()
  const lang = useLanguage()
  const fmt = useFormat()
  const name = t('timesheet.figures.total')
  return (
    <div role="columnheader" className={cx(grid.total, styles.colHead)}>
      {tip ? (
        <Tooltip content={tip} describe={false}>
          <span className={cx(styles.lineTitle, styles.colName)} tabIndex={0} aria-label={tip}>
            {name}
          </span>
        </Tooltip>
      ) : (
        <span className={cx(styles.lineTitle, styles.colName)}>{name}</span>
      )}
      <span className={cx(styles.lineValue, styles.weekValue)}>
        {figures.workedHc > 0 && <HoursValue hc={figures.workedHc} trimZeros dimZero={false} />}
      </span>
      <span className={cx(styles.lineOvertime, styles.weekOvertime)}>
        {overtime !== null && (
          <Tooltip
            content={overtimeTip(lang, figures.workedHc, figures.absenceHc, figures.targetHc)}
            describe={false}
          >
            <span>
              <OvertimeValue hc={overtime} />
            </span>
          </Tooltip>
        )}
      </span>
      <span className={cx(styles.lineBar, styles.weekShare)}>
        {figures.sharePct === null ? '' : fmt.percent(figures.sharePct)}
      </span>
    </div>
  )
}

export interface WeekHeadFiguresProps {
  summary: WeekSummary
  /** A split week: the range of this month's part ("1 – 2 Oct"), else null. */
  part: string | null
}

export function WeekHeadFigures({ summary, part }: WeekHeadFiguresProps) {
  const t = useT()
  const tip = part
    ? t('timesheet.week.wholeWeekPartTip', { range: part })
    : t('timesheet.week.wholeWeekTip')
  return (
    <>
      <InputColHead
        name={t('timesheet.figures.wholeWeek')}
        tip={tip}
        label={t('timesheet.week.wholeWeekLabel', { tip })}
        part={part}
      />
      <TotalHead
        figures={summary}
        tip={part ? t('timesheet.week.totalPartTip', { range: part }) : null}
      />
    </>
  )
}
