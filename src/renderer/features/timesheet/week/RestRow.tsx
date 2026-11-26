/**
 * "Rest, stays on cost center": per day what is really still open - the
 * day's own rest (worked minus its project hours) less what the week-level
 * hours of its part cover ("the week covers the days", @shared/stats
 * weekCover; display only) -, under "Whole week" the segment's open rest
 * (the sum of its days' figures), and in "Total" the rest of the whole
 * segment (a day without worked or project hours that is a whole-day absence
 * shows nothing). A rest is normal (about 10 % stays on the own cost center),
 * so it is muted and neutral. Only more hours on projects than worked is an
 * error: the filled OverBadge ("0.5 over") - on a day by its own project
 * hours only, under Whole week by the week-level hours beyond all open rests.
 */
import type { DayComputed } from '@shared/rules'
import type { SegmentSummary, WeekCover } from '@shared/stats'
import type { DayEntry, Hc, IsoDate } from '@shared/types'
import { HoursValue } from '@renderer/common'
import { cx } from '@renderer/ui'
import { dayChoiceOf } from '../logic/dayChoice'
import { useT } from '@renderer/i18n'
import { GridRow } from './GridRow'
import { OverBadge } from './OverBadge'
import grid from './WeekGrid.module.css'
import styles from './RestRow.module.css'

export interface RestRowProps {
  /** Visible days, those of the neighbouring month included (each shows its own rest). */
  visible: DayComputed[]
  /** Stored entries of the visible days (parallel to `visible`). */
  entries: (DayEntry | undefined)[]
  /** Parallel to `visible`: the day's open rest after its part's week-level hours covered it. */
  openHc: Hc[]
  /** This segment's cover: its open rest and week-level hours beyond it. */
  cover: WeekCover
  summary: SegmentSummary
  colClasses: string[]
  today: IsoDate
}

export function RestRow(p: RestRowProps) {
  const { visible, summary, cover, colClasses, today } = p
  const t = useT()
  const week =
    cover.weekOverHc > 0 ? (
      <OverBadge hc={cover.weekOverHc} />
    ) : (
      summary.workedHc > 0 && (
        <HoursValue hc={cover.openTotalHc} trimZeros className={styles.value} />
      )
    )
  return (
    <GridRow
      label={<span className={styles.label}>{t('timesheet.figures.restStays')}</span>}
      className={styles.row}
      week={
        <div
          role="gridcell"
          className={cx(grid.cell, grid.weekCol)}
          aria-label={t('timesheet.week.restOpenWeek')}
        >
          <span className={grid.cellText}>{week}</span>
        </div>
      }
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
      {visible.map((d, i) => (
        <div key={d.date} role="gridcell" className={colClasses[i]}>
          <span className={grid.cellText}>
            {d.overAllocatedHc > 0 ? (
              <OverBadge hc={d.overAllocatedHc} />
            ) : d.workOnlyHc > 0 ||
              (d.targetHc > 0 && d.date <= today && dayChoiceOf(p.entries[i]) === 'worked') ? (
              <HoursValue hc={p.openHc[i]} trimZeros className={styles.value} />
            ) : null}
          </span>
        </div>
      ))}
    </GridRow>
  )
}
