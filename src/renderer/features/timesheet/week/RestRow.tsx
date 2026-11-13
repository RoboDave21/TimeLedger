/**
 * "Rest, stays on cost center": the worked hours of each day that are not on
 * a project. This is a normal remainder (about 10 % of the time stays on the
 * own cost center), so it is shown quietly. Only more hours on projects than
 * worked is an error ("0.5 over", danger tone).
 */
import type { DayComputed } from '@shared/rules'
import type { IsoDate } from '@shared/types'
import { HoursValue } from '@renderer/common'
import { GridRow } from './GridRow'
import grid from './WeekGrid.module.css'
import styles from './RestRow.module.css'

export interface RestRowProps {
  visible: DayComputed[]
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

export function RestRow({ visible, colClasses, today }: RestRowProps) {
  let rest = 0
  let over = 0
  for (const d of visible) {
    rest += d.unassignedHc
    over += d.overAllocatedHc
  }
  return (
    <GridRow
      label={<span className={styles.label}>Rest, stays on cost center</span>}
      className={styles.row}
      total={
        over > 0 ? <Over hc={over} /> : <HoursValue hc={rest} trimZeros className={styles.value} />
      }
      totalLabel="Rest of the week"
    >
      {visible.map((d, i) => (
        <div key={d.date} role="gridcell" className={colClasses[i]}>
          <span className={grid.cellText}>
            {d.overAllocatedHc > 0 ? (
              <Over hc={d.overAllocatedHc} />
            ) : d.workedHc > 0 || (d.targetHc > 0 && d.date <= today) ? (
              <HoursValue hc={d.unassignedHc} trimZeros className={styles.value} />
            ) : null}
          </span>
        </div>
      ))}
    </GridRow>
  )
}
