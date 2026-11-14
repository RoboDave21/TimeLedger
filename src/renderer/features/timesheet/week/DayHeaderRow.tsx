/**
 * The header rows of an expanded week. One grid row with five line tracks
 * that every cell shares (CSS subgrid), so labels and numbers of a line sit on
 * one baseline:
 *   label column  | one DayHeadCell per day     | Whole week | Total
 *   (weekday)     | Mon 19                      | its name   | its name
 *        Worked   | 8.3                         |            | week's worked hours (large)
 *      Overtime   | -0.2                        |            | week's overtime
 *   On projects   | mini split bar              |            | share on projects
 *   (badges)      | Home office, Vacation, ...  |            |
 * The row labels are right-aligned, beside the first number. Days of the
 * neighbouring month are empty placeholders.
 */
import type { DayComputed } from '@shared/rules'
import type { DayEntry, IsoDate } from '@shared/types'
import { useSettings } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import type { WeekSummary } from '../logic/weekSummary'
import { DayHeadCell } from './DayHeadCell'
import { OtherMonthCell } from './OtherMonthCell'
import { WeekHeadFigures } from './WeekHeadFigures'
import grid from './WeekGrid.module.css'
import styles from './DayHeaderRow.module.css'

export interface DayHeaderRowProps {
  visible: DayComputed[]
  visibleEntries: (DayEntry | undefined)[]
  /** Parallel to `visible`: the column is a day of this segment. */
  inSegment: boolean[]
  colClasses: string[]
  colors: ReadonlyMap<string, string>
  today: IsoDate
  summary: WeekSummary
}

export function DayHeaderRow(p: DayHeaderRowProps) {
  const rules = useSettings().timeRules
  const t = useT()
  return (
    <div role="row" className={cx(grid.row, styles.headRow)}>
      <div role="rowheader" className={cx(styles.captions, grid.sticky)}>
        <span className={styles.lineTitle} />
        <span className={styles.lineValue}>
          <span className={styles.caption}>{t('timesheet.figures.worked')}</span>
        </span>
        <span className={styles.lineOvertime}>
          <span className={styles.caption}>{t('timesheet.figures.overtime')}</span>
        </span>
        <span className={styles.lineBar}>
          <span className={styles.caption}>{t('timesheet.figures.onProjects')}</span>
        </span>
      </div>
      {p.visible.map((d, i) =>
        p.inSegment[i] ? (
          <DayHeadCell
            key={d.date}
            day={d}
            entry={p.visibleEntries[i]}
            colClass={p.colClasses[i]}
            colors={p.colors}
            today={p.today}
            rules={rules}
          />
        ) : (
          <OtherMonthCell key={d.date} className={cx(p.colClasses[i], styles.headCell)} header />
        )
      )}
      <WeekHeadFigures summary={p.summary} />
    </div>
  )
}
