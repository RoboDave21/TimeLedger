/**
 * "Rest, stays on cost center": per day the worked hours of that day that are
 * not on a project (the day's own rest), nothing under "Whole week", and in
 * "Total" the rest of the whole segment, where week-level hours are taken
 * into account (a day without worked or project hours that is a whole-day
 * absence shows nothing). A rest is normal (about 10 % stays on the own cost center),
 * so it is muted and neutral. Only more hours on projects than worked is an
 * error: the filled OverBadge ("0.5 over").
 */
import type { DayComputed } from '@shared/rules'
import type { SegmentSummary } from '@shared/stats'
import type { DayEntry, IsoDate } from '@shared/types'
import { HoursValue } from '@renderer/common'
import { dayChoiceOf } from '../logic/dayChoice'
import { useT } from '@renderer/i18n'
import { GridRow } from './GridRow'
import { OtherMonthCell } from './OtherMonthCell'
import { OverBadge } from './OverBadge'
import grid from './WeekGrid.module.css'
import styles from './RestRow.module.css'

export interface RestRowProps {
  visible: DayComputed[]
  /** Parallel to `visible`: the column is a day of this segment. */
  inSegment: boolean[]
  /** Stored entries of the visible days (parallel to `visible`). */
  entries: (DayEntry | undefined)[]
  summary: SegmentSummary
  colClasses: string[]
  today: IsoDate
}

export function RestRow(p: RestRowProps) {
  const { visible, inSegment, summary, colClasses, today } = p
  const t = useT()
  return (
    <GridRow
      label={<span className={styles.label}>{t('timesheet.figures.restStays')}</span>}
      className={styles.row}
      total={
        summary.overAssignedHc > 0 ? (
          <OverBadge hc={summary.overAssignedHc} />
        ) : (
          summary.workedHc > 0 && (
            <HoursValue hc={summary.restHc} trimZeros className={styles.value} />
          )
        )
      }
      totalLabel={t('timesheet.week.restOfWeek')}
    >
      {visible.map((d, i) =>
        inSegment[i] ? (
          <div key={d.date} role="gridcell" className={colClasses[i]}>
            <span className={grid.cellText}>
              {d.overAllocatedHc > 0 ? (
                <OverBadge hc={d.overAllocatedHc} />
              ) : d.workOnlyHc > 0 ||
                (d.targetHc > 0 && d.date <= today && dayChoiceOf(p.entries[i]) === 'worked') ? (
                <HoursValue hc={d.unassignedHc} trimZeros className={styles.value} />
              ) : null}
            </span>
          </div>
        ) : (
          <OtherMonthCell key={d.date} className={colClasses[i]} />
        )
      )}
    </GridRow>
  )
}
