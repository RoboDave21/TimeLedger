/**
 * "Rest, stays on cost center": the worked hours of each day that are not on
 * a project (the day's own rest), and in the week column the rest of the
 * whole segment, where week-level hours are taken into account. This is a
 * normal remainder (about 10 % of the time stays on the own cost center), so
 * it is shown quietly. Only more hours on projects than worked is an error
 * ("0.5 over", danger tone).
 */
import type { DayComputed } from '@shared/rules'
import type { SegmentSummary } from '@shared/stats'
import type { IsoDate } from '@shared/types'
import { HoursValue } from '@renderer/common'
import { GridRow } from './GridRow'
import { OtherMonthCell } from './OtherMonthCell'
import grid from './WeekGrid.module.css'
import styles from './RestRow.module.css'

export interface RestRowProps {
  visible: DayComputed[]
  /** Parallel to `visible`: the column is a day of this segment. */
  inSegment: boolean[]
  summary: SegmentSummary
  colClasses: string[]
  today: IsoDate
}

function Over({ hc }: { hc: number }) {
  return (
    <span className={styles.over}>
      <HoursValue hc={hc} trimZeros tone="danger" /> over
    </span>
  )
}

export function RestRow({ visible, inSegment, summary, colClasses, today }: RestRowProps) {
  return (
    <GridRow
      label={<span className={styles.label}>Rest, stays on cost center</span>}
      className={styles.row}
      total={
        summary.overAssignedHc > 0 ? (
          <Over hc={summary.overAssignedHc} />
        ) : (
          <HoursValue hc={summary.restHc} trimZeros className={styles.value} />
        )
      }
      totalLabel="Rest of the week"
    >
      {visible.map((d, i) =>
        inSegment[i] ? (
          <div key={d.date} role="gridcell" className={colClasses[i]}>
            <span className={grid.cellText}>
              {d.overAllocatedHc > 0 ? (
                <Over hc={d.overAllocatedHc} />
              ) : d.workOnlyHc > 0 || (d.targetHc > 0 && d.date <= today) ? (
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
